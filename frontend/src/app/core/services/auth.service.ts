import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, of, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginRequest, LoginResponse, Usuario } from '../models';

const TOKEN_STORAGE_KEY = 'budgeit_auth_token';
const USER_STORAGE_KEY = 'budgeit_auth_user';
const MOCK_EMAIL_CREDENCIAIS_INVALIDAS = 'erro@budgeit.com';
const MOCK_SENHA_CREDENCIAIS_INVALIDAS = 'erro123';
const MOCK_EMAIL_PENDENTE_CONFIRMACAO = 'pendente@budgeit.com';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = `${environment.apiUrl}/api/auth`;

  private readonly tokenSignal = signal<string | null>(this.readStoredToken());
  private readonly usuarioSignal = signal<Usuario | null>(this.readStoredUser());

  readonly usuarioAtual = this.usuarioSignal.asReadonly();
  readonly isAuthenticated = computed(() => Boolean(this.tokenSignal()));

  login(credentials: LoginRequest, manterConectado = true): Observable<LoginResponse> {
    const request$ = environment.useMocks
      ? this.executeMockLogin(credentials)
      : this.http.post<LoginResponse>(`${this.apiBaseUrl}/login`, credentials);

    return request$.pipe(
      switchMap((response) => this.validateAccountEligibility(response)),
      tap((response) => this.persistSession(response, manterConectado))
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

  private validateAccountEligibility(response: LoginResponse): Observable<LoginResponse> {
    const usuario = response.usuario;
    const cadastroCompleto = Boolean(usuario.nome?.trim() && usuario.sobrenome?.trim());

    if (!usuario.emailVerificado || !cadastroCompleto) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            statusText: 'Forbidden',
            error: {
              code: usuario.emailVerificado ? 'CADASTRO_INCOMPLETO' : 'EMAIL_NAO_CONFIRMADO',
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
      return JSON.parse(raw) as Usuario;
    } catch {
      localStorage.removeItem(USER_STORAGE_KEY);
      sessionStorage.removeItem(USER_STORAGE_KEY);
      return null;
    }
  }

  private executeMockLogin(credentials: LoginRequest): Observable<LoginResponse> {
    const emailNormalizado = credentials.email.trim().toLowerCase();

    if (
      emailNormalizado === MOCK_EMAIL_CREDENCIAIS_INVALIDAS ||
      credentials.senha === MOCK_SENHA_CREDENCIAIS_INVALIDAS
    ) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            statusText: 'Unauthorized',
          })
      );
    }

    if (emailNormalizado === MOCK_EMAIL_PENDENTE_CONFIRMACAO) {
      return of({
        token: 'mock-jwt-token-unverified',
        usuario: {
          id: '00000000-0000-0000-0000-000000000002',
          nome: 'Usuário',
          sobrenome: 'Pendente',
          email: emailNormalizado,
          emailVerificado: false,
          dataCadastro: new Date().toISOString(),
        },
      });
    }

    return of({
      token: 'mock-jwt-token-budgeit',
      usuario: {
        id: '00000000-0000-0000-0000-000000000001',
        nome: 'Usuário',
        sobrenome: 'BudgeIT',
        email: emailNormalizado,
        emailVerificado: true,
        dataCadastro: new Date().toISOString(),
      },
    });
  }
}
