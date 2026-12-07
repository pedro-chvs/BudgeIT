import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';
import { jwtInterceptor } from './jwt.interceptor';

describe('jwtInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let router: Router;
  let authServiceMock: {
    getToken: ReturnType<typeof vi.fn>;
    clearSession: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    authServiceMock = {
      getToken: vi.fn().mockReturnValue('jwt-token-valido'),
      clearSession: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([jwtInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceMock },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deve anexar o header Authorization Bearer em requisições para a API', async () => {
    const reqPromise = firstValueFrom(http.get(`${environment.apiUrl}/api/despesas`));

    const req = httpMock.expectOne(`${environment.apiUrl}/api/despesas`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-token-valido');
    req.flush([]);

    await reqPromise;
  });

  it('não deve anexar o header Authorization em rotas públicas /api/auth/* nem em URLs externas', async () => {
    const rotasPublicas = [
      `${environment.apiUrl}/api/auth/login`,
      `${environment.apiUrl}/api/auth/cadastro/etapa-1`,
      `${environment.apiUrl}/api/auth/cadastro/confirmar-email`,
      `${environment.apiUrl}/api/auth/cadastro/etapa-2`,
      `${environment.apiUrl}/api/auth/esqueci-senha`,
      `${environment.apiUrl}/api/auth/redefinir-senha`,
      'https://servicodados.ibge.gov.br/api/v1/localidades/estados/CE/municipios',
    ];

    for (const url of rotasPublicas) {
      const reqPromise = firstValueFrom(http.post(url, {}));
      const req = httpMock.expectOne(url);
      expect(req.request.headers.has('Authorization')).toBe(false);
      req.flush({});
      await reqPromise;
    }
  });

  it('deve limpar sessão e redirecionar para /login ao receber 401 em rota protegida', async () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const reqPromise = firstValueFrom(http.get(`${environment.apiUrl}/api/despesas`));
    const req = httpMock.expectOne(`${environment.apiUrl}/api/despesas`);
    req.flush({ mensagem: 'Sessão expirada' }, { status: 401, statusText: 'Unauthorized' });

    await expect(reqPromise).rejects.toBeInstanceOf(HttpErrorResponse);
    expect(authServiceMock.clearSession).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });

  it('não deve redirecionar nem limpar sessão ao receber 401 em rotas públicas /api/auth/*', async () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    for (const rota of [
      '/api/auth/login',
      '/api/auth/cadastro/confirmar-email',
      '/api/auth/cadastro/etapa-2',
      '/api/auth/esqueci-senha',
      '/api/auth/redefinir-senha',
    ]) {
      const reqPromise = firstValueFrom(http.post(`${environment.apiUrl}${rota}`, {}));
      const req = httpMock.expectOne(`${environment.apiUrl}${rota}`);
      req.flush({ mensagem: 'Não autorizado' }, { status: 401, statusText: 'Unauthorized' });

      await expect(reqPromise).rejects.toBeInstanceOf(HttpErrorResponse);
    }

    expect(authServiceMock.clearSession).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });
});
