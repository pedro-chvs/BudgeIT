import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, delay, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { normalizarTipoRenda } from '../models/listas-fechadas';
import { PerfilFinanceiro } from '../models/perfil-financeiro.model';
import { Renda, TipoRenda } from '../models/renda.model';

export interface CriarRendaRequest {
  descricaoRenda: string;
  valorRenda: number;
  dataRenda: string;
  tipoRenda: TipoRenda;
}

export type AtualizarRendaRequest = CriarRendaRequest;

export interface RendasMesResumo {
  mesReferencia: string;
  perfil: PerfilFinanceiro;
  rendas: Renda[];
  totalLancadoNoMes: number;
  rendaTotalDoMes: number;
}

const MOCK_RENDAS_STORAGE_KEY = 'budgeit_mock_rendas';

/**
 * RD04 (Renda do Mês):
 * - Renda FIXA: renda mensal do perfil + soma das rendas lançadas no mês.
 * - Renda VARIÁVEL: apenas a soma das rendas lançadas no mês.
 */
export function calcularRendaTotalDoMes(
  regime: TipoRenda,
  rendaMensalPerfil: number,
  rendasDoMes: Renda[]
): number {
  const somaLancamentos = rendasDoMes.reduce((acc, item) => acc + item.valorRenda, 0);
  const total = regime === 'FIXA' ? rendaMensalPerfil + somaLancamentos : somaLancamentos;
  return Number(total.toFixed(2));
}

function arredondarMoeda(valor: unknown): number {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) {
    return 0;
  }
  return Number(numero.toFixed(2));
}

export function somarRendasLancadas(rendas: Renda[]): number {
  const total = rendas.reduce((acc, item) => acc + item.valorRenda, 0);
  return Number(total.toFixed(2));
}

@Injectable({
  providedIn: 'root',
})
export class RendaService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = `${environment.apiUrl}/api/rendas`;

  private readonly perfilBaseMock: PerfilFinanceiro = {
    idPerfil: 'perfil-mock-1',
    tipoRenda: 'FIXA',
    rendaMensal: 4500,
    gastosFixosMensais: 1850,
    metaEconomiaMensal: 900,
    tetoGastosGlobal: 3600,
  };

  listarPorMes(
    mesReferencia: string,
    regimeMock: TipoRenda = 'FIXA'
  ): Observable<RendasMesResumo> {
    const mesNormalizado = mesReferencia.trim();

    if (environment.useMocks) {
      return of(this.montarResumoMock(mesNormalizado, regimeMock)).pipe(delay(200));
    }

    const params = new HttpParams().set('mesReferencia', mesNormalizado);
    return this.http
      .get<RendasMesResumo>(`${this.apiBaseUrl}/resumo`, { params })
      .pipe(map((resposta) => this.normalizarResumoMesResposta(resposta, mesNormalizado)));
  }

  criar(payload: CriarRendaRequest): Observable<Renda> {
    const normalizado = this.normalizarPayload(payload);

    if (environment.useMocks) {
      const todas = this.carregarMockRendas();
      const nova: Renda = {
        idRenda: `renda-${Date.now()}`,
        ...normalizado,
      };
      this.salvarMockRendas([nova, ...todas]);
      return of(nova).pipe(delay(200));
    }

    return this.http
      .post<Renda>(this.apiBaseUrl, normalizado)
      .pipe(map((resposta) => this.normalizarRendaResposta(resposta)));
  }

  atualizar(idRenda: string, payload: AtualizarRendaRequest): Observable<Renda> {
    const normalizado = this.normalizarPayload(payload);

    if (environment.useMocks) {
      const atualizada: Renda = { idRenda, ...normalizado };
      const lista = this.carregarMockRendas().map((item) =>
        item.idRenda === idRenda ? atualizada : item
      );
      this.salvarMockRendas(lista);
      return of(atualizada).pipe(delay(200));
    }

    return this.http
      .put<Renda>(`${this.apiBaseUrl}/${encodeURIComponent(idRenda)}`, normalizado)
      .pipe(map((resposta) => this.normalizarRendaResposta(resposta)));
  }

  excluir(idRenda: string): Observable<void> {
    if (environment.useMocks) {
      const lista = this.carregarMockRendas().filter((item) => item.idRenda !== idRenda);
      this.salvarMockRendas(lista);
      return of(undefined).pipe(delay(200));
    }

    return this.http.delete<void>(`${this.apiBaseUrl}/${encodeURIComponent(idRenda)}`);
  }

  private normalizarPayload(payload: CriarRendaRequest): CriarRendaRequest {
    return {
      descricaoRenda: payload.descricaoRenda.trim(),
      valorRenda: arredondarMoeda(Math.max(0, Number(payload.valorRenda))),
      dataRenda: payload.dataRenda.trim(),
      tipoRenda: normalizarTipoRenda(payload.tipoRenda) ?? 'VARIAVEL',
    };
  }

  private normalizarRendaResposta(origem: Renda): Renda {
    return {
      idRenda: String(origem.idRenda ?? '').trim(),
      descricaoRenda: String(origem.descricaoRenda ?? '').trim(),
      valorRenda: arredondarMoeda(origem.valorRenda),
      dataRenda: String(origem.dataRenda ?? '').trim(),
      tipoRenda: normalizarTipoRenda(origem.tipoRenda) ?? 'VARIAVEL',
    };
  }

  private normalizarResumoMesResposta(
    origem: RendasMesResumo,
    mesFallback: string
  ): RendasMesResumo {
    const perfil: PerfilFinanceiro = {
      idPerfil: String(origem.perfil?.idPerfil ?? ''),
      tipoRenda: normalizarTipoRenda(origem.perfil?.tipoRenda) ?? 'FIXA',
      rendaMensal: arredondarMoeda(origem.perfil?.rendaMensal),
      gastosFixosMensais: arredondarMoeda(origem.perfil?.gastosFixosMensais),
      metaEconomiaMensal: arredondarMoeda(origem.perfil?.metaEconomiaMensal),
      tetoGastosGlobal: arredondarMoeda(origem.perfil?.tetoGastosGlobal),
    };
    const rendas = Array.isArray(origem.rendas)
      ? origem.rendas.map((item) => this.normalizarRendaResposta(item))
      : [];
    const totalLancadoBruto = Number(origem.totalLancadoNoMes);
    const rendaTotalBruta = Number(origem.rendaTotalDoMes);

    return {
      mesReferencia: String(origem.mesReferencia || mesFallback),
      perfil,
      rendas,
      totalLancadoNoMes: Number.isFinite(totalLancadoBruto)
        ? arredondarMoeda(totalLancadoBruto)
        : somarRendasLancadas(rendas),
      rendaTotalDoMes: Number.isFinite(rendaTotalBruta)
        ? arredondarMoeda(rendaTotalBruta)
        : calcularRendaTotalDoMes(perfil.tipoRenda, perfil.rendaMensal, rendas),
    };
  }

  private montarResumoMock(mesReferencia: string, regimeMock: TipoRenda): RendasMesResumo {
    const perfil: PerfilFinanceiro = {
      ...this.perfilBaseMock,
      tipoRenda: regimeMock,
    };

    const rendas = this.carregarMockRendas()
      .filter((item) => item.dataRenda.startsWith(mesReferencia))
      .sort((a, b) => b.dataRenda.localeCompare(a.dataRenda));

    return {
      mesReferencia,
      perfil,
      rendas,
      totalLancadoNoMes: somarRendasLancadas(rendas),
      rendaTotalDoMes: calcularRendaTotalDoMes(regimeMock, perfil.rendaMensal, rendas),
    };
  }

  private carregarMockRendas(): Renda[] {
    const raw = localStorage.getItem(MOCK_RENDAS_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          return parsed
            .map((item) => this.normalizarRendaArmazenada(item))
            .filter((item): item is Renda => item !== null);
        }
      } catch {
        localStorage.removeItem(MOCK_RENDAS_STORAGE_KEY);
      }
    }

    const iniciais = this.gerarRendasIniciaisMock();
    this.salvarMockRendas(iniciais);
    return iniciais;
  }

  private normalizarRendaArmazenada(origem: unknown): Renda | null {
    if (!origem || typeof origem !== 'object') {
      return null;
    }

    const item = origem as Partial<Record<keyof Renda, unknown>>;
    const idRenda = String(item.idRenda ?? '').trim();
    const descricaoRenda = String(item.descricaoRenda ?? '').trim();
    const dataRenda = String(item.dataRenda ?? '').trim();
    const valorRenda = Number(item.valorRenda);

    if (!idRenda || !descricaoRenda || !dataRenda || !Number.isFinite(valorRenda)) {
      return null;
    }

    const tipoNormalizado =
      normalizarTipoRenda(typeof item.tipoRenda === 'string' ? item.tipoRenda : null) ?? 'VARIAVEL';

    return {
      idRenda,
      descricaoRenda,
      valorRenda,
      dataRenda,
      tipoRenda: tipoNormalizado,
    };
  }

  private salvarMockRendas(rendas: Renda[]): void {
    localStorage.setItem(MOCK_RENDAS_STORAGE_KEY, JSON.stringify(rendas));
  }

  private gerarRendasIniciaisMock(): Renda[] {
    const hoje = new Date();
    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, '0');
    const prefixo = `${ano}-${mes}`;

    return [
      {
        idRenda: 'renda-mock-1',
        descricaoRenda: 'Projeto freela landing page',
        valorRenda: 1200,
        dataRenda: `${prefixo}-10`,
        tipoRenda: 'VARIAVEL',
      },
      {
        idRenda: 'renda-mock-2',
        descricaoRenda: 'Dividendos FIIs e CDB',
        valorRenda: 320.5,
        dataRenda: `${prefixo}-05`,
        tipoRenda: 'VARIAVEL',
      },
    ];
  }
}