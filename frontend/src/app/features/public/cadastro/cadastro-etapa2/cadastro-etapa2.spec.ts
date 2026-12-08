import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../../../core/services/auth.service';
import { CadastroFluxoService } from '../../../../core/services/cadastro-fluxo.service';
import { CadastroEtapa2 } from './cadastro-etapa2';

describe('CadastroEtapa2', () => {
  let authServiceMock: {
    concluirCadastroEtapa2: ReturnType<typeof vi.fn>;
    isLoggedIn: ReturnType<typeof vi.fn>;
  };

  function configurarModulo(autenticadoAposEtapa2 = true) {
    sessionStorage.clear();
    authServiceMock = {
      concluirCadastroEtapa2: vi.fn().mockReturnValue(
        of({
          token: autenticadoAposEtapa2 ? 'jwt-novo' : undefined,
          usuario: {
            idUsuario: '00000000-0000-0000-0000-000000000020',
            nomeUsuario: 'Mariana',
            sobrenomeUsuario: 'Holanda',
            emailUsuario: 'mariana@budgeit.com',
            emailVerificado: true,
            dataNascimento: '1999-04-12',
            genero: 'FEMININO',
            dataCriacao: '2026-01-01T00:00:00.000Z',
          },
        })
      ),
      isLoggedIn: vi.fn().mockReturnValue(autenticadoAposEtapa2),
    };

    return TestBed.configureTestingModule({
      imports: [CadastroEtapa2],
      providers: [provideRouter([]), { provide: AuthService, useValue: authServiceMock }],
    }).compileComponents();
  }

  afterEach(() => {
    sessionStorage.clear();
  });

  function preencherFormularioValido(element: HTMLElement): void {
    const nomeInput = element.querySelector('#cadastro-nome') as HTMLInputElement;
    const sobrenomeInput = element.querySelector('#cadastro-sobrenome') as HTMLInputElement;
    const diaInput = element.querySelector('#cadastro-dia') as HTMLInputElement;
    const mesSelect = element.querySelector('#cadastro-mes') as HTMLSelectElement;
    const anoInput = element.querySelector('#cadastro-ano') as HTMLInputElement;
    const generoSelect = element.querySelector('#cadastro-genero') as HTMLSelectElement;

    nomeInput.value = 'Mariana';
    nomeInput.dispatchEvent(new Event('input'));

    sobrenomeInput.value = 'Holanda';
    sobrenomeInput.dispatchEvent(new Event('input'));

    diaInput.value = '12';
    diaInput.dispatchEvent(new Event('input'));

    mesSelect.value = '04';
    mesSelect.dispatchEvent(new Event('change'));

    anoInput.value = '1999';
    anoInput.dispatchEvent(new Event('input'));

    generoSelect.value = 'FEMININO';
    generoSelect.dispatchEvent(new Event('change'));
  }

  it('deve renderizar a Etapa 2 com lista fechada de 5 gêneros mapeados para o enum Genero', async () => {
    await configurarModulo();
    const fluxo = TestBed.inject(CadastroFluxoService);
    fluxo.iniciarFluxo('mariana@budgeit.com');
    fluxo.marcarEmailConfirmado('tok-2');

    const fixture = TestBed.createComponent(CadastroEtapa2);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Para sua proteção, confirme seus dados pessoais.');
    expect(element.textContent).toContain('Etapa 2 de 2');
    expect(element.querySelector('h1')?.textContent).toContain('Criar uma conta');

    const opcoesGenero = Array.from(
      element.querySelectorAll('#cadastro-genero option')
    ) as HTMLOptionElement[];
    const valores = opcoesGenero.map((o) => o.value).filter(Boolean);
    expect(valores).toEqual([
      'MASCULINO',
      'FEMININO',
      'NAO_BINARIO',
      'OUTRO',
      'PREFIRO_NAO_INFORMAR',
    ]);
  });

  it('deve rejeitar data de nascimento inexistente no calendário (ex.: 31/02)', async () => {
    await configurarModulo();
    const fluxo = TestBed.inject(CadastroFluxoService);
    fluxo.iniciarFluxo('mariana@budgeit.com');
    fluxo.marcarEmailConfirmado('tok-2');

    const fixture = TestBed.createComponent(CadastroEtapa2);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    preencherFormularioValido(element);
    const diaInput = element.querySelector('#cadastro-dia') as HTMLInputElement;
    const mesSelect = element.querySelector('#cadastro-mes') as HTMLSelectElement;
    const form = element.querySelector('form') as HTMLFormElement;

    diaInput.value = '31';
    diaInput.dispatchEvent(new Event('input'));
    mesSelect.value = '02';
    mesSelect.dispatchEvent(new Event('change'));
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(element.querySelector('#cadastro-data-erro')?.textContent).toContain(
      'Informe uma data de nascimento válida.'
    );
    expect(authServiceMock.concluirCadastroEtapa2).not.toHaveBeenCalled();
  });

  it('deve concluir Etapa 2, limpar fluxo e redirecionar para /onboarding quando autenticado (RF16)', async () => {
    await configurarModulo(true);
    const fluxo = TestBed.inject(CadastroFluxoService);
    fluxo.iniciarFluxo('mariana@budgeit.com');
    fluxo.marcarEmailConfirmado('tok-2');
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(CadastroEtapa2);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    preencherFormularioValido(element);
    const form = element.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(authServiceMock.concluirCadastroEtapa2).toHaveBeenCalledWith({
      email: 'mariana@budgeit.com',
      nome: 'Mariana',
      sobrenome: 'Holanda',
      dataNascimento: '1999-04-12',
      genero: 'FEMININO',
      tokenCadastro: 'tok-2',
    });
    expect(fluxo.possuiFluxoAtivo()).toBe(false);
    expect(navigateSpy).toHaveBeenCalledWith(['/onboarding']);
  });

  it('deve redirecionar para /login como fallback se o backend não retornar token na Etapa 2', async () => {
    await configurarModulo(false);
    const fluxo = TestBed.inject(CadastroFluxoService);
    fluxo.iniciarFluxo('mariana@budgeit.com');
    fluxo.marcarEmailConfirmado('tok-2');
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(CadastroEtapa2);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    preencherFormularioValido(element);
    const form = element.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(navigateSpy).toHaveBeenCalledWith(['/login'], {
      queryParams: { cadastroConcluido: 'true' },
    });
  });

  it('deve exibir erro retornado pelo backend em caso de falha na Etapa 2', async () => {
    await configurarModulo();
    const fluxo = TestBed.inject(CadastroFluxoService);
    fluxo.iniciarFluxo('mariana@budgeit.com');
    fluxo.marcarEmailConfirmado('tok-2');
    authServiceMock.concluirCadastroEtapa2.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 422,
            error: { mensagem: 'Dados pessoais inválidos.' },
          })
      )
    );

    const fixture = TestBed.createComponent(CadastroEtapa2);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    preencherFormularioValido(element);
    const form = element.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(element.querySelector('.auth-error-banner')?.textContent?.trim()).toBe(
      'Dados pessoais inválidos.'
    );
  });
});
