import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, Observable, of, tap, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { normalizarTipoRenda, PerfilFinanceiro } from '../../../core/models';
import {
  AuthService,
  MOCK_DEMO_EMAIL,
  MOCK_DEMO_SENHA,
} from '../../../core/services/auth.service';
import {
  AlterarSenhaRequest,
  AtualizarPerfilFinanceiroRequest,
  ContextoConfiguracoes,
  MensagemConfiguracaoResponse,
  PreferenciasNotificacao,
} from '../models/configuracoes-feature.model';
import {
  arredondarMoeda,
  calcularTetoGlobalRecomendado,
  PREFERENCIAS_NOTIFICACAO_PADRAO,
} from '../utils/configuracoes-calculos.util';

/**
 * Contratos REST esperados no backend (alinhados ao PRJ4):
 * - GET    /api/perfil-financeiro            -> PerfilFinanceiro
 * - PUT    /api/perfil-financeiro            (body: PerfilFinanceiro / AtualizarPerfilFinanceiroRequest) -> PerfilFinanceiro
 * - PUT    /api/usuarios/me/senha            (body: AlterarSenhaRequest)        -> MensagemConfiguracaoResponse
 * - GET    /api/configuracoes/preferencias   -> PreferenciasNotificacao
 * - PUT    /api/configuracoes/preferencias   (body: PreferenciasNotificacao)    -> PreferenciasNotificacao
 * - DELETE /api/usuarios/me                  -> void (RF25)
 *
 * Enquanto environment.useMocks estiver ativo, o fallback mock permanece 100% isolado neste serviço
 * e sincroniza `budgeit_mock_perfil_financeiro` junto ao snapshot compartilhado de despesas.
 */

export const MOCK_PERFIL_FINANCEIRO_STORAGE_KEY = 'budgeit_mock_perfil_financeiro';
const MOCK_DESPESAS_STORAGE_PREFIX = 'budgeit_mock_despesas_v1_';
const MOCK_OBJETIVOS_STORAGE_PREFIX = 'budgeit_mock_objetivos_v1_';
const MOCK_ONBOARDING_STORAGE_PREFIX = 'budgeit_mock_onboarding_';
const MOCK_PREFERENCIAS_STORAGE_PREFIX = 'budgeit_mock_preferencias_config_';
const MOCK_CONTAS_STORAGE_KEY = 'budgeit_mock_contas';
const USUARIO_ANONIMO_STORAGE_KEY = 'anonimo';

const PERFIL_FINANCEIRO_PADRAO_MOCK: PerfilFinanceiro = {
  idPerfil: 'perfil-mock-1',
  tipoRenda: 'FIXA',
  rendaMensal: 6500,
  gastosFixosMensais: 1900,
  metaEconomiaMensal: 1300,
  tetoGastosGlobal: 5200,
};

interface MockDespesasSnapshotParcial {
  perfilFinanceiro?: PerfilFinanceiro;
  [chave: string]: unknown;
}

interface MockOnboardingParcial {
  readonly perfilFinanceiro?: {
    readonly tipoRenda?: string;
    readonly rendaMensal?: number;
    readonly gastosFixosMensais?: number;
  };
}

interface MockContaArmazenada {
  email?: string;
  senha?: string;
  [chave: string]: unknown;
}

@Injectable({
  providedIn: 'root',
})
export class ConfiguracoesService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  private readonly perfilFinanceiroUrl = `${environment.apiUrl}/api/perfil-financeiro`;
  private readonly alterarSenhaUrl = `${environment.apiUrl}/api/usuarios/me/senha`;
  private readonly preferenciasUrl = `${environment.apiUrl}/api/configuracoes/preferencias`;
  private readonly excluirContaUrl = `${environment.apiUrl}/api/usuarios/me`;

  carregarContextoInicial(): Observable<ContextoConfiguracoes> {
    if (environment.useMocks) {
      return of({
        perfilFinanceiro: this.obterOuInicializarPerfilFinanceiroMock(),
        preferencias: this.obterPreferenciasMock(),
      });
    }

    return forkJoin({
      perfilFinanceiro: this.http.get<PerfilFinanceiro | null>(this.perfilFinanceiroUrl).pipe(
        map((resposta) => this.normalizarPerfilFinanceiro(resposta)),
        catchError((erro: unknown) => {
          if (erro instanceof HttpErrorResponse && erro.status === 404) {
            return of(null);
          }
          return throwError(() => erro);
        })
      ),
      preferencias: this.http.get<PreferenciasNotificacao>(this.preferenciasUrl).pipe(
        map((resposta) => this.normalizarPreferenciasResposta(resposta)),
        catchError((erro: unknown) => {
          if (erro instanceof HttpErrorResponse && erro.status === 404) {
            return of({ ...PREFERENCIAS_NOTIFICACAO_PADRAO });
          }
          return throwError(() => erro);
        })
      ),
    });
  }

  atualizarPerfilFinanceiro(
    payload: AtualizarPerfilFinanceiroRequest
  ): Observable<PerfilFinanceiro> {
    const payloadNormalizado: AtualizarPerfilFinanceiroRequest = {
      tipoRenda: payload.tipoRenda,
      rendaMensal: arredondarMoeda(Math.max(0, payload.rendaMensal)),
      gastosFixosMensais: arredondarMoeda(Math.max(0, payload.gastosFixosMensais)),
      metaEconomiaMensal: arredondarMoeda(Math.max(0, payload.metaEconomiaMensal)),
      tetoGastosGlobal: arredondarMoeda(Math.max(0, payload.tetoGastosGlobal)),
    };

    if (environment.useMocks) {
      return this.executarMockAtualizarPerfilFinanceiro(payloadNormalizado);
    }

    return this.http
      .put<PerfilFinanceiro>(this.perfilFinanceiroUrl, payloadNormalizado)
      .pipe(map((resposta) => this.normalizarPerfilFinanceiro(resposta) ?? resposta));
  }

  alterarSenha(payload: AlterarSenhaRequest): Observable<MensagemConfiguracaoResponse> {
    const payloadNormalizado: AlterarSenhaRequest = {
      senhaAtual: payload.senhaAtual,
      novaSenha: payload.novaSenha,
      confirmacaoNovaSenha: payload.confirmacaoNovaSenha,
    };

    if (environment.useMocks) {
      return this.executarMockAlterarSenha(payloadNormalizado);
    }

    return this.http.put<MensagemConfiguracaoResponse>(this.alterarSenhaUrl, payloadNormalizado);
  }

  salvarPreferencias(preferencias: PreferenciasNotificacao): Observable<PreferenciasNotificacao> {
    const normalizadas: PreferenciasNotificacao = {
      alertaTeto80: Boolean(preferencias.alertaTeto80),
      alertaTeto90: Boolean(preferencias.alertaTeto90),
      alertaTeto100: Boolean(preferencias.alertaTeto100),
      notificacaoExcessoTeto: Boolean(preferencias.notificacaoExcessoTeto),
      alertaLimiteCategoria: Boolean(preferencias.alertaLimiteCategoria),
    };

    if (environment.useMocks) {
      this.persistirPreferenciasMock(normalizadas);
      return of({ ...normalizadas });
    }

    return this.http.put<PreferenciasNotificacao>(this.preferenciasUrl, normalizadas);
  }

  excluirConta(): Observable<void> {
    if (environment.useMocks) {
      this.executarMockExcluirConta();
      return of(void 0);
    }

    return this.http.delete<void>(this.excluirContaUrl).pipe(
      tap(() => this.authService.clearSession())
    );
  }

  private executarMockAtualizarPerfilFinanceiro(
    payload: AtualizarPerfilFinanceiroRequest
  ): Observable<PerfilFinanceiro> {
    const atual = this.obterOuInicializarPerfilFinanceiroMock();

    if (payload.metaEconomiaMensal > payload.rendaMensal) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 422,
            statusText: 'Unprocessable Entity',
            error: {
              mensagem: 'A meta de economia mensal não pode ser maior que a renda mensal.',
            },
          })
      );
    }

    const perfilAtualizado: PerfilFinanceiro = {
      ...atual,
      tipoRenda: payload.tipoRenda,
      rendaMensal: payload.rendaMensal,
      gastosFixosMensais: payload.gastosFixosMensais,
      metaEconomiaMensal: payload.metaEconomiaMensal,
      tetoGastosGlobal: payload.tetoGastosGlobal,
    };

    this.persistirPerfilFinanceiroSincronizadoMock(perfilAtualizado);
    return of({ ...perfilAtualizado });
  }

  private executarMockAlterarSenha(
    payload: AlterarSenhaRequest
  ): Observable<MensagemConfiguracaoResponse> {
    const usuarioAtual = this.authService.usuarioAtual();
    const emailAtual = (usuarioAtual?.emailUsuario ?? MOCK_DEMO_EMAIL).trim().toLowerCase();

    const contas = this.lerContasMock();
    const indiceConta = contas.findIndex(
      (conta) => typeof conta.email === 'string' && conta.email.trim().toLowerCase() === emailAtual
    );

    const senhaArmazenada =
      indiceConta >= 0 && typeof contas[indiceConta].senha === 'string'
        ? contas[indiceConta].senha
        : emailAtual === MOCK_DEMO_EMAIL
          ? MOCK_DEMO_SENHA
          : null;

    if (senhaArmazenada !== null && payload.senhaAtual !== senhaArmazenada) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            statusText: 'Bad Request',
            error: {
              mensagem: 'A senha atual informada está incorreta.',
            },
          })
      );
    }

    if (payload.novaSenha === payload.senhaAtual) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 422,
            statusText: 'Unprocessable Entity',
            error: {
              mensagem: 'A nova senha deve ser diferente da senha atual.',
            },
          })
      );
    }

    if (payload.novaSenha !== payload.confirmacaoNovaSenha) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 422,
            statusText: 'Unprocessable Entity',
            error: {
              mensagem: 'A confirmação da nova senha não coincide.',
            },
          })
      );
    }

    if (indiceConta >= 0) {
      contas[indiceConta] = {
        ...contas[indiceConta],
        senha: payload.novaSenha,
      };
      this.salvarContasMock(contas);
    } else if (usuarioAtual) {
      const novaEntrada: MockContaArmazenada = {
        id: usuarioAtual.idUsuario,
        email: emailAtual,
        senha: payload.novaSenha,
        emailVerificado: usuarioAtual.emailVerificado,
        cadastroCompleto: true,
        usuario: usuarioAtual,
      };
      this.salvarContasMock([...contas, novaEntrada]);
    }

    return of({
      mensagem: 'Senha alterada com sucesso.',
    });
  }

  private executarMockExcluirConta(): void {
    const usuarioAtual = this.authService.usuarioAtual();
    const usuarioId = usuarioAtual?.idUsuario ?? USUARIO_ANONIMO_STORAGE_KEY;
    const emailAtual = usuarioAtual?.emailUsuario?.trim().toLowerCase();

    localStorage.removeItem(MOCK_PERFIL_FINANCEIRO_STORAGE_KEY);
    localStorage.removeItem(`${MOCK_DESPESAS_STORAGE_PREFIX}${usuarioId}`);
    localStorage.removeItem(`${MOCK_OBJETIVOS_STORAGE_PREFIX}${usuarioId}`);
    localStorage.removeItem(`${MOCK_ONBOARDING_STORAGE_PREFIX}${usuarioId}`);
    localStorage.removeItem(`${MOCK_PREFERENCIAS_STORAGE_PREFIX}${usuarioId}`);

    if (emailAtual) {
      const contasRestantes = this.lerContasMock().filter(
        (conta) => typeof conta.email !== 'string' || conta.email.trim().toLowerCase() !== emailAtual
      );
      this.salvarContasMock(contasRestantes);
    }

    this.authService.clearSession();
  }

  private obterOuInicializarPerfilFinanceiroMock(): PerfilFinanceiro {
    const salvoDireto = this.lerPerfilArmazenado(localStorage.getItem(MOCK_PERFIL_FINANCEIRO_STORAGE_KEY));
    if (salvoDireto) {
      return salvoDireto;
    }

    const doSnapshotDespesas = this.lerPerfilDoSnapshotDespesas();
    if (doSnapshotDespesas) {
      this.persistirPerfilFinanceiroSincronizadoMock(doSnapshotDespesas);
      return doSnapshotDespesas;
    }

    const doOnboarding = this.lerPerfilDoOnboarding();
    if (doOnboarding) {
      this.persistirPerfilFinanceiroSincronizadoMock(doOnboarding);
      return doOnboarding;
    }

    const padrao = { ...PERFIL_FINANCEIRO_PADRAO_MOCK };
    this.persistirPerfilFinanceiroSincronizadoMock(padrao);
    return padrao;
  }

  private persistirPerfilFinanceiroSincronizadoMock(perfil: PerfilFinanceiro): void {
    localStorage.setItem(MOCK_PERFIL_FINANCEIRO_STORAGE_KEY, JSON.stringify(perfil));

    const chaveDespesas = this.obterChaveDespesasMock();
    const brutoDespesas = localStorage.getItem(chaveDespesas);
    if (!brutoDespesas) {
      return;
    }

    try {
      const snapshot = JSON.parse(brutoDespesas) as MockDespesasSnapshotParcial;
      if (snapshot && typeof snapshot === 'object') {
        snapshot.perfilFinanceiro = { ...perfil };
        localStorage.setItem(chaveDespesas, JSON.stringify(snapshot));
      }
    } catch {
      // Snapshot corrompido será regenerado pela feature de Despesas quando acessada.
    }
  }

  private lerPerfilDoSnapshotDespesas(): PerfilFinanceiro | null {
    const bruto = localStorage.getItem(this.obterChaveDespesasMock());
    if (!bruto) {
      return null;
    }

    try {
      const snapshot = JSON.parse(bruto) as MockDespesasSnapshotParcial;
      return this.normalizarPerfilFinanceiro(snapshot?.perfilFinanceiro);
    } catch {
      return null;
    }
  }

  private lerPerfilDoOnboarding(): PerfilFinanceiro | null {
    const usuarioId = this.obterUsuarioIdMock();
    const bruto = localStorage.getItem(`${MOCK_ONBOARDING_STORAGE_PREFIX}${usuarioId}`);
    if (!bruto) {
      return null;
    }

    try {
      const onboarding = JSON.parse(bruto) as MockOnboardingParcial;
      const dados = onboarding?.perfilFinanceiro;
      if (!dados) {
        return null;
      }

      const rendaMensal = arredondarMoeda(Math.max(0, Number(dados.rendaMensal ?? 0)));
      const gastosFixosMensais = arredondarMoeda(Math.max(0, Number(dados.gastosFixosMensais ?? 0)));
      const metaEconomiaMensal = arredondarMoeda(rendaMensal * 0.2);

      return {
        idPerfil: `perfil-${usuarioId}`,
        tipoRenda: normalizarTipoRenda(dados.tipoRenda) ?? 'FIXA',
        rendaMensal,
        gastosFixosMensais,
        metaEconomiaMensal,
        tetoGastosGlobal: calcularTetoGlobalRecomendado(rendaMensal, metaEconomiaMensal),
      };
    } catch {
      return null;
    }
  }

  private lerPerfilArmazenado(bruto: string | null): PerfilFinanceiro | null {
    if (!bruto) {
      return null;
    }

    try {
      return this.normalizarPerfilFinanceiro(JSON.parse(bruto));
    } catch {
      localStorage.removeItem(MOCK_PERFIL_FINANCEIRO_STORAGE_KEY);
      return null;
    }
  }

  private normalizarPerfilFinanceiro(origem: unknown): PerfilFinanceiro | null {
    if (!origem || typeof origem !== 'object') {
      return null;
    }

    const registro = origem as Partial<Record<keyof PerfilFinanceiro, unknown>>;
    const rendaMensal = Number(registro.rendaMensal);
    const gastosFixosMensais = Number(registro.gastosFixosMensais);
    const metaEconomiaMensal = Number(registro.metaEconomiaMensal);
    const tetoGastosGlobal = Number(registro.tetoGastosGlobal);

    if (
      !Number.isFinite(rendaMensal) ||
      !Number.isFinite(gastosFixosMensais) ||
      !Number.isFinite(metaEconomiaMensal) ||
      !Number.isFinite(tetoGastosGlobal)
    ) {
      return null;
    }

    return {
      idPerfil: String(registro.idPerfil ?? PERFIL_FINANCEIRO_PADRAO_MOCK.idPerfil),
      tipoRenda:
        normalizarTipoRenda(typeof registro.tipoRenda === 'string' ? registro.tipoRenda : null) ??
        'FIXA',
      rendaMensal: arredondarMoeda(Math.max(0, rendaMensal)),
      gastosFixosMensais: arredondarMoeda(Math.max(0, gastosFixosMensais)),
      metaEconomiaMensal: arredondarMoeda(Math.max(0, metaEconomiaMensal)),
      tetoGastosGlobal: arredondarMoeda(Math.max(0, tetoGastosGlobal)),
    };
  }

  private normalizarPreferenciasResposta(
    origem: Partial<PreferenciasNotificacao> | null | undefined
  ): PreferenciasNotificacao {
    return {
      alertaTeto80: origem?.alertaTeto80 ?? PREFERENCIAS_NOTIFICACAO_PADRAO.alertaTeto80,
      alertaTeto90: origem?.alertaTeto90 ?? PREFERENCIAS_NOTIFICACAO_PADRAO.alertaTeto90,
      alertaTeto100: origem?.alertaTeto100 ?? PREFERENCIAS_NOTIFICACAO_PADRAO.alertaTeto100,
      notificacaoExcessoTeto:
        origem?.notificacaoExcessoTeto ?? PREFERENCIAS_NOTIFICACAO_PADRAO.notificacaoExcessoTeto,
      alertaLimiteCategoria:
        origem?.alertaLimiteCategoria ?? PREFERENCIAS_NOTIFICACAO_PADRAO.alertaLimiteCategoria,
    };
  }

  private obterPreferenciasMock(): PreferenciasNotificacao {
    const chave = this.obterChavePreferenciasMock();
    const bruto = localStorage.getItem(chave);
    if (!bruto) {
      return { ...PREFERENCIAS_NOTIFICACAO_PADRAO };
    }

    try {
      const parsed = JSON.parse(bruto) as Partial<PreferenciasNotificacao>;
      return {
        alertaTeto80: parsed.alertaTeto80 ?? PREFERENCIAS_NOTIFICACAO_PADRAO.alertaTeto80,
        alertaTeto90: parsed.alertaTeto90 ?? PREFERENCIAS_NOTIFICACAO_PADRAO.alertaTeto90,
        alertaTeto100: parsed.alertaTeto100 ?? PREFERENCIAS_NOTIFICACAO_PADRAO.alertaTeto100,
        notificacaoExcessoTeto:
          parsed.notificacaoExcessoTeto ?? PREFERENCIAS_NOTIFICACAO_PADRAO.notificacaoExcessoTeto,
        alertaLimiteCategoria:
          parsed.alertaLimiteCategoria ?? PREFERENCIAS_NOTIFICACAO_PADRAO.alertaLimiteCategoria,
      };
    } catch {
      localStorage.removeItem(chave);
      return { ...PREFERENCIAS_NOTIFICACAO_PADRAO };
    }
  }

  private persistirPreferenciasMock(preferencias: PreferenciasNotificacao): void {
    localStorage.setItem(this.obterChavePreferenciasMock(), JSON.stringify(preferencias));
  }

  private lerContasMock(): MockContaArmazenada[] {
    const bruto = localStorage.getItem(MOCK_CONTAS_STORAGE_KEY);
    if (!bruto) {
      return [];
    }

    try {
      const parsed = JSON.parse(bruto) as unknown;
      return Array.isArray(parsed) ? (parsed as MockContaArmazenada[]) : [];
    } catch {
      return [];
    }
  }

  private salvarContasMock(contas: MockContaArmazenada[]): void {
    localStorage.setItem(MOCK_CONTAS_STORAGE_KEY, JSON.stringify(contas));
  }

  private obterUsuarioIdMock(): string {
    return this.authService.usuarioAtual()?.idUsuario ?? USUARIO_ANONIMO_STORAGE_KEY;
  }

  private obterChaveDespesasMock(): string {
    return `${MOCK_DESPESAS_STORAGE_PREFIX}${this.obterUsuarioIdMock()}`;
  }

  private obterChavePreferenciasMock(): string {
    return `${MOCK_PREFERENCIAS_STORAGE_PREFIX}${this.obterUsuarioIdMock()}`;
  }
}
