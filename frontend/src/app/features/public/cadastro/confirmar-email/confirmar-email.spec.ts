import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../../../core/services/auth.service';
import { CadastroFluxoService } from '../../../../core/services/cadastro-fluxo.service';
import { ConfirmarEmail } from './confirmar-email';

describe('ConfirmarEmail', () => {
  let authServiceMock: {
    confirmarEmail: ReturnType<typeof vi.fn>;
    reenviarCodigoAtivacao: ReturnType<typeof vi.fn>;
  };

  function configurarModulo() {
    sessionStorage.clear();
    authServiceMock = {
      confirmarEmail: vi.fn().mockReturnValue(
        of({
          email: 'mariana@budgeit.com',
          emailVerificado: true,
          tokenCadastro: 'tok-confirmado',
        })
      ),
      reenviarCodigoAtivacao: vi
        .fn()
        .mockReturnValue(of({ mensagem: 'Novo código enviado com sucesso.' })),
    };

    return TestBed.configureTestingModule({
      imports: [ConfirmarEmail],
      providers: [provideRouter([]), { provide: AuthService, useValue: authServiceMock }],
    }).compileComponents();
  }

  afterEach(() => {
    sessionStorage.clear();
  });

  it('deve exibir dinamicamente o e-mail informado na Etapa 1 e contato de suporte', async () => {
    await configurarModulo();
    TestBed.inject(CadastroFluxoService).iniciarFluxo('mariana@budgeit.com');

    const fixture = TestBed.createComponent(ConfirmarEmail);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('h1')?.textContent).toContain('Confirme seu e-mail');
    expect(element.textContent).toContain('mariana@budgeit.com');
    expect(element.textContent).toContain('contato@budgeit.com.br');
    expect(element.textContent).toContain('Termos de Uso');
  });

  it('deve validar código de 6 dígitos, marcar e-mail confirmado e avançar para Etapa 2', async () => {
    await configurarModulo();
    const fluxo = TestBed.inject(CadastroFluxoService);
    fluxo.iniciarFluxo('mariana@budgeit.com');
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(ConfirmarEmail);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    const codigoInput = element.querySelector('#codigo-ativacao') as HTMLInputElement;
    const form = element.querySelector('form') as HTMLFormElement;

    codigoInput.value = '12ab3456';
    codigoInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(codigoInput.value).toBe('123456');

    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(authServiceMock.confirmarEmail).toHaveBeenCalledWith({
      email: 'mariana@budgeit.com',
      codigo: '123456',
    });
    expect(fluxo.isEmailConfirmado()).toBe(true);
    expect(fluxo.tokenCadastro()).toBe('tok-confirmado');
    expect(navigateSpy).toHaveBeenCalledWith(['/cadastro/etapa-2']);
  });

  it('deve exibir mensagem de erro do backend quando o código for inválido ou exceder 5 tentativas', async () => {
    await configurarModulo();
    TestBed.inject(CadastroFluxoService).iniciarFluxo('mariana@budgeit.com');
    authServiceMock.confirmarEmail.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { mensagem: 'Código invalidado após 5 tentativas incorretas.' },
          })
      )
    );

    const fixture = TestBed.createComponent(ConfirmarEmail);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    const codigoInput = element.querySelector('#codigo-ativacao') as HTMLInputElement;
    const form = element.querySelector('form') as HTMLFormElement;

    codigoInput.value = '999999';
    codigoInput.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(element.querySelector('.auth-error-banner')?.textContent?.trim()).toBe(
      'Código invalidado após 5 tentativas incorretas.'
    );
  });

  it('deve reenviar código com feedback visual e bloquear cliques repetidos via cooldown', async () => {
    await configurarModulo();
    TestBed.inject(CadastroFluxoService).iniciarFluxo('mariana@budgeit.com');

    const fixture = TestBed.createComponent(ConfirmarEmail);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const reenviarBtn = element.querySelector('.resend-inline-btn') as HTMLButtonElement;

    reenviarBtn.click();
    fixture.detectChanges();

    expect(authServiceMock.reenviarCodigoAtivacao).toHaveBeenCalledTimes(1);
    expect(element.querySelector('.auth-success-banner')?.textContent?.trim()).toBe(
      'Novo código enviado com sucesso.'
    );
    expect(reenviarBtn.disabled).toBe(true);

    reenviarBtn.click();
    fixture.detectChanges();
    expect(authServiceMock.reenviarCodigoAtivacao).toHaveBeenCalledTimes(1);
  });
});
