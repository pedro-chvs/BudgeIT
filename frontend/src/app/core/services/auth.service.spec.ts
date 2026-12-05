import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginResponse } from '../models';
import { AuthService } from './auth.service';

const MOCK_RESPONSE: LoginResponse = {
  token: 'jwt-real-token',
  usuario: {
    id: '00000000-0000-0000-0000-000000000010',
    nome: 'Mariana',
    sobrenome: 'Silva',
    email: 'mariana@budgeit.com',
    emailVerificado: true,
    dataCadastro: '2026-01-01T00:00:00.000Z',
  },
};

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  const originalUseMocks = environment.useMocks;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    environment.useMocks = false;

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
    environment.useMocks = originalUseMocks;
  });

  it('deve persistir sessão no localStorage quando manterConectado for true', async () => {
    const loginPromise = firstValueFrom(
      service.login({ email: 'mariana@budgeit.com', senha: 'senha123' }, true)
    );

    const req = httpMock.expectOne(`${environment.apiUrl}/api/auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush(MOCK_RESPONSE);

    await loginPromise;

    expect(service.isLoggedIn()).toBe(true);
    expect(localStorage.getItem('budgeit_auth_token')).toBe('jwt-real-token');
    expect(sessionStorage.getItem('budgeit_auth_token')).toBeNull();
  });

  it('deve persistir sessão no sessionStorage quando manterConectado for false', async () => {
    const loginPromise = firstValueFrom(
      service.login({ email: 'mariana@budgeit.com', senha: 'senha123' }, false)
    );

    const req = httpMock.expectOne(`${environment.apiUrl}/api/auth/login`);
    req.flush(MOCK_RESPONSE);

    await loginPromise;

    expect(service.isLoggedIn()).toBe(true);
    expect(sessionStorage.getItem('budgeit_auth_token')).toBe('jwt-real-token');
    expect(localStorage.getItem('budgeit_auth_token')).toBeNull();
  });

  it('deve bloquear login com erro 403 quando e-mail não estiver confirmado (RF13)', async () => {
    const loginPromise = firstValueFrom(
      service.login({ email: 'pendente@budgeit.com', senha: 'senha123' }, true)
    );

    const req = httpMock.expectOne(`${environment.apiUrl}/api/auth/login`);
    req.flush({
      token: 'jwt-nao-verificado',
      usuario: {
        ...MOCK_RESPONSE.usuario,
        emailVerificado: false,
      },
    });

    await expect(loginPromise).rejects.toBeInstanceOf(HttpErrorResponse);
    expect(service.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('budgeit_auth_token')).toBeNull();
  });

  it('deve limpar localStorage e sessionStorage ao encerrar sessão', async () => {
    const loginPromise = firstValueFrom(
      service.login({ email: 'mariana@budgeit.com', senha: 'senha123' }, false)
    );

    const req = httpMock.expectOne(`${environment.apiUrl}/api/auth/login`);
    req.flush(MOCK_RESPONSE);
    await loginPromise;

    service.logout();

    expect(service.isLoggedIn()).toBe(false);
    expect(service.getToken()).toBeNull();
    expect(localStorage.getItem('budgeit_auth_token')).toBeNull();
    expect(sessionStorage.getItem('budgeit_auth_token')).toBeNull();
  });
});
