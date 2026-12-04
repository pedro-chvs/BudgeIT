import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Login } from './login';

describe('Login', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('deve renderizar a interface de login conforme o PRJ3', () => {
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

  it('deve exibir mensagens de erro ao submeter formulário vazio', () => {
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
  });

  it('deve validar formato de e-mail e tamanho mínimo da senha', () => {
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

  it('deve aceitar formulário válido sem exibir erros nos campos', () => {
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const emailInput = element.querySelector('#login-email') as HTMLInputElement;
    const senhaInput = element.querySelector('#login-senha') as HTMLInputElement;
    const form = element.querySelector('form') as HTMLFormElement;

    emailInput.value = 'usuario@budgeit.com';
    emailInput.dispatchEvent(new Event('input'));
    senhaInput.value = 'senha123';
    senhaInput.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(element.querySelector('#login-email-erro')).toBeNull();
    expect(element.querySelector('#login-senha-erro')).toBeNull();
  });

  it('deve alternar a visibilidade da senha entre Mostrar e Ocultar', () => {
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

  it('deve expandir e recolher o painel de ajuda para login', () => {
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
});
