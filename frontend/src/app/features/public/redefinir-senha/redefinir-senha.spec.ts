import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { RedefinirSenha } from './redefinir-senha';

describe('RedefinirSenha', () => {
  let queryParamMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let redefinirSenhaResponse: () => ReturnType<AuthService['redefinirSenha']>;

  const mockAuthService = {
    isAuthenticated: signal(false).asReadonly(),
    usuarioAtual: signal(null).asReadonly(),
    solicitarRedefinicaoSenha: () =>
      of({ mensagem: 'Se o e-mail existir, enviamos o link para redefinir sua senha.' }),
    redefinirSenha: () => redefinirSenhaResponse(),
  };

  beforeEach(async () => {
    queryParamMap$ = new BehaviorSubject(convertToParamMap({}));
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
});