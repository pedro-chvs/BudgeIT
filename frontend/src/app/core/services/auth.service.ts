import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { map, Observable, of, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthMensagemResponse,
  CadastroEtapa1Request,
  CadastroEtapa1Response,
  CadastroEtapa2Request,
  CadastroEtapa2Response,
  ConfirmarEmailRequest,
  ConfirmarEmailResponse,
  LoginRequest,
  LoginResponse,
  normalizarEstadoCivil,
  normalizarGenero,
  normalizarUf,
  RedefinirSenhaRequest,
  ReenviarCodigoRequest,
  ReenviarCodigoResponse,
  SolicitarRedefinicaoSenhaRequest,
  Usuario,
} from '../models';

export type { AuthMensagemResponse, RedefinirSenhaRequest, SolicitarRedefinicaoSenhaRequest };

const TOKEN_STORAGE_KEY = 'budgeit_auth_token';
const USER_STORAGE_KEY = 'budgeit_auth_user';
const MOCK_CONTAS_STORAGE_KEY = 'budgeit_mock_contas';
const MOCK_REDEFINICAO_STORAGE_KEY = 'budgeit_mock_redefinicao_senha';

export const TAMANHO_CODIGO_ATIVACAO = 6;
export const MAX_TENTATIVAS_CODIGO = 5;
export const VALIDADE_CODIGO_HORAS = 24;
export const VALIDADE_LINK_REDEFINICAO_HORAS = 1;
export const MOCK_DEMO_EMAIL = 'demo@budgeit.com';
export const MOCK_DEMO_SENHA = 'demo123';

const VALIDADE_CODIGO_MS = VALIDADE_CODIGO_HORAS * 60 * 60 * 1000;
const VALIDADE_LINK_REDEFINICAO_MS = VALIDADE_LINK_REDEFINICAO_HORAS * 60 * 60 * 1000;
const MOCK_EMAIL_JA_CADASTRADO = 'existente@budgeit.com';
const MOCK_CODIGO_ATIVACAO_INICIAL = '123456';
const MOCK_CODIGO_ATIVACAO_REENVIADO = '654321';
const MOCK_TOKENS_EXPIRADOS = new Set(['expirado', 'invalido']);

interface MockSolicitacaoRedefinicao {
  email: string;
  expiraEm: number;
}

interface UsuarioArmazenadoLegado {
  idUsuario?: string;
  id?: string;
  nomeUsuario?: string;
  nome?: string;
  sobrenomeUsuario?: string;
  sobrenome?: string;
  emailUsuario?: string;
  email?: string;
  emailVerificado?: boolean;
  dataCriacao?: string;
  dataCadastro?: string;
  dataNascimento?: string | null;
  genero?: string | null;
  estadoCivil?: string | null;
  celular?: string | null;
  uf?: string | null;
  cidade?: string | null;
  onboardingConcluido?: boolean;
}

interface MockContaCadastro {
  id: string;
  email: string;
  senha: string;
  emailVerificado: boolean;
  cadastroCompleto: boolean;
  codigoAtual: string;
  expiraEm: number;
  tentativasErradas: number;
  codigoInvalidado: boolean;
  tokenCadastro: string | null;
  usuario: Usuario;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = `${environment.apiUrl}/api/auth`;

  private readonly tokenSignal = signal<string | null>(this.readStoredToken());
  private readonly usuarioSignal = signal<Usuario | null>(this.readStoredUser());
  private readonly mockContas = this.carregarMockContas();

  readonly usuarioAtual = this.usuarioSignal.asReadonly();
  readonly isAuthenticated = computed(
    () => Boolean(this.tokenSignal()) && this.isContaElegivel(this.usuarioSignal())
  );

  login(credentials: LoginRequest, manterConectado = true): Observable<LoginResponse> {
    const normalizedCredentials: LoginRequest = {
      email: credentials.email.trim().toLowerCase(),
      senha: credentials.senha,
    };

    const request$ = environment.useMocks
      ? this.executeMockLogin(normalizedCredentials)
      : this.http.post<LoginResponse>(`${this.apiBaseUrl}/login`, normalizedCredentials);

    return request$.pipe(
      map((response) => this.normalizarLoginResponse(response)),
      switchMap((response) => this.validateAccountEligibility(response)),
      tap((response) => this.persistSession(response, manterConectado))
    );
  }

  cadastrarEtapa1(payload: CadastroEtapa1Request): Observable<CadastroEtapa1Response> {
    const normalizedPayload: CadastroEtapa1Request = {
      email: payload.email.trim().toLowerCase(),
      senha: payload.senha,
    };

    if (environment.useMocks) {
      return this.executeMockCadastroEtapa1(normalizedPayload);
    }

    return this.http.post<CadastroEtapa1Response>(
      `${this.apiBaseUrl}/cadastro/etapa-1`,
      normalizedPayload
    );
  }

  confirmarEmail(payload: ConfirmarEmailRequest): Observable<ConfirmarEmailResponse> {
    const normalizedPayload: ConfirmarEmailRequest = {
      email: payload.email.trim().toLowerCase(),
      codigo: payload.codigo.trim(),
    };

    if (environment.useMocks) {
      return this.executeMockConfirmarEmail(normalizedPayload);
    }

    return this.http.post<ConfirmarEmailResponse>(
      `${this.apiBaseUrl}/cadastro/confirmar-email`,
      normalizedPayload
    );
  }

  reenviarCodigoAtivacao(payload: ReenviarCodigoRequest): Observable<ReenviarCodigoResponse> {
    const normalizedPayload: ReenviarCodigoRequest = {
      email: payload.email.trim().toLowerCase(),
    };

    if (environment.useMocks) {
      return this.executeMockReenviarCodigo(normalizedPayload);
    }

    return this.http.post<ReenviarCodigoResponse>(
      `${this.apiBaseUrl}/cadastro/reenviar-codigo`,
      normalizedPayload
    );
  }

  concluirCadastroEtapa2(payload: CadastroEtapa2Request): Observable<CadastroEtapa2Response> {
    const normalizedPayload: CadastroEtapa2Request = {
      ...payload,
      email: payload.email.trim().toLowerCase(),
      nome: payload.nome.trim(),
      sobrenome: payload.sobrenome.trim(),
    };

    const request$ = environment.useMocks
      ? this.executeMockCadastroEtapa2(normalizedPayload)
      : this.http.post<CadastroEtapa2Response>(
          `${this.apiBaseUrl}/cadastro/etapa-2`,
          normalizedPayload
        );

    return request$.pipe(
      map((response) => ({
        ...response,
        usuario: this.normalizarUsuarioArmazenado(response?.usuario) ?? response?.usuario,
      })),
      tap((response) => {
        if (response.token && this.isContaElegivel(response.usuario)) {
          this.persistSession({ token: response.token, usuario: response.usuario }, true);
        }
      })
    );
  }

  solicitarRedefinicaoSenha(
    payload: SolicitarRedefinicaoSenhaRequest
  ): Observable<AuthMensagemResponse> {
    const normalizedPayload: SolicitarRedefinicaoSenhaRequest = {
      email: payload.email.trim().toLowerCase(),
    };

    if (environment.useMocks) {
      return this.executeMockSolicitarRedefinicao(normalizedPayload);
    }

    return this.http.post<AuthMensagemResponse>(
      `${this.apiBaseUrl}/esqueci-senha`,
      normalizedPayload
    );
  }

  redefinirSenha(payload: RedefinirSenhaRequest): Observable<AuthMensagemResponse> {
    const normalizedPayload: RedefinirSenhaRequest = {
      token: payload.token.trim(),
      novaSenha: payload.novaSenha,
      confirmacaoSenha: payload.confirmacaoSenha,
    };

    if (environment.useMocks) {
      return this.executeMockRedefinirSenha(normalizedPayload);
    }

    return this.http.post<AuthMensagemResponse>(
      `${this.apiBaseUrl}/redefinir-senha`,
      normalizedPayload
    );
  }

  logout(): void {
    this.clearSession();
  }

  clearSession(): void {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(USER_STORAGE_KEY);
    this.tokenSignal.set(null);
    this.usuarioSignal.set(null);
  }

  getToken(): string | null {
    return this.tokenSignal();
  }

  isLoggedIn(): boolean {
    return this.isAuthenticated();
  }

  atualizarUsuarioAtual(usuarioAtualizado: Usuario): void {
    const atual = this.usuarioSignal();
    const onboardingConcluido =
      usuarioAtualizado.onboardingConcluido ?? atual?.onboardingConcluido;
    const usuarioMesclado: Usuario = {
      idUsuario: atual?.idUsuario ?? usuarioAtualizado.idUsuario,
      nomeUsuario: usuarioAtualizado.nomeUsuario.trim(),
      sobrenomeUsuario: usuarioAtualizado.sobrenomeUsuario.trim(),
      emailUsuario: atual?.emailUsuario ?? usuarioAtualizado.emailUsuario,
      emailVerificado: atual?.emailVerificado ?? usuarioAtualizado.emailVerificado,
      dataCriacao: atual?.dataCriacao ?? usuarioAtualizado.dataCriacao,
      dataNascimento: usuarioAtualizado.dataNascimento?.trim() || null,
      genero: normalizarGenero(usuarioAtualizado.genero),
      estadoCivil: normalizarEstadoCivil(usuarioAtualizado.estadoCivil),
      celular: usuarioAtualizado.celular?.trim() || null,
      uf: normalizarUf(usuarioAtualizado.uf),
      cidade: usuarioAtualizado.cidade?.trim() || null,
      ...(typeof onboardingConcluido === 'boolean' ? { onboardingConcluido } : {}),
    };

    const usarSessionStorage =
      !localStorage.getItem(TOKEN_STORAGE_KEY) &&
      !localStorage.getItem(USER_STORAGE_KEY) &&
      Boolean(sessionStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(USER_STORAGE_KEY));

    const targetStorage = usarSessionStorage ? sessionStorage : localStorage;
    targetStorage.setItem(USER_STORAGE_KEY, JSON.stringify(usuarioMesclado));

    const emailChave = usuarioMesclado.emailUsuario.trim().toLowerCase();
    const contaMock = this.mockContas.get(emailChave);
    if (contaMock) {
      contaMock.usuario = usuarioMesclado;
      this.salvarMockContas();
    }

    this.usuarioSignal.set(usuarioMesclado);
  }

  private isContaElegivel(usuario: Usuario | null): boolean {
    if (!usuario || !usuario.emailVerificado) {
      return false;
    }

    return Boolean(
      usuario.idUsuario?.trim() &&
        usuario.emailUsuario?.trim() &&
        usuario.nomeUsuario?.trim() &&
        usuario.sobrenomeUsuario?.trim() &&
        usuario.dataNascimento?.trim() &&
        usuario.genero
    );
  }

  private normalizarLoginResponse(response: LoginResponse): LoginResponse {
    const usuarioNormalizado = this.normalizarUsuarioArmazenado(response?.usuario);
    return {
      token: typeof response?.token === 'string' ? response.token : '',
      usuario: usuarioNormalizado ?? response?.usuario,
    };
  }

  private validateAccountEligibility(response: LoginResponse): Observable<LoginResponse> {
    const usuario = response?.usuario ?? null;

    if (!this.isContaElegivel(usuario)) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            statusText: 'Forbidden',
            error: {
              code: usuario?.emailVerificado ? 'CADASTRO_INCOMPLETO' : 'EMAIL_NAO_CONFIRMADO',
            },
          })
      );
    }

    return of(response);
  }

  private persistSession(response: LoginResponse, manterConectado: boolean): void {
    const targetStorage = manterConectado ? localStorage : sessionStorage;
    const secondaryStorage = manterConectado ? sessionStorage : localStorage;

    secondaryStorage.removeItem(TOKEN_STORAGE_KEY);
    secondaryStorage.removeItem(USER_STORAGE_KEY);

    targetStorage.setItem(TOKEN_STORAGE_KEY, response.token);
    targetStorage.setItem(USER_STORAGE_KEY, JSON.stringify(response.usuario));

    this.tokenSignal.set(response.token);
    this.usuarioSignal.set(response.usuario);
  }

  private readStoredToken(): string | null {
    return localStorage.getItem(TOKEN_STORAGE_KEY) ?? sessionStorage.getItem(TOKEN_STORAGE_KEY);
  }

  private readStoredUser(): Usuario | null {
    const raw = localStorage.getItem(USER_STORAGE_KEY) ?? sessionStorage.getItem(USER_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw) as unknown;
      const normalizado = this.normalizarUsuarioArmazenado(parsed);
      if (!normalizado) {
        localStorage.removeItem(USER_STORAGE_KEY);
        sessionStorage.removeItem(USER_STORAGE_KEY);
      }
      return normalizado;
    } catch {
      localStorage.removeItem(USER_STORAGE_KEY);
      sessionStorage.removeItem(USER_STORAGE_KEY);
      return null;
    }
  }

  private normalizarUsuarioArmazenado(origem: unknown): Usuario | null {
    if (!origem || typeof origem !== 'object') {
      return null;
    }

    const registro = origem as UsuarioArmazenadoLegado;
    const idUsuario = String(registro.idUsuario ?? registro.id ?? '').trim();
    const emailUsuario = String(registro.emailUsuario ?? registro.email ?? '').trim();
    if (!idUsuario || !emailUsuario) {
      return null;
    }

    return {
      idUsuario,
      nomeUsuario: String(registro.nomeUsuario ?? registro.nome ?? ''),
      sobrenomeUsuario: String(registro.sobrenomeUsuario ?? registro.sobrenome ?? ''),
      emailUsuario,
      emailVerificado: Boolean(registro.emailVerificado),
      dataCriacao: String(registro.dataCriacao ?? registro.dataCadastro ?? new Date().toISOString()),
      dataNascimento: registro.dataNascimento ?? null,
      genero: normalizarGenero(registro.genero),
      estadoCivil: normalizarEstadoCivil(registro.estadoCivil),
      celular: registro.celular ?? null,
      uf: normalizarUf(registro.uf),
      cidade: registro.cidade ?? null,
      ...(typeof registro.onboardingConcluido === 'boolean'
        ? { onboardingConcluido: registro.onboardingConcluido }
        : {}),
    };
  }

  private executeMockLogin(credentials: LoginRequest): Observable<LoginResponse> {
    const emailNormalizado = credentials.email.trim().toLowerCase();
    const conta = this.mockContas.get(emailNormalizado);

    if (!conta || conta.senha !== credentials.senha) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            statusText: 'Unauthorized',
            error: {
              mensagem: 'E-mail ou senha incorretos',
            },
          })
      );
    }

    return of({
      token: 'mock-jwt-token-budgeit',
      usuario: conta.usuario,
    });
  }

  private executeMockSolicitarRedefinicao(
    payload: SolicitarRedefinicaoSenhaRequest
  ): Observable<AuthMensagemResponse> {
    const solicitacao: MockSolicitacaoRedefinicao = {
      email: payload.email,
      expiraEm: Date.now() + VALIDADE_LINK_REDEFINICAO_MS,
    };
    localStorage.setItem(MOCK_REDEFINICAO_STORAGE_KEY, JSON.stringify(solicitacao));

    return of({
      mensagem: 'Se o e-mail existir, enviamos o link para redefinir sua senha.',
    });
  }

  private executeMockRedefinirSenha(
    payload: RedefinirSenhaRequest
  ): Observable<AuthMensagemResponse> {
    const tokenNormalizado = payload.token.trim().toLowerCase();

    if (!tokenNormalizado || MOCK_TOKENS_EXPIRADOS.has(tokenNormalizado)) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 410,
            statusText: 'Gone',
            error: {
              code: 'LINK_EXPIRADO',
              mensagem: 'Link inválido ou expirado.',
            },
          })
      );
    }

    const raw = localStorage.getItem(MOCK_REDEFINICAO_STORAGE_KEY);
    if (raw) {
      try {
        const solicitacao = JSON.parse(raw) as MockSolicitacaoRedefinicao;
        if (Date.now() > solicitacao.expiraEm) {
          localStorage.removeItem(MOCK_REDEFINICAO_STORAGE_KEY);
          return throwError(
            () =>
              new HttpErrorResponse({
                status: 410,
                statusText: 'Gone',
                error: {
                  code: 'LINK_EXPIRADO',
                  mensagem: 'Este link expirou (validade de 1 hora).',
                },
              })
          );
        }

        const conta = this.mockContas.get(solicitacao.email);
        if (conta) {
          conta.senha = payload.novaSenha;
          this.salvarMockContas();
        }
      } catch {
        localStorage.removeItem(MOCK_REDEFINICAO_STORAGE_KEY);
      }

      localStorage.removeItem(MOCK_REDEFINICAO_STORAGE_KEY);
    }

    return of({
      mensagem: 'Sua senha foi redefinida com sucesso.',
    });
  }

  private executeMockCadastroEtapa1(
    payload: CadastroEtapa1Request
  ): Observable<CadastroEtapa1Response> {
    const contaExistente = this.mockContas.get(payload.email);

    if (payload.email === MOCK_EMAIL_JA_CADASTRADO || contaExistente?.cadastroCompleto) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            statusText: 'Conflict',
            error: {
              code: 'EMAIL_JA_CADASTRADO',
              mensagem: 'Já existe uma conta cadastrada com este e-mail.',
            },
          })
      );
    }

    const id = contaExistente?.id ?? `00000000-0000-0000-0000-${String(Date.now()).slice(-12)}`;
    const conta: MockContaCadastro = {
      id,
      email: payload.email,
      senha: payload.senha,
      emailVerificado: false,
      cadastroCompleto: false,
      codigoAtual: MOCK_CODIGO_ATIVACAO_INICIAL,
      expiraEm: Date.now() + VALIDADE_CODIGO_MS,
      tentativasErradas: 0,
      codigoInvalidado: false,
      tokenCadastro: null,
      usuario: {
        idUsuario: id,
        nomeUsuario: '',
        sobrenomeUsuario: '',
        emailUsuario: payload.email,
        emailVerificado: false,
        dataCriacao: new Date().toISOString(),
        dataNascimento: null,
        genero: null,
        onboardingConcluido: false,
      },
    };

    this.mockContas.set(payload.email, conta);
    this.salvarMockContas();

    return of({
      email: payload.email,
      mensagem: 'Código de ativação enviado para o seu e-mail.',
    });
  }

  private executeMockConfirmarEmail(
    payload: ConfirmarEmailRequest
  ): Observable<ConfirmarEmailResponse> {
    const conta = this.obterOuRecriarMockContaPendente(payload.email);

    if (conta.codigoInvalidado || conta.tentativasErradas >= MAX_TENTATIVAS_CODIGO) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            statusText: 'Bad Request',
            error: {
              code: 'CODIGO_INVALIDADO',
              mensagem:
                'Código invalidado após 5 tentativas incorretas. Clique para reenviar um novo código.',
            },
          })
      );
    }

    if (Date.now() > conta.expiraEm) {
      conta.codigoInvalidado = true;
      this.salvarMockContas();
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 410,
            statusText: 'Gone',
            error: {
              code: 'CODIGO_EXPIRADO',
              mensagem:
                'O código de ativação expirou (validade de 24 horas). Solicite um novo código.',
            },
          })
      );
    }

    if (payload.codigo !== conta.codigoAtual) {
      conta.tentativasErradas += 1;
      const tentativasRestantes = MAX_TENTATIVAS_CODIGO - conta.tentativasErradas;

      if (tentativasRestantes <= 0) {
        conta.codigoInvalidado = true;
        this.salvarMockContas();
        return throwError(
          () =>
            new HttpErrorResponse({
              status: 400,
              statusText: 'Bad Request',
              error: {
                code: 'CODIGO_INVALIDADO',
                mensagem:
                  'Código invalidado após 5 tentativas incorretas. Clique para reenviar um novo código.',
              },
            })
        );
      }

      this.salvarMockContas();
      const plural = tentativasRestantes === 1 ? 'tentativa restante' : 'tentativas restantes';
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            statusText: 'Bad Request',
            error: {
              code: 'CODIGO_INVALIDO',
              tentativasRestantes,
              mensagem: `Código de ativação inválido. Você possui ${tentativasRestantes} ${plural}.`,
            },
          })
      );
    }

    conta.emailVerificado = true;
    conta.codigoInvalidado = true;
    conta.usuario.emailVerificado = true;
    conta.tokenCadastro = `mock-cadastro-token-${conta.id}`;
    this.salvarMockContas();

    return of({
      email: conta.email,
      emailVerificado: true,
      tokenCadastro: conta.tokenCadastro,
      mensagem: 'E-mail confirmado com sucesso.',
    });
  }

  private executeMockReenviarCodigo(
    payload: ReenviarCodigoRequest
  ): Observable<ReenviarCodigoResponse> {
    const conta = this.obterOuRecriarMockContaPendente(payload.email);

    conta.codigoAtual =
      conta.codigoAtual === MOCK_CODIGO_ATIVACAO_INICIAL
        ? MOCK_CODIGO_ATIVACAO_REENVIADO
        : MOCK_CODIGO_ATIVACAO_INICIAL;
    conta.tentativasErradas = 0;
    conta.codigoInvalidado = false;
    conta.expiraEm = Date.now() + VALIDADE_CODIGO_MS;
    this.salvarMockContas();

    return of({
      mensagem:
        'Novo código de ativação enviado para o seu e-mail. O código anterior foi invalidado.',
    });
  }

  private executeMockCadastroEtapa2(
    payload: CadastroEtapa2Request
  ): Observable<CadastroEtapa2Response> {
    const conta = this.obterOuRecriarMockContaPendente(payload.email, true);

    if (!conta.emailVerificado) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            statusText: 'Forbidden',
            error: {
              code: 'EMAIL_NAO_CONFIRMADO',
              mensagem: 'Confirme seu e-mail antes de concluir os dados pessoais.',
            },
          })
      );
    }

    conta.cadastroCompleto = true;
    conta.usuario = {
      ...conta.usuario,
      nomeUsuario: payload.nome,
      sobrenomeUsuario: payload.sobrenome,
      dataNascimento: payload.dataNascimento,
      genero: payload.genero,
      emailVerificado: true,
    };
    this.salvarMockContas();

    return of({
      token: 'mock-jwt-token-budgeit',
      usuario: conta.usuario,
      mensagem: 'Conta criada com sucesso.',
    });
  }

  private carregarMockContas(): Map<string, MockContaCadastro> {
    const contas = new Map<string, MockContaCadastro>([[MOCK_DEMO_EMAIL, this.criarContaDemo()]]);
    const raw = localStorage.getItem(MOCK_CONTAS_STORAGE_KEY);
    if (!raw) {
      return contas;
    }

    try {
      const salvas = JSON.parse(raw) as MockContaCadastro[];
      if (Array.isArray(salvas)) {
        for (const conta of salvas) {
          const usuarioNormalizado = this.normalizarUsuarioArmazenado(conta?.usuario);
          if (conta?.email && usuarioNormalizado) {
            contas.set(conta.email.toLowerCase(), {
              ...conta,
              usuario: usuarioNormalizado,
            });
          }
        }
      }
    } catch {
      localStorage.removeItem(MOCK_CONTAS_STORAGE_KEY);
    }

    return contas;
  }

  private salvarMockContas(): void {
    localStorage.setItem(MOCK_CONTAS_STORAGE_KEY, JSON.stringify(Array.from(this.mockContas.values())));
  }

  private criarContaDemo(): MockContaCadastro {
    const id = '00000000-0000-0000-0000-000000000001';
    return {
      id,
      email: MOCK_DEMO_EMAIL,
      senha: MOCK_DEMO_SENHA,
      emailVerificado: true,
      cadastroCompleto: true,
      codigoAtual: MOCK_CODIGO_ATIVACAO_INICIAL,
      expiraEm: Date.now() + VALIDADE_CODIGO_MS,
      tentativasErradas: 0,
      codigoInvalidado: true,
      tokenCadastro: null,
      usuario: {
        idUsuario: id,
        nomeUsuario: 'Usuário',
        sobrenomeUsuario: 'Demo',
        emailUsuario: MOCK_DEMO_EMAIL,
        emailVerificado: true,
        dataNascimento: '1998-05-14',
        genero: 'PREFIRO_NAO_INFORMAR',
        dataCriacao: '2026-01-01T00:00:00.000Z',
        onboardingConcluido: true,
      },
    };
  }

  private obterOuRecriarMockContaPendente(
    email: string,
    emailVerificado = false
  ): MockContaCadastro {
    const existente = this.mockContas.get(email);
    if (existente) {
      return existente;
    }

    const id = `00000000-0000-0000-0000-${String(Date.now()).slice(-12)}`;
    const conta: MockContaCadastro = {
      id,
      email,
      senha: '',
      emailVerificado,
      cadastroCompleto: false,
      codigoAtual: MOCK_CODIGO_ATIVACAO_INICIAL,
      expiraEm: Date.now() + VALIDADE_CODIGO_MS,
      tentativasErradas: 0,
      codigoInvalidado: false,
      tokenCadastro: emailVerificado ? `mock-cadastro-token-${id}` : null,
      usuario: {
        idUsuario: id,
        nomeUsuario: '',
        sobrenomeUsuario: '',
        emailUsuario: email,
        emailVerificado,
        dataCriacao: new Date().toISOString(),
        dataNascimento: null,
        genero: null,
        onboardingConcluido: false,
      },
    };

    this.mockContas.set(email, conta);
    this.salvarMockContas();
    return conta;
  }
}