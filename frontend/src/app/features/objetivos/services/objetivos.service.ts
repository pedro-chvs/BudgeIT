import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable, of, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ResumoMensal } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import {
  AdicionarValorObjetivoRequest,
  ContextoObjetivos,
  CriarObjetivoRequest,
  ObjetivoApiDto,
  ObjetivoRegistro,
} from '../models/objetivos-feature.model';
import {
  adaptarObjetivoDto,
  arredondarMoeda,
  calcularDataLimitePorMeses,
  calcularResumoPoupanca,
  garantirObjetivoFinalUnico,
  normalizarCategoriaObjetivo,
  validarAporteObjetivo,
} from '../utils/objetivos-calculos.util';

/**
 * Contratos REST esperados no backend (alinhados ao PRJ4):
 * - GET    /api/objetivos                              -> ObjetivoApiDto[]
 * - GET    /api/resumos-mensais                        -> ResumoMensal[]
 * - POST   /api/objetivos                              (body: CriarObjetivoRequest)          -> ObjetivoApiDto
 * - PATCH  /api/objetivos/{idObjetivo}/adicionar-valor (body: AdicionarValorObjetivoRequest) -> ObjetivoApiDto
 * - PATCH  /api/objetivos/{idObjetivo}/objetivo-final                                        -> ObjetivoApiDto
 * - DELETE /api/objetivos/{idObjetivo}                                                       -> void
 *
 * Enquanto environment.useMocks estiver ativo, o fallback mock permanece 100% isolado neste serviço.
 */

const MOCK_OBJETIVOS_STORAGE_PREFIX = 'budgeit_mock_objetivos_v1_';
const MOCK_DESPESAS_STORAGE_PREFIX = 'budgeit_mock_despesas_v1_';
const MOCK_ONBOARDING_STORAGE_PREFIX = 'budgeit_mock_onboarding_';
const USUARIO_ANONIMO_STORAGE_KEY = 'anonimo';

interface MockDespesasParcial {
  readonly resumosMensais?: readonly ResumoMensal[];
}

interface MockOnboardingParcial {
  readonly objetivos?: readonly ObjetivoApiDto[];
}

@Injectable({
  providedIn: 'root',
})
export class ObjetivosService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  private readonly objetivosUrl = `${environment.apiUrl}/api/objetivos`;
  private readonly resumosMensaisUrl = `${environment.apiUrl}/api/resumos-mensais`;

  carregarContextoInicial(): Observable<ContextoObjetivos> {
    if (environment.useMocks) {
      const objetivos = garantirObjetivoFinalUnico(this.obterOuInicializarObjetivosMock());
      const resumosMensais = this.obterResumosMensaisMock();
      return of({
        objetivos,
        resumosMensais,
      });
    }

    return forkJoin({
      objetivos: this.http
        .get<ObjetivoApiDto[]>(this.objetivosUrl)
        .pipe(
          map((lista) => garantirObjetivoFinalUnico(lista.map((item) => adaptarObjetivoDto(item))))
        ),
      resumosMensais: this.http.get<ResumoMensal[]>(this.resumosMensaisUrl),
    });
  }

  criarObjetivo(payload: CriarObjetivoRequest): Observable<ObjetivoRegistro> {
    const payloadNormalizado = this.normalizarPayloadCriacao(payload);

    if (environment.useMocks) {
      return this.executarMockCriar(payloadNormalizado);
    }

    return this.http
      .post<ObjetivoApiDto>(this.objetivosUrl, payloadNormalizado)
      .pipe(map((resposta) => adaptarObjetivoDto(resposta)));
  }

  adicionarValor(
    idObjetivo: string,
    payload: AdicionarValorObjetivoRequest
  ): Observable<ObjetivoRegistro> {
    const payloadNormalizado: AdicionarValorObjetivoRequest = {
      valor: arredondarMoeda(payload.valor),
    };

    if (environment.useMocks) {
      return this.executarMockAdicionarValor(idObjetivo, payloadNormalizado);
    }

    return this.http
      .patch<ObjetivoApiDto>(
        `${this.objetivosUrl}/${idObjetivo}/adicionar-valor`,
        payloadNormalizado
      )
      .pipe(map((resposta) => adaptarObjetivoDto(resposta)));
  }

  definirObjetivoFinal(idObjetivo: string): Observable<ObjetivoRegistro> {
    if (environment.useMocks) {
      return this.executarMockDefinirObjetivoFinal(idObjetivo);
    }

    return this.http
      .patch<ObjetivoApiDto>(`${this.objetivosUrl}/${idObjetivo}/objetivo-final`, {})
      .pipe(map((resposta) => adaptarObjetivoDto(resposta)));
  }

  removerObjetivo(idObjetivo: string): Observable<void> {
    if (environment.useMocks) {
      return this.executarMockRemover(idObjetivo);
    }

    return this.http.delete<void>(`${this.objetivosUrl}/${idObjetivo}`);
  }

  private normalizarPayloadCriacao(payload: CriarObjetivoRequest): CriarObjetivoRequest {
    return {
      categoriaObjetivo: normalizarCategoriaObjetivo(payload.categoriaObjetivo),
      valorObjetivo: arredondarMoeda(payload.valorObjetivo),
      dataLimite: payload.dataLimite.trim(),
      motivo: payload.motivo.trim(),
      objetivoFinal: Boolean(payload.objetivoFinal),
    };
  }

  private executarMockCriar(payload: CriarObjetivoRequest): Observable<ObjetivoRegistro> {
    const atuais = this.obterOuInicializarObjetivosMock();
    const deveSerFinal = atuais.length === 0 ? true : payload.objetivoFinal;

    const novoObjetivo: ObjetivoRegistro = {
      idObjetivo: this.gerarIdMock(),
      categoriaObjetivo: payload.categoriaObjetivo,
      valorObjetivo: payload.valorObjetivo,
      valorGuardado: 0,
      dataLimite: payload.dataLimite,
      motivo: payload.motivo,
      objetivoFinal: deveSerFinal,
    };

    const listaAtualizada = garantirObjetivoFinalUnico(
      [...atuais, novoObjetivo],
      deveSerFinal ? novoObjetivo.idObjetivo : null
    );

    this.salvarObjetivosMock(listaAtualizada);
    return of(novoObjetivo);
  }

  private executarMockAdicionarValor(
    idObjetivo: string,
    payload: AdicionarValorObjetivoRequest
  ): Observable<ObjetivoRegistro> {
    const objetivos = this.obterOuInicializarObjetivosMock();
    const alvo = objetivos.find((item) => item.idObjetivo === idObjetivo);

    if (!alvo) {
      return throwError(() => new Error('Objetivo não encontrado.'));
    }

    const resumos = this.obterResumosMensaisMock();
    const resumoPoupanca = calcularResumoPoupanca(resumos, objetivos);
    const erroValidacao = validarAporteObjetivo(payload.valor, resumoPoupanca);

    if (erroValidacao) {
      return throwError(() => new Error(erroValidacao));
    }

    const atualizado: ObjetivoRegistro = {
      ...alvo,
      valorGuardado: arredondarMoeda(alvo.valorGuardado + payload.valor),
    };

    const listaAtualizada = objetivos.map((item) =>
      item.idObjetivo === idObjetivo ? atualizado : item
    );
    this.salvarObjetivosMock(listaAtualizada);

    return of(atualizado);
  }

  private executarMockDefinirObjetivoFinal(idObjetivo: string): Observable<ObjetivoRegistro> {
    const objetivos = this.obterOuInicializarObjetivosMock();
    const alvo = objetivos.find((item) => item.idObjetivo === idObjetivo);

    if (!alvo) {
      return throwError(() => new Error('Objetivo não encontrado.'));
    }

    const listaAtualizada = garantirObjetivoFinalUnico(objetivos, idObjetivo);
    this.salvarObjetivosMock(listaAtualizada);

    const atualizado = listaAtualizada.find((item) => item.idObjetivo === idObjetivo) ?? {
      ...alvo,
      objetivoFinal: true,
    };
    return of(atualizado);
  }

  private executarMockRemover(idObjetivo: string): Observable<void> {
    const objetivos = this.obterOuInicializarObjetivosMock();
    const existe = objetivos.some((item) => item.idObjetivo === idObjetivo);

    if (!existe) {
      return throwError(() => new Error('Objetivo não encontrado.'));
    }

    const listaAtualizada = objetivos.filter((item) => item.idObjetivo !== idObjetivo);
    this.salvarObjetivosMock(listaAtualizada);
    return of(void 0);
  }

  private obterUsuarioIdMock(): string {
    return this.authService.usuarioAtual()?.id ?? USUARIO_ANONIMO_STORAGE_KEY;
  }

  private obterChaveStorageMock(): string {
    return `${MOCK_OBJETIVOS_STORAGE_PREFIX}${this.obterUsuarioIdMock()}`;
  }

  private obterOuInicializarObjetivosMock(): readonly ObjetivoRegistro[] {
    const chave = this.obterChaveStorageMock();
    const bruto = localStorage.getItem(chave);

    if (bruto) {
      try {
        const parsed = JSON.parse(bruto) as unknown;
        if (Array.isArray(parsed)) {
          return parsed.map((item) => adaptarObjetivoDto(item as ObjetivoApiDto));
        }
      } catch {
        localStorage.removeItem(chave);
      }
    }

    const iniciais = this.importarObjetivosOnboardingMock() ?? this.criarObjetivosMockIniciais();
    this.salvarObjetivosMock(iniciais);
    return iniciais;
  }

  private salvarObjetivosMock(objetivos: readonly ObjetivoRegistro[]): void {
    localStorage.setItem(this.obterChaveStorageMock(), JSON.stringify(objetivos));
  }

  private importarObjetivosOnboardingMock(): readonly ObjetivoRegistro[] | null {
    const bruto = localStorage.getItem(`${MOCK_ONBOARDING_STORAGE_PREFIX}${this.obterUsuarioIdMock()}`);
    if (!bruto) {
      return null;
    }

    try {
      const parsed = JSON.parse(bruto) as MockOnboardingParcial;
      if (!Array.isArray(parsed.objetivos) || parsed.objetivos.length === 0) {
        return null;
      }

      const adaptados = parsed.objetivos.map((item, indice) => {
        const base = adaptarObjetivoDto(item);
        return {
          ...base,
          idObjetivo: base.idObjetivo || `obj-onboarding-${indice + 1}`,
          motivo: base.motivo || 'Objetivo definido durante a configuração inicial da conta.',
        };
      });

      return garantirObjetivoFinalUnico(adaptados);
    } catch {
      return null;
    }
  }

  private criarObjetivosMockIniciais(): readonly ObjetivoRegistro[] {
    return [
      {
        idObjetivo: 'obj-mock-1',
        categoriaObjetivo: 'SEGURANCA_E_DIVIDAS',
        valorObjetivo: 10000,
        valorGuardado: 5200,
        dataLimite: calcularDataLimitePorMeses(19),
        motivo: 'Ter uma reserva de emergência para seis meses de despesas.',
        objetivoFinal: true,
      },
      {
        idObjetivo: 'obj-mock-2',
        categoriaObjetivo: 'EDUCACAO_E_CARREIRA',
        valorObjetivo: 3000,
        valorGuardado: 800,
        dataLimite: calcularDataLimitePorMeses(12),
        motivo: 'Pagar curso de especialização profissional à vista.',
        objetivoFinal: false,
      },
    ];
  }

  private obterResumosMensaisMock(): readonly ResumoMensal[] {
    const bruto = localStorage.getItem(`${MOCK_DESPESAS_STORAGE_PREFIX}${this.obterUsuarioIdMock()}`);
    if (bruto) {
      try {
        const parsed = JSON.parse(bruto) as MockDespesasParcial;
        if (Array.isArray(parsed.resumosMensais) && parsed.resumosMensais.length > 0) {
          return parsed.resumosMensais;
        }
      } catch {
        // Segue para o fallback padrão abaixo quando o snapshot externo estiver corrompido
      }
    }

    return this.criarResumosMensaisFallbackMock();
  }

  private criarResumosMensaisFallbackMock(): readonly ResumoMensal[] {
    const hoje = new Date();
    const criarMes = (deslocamento: number): string => {
      const data = new Date(hoje.getFullYear(), hoje.getMonth() - deslocamento, 1);
      const ano = data.getFullYear();
      const mes = String(data.getMonth() + 1).padStart(2, '0');
      return `${ano}-${mes}`;
    };

    return [
      {
        idResumo: 'resumo-obj-1',
        mesReferencia: criarMes(3),
        rendaTotal: 6500,
        totalDespesas: 3900,
        totalGastosFixos: 1900,
        valorPoupado: 2600,
        totalEssenciais: 2700,
        totalNaoEssenciais: 1200,
      },
      {
        idResumo: 'resumo-obj-2',
        mesReferencia: criarMes(2),
        rendaTotal: 6500,
        totalDespesas: 4200,
        totalGastosFixos: 1900,
        valorPoupado: 2300,
        totalEssenciais: 2900,
        totalNaoEssenciais: 1300,
      },
      {
        idResumo: 'resumo-obj-3',
        mesReferencia: criarMes(1),
        rendaTotal: 6500,
        totalDespesas: 4500,
        totalGastosFixos: 1900,
        valorPoupado: 2000,
        totalEssenciais: 3100,
        totalNaoEssenciais: 1400,
      },
      {
        idResumo: 'resumo-obj-4',
        mesReferencia: criarMes(0),
        rendaTotal: 6500,
        totalDespesas: 5000,
        totalGastosFixos: 1900,
        valorPoupado: 1500,
        totalEssenciais: 3400,
        totalNaoEssenciais: 1600,
      },
    ];
  }

  private gerarIdMock(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `obj-${crypto.randomUUID()}`;
    }
    return `obj-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  }
}
