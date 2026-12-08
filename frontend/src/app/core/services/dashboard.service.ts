import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, delay, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { normalizarTipoRenda } from '../models/listas-fechadas';
import { PerfilFinanceiro } from '../models/perfil-financeiro.model';
import { ResumoMensal } from '../models/resumo-mensal.model';

export interface DashboardResumoData {
  perfil: PerfilFinanceiro;
  resumoAtual: ResumoMensal;
  historicoResumos: ResumoMensal[];
  mesesEncerradosNoAcesso: string[];
  totalPoupadoAcumulado: number;
  saldoMesAtual: number;
}

export type CenarioMockDashboard = 'padrao' | 'mes-negativo' | 'meses-pendentes';

/**
 * RD05: Poupado do mês = renda do mês menos despesas do mês.
 * Pode ser negativo e, nesse caso, reduz o total poupado.
 */
export function calcularPoupadoDoMes(rendaTotal: number, totalDespesas: number): number {
  return Number((rendaTotal - totalDespesas).toFixed(2));
}

/**
 * RD05: Soma os valores poupados de todos os meses.
 * Valores negativos reduzem automaticamente o total poupado acumulado.
 */
export function calcularTotalPoupadoAcumulado(resumos: ResumoMensal[]): number {
  const total = resumos.reduce((acc, item) => acc + item.valorPoupado, 0);
  return Number(total.toFixed(2));
}

function formatarAnoMes(data: Date): string {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  return `${ano}-${mes}`;
}

function subtrairMeses(base: Date, quantidade: number): string {
  const data = new Date(base.getFullYear(), base.getMonth() - quantidade, 1);
  return formatarAnoMes(data);
}

function criarResumo(dados: Omit<ResumoMensal, 'valorPoupado'>): ResumoMensal {
  return {
    ...dados,
    valorPoupado: calcularPoupadoDoMes(dados.rendaTotal, dados.totalDespesas),
  };
}

function arredondarMoeda(valor: unknown): number {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) {
    return 0;
  }
  return Number(numero.toFixed(2));
}

function normalizarPerfilFinanceiro(perfil: PerfilFinanceiro): PerfilFinanceiro {
  return {
    idPerfil: String(perfil.idPerfil ?? ''),
    tipoRenda: normalizarTipoRenda(perfil.tipoRenda) ?? 'FIXA',
    rendaMensal: arredondarMoeda(perfil.rendaMensal),
    gastosFixosMensais: arredondarMoeda(perfil.gastosFixosMensais),
    metaEconomiaMensal: arredondarMoeda(perfil.metaEconomiaMensal),
    tetoGastosGlobal: arredondarMoeda(perfil.tetoGastosGlobal),
  };
}

function normalizarResumoMensal(resumo: ResumoMensal): ResumoMensal {
  const rendaTotal = arredondarMoeda(resumo.rendaTotal);
  const totalDespesas = arredondarMoeda(resumo.totalDespesas);
  const valorPoupadoBruto = Number(resumo.valorPoupado);

  return {
    idResumo: String(resumo.idResumo ?? ''),
    mesReferencia: String(resumo.mesReferencia ?? ''),
    rendaTotal,
    totalDespesas,
    totalGastosFixos: arredondarMoeda(resumo.totalGastosFixos),
    valorPoupado: Number.isFinite(valorPoupadoBruto)
      ? arredondarMoeda(valorPoupadoBruto)
      : calcularPoupadoDoMes(rendaTotal, totalDespesas),
    totalEssenciais: arredondarMoeda(resumo.totalEssenciais),
    totalNaoEssenciais: arredondarMoeda(resumo.totalNaoEssenciais),
  };
}

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = `${environment.apiUrl}/api/dashboard`;

  private readonly perfilMock: PerfilFinanceiro = {
    idPerfil: 'perfil-mock-1',
    tipoRenda: 'FIXA',
    rendaMensal: 4500,
    gastosFixosMensais: 1850,
    metaEconomiaMensal: 900,
    tetoGastosGlobal: 3600,
  };

  /**
   * Busca os dados consolidados do Dashboard.
   * Em produção, o backend executa o encerramento de meses pendentes (RF22)
   * no primeiro acesso do novo mês e devolve os resumos atualizados.
   */
  obterDadosDashboard(cenarioMock: CenarioMockDashboard = 'padrao'): Observable<DashboardResumoData> {
    if (environment.useMocks) {
      return of(this.gerarDadosMock(cenarioMock)).pipe(delay(250));
    }

    return this.http
      .get<DashboardResumoData>(`${this.apiBaseUrl}/resumo`)
      .pipe(map((resposta) => this.normalizarRespostaDashboard(resposta)));
  }

  private normalizarRespostaDashboard(resposta: DashboardResumoData): DashboardResumoData {
    const perfil = normalizarPerfilFinanceiro(resposta.perfil);
    const resumoAtual = normalizarResumoMensal(resposta.resumoAtual);
    const historicoResumos = Array.isArray(resposta.historicoResumos)
      ? resposta.historicoResumos.map((item) => normalizarResumoMensal(item))
      : [];
    const mesesEncerradosNoAcesso = Array.isArray(resposta.mesesEncerradosNoAcesso)
      ? resposta.mesesEncerradosNoAcesso.map((mes) => String(mes))
      : [];
    const totalPoupadoBruto = Number(resposta.totalPoupadoAcumulado);
    const saldoMesBruto = Number(resposta.saldoMesAtual);

    return {
      perfil,
      resumoAtual,
      historicoResumos,
      mesesEncerradosNoAcesso,
      totalPoupadoAcumulado: Number.isFinite(totalPoupadoBruto)
        ? arredondarMoeda(totalPoupadoBruto)
        : calcularTotalPoupadoAcumulado([...historicoResumos, resumoAtual]),
      saldoMesAtual: Number.isFinite(saldoMesBruto)
        ? arredondarMoeda(saldoMesBruto)
        : resumoAtual.valorPoupado,
    };
  }

  /**
   * RF22: Recalcula o resumo de um mês já encerrado quando há alteração
   * ou exclusão de lançamento (usado em modo mock e pronto para integração).
   */
  recalcularResumoMes(
    resumos: ResumoMensal[],
    idResumo: string,
    alteracao: Pick<
      ResumoMensal,
      'rendaTotal' | 'totalDespesas' | 'totalEssenciais' | 'totalNaoEssenciais'
    >
  ): ResumoMensal[] {
    return resumos.map((resumo) => {
      if (resumo.idResumo !== idResumo) {
        return resumo;
      }

      return {
        ...resumo,
        ...alteracao,
        valorPoupado: calcularPoupadoDoMes(alteracao.rendaTotal, alteracao.totalDespesas),
      };
    });
  }

  private gerarDadosMock(cenario: CenarioMockDashboard): DashboardResumoData {
    const hoje = new Date();
    const mesAtual = formatarAnoMes(hoje);
    const mesMenos1 = subtrairMeses(hoje, 1);
    const mesMenos2 = subtrairMeses(hoje, 2);
    const mesMenos3 = subtrairMeses(hoje, 3);

    // Histórico ordenado em ordem cronológica (RF22), incluindo um mês negativo (RD05)
    const historicoResumos: ResumoMensal[] = [
      criarResumo({
        idResumo: 'resumo-1',
        mesReferencia: mesMenos3,
        rendaTotal: 4500,
        totalDespesas: 3400,
        totalGastosFixos: 1850,
        totalEssenciais: 2350,
        totalNaoEssenciais: 1050,
      }),
      criarResumo({
        idResumo: 'resumo-2',
        mesReferencia: mesMenos2,
        rendaTotal: 4500,
        totalDespesas: 4920,
        totalGastosFixos: 1850,
        totalEssenciais: 2920,
        totalNaoEssenciais: 2000,
      }),
      criarResumo({
        idResumo: 'resumo-3',
        mesReferencia: mesMenos1,
        rendaTotal: 4800,
        totalDespesas: 3650,
        totalGastosFixos: 1850,
        totalEssenciais: 2450,
        totalNaoEssenciais: 1200,
      }),
    ];

    const resumoAtual =
      cenario === 'mes-negativo'
        ? criarResumo({
            idResumo: 'resumo-atual',
            mesReferencia: mesAtual,
            rendaTotal: 4500,
            totalDespesas: 5150,
            totalGastosFixos: 1850,
            totalEssenciais: 3100,
            totalNaoEssenciais: 2050,
          })
        : criarResumo({
            idResumo: 'resumo-atual',
            mesReferencia: mesAtual,
            rendaTotal: 4500,
            totalDespesas: 3250,
            totalGastosFixos: 1850,
            totalEssenciais: 2200,
            totalNaoEssenciais: 1050,
          });

    const mesesEncerradosNoAcesso =
      cenario === 'meses-pendentes' ? [mesMenos2, mesMenos1] : [mesMenos1];

    const todosOsMeses = [...historicoResumos, resumoAtual];
    const totalPoupadoAcumulado = calcularTotalPoupadoAcumulado(todosOsMeses);

    return {
      perfil: this.perfilMock,
      resumoAtual,
      historicoResumos,
      mesesEncerradosNoAcesso,
      totalPoupadoAcumulado,
      saldoMesAtual: resumoAtual.valorPoupado,
    };
  }
}