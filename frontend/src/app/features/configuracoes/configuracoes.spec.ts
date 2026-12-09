import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { PerfilFinanceiro, Usuario } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { Configuracoes } from './configuracoes';
import {
  AlterarSenhaRequest,
  AtualizarPerfilFinanceiroRequest,
  ContextoConfiguracoes,
  PreferenciasNotificacao,
} from './models/configuracoes-feature.model';
import { ConfiguracoesService } from './services/configuracoes.service';

registerLocaleData(localePt);

const USUARIO_MOCK: Usuario = {
  idUsuario: 'user-1',
  nomeUsuario: 'Ana',
  sobrenomeUsuario: 'Souza',
  emailUsuario: 'ana@budgeit.com',
  emailVerificado: true,
  dataCriacao: '2026-01-01T00:00:00.000Z',
};

const CONTEXTO_INICIAL: ContextoConfiguracoes = {
  perfilFinanceiro: {
    idPerfil: 'perfil-1',
    tipoRenda: 'FIXA',
    rendaMensal: 6000,
    gastosFixosMensais: 1800,
    metaEconomiaMensal: 1200,
    tetoGastosGlobal: 4800,
  },
  preferencias: {
    alertaTeto80: true,
    alertaTeto90: true,
    alertaTeto100: true,
    notificacaoExcessoTeto: true,
    alertaLimiteCategoria: true,
  },
};

describe('Configuracoes', () => {
  let serviceMock: {
    carregarContextoInicial: ReturnType<typeof vi.fn>;
    atualizarPerfilFinanceiro: ReturnType<typeof vi.fn>;
    alterarSenha: ReturnType<typeof vi.fn>;
    salvarPreferencias: ReturnType<typeof vi.fn>;
    excluirConta: ReturnType<typeof vi.fn>;
  };

  async function criarComponente() {
    serviceMock = {
      carregarContextoInicial: vi.fn().mockReturnValue(of(CONTEXTO_INICIAL)),
      atualizarPerfilFinanceiro: vi
        .fn()
        .mockImplementation((payload: AtualizarPerfilFinanceiroRequest) =>
          of({
            ...CONTEXTO_INICIAL.perfilFinanceiro,
            ...payload,
          } as PerfilFinanceiro)
        ),
      alterarSenha: vi.fn().mockReturnValue(of({ mensagem: 'Senha alterada com sucesso.' })),
      salvarPreferencias: vi
        .fn()
        .mockImplementation((preferencias: PreferenciasNotificacao) => of(preferencias)),
      excluirConta: vi.fn().mockReturnValue(of(void 0)),
    };

    await TestBed.configureTestingModule({
      imports: [Configuracoes],
      providers: [
        provideRouter([]),
        { provide: ConfiguracoesService, useValue: serviceMock },
        {
          provide: AuthService,
          useValue: {
            usuarioAtual: signal<Usuario | null>(USUARIO_MOCK).asReadonly(),
            logout: vi.fn(),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(Configuracoes);
    fixture.detectChanges();
    return fixture;
  }

  it('deve exibir aba Perfil Financeiro por padrão com renda, gastos fixos (RD06) e teto recomendado (RD02)', async () => {
    const fixture = await criarComponente();
    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.querySelector('h1')?.textContent).toContain('Configurações');
    expect(elemento.textContent).toContain('6.000,00');
    expect(elemento.textContent).toContain('1.800,00');
    expect(elemento.textContent).toContain('4.800,00');
    expect(elemento.textContent).toContain('RD06');
  });

  it('deve sinalizar divergência do teto global e salvar alterações financeiras válidas', async () => {
    const fixture = await criarComponente();
    const elemento = fixture.nativeElement as HTMLElement;

    const inputTeto = elemento.querySelector<HTMLInputElement>('#tetoGastosGlobal');
    expect(inputTeto).toBeTruthy();

    inputTeto!.value = '5.500,00';
    inputTeto!.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(elemento.textContent).toContain('acima do recomendado');

    const botaoSalvar = elemento.querySelector<HTMLButtonElement>('button[type="submit"]');
    expect(botaoSalvar?.disabled).toBe(false);
    botaoSalvar?.click();
    fixture.detectChanges();

    expect(serviceMock.atualizarPerfilFinanceiro).toHaveBeenCalledWith({
      tipoRenda: 'FIXA',
      rendaMensal: 6000,
      gastosFixosMensais: 1800,
      metaEconomiaMensal: 1200,
      tetoGastosGlobal: 5500,
    });
    expect(elemento.textContent).toContain('Alterações financeiras salvas com sucesso');
  });

  it('deve permitir editar rendaMensal e gastosFixosMensais, revalidar RD01 e salvar valores atualizados', async () => {
    const fixture = await criarComponente();
    const elemento = fixture.nativeElement as HTMLElement;

    const inputRenda = elemento.querySelector<HTMLInputElement>('#rendaMensal');
    const inputGastos = elemento.querySelector<HTMLInputElement>('#gastosFixosMensais');
    expect(inputRenda).toBeTruthy();
    expect(inputGastos).toBeTruthy();

    inputRenda!.value = '1.000,00';
    inputRenda!.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(elemento.textContent).toContain('não pode ser maior que a renda mensal (RD01)');
    const botaoSalvar = elemento.querySelector<HTMLButtonElement>('button[type="submit"]');
    expect(botaoSalvar?.disabled).toBe(true);

    inputRenda!.value = '7.500,00';
    inputRenda!.dispatchEvent(new Event('input'));
    inputGastos!.value = '2.100,00';
    inputGastos!.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(elemento.textContent).toContain('6.300,00');
    expect(botaoSalvar?.disabled).toBe(false);
    botaoSalvar?.click();
    fixture.detectChanges();

    expect(serviceMock.atualizarPerfilFinanceiro).toHaveBeenCalledWith({
      tipoRenda: 'FIXA',
      rendaMensal: 7500,
      gastosFixosMensais: 2100,
      metaEconomiaMensal: 1200,
      tetoGastosGlobal: 4800,
    });
  });

  it('deve manter abas acessíveis e exibir estado pendente quando perfilFinanceiro for null (RF16)', async () => {
    const fixture = await criarComponente();
    serviceMock.carregarContextoInicial.mockReturnValue(
      of({
        perfilFinanceiro: null,
        preferencias: CONTEXTO_INICIAL.preferencias,
      })
    );

    const componente = fixture.componentInstance as unknown as { carregarDadosIniciais(): void };
    componente.carregarDadosIniciais();
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;
    expect(elemento.textContent).toContain('Perfil financeiro ainda não configurado');
    expect(elemento.querySelector('a.btn-onboarding')?.getAttribute('href')).toBe('/onboarding');

    const abaSeguranca = elemento.querySelector<HTMLButtonElement>('#tab-seguranca');
    abaSeguranca?.click();
    fixture.detectChanges();
    expect(elemento.querySelector('#senhaAtual')).toBeTruthy();
  });

  it('deve impedir salvar quando meta de economia exceder a renda mensal (RD01)', async () => {
    const fixture = await criarComponente();
    const elemento = fixture.nativeElement as HTMLElement;

    const inputMeta = elemento.querySelector<HTMLInputElement>('#metaEconomiaMensal');
    inputMeta!.value = '7.000,00';
    inputMeta!.dispatchEvent(new Event('input'));
    inputMeta!.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(elemento.textContent).toContain('não pode ser maior que a renda mensal');
    const botaoSalvar = elemento.querySelector<HTMLButtonElement>('button[type="submit"]');
    expect(botaoSalvar?.disabled).toBe(true);
  });

  it('deve navegar para aba Segurança e alterar senha quando formulário for válido', async () => {
    const fixture = await criarComponente();
    const elemento = fixture.nativeElement as HTMLElement;

    const abaSeguranca = elemento.querySelector<HTMLButtonElement>('#tab-seguranca');
    abaSeguranca?.click();
    fixture.detectChanges();

    const senhaAtual = elemento.querySelector<HTMLInputElement>('#senhaAtual');
    const novaSenha = elemento.querySelector<HTMLInputElement>('#novaSenha');
    const confirmacao = elemento.querySelector<HTMLInputElement>('#confirmacaoNovaSenha');

    senhaAtual!.value = 'demo123';
    senhaAtual!.dispatchEvent(new Event('input'));
    novaSenha!.value = 'NovaSenha1!';
    novaSenha!.dispatchEvent(new Event('input'));
    confirmacao!.value = 'NovaSenha1!';
    confirmacao!.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const botaoAlterar = elemento.querySelector<HTMLButtonElement>('button[type="submit"]');
    expect(botaoAlterar?.disabled).toBe(false);
    botaoAlterar?.click();
    fixture.detectChanges();

    const payloadEsperado: AlterarSenhaRequest = {
      senhaAtual: 'demo123',
      novaSenha: 'NovaSenha1!',
      confirmacaoNovaSenha: 'NovaSenha1!',
    };
    expect(serviceMock.alterarSenha).toHaveBeenCalledWith(payloadEsperado);
    expect(elemento.textContent).toContain('Senha alterada com sucesso');
  });

  it('deve navegar para aba Preferências, alternar switch acessível e salvar preferências', async () => {
    const fixture = await criarComponente();
    const elemento = fixture.nativeElement as HTMLElement;

    const abaPreferencias = elemento.querySelector<HTMLButtonElement>('#tab-preferencias');
    abaPreferencias?.click();
    fixture.detectChanges();

    const switches = elemento.querySelectorAll<HTMLButtonElement>('button[role="switch"]');
    expect(switches.length).toBe(5);
    expect(switches[0].getAttribute('aria-checked')).toBe('true');

    switches[0].click();
    fixture.detectChanges();
    expect(switches[0].getAttribute('aria-checked')).toBe('false');

    const botaoSalvar = Array.from(elemento.querySelectorAll<HTMLButtonElement>('button')).find(
      (btn) => btn.textContent?.includes('Salvar preferências')
    );
    expect(botaoSalvar?.disabled).toBe(false);
    botaoSalvar?.click();
    fixture.detectChanges();

    expect(serviceMock.salvarPreferencias).toHaveBeenCalledWith({
      alertaTeto80: false,
      alertaTeto90: true,
      alertaTeto100: true,
      notificacaoExcessoTeto: true,
      alertaLimiteCategoria: true,
    });
    expect(elemento.textContent).toContain('Preferências de alertas e notificações salvas');
  });
});
