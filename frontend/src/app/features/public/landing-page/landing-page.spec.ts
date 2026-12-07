import { computed, signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { Usuario } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { LandingPage } from './landing-page';
import {
  DUVIDAS_FREQUENTES,
  PASSOS_COMO_UTILIZAR,
  PILARES_PLATAFORMA,
  ROTA_CADASTRO,
  ROTA_DASHBOARD,
  ROTA_DESPESAS,
  ROTA_LOGIN,
} from './landing-page.model';

const USUARIO_AUTENTICADO_MOCK: Usuario = {
  idUsuario: '00000000-0000-0000-0000-000000000001',
  nomeUsuario: 'Mariana',
  sobrenomeUsuario: 'Holanda',
  emailUsuario: 'mariana@budgeit.com',
  emailVerificado: true,
  dataNascimento: '1999-04-12',
  genero: 'FEMININO',
  dataCriacao: '2026-01-01T00:00:00.000Z',
};

describe('LandingPage', () => {
  let autenticadoSignal: WritableSignal<boolean>;
  let usuarioSignal: WritableSignal<Usuario | null>;

  async function configurarModulo(autenticado = false, usuario: Usuario | null = null) {
    autenticadoSignal = signal(autenticado);
    usuarioSignal = signal(usuario);

    const authServiceMock = {
      isAuthenticated: computed(() => autenticadoSignal()),
      usuarioAtual: usuarioSignal.asReadonly(),
    };

    await TestBed.configureTestingModule({
      imports: [LandingPage],
      providers: [provideRouter([]), { provide: AuthService, useValue: authServiceMock }],
    }).compileComponents();

    const fixture = TestBed.createComponent(LandingPage);
    fixture.detectChanges();
    return fixture;
  }

  it('deve renderizar o Hero, pilares, passos e rodapé institucional conforme PRJ3 e PRJ2', async () => {
    const fixture = await configurarModulo(false, null);
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('h1')?.textContent).toContain('Seu dinheiro sob controle.');
    expect(element.textContent).toContain(
      'Organize seus gastos, acompanhe seu orçamento e economize para conquistar seus objetivos.'
    );
    expect(element.querySelectorAll('.pillar-card').length).toBe(PILARES_PLATAFORMA.length);
    expect(element.querySelectorAll('.step-card').length).toBe(PASSOS_COMO_UTILIZAR.length);
    expect(element.textContent).toContain('sem conexão com contas bancárias');
    expect(element.querySelector('.landing-footer')?.textContent).toContain('2026 BudgeIT');
  });

  it('deve exibir CTAs para Criar conta e Entrar quando o visitante estiver deslogado', async () => {
    const fixture = await configurarModulo(false, null);
    const element = fixture.nativeElement as HTMLElement;

    const ctaCadastro = element.querySelector<HTMLAnchorElement>(`.hero-actions a[href="${ROTA_CADASTRO}"]`);
    const ctaLogin = element.querySelector<HTMLAnchorElement>(`.hero-actions a[href="${ROTA_LOGIN}"]`);
    const ctaDashboard = element.querySelector<HTMLAnchorElement>(
      `.hero-actions a[href="${ROTA_DASHBOARD}"]`
    );

    expect(ctaCadastro?.textContent).toContain('Criar conta grátis');
    expect(ctaLogin?.textContent).toContain('Entrar');
    expect(ctaDashboard).toBeNull();
  });

  it('deve alternar reativamente o Hero e CTA final para o Dashboard quando o usuário estiver autenticado', async () => {
    const fixture = await configurarModulo(true, USUARIO_AUTENTICADO_MOCK);
    const element = fixture.nativeElement as HTMLElement;

    expect(
      element.querySelector('[data-testid="hero-saudacao-autenticado"]')?.textContent
    ).toContain('Sessão ativa — Olá, Mariana');

    const ctaDashboardHero = element.querySelector<HTMLAnchorElement>(
      `.hero-actions a[href="${ROTA_DASHBOARD}"]`
    );
    const ctaDespesasHero = element.querySelector<HTMLAnchorElement>(
      `.hero-actions a[href="${ROTA_DESPESAS}"]`
    );
    const ctaDashboardFinal = element.querySelector<HTMLAnchorElement>(
      `.cta-final-actions a[href="${ROTA_DASHBOARD}"]`
    );

    expect(ctaDashboardHero?.textContent).toContain('Ir para o Dashboard');
    expect(ctaDespesasHero?.textContent).toContain('Ver minhas despesas');
    expect(ctaDashboardFinal?.textContent).toContain('Ir para o Dashboard');
    expect(element.querySelector(`.hero-actions a[href="${ROTA_LOGIN}"]`)).toBeNull();
  });

  it('deve reagir dinamicamente quando o estado de autenticação mudar em tempo de execução', async () => {
    const fixture = await configurarModulo(false, null);
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector(`.hero-actions a[href="${ROTA_DASHBOARD}"]`)).toBeNull();

    usuarioSignal.set(USUARIO_AUTENTICADO_MOCK);
    autenticadoSignal.set(true);
    fixture.detectChanges();

    expect(
      element.querySelector(`.hero-actions a[href="${ROTA_DASHBOARD}"]`)?.textContent
    ).toContain('Ir para o Dashboard');
  });

  it('deve expandir e recolher itens do acordeão de dúvidas frequentes com aria-expanded', async () => {
    const fixture = await configurarModulo(false, null);
    const element = fixture.nativeElement as HTMLElement;

    const primeiraDuvida = DUVIDAS_FREQUENTES[0];
    const segundaDuvida = DUVIDAS_FREQUENTES[1];

    const botaoPrimeiro = element.querySelector<HTMLButtonElement>(`#faq-btn-${primeiraDuvida.id}`);
    const botaoSegundo = element.querySelector<HTMLButtonElement>(`#faq-btn-${segundaDuvida.id}`);

    expect(botaoPrimeiro?.getAttribute('aria-expanded')).toBe('true');
    expect(botaoSegundo?.getAttribute('aria-expanded')).toBe('false');

    botaoSegundo?.click();
    fixture.detectChanges();

    expect(botaoPrimeiro?.getAttribute('aria-expanded')).toBe('false');
    expect(botaoSegundo?.getAttribute('aria-expanded')).toBe('true');
    expect(element.querySelector(`#faq-panel-${segundaDuvida.id}`)?.textContent).toContain(
      segundaDuvida.resposta
    );

    botaoSegundo?.click();
    fixture.detectChanges();
    expect(botaoSegundo?.getAttribute('aria-expanded')).toBe('false');
  });

  it('deve abrir e fechar o diálogo de Termos de uso e Privacidade pelo botão e tecla Escape', async () => {
    const fixture = await configurarModulo(false, null);
    const element = fixture.nativeElement as HTMLElement;

    const botoesRodape = Array.from(
      element.querySelectorAll<HTMLButtonElement>('.footer-link-btn')
    );
    const botaoTermos = botoesRodape.find((btn) => btn.textContent?.includes('Termos de uso'));
    const botaoPrivacidade = botoesRodape.find((btn) => btn.textContent?.includes('Privacidade'));

    botaoTermos?.click();
    fixture.detectChanges();

    expect(element.querySelector('[role="dialog"]')).toBeTruthy();
    expect(element.querySelector('#legal-modal-titulo')?.textContent).toContain('Termos de uso');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(element.querySelector('[role="dialog"]')).toBeNull();

    botaoPrivacidade?.click();
    fixture.detectChanges();
    expect(element.querySelector('#legal-modal-titulo')?.textContent).toContain(
      'Política de privacidade'
    );

    element.querySelector<HTMLButtonElement>('.legal-modal-close')?.click();
    fixture.detectChanges();
    expect(element.querySelector('[role="dialog"]')).toBeNull();
  });

  it('deve acionar rolagem suave ao clicar nos botões de navegação de seção', async () => {
    const fixture = await configurarModulo(false, null);
    const element = fixture.nativeElement as HTMLElement;

    const secaoFuncionalidades = element.querySelector<HTMLElement>('#funcionalidades');
    expect(secaoFuncionalidades).toBeTruthy();

    const scrollSpy = vi.fn();
    Object.defineProperty(secaoFuncionalidades, 'scrollIntoView', {
      value: scrollSpy,
      configurable: true,
    });

    element.querySelector<HTMLButtonElement>('.hero-scroll-btn')?.click();
    expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
  });
});
