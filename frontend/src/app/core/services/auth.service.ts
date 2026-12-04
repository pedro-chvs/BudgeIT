import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginRequest, LoginResponse, Usuario } from '../models';

const TOKEN_STORAGE_KEY = 'budgeit_auth_token';
const USER_STORAGE_KEY = 'budgeit_auth_user';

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

  login(credentials: LoginRequest): Observable<LoginResponse> {
    if (environment.useMocks) {
      return of(this.createMockLoginResponse(credentials)).pipe(
        tap((response) => this.persistSession(response))
      );
    }

    return this.http
      .post<LoginResponse>(`${this.apiBaseUrl}/login`, credentials)
      .pipe(tap((response) => this.persistSession(response)));
  }

  logout(): void {
    this.clearSession();
  }

  clearSession(): void {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    this.tokenSignal.set(null);
    this.usuarioSignal.set(null);
  }

  getToken(): string | null {
    return this.tokenSignal();
  }

  isLoggedIn(): boolean {
    return this.isAuthenticated();
  }

  private persistSession(response: LoginResponse): void {
    localStorage.setItem(TOKEN_STORAGE_KEY, response.token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(response.usuario));
    this.tokenSignal.set(response.token);
    this.usuarioSignal.set(response.usuario);
  }

  private readStoredToken(): string | null {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  }

  private readStoredUser(): Usuario | null {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as Usuario;
    } catch {
      localStorage.removeItem(USER_STORAGE_KEY);
      return null;
    }
  }

  private createMockLoginResponse(credentials: LoginRequest): LoginResponse {
    return {
      token: 'mock-jwt-token-budgeit',
      usuario: {
        id: '00000000-0000-0000-0000-000000000001',
        nome: 'Usuário',
        sobrenome: 'BudgeIT',
        email: credentials.email,
        emailVerificado: true,
        dataCadastro: new Date().toISOString(),
      },
    };
  }
}
