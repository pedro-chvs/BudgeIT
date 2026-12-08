import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { LoginResponse } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import {
  Login,
  MENSAGEM_CADASTRO_CONCLUIDO,
  MENSAGEM_ERRO_CONEXAO,
  MENSAGEM_ERRO_CONTA_PENDENTE,
  MENSAGEM_ERRO_CREDENCIAIS,
} from './login';

const MOCK_LOGIN_RESPONSE: LoginResponse = {
  token: 'jwt-token-teste',
  usuario: {
    idUsuario: '00000000-0000-0000-0000-000000000001',
    nomeUsuario: 'Mariana',
    sobrenomeUsuario: 'Holanda',
    emailUsuario: 'mariana@budgeit.com',
    emailVerificado: true,
    dataNascimento: '1999-04-12',
    genero: 'FEMININO',
    dataCriacao: '2026-01-01T00:00:00.000Z',
  },
};

describe('Login', () => {
  let authServiceMock: { login: ReturnType<typeof vi.fn> };

  function configurarModulo(queryParams: Record<string, string> = {}) {
    authServiceMock = {
      login: vi.fn().mockReturnValue(of(MOCK_LOGIN_RESPONSE)),
    };

    return TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap(queryParams),
            },
          },
        },
      ],
    }).compileComponents();
  }

  function preencherESubmeter(
    element: HTMLElement,
    email: string,
    senha: string,
    manterConectado = false
  ): void {
    const emailInput = element.querySelector('#login-email') as HTMLInputElement;
    const senhaInput = element.querySelector('#login-senha') as HTMLInputElement;
    const checkbox = element.querySelector('#login-manter-conectado') as HTMLInputElement;
    const form = element.querySelector('form') as HTMLFormElement;

    emailInput.value = email;
    emailInput.dispatchEvent(new Event('input'));

    senhaInput.value = senha;
    senhaInput.dispatchEvent(new Event('input'));

    checkbox.checked = manterConectado;
    checkbox.dispatchEvent(new Event('change'));

    form.dispatchEvent(new Event('submit'));
  }

  it('deve renderizar a interface de login conforme o PRJ3', async () => {
    await configurarModulo();
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('h1')?.textContent).toContain('Fazer login');
    expect(element.textContent).toContain('BudgeIT - O controle do seu dinheiro começa aqui!');
    expect(element.querySelector('#login-email')).toBeTruthy();
    expect(element.querySelector('#login-senha')).toBeTruthy();
    expect(element.querySelector('#login-manter-conectado')).toBeTruthy();
    expect(element.querySelector('a[href="/cadastro"]')).toBeTruthy();
    expect(element.querySelector('a[href="/redefinir-senha"]')).toBeTruthy();
  });

  it('deve exibir mensagens de erro ao submeter formulário vazio sem chamar AuthService', async () => {
    await configurarModulo();
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const form = element.querySelector('form') as HTMLFormElement;

    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(element.querySelector('#login-email-erro')?.textContent).toContain(
      'Informe seu e-mail.'
    );
    expect(element.querySelector('#login-senha-erro')?.textContent).toContain(
      'Informe sua senha.'
    );
    expect(authServiceMock.login).not.toHaveBeenCalled();
  });

  it('deve validar formato de e-mail e tamanho mínimo da senha', async () => {
    await configurarModulo();
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const emailInput = element.querySelector('#login-email') as HTMLInputElement;
    const senhaInput = element.querySelector('#login-senha') as HTMLInputElement;

    emailInput.value = 'email-invalido';
    emailInput.dispatchEvent(new Event('input'));
    emailInput.dispatchEvent(new Event('blur'));

    senhaInput.value = '123';
    senhaInput.dispatchEvent(new Event('input'));
    senhaInput.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(element.querySelector('#login-email-erro')?.textContent).toContain(
      'Digite um e-mail válido.'
    );
    expect(element.querySelector('#login-senha-erro')?.textContent).toContain(
      'A senha deve ter pelo menos 6 caracteres.'
    );
  });

  it('deve alternar a visibilidade da senha entre Mostrar e Ocultar', async () => {
    await configurarModulo();
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const senhaInput = element.querySelector('#login-senha') as HTMLInputElement;
    const toggleBtn = element.querySelector('.toggle-password-btn') as HTMLButtonElement;

    expect(senhaInput.type).toBe('password');
    expect(toggleBtn.textContent?.trim()).toBe('Mostrar');

    toggleBtn.click();
    fixture.detectChanges();

    expect(senhaInput.type).toBe('text');
    expect(toggleBtn.textContent?.trim()).toBe('Ocultar');

    toggleBtn.click();
    fixture.detectChanges();

    expect(senhaInput.type).toBe('password');
    expect(toggleBtn.textContent?.trim()).toBe('Mostrar');
  });

  it('deve expandir e recolher o painel de ajuda para login', async () => {
    await configurarModulo();
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const helpBtn = element.querySelector('.help-toggle-btn') as HTMLButtonElement;

    expect(element.querySelector('.help-panel')).toBeNull();

    helpBtn.click();
    fixture.detectChanges();

    expect(element.querySelector('.help-panel')).toBeTruthy();

    helpBtn.click();
    fixture.detectChanges();

    expect(element.querySelector('.help-panel')).toBeNull();
  });

  it('deve autenticar via AuthService com e-mail normalizado e navegar para /app/inicio', async () => {
    await configurarModulo();
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    preencherESubmeter(element, '  Mariana@BudgeIT.com  ', 'senha123', true);
    fixture.detectChanges();

    expect(authServiceMock.login).toHaveBeenCalledWith(
      { email: 'mariana@budgeit.com', senha: 'senha123' },
      true
    );
    expect(navigateSpy).toHaveBeenCalledWith('/app/inicio');
  });

  it('deve redirecionar para returnUrl interno após login bem-sucedido', async () => {
    await configurarModulo({ returnUrl: '/app/despesas' });
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    preencherESubmeter(element, 'mariana@budgeit.com', 'senha123', false);
    fixture.detectChanges();

    expect(navigateSpy).toHaveBeenCalledWith('/app/despesas');
  });

  it('deve ignorar returnUrl externo e redirecionar com segurança para /app/inicio', async () => {
    await configurarModulo({ returnUrl: '//malicioso.example/phish' });
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    preencherESubmeter(element, 'mariana@budgeit.com', 'senha123', false);
    fixture.detectChanges();

    expect(navigateSpy).toHaveBeenCalledWith('/app/inicio');
  });

  it('deve exibir exatamente "E-mail ou senha incorretos" em erro 401 (RF14) e limpar ao editar', async () => {
    await configurarModulo();
    authServiceMock.login.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 401, statusText: 'Unauthorized' }))
    );

    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    preencherESubmeter(element, 'mariana@budgeit.com', 'erro123');
    fixture.detectChanges();

    const banner = element.querySelector('.auth-error-banner');
    expect(banner?.textContent?.trim()).toBe(MENSAGEM_ERRO_CREDENCIAIS);

    const senhaInput = element.querySelector('#login-senha') as HTMLInputElement;
    senhaInput.value = 'novaSenha123';
    senhaInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(element.querySelector('.auth-error-banner')).toBeNull();
  });

  it('deve exibir aviso de conta pendente em erro 403 (RF13)', async () => {
    await configurarModulo();
    authServiceMock.login.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 403, statusText: 'Forbidden' }))
    );

    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    preencherESubmeter(element, 'pendente@budgeit.com', 'senha123');
    fixture.detectChanges();

    expect(element.querySelector('.auth-error-banner')?.textContent?.trim()).toBe(
      MENSAGEM_ERRO_CONTA_PENDENTE
    );
  });

  it('deve exibir erro amigável de conexão quando o servidor estiver indisponível', async () => {
    await configurarModulo();
    authServiceMock.login.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 0, statusText: 'Unknown Error' }))
    );

    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    preencherESubmeter(element, 'mariana@budgeit.com', 'senha123');
    fixture.detectChanges();

    expect(element.querySelector('.auth-error-banner')?.textContent?.trim()).toBe(
      MENSAGEM_ERRO_CONEXAO
    );
  });

  it('deve exibir banner discreto quando cadastroConcluido=true sem interferir no erro RF14', async () => {
    await configurarModulo({ cadastroConcluido: 'true' });
    authServiceMock.login.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 401, statusText: 'Unauthorized' }))
    );

    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.auth-success-banner')?.textContent?.trim()).toBe(
      MENSAGEM_CADASTRO_CONCLUIDO
    );

    preencherESubmeter(element, 'mariana@budgeit.com', 'erro123');
    fixture.detectChanges();

    expect(element.querySelector('.auth-success-banner')).toBeNull();
    expect(element.querySelector('.auth-error-banner')?.textContent?.trim()).toBe(
      MENSAGEM_ERRO_CREDENCIAIS
    );
  });
});
