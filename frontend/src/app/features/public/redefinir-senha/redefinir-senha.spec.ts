import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { RedefinirSenha } from './redefinir-senha';

describe('RedefinirSenha', () => {
  let queryParamMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let solicitarRedefinicaoResponse: () => ReturnType<AuthService['solicitarRedefinicaoSenha']>;
  let redefinirSenhaResponse: () => ReturnType<AuthService['redefinirSenha']>;

  const mockAuthService = {
    isAuthenticated: signal(false).asReadonly(),
    usuarioAtual: signal(null).asReadonly(),
    solicitarRedefinicaoSenha: () => solicitarRedefinicaoResponse(),
    redefinirSenha: () => redefinirSenhaResponse(),
  };

  beforeEach(async () => {
    queryParamMap$ = new BehaviorSubject(convertToParamMap({}));
    solicitarRedefinicaoResponse = () =>
      of({ mensagem: 'Se o e-mail existir, enviamos o link para redefinir sua senha.' });
    redefinirSenhaResponse = () => of({ mensagem: 'Senha redefinida com sucesso.' });

    await TestBed.configureTestingModule({
      imports: [RedefinirSenha],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: mockAuthService },
        {
          provide: ActivatedRoute,
          useValue: {
            data: of({}),
            queryParamMap: queryParamMap$.asObservable(),
          },
        },
      ],
    }).compileComponents();
  });

  it('deve renderizar a etapa inicial de solicitação de redefinição', () => {
    const fixture = TestBed.createComponent(RedefinirSenha);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('h1')?.textContent).toContain('Redefinir senha');
    expect(element.querySelector('#redefinir-email')).toBeTruthy();
    expect(element.querySelector('a[href="/login"]')).toBeTruthy();
  });

  it('deve validar e-mail vazio e formato inválido na etapa de solicitação', () => {
    const fixture = TestBed.createComponent(RedefinirSenha);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const form = element.querySelector('form') as HTMLFormElement;
    const emailInput = element.querySelector('#redefinir-email') as HTMLInputElement;

    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(element.querySelector('#redefinir-email-erro')?.textContent).toContain(
      'Informe seu e-mail.'
    );

    emailInput.value = 'invalido';
    emailInput.dispatchEvent(new Event('input'));
    emailInput.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(element.querySelector('#redefinir-email-erro')?.textContent).toContain(
      'Digite um e-mail válido.'
    );
  });

  it('deve exibir mensagem neutra e validade de 1 hora após solicitar o link (RF15)', () => {
    const fixture = TestBed.createComponent(RedefinirSenha);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const emailInput = element.querySelector('#redefinir-email') as HTMLInputElement;
    const form = element.querySelector('form') as HTMLFormElement;

    emailInput.value = 'naoexiste@budgeit.com';
    emailInput.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(element.querySelector('h1')?.textContent).toContain('Verifique seu e-mail');
    expect(element.textContent).toContain('Se o e-mail existir, enviamos o link');
    expect(element.textContent).toContain('1 hora');
  });

  it('deve abrir a etapa de nova senha quando houver token válido e validar divergência', () => {
    queryParamMap$.next(convertToParamMap({ token: 'token-teste-123' }));
    const fixture = TestBed.createComponent(RedefinirSenha);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('h1')?.textContent).toContain('Criar nova senha');

    const novaSenhaInput = element.querySelector('#redefinir-nova-senha') as HTMLInputElement;
    const confirmarInput = element.querySelector('#redefinir-confirmar-senha') as HTMLInputElement;

    novaSenhaInput.value = '123456';
    novaSenhaInput.dispatchEvent(new Event('input'));
    confirmarInput.value = '654321';
    confirmarInput.dispatchEvent(new Event('input'));
    confirmarInput.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(element.querySelector('#redefinir-confirmar-senha-erro')?.textContent).toContain(
      'As senhas informadas não coincidem.'
    );
  });

  it('deve exibir a tela Link expirado quando o backend retornar link inválido ou expirado (RF15)', () => {
    redefinirSenhaResponse = () =>
      throwError(() => new HttpErrorResponse({ status: 410, error: { message: 'Link expirado' } }));

    queryParamMap$.next(convertToParamMap({ token: 'token-antigo' }));
    const fixture = TestBed.createComponent(RedefinirSenha);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    const novaSenhaInput = element.querySelector('#redefinir-nova-senha') as HTMLInputElement;
    const confirmarInput = element.querySelector('#redefinir-confirmar-senha') as HTMLInputElement;
    const form = element.querySelector('form') as HTMLFormElement;

    novaSenhaInput.value = 'novaSenha123';
    novaSenhaInput.dispatchEvent(new Event('input'));
    confirmarInput.value = 'novaSenha123';
    confirmarInput.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(element.querySelector('h1')?.textContent).toContain('Link expirado');
    expect(element.textContent).toContain('Solicitar novo link');
  });

  it('deve concluir a redefinição quando a nova senha e confirmação forem válidas', () => {
    queryParamMap$.next(convertToParamMap({ token: 'token-teste-123' }));
    const fixture = TestBed.createComponent(RedefinirSenha);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    const novaSenhaInput = element.querySelector('#redefinir-nova-senha') as HTMLInputElement;
    const confirmarInput = element.querySelector('#redefinir-confirmar-senha') as HTMLInputElement;
    const form = element.querySelector('form') as HTMLFormElement;

    novaSenhaInput.value = 'novaSenha123';
    novaSenhaInput.dispatchEvent(new Event('input'));
    confirmarInput.value = 'novaSenha123';
    confirmarInput.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(element.querySelector('h1')?.textContent).toContain('Senha redefinida!');
    expect(element.querySelector('a[href="/login"]')).toBeTruthy();
  });

  it('deve exibir o campo mensagem retornado pelo backend via extrairMensagemErroBackend', () => {
    solicitarRedefinicaoResponse = () =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 429,
            error: { mensagem: 'Muitas tentativas. Aguarde alguns minutos.' },
          })
      );

    const fixtureSolicitar = TestBed.createComponent(RedefinirSenha);
    fixtureSolicitar.detectChanges();
    const elSolicitar = fixtureSolicitar.nativeElement as HTMLElement;
    const emailInput = elSolicitar.querySelector('#redefinir-email') as HTMLInputElement;
    emailInput.value = 'ana@budgeit.com';
    emailInput.dispatchEvent(new Event('input'));
    (elSolicitar.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixtureSolicitar.detectChanges();

    expect(elSolicitar.querySelector('.auth-error-banner')?.textContent).toContain(
      'Muitas tentativas. Aguarde alguns minutos.'
    );

    redefinirSenhaResponse = () =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 429,
            error: { mensagem: 'Limite de redefinições excedido.' },
          })
      );

    queryParamMap$.next(convertToParamMap({ token: 'token-valido-123' }));
    const fixtureRedefinir = TestBed.createComponent(RedefinirSenha);
    fixtureRedefinir.detectChanges();
    const elRedefinir = fixtureRedefinir.nativeElement as HTMLElement;

    const novaSenhaInput = elRedefinir.querySelector('#redefinir-nova-senha') as HTMLInputElement;
    const confirmarInput = elRedefinir.querySelector('#redefinir-confirmar-senha') as HTMLInputElement;
    novaSenhaInput.value = 'novaSenha123';
    novaSenhaInput.dispatchEvent(new Event('input'));
    confirmarInput.value = 'novaSenha123';
    confirmarInput.dispatchEvent(new Event('input'));
    (elRedefinir.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixtureRedefinir.detectChanges();

    expect(elRedefinir.querySelector('.auth-error-banner')?.textContent).toContain(
      'Limite de redefinições excedido.'
    );
  });
});