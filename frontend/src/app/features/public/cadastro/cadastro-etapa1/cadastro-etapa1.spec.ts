import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../../../core/services/auth.service';
import { CadastroFluxoService } from '../../../../core/services/cadastro-fluxo.service';
import { CadastroEtapa1 } from './cadastro-etapa1';

describe('CadastroEtapa1', () => {
  let authServiceMock: { cadastrarEtapa1: ReturnType<typeof vi.fn> };

  function configurarModulo() {
    sessionStorage.clear();
    authServiceMock = {
      cadastrarEtapa1: vi.fn().mockReturnValue(of({ email: 'mariana@budgeit.com' })),
    };

    return TestBed.configureTestingModule({
      imports: [CadastroEtapa1],
      providers: [provideRouter([]), { provide: AuthService, useValue: authServiceMock }],
    }).compileComponents();
  }

  afterEach(() => {
    sessionStorage.clear();
  });

  it('deve renderizar a Etapa 1 conforme PRJ3 (pág. 5)', async () => {
    await configurarModulo();
    const fixture = TestBed.createComponent(CadastroEtapa1);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Etapa 1 de 2');
    expect(element.querySelector('h1')?.textContent).toContain('Criar uma conta');
    expect(element.textContent).toContain('BudgeIT - O controle do seu dinheiro começa aqui!');
    expect(element.querySelector('a[href="/login"]')).toBeTruthy();
    expect(element.querySelector('#cadastro-email')).toBeTruthy();
    expect(element.querySelector('#cadastro-senha')).toBeTruthy();
  });

  it('deve alternar visibilidade da senha entre Mostrar e Ocultar', async () => {
    await configurarModulo();
    const fixture = TestBed.createComponent(CadastroEtapa1);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const senhaInput = element.querySelector('#cadastro-senha') as HTMLInputElement;
    const toggleBtn = element.querySelector('.toggle-password-btn') as HTMLButtonElement;

    expect(senhaInput.type).toBe('password');
    toggleBtn.click();
    fixture.detectChanges();
    expect(senhaInput.type).toBe('text');
    expect(toggleBtn.textContent?.trim()).toBe('Ocultar');
  });

  it('deve validar campos obrigatórios e não chamar AuthService com formulário inválido', async () => {
    await configurarModulo();
    const fixture = TestBed.createComponent(CadastroEtapa1);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const form = element.querySelector('form') as HTMLFormElement;

    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(element.querySelector('#cadastro-email-erro')?.textContent).toContain(
      'Insira um endereço de e-mail.'
    );
    expect(element.querySelector('#cadastro-senha-erro')?.textContent).toContain('Insira uma senha.');
    expect(authServiceMock.cadastrarEtapa1).not.toHaveBeenCalled();
  });

  it('deve iniciar fluxo de cadastro e navegar para confirmação de e-mail ao submeter', async () => {
    await configurarModulo();
    const router = TestBed.inject(Router);
    const fluxo = TestBed.inject(CadastroFluxoService);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(CadastroEtapa1);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    const emailInput = element.querySelector('#cadastro-email') as HTMLInputElement;
    const senhaInput = element.querySelector('#cadastro-senha') as HTMLInputElement;
    const form = element.querySelector('form') as HTMLFormElement;

    emailInput.value = '  Mariana@BudgeIT.com ';
    emailInput.dispatchEvent(new Event('input'));
    senhaInput.value = 'senha123';
    senhaInput.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(authServiceMock.cadastrarEtapa1).toHaveBeenCalledWith({
      email: 'mariana@budgeit.com',
      senha: 'senha123',
    });
    expect(fluxo.emailPendente()).toBe('mariana@budgeit.com');
    expect(navigateSpy).toHaveBeenCalledWith(['/cadastro/confirmar-email']);
  });

  it('deve exibir mensagem de erro retornada pelo backend', async () => {
    await configurarModulo();
    authServiceMock.cadastrarEtapa1.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { mensagem: 'Já existe uma conta cadastrada com este e-mail.' },
          })
      )
    );

    const fixture = TestBed.createComponent(CadastroEtapa1);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    const emailInput = element.querySelector('#cadastro-email') as HTMLInputElement;
    const senhaInput = element.querySelector('#cadastro-senha') as HTMLInputElement;
    const form = element.querySelector('form') as HTMLFormElement;

    emailInput.value = 'existente@budgeit.com';
    emailInput.dispatchEvent(new Event('input'));
    senhaInput.value = 'senha123';
    senhaInput.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(element.querySelector('.auth-error-banner')?.textContent?.trim()).toBe(
      'Já existe uma conta cadastrada com este e-mail.'
    );
  });
});
