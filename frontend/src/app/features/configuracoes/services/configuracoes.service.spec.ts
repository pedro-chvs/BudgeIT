import { provideHttpClient } from '@angular/common/http';
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { PerfilFinanceiro, Usuario } from '../../../core/models';
import { AuthService, MOCK_DEMO_EMAIL, MOCK_DEMO_SENHA } from '../../../core/services/auth.service';
import {
  ConfiguracoesService,
  MOCK_PERFIL_FINANCEIRO_STORAGE_KEY,
} from './configuracoes.service';

const USUARIO_TESTE: Usuario = {
  idUsuario: 'user-config-test',
  nomeUsuario: 'Ana',
  sobrenomeUsuario: 'Souza',
  emailUsuario: MOCK_DEMO_EMAIL,
  emailVerificado: true,
  dataCriacao: '2026-01-01T00:00:00.000Z',
  dataNascimento: '1995-05-10',
  genero: 'FEMININO',
};

describe('ConfiguracoesService', () => {
  let service: ConfiguracoesService;
  let clearSessionSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    clearSessionSpy = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        ConfiguracoesService,
        {
          provide: AuthService,
          useValue: {
            usuarioAtual: signal<Usuario | null>(USUARIO_TESTE).asReadonly(),
            clearSession: clearSessionSpy,
          },
        },
      ],
    });

    service = TestBed.inject(ConfiguracoesService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('deve carregar contexto inicial e persistir budgeit_mock_perfil_financeiro', async () => {
    const contexto = await firstValueFrom(service.carregarContextoInicial());

    expect(contexto.perfilFinanceiro.rendaMensal).toBeGreaterThan(0);
    expect(contexto.preferencias.alertaTeto80).toBe(true);
    expect(localStorage.getItem(MOCK_PERFIL_FINANCEIRO_STORAGE_KEY)).toBeTruthy();
  });

  it('deve sincronizar o teto global em budgeit_mock_perfil_financeiro e no snapshot de despesas', async () => {
    const chaveDespesas = `budgeit_mock_despesas_v1_${USUARIO_TESTE.idUsuario}`;
    localStorage.setItem(
      chaveDespesas,
      JSON.stringify({
        categorias: [],
        dependentes: [],
        resumosMensais: [],
        despesas: [],
        perfilFinanceiro: {
          idPerfil: 'perfil-1',
          tipoRenda: 'FIXA',
          rendaMensal: 6500,
          gastosFixosMensais: 1900,
          metaEconomiaMensal: 1300,
          tetoGastosGlobal: 5200,
        },
      })
    );

    const atualizado = await firstValueFrom(
      service.atualizarPerfilFinanceiro({
        tipoRenda: 'VARIAVEL',
        metaEconomiaMensal: 1500,
        tetoGastosGlobal: 4900,
      })
    );

    expect(atualizado.tipoRenda).toBe('VARIAVEL');
    expect(atualizado.metaEconomiaMensal).toBe(1500);
    expect(atualizado.tetoGastosGlobal).toBe(4900);

    const salvoPerfil = JSON.parse(
      localStorage.getItem(MOCK_PERFIL_FINANCEIRO_STORAGE_KEY) ?? 'null'
    ) as PerfilFinanceiro;
    expect(salvoPerfil.tetoGastosGlobal).toBe(4900);
    expect(salvoPerfil.metaEconomiaMensal).toBe(1500);

    const snapshotDespesas = JSON.parse(localStorage.getItem(chaveDespesas) ?? '{}') as {
      perfilFinanceiro: PerfilFinanceiro;
    };
    expect(snapshotDespesas.perfilFinanceiro.tetoGastosGlobal).toBe(4900);
    expect(snapshotDespesas.perfilFinanceiro.tipoRenda).toBe('VARIAVEL');
  });

  it('deve rejeitar meta de economia maior que a renda mensal (RD01)', async () => {
    await expect(
      firstValueFrom(
        service.atualizarPerfilFinanceiro({
          tipoRenda: 'FIXA',
          metaEconomiaMensal: 9000,
          tetoGastosGlobal: 1000,
        })
      )
    ).rejects.toBeInstanceOf(HttpErrorResponse);
  });

  it('deve rejeitar alteração de senha quando senha atual estiver incorreta e atualizar quando válida', async () => {
    await expect(
      firstValueFrom(
        service.alterarSenha({
          senhaAtual: 'errada',
          novaSenha: 'NovaSenha123!',
          confirmacaoNovaSenha: 'NovaSenha123!',
        })
      )
    ).rejects.toBeInstanceOf(HttpErrorResponse);

    const resposta = await firstValueFrom(
      service.alterarSenha({
        senhaAtual: MOCK_DEMO_SENHA,
        novaSenha: 'NovaSenha123!',
        confirmacaoNovaSenha: 'NovaSenha123!',
      })
    );

    expect(resposta.mensagem).toContain('sucesso');
    const contas = JSON.parse(localStorage.getItem('budgeit_mock_contas') ?? '[]') as {
      email: string;
      senha: string;
    }[];
    const contaDemo = contas.find((item) => item.email === MOCK_DEMO_EMAIL);
    expect(contaDemo?.senha).toBe('NovaSenha123!');
  });

  it('deve salvar e recuperar preferências de alertas', async () => {
    const salvas = await firstValueFrom(
      service.salvarPreferencias({
        alertaTeto80: false,
        alertaTeto90: true,
        alertaTeto100: true,
        notificacaoExcessoTeto: true,
        alertaLimiteCategoria: false,
      })
    );

    expect(salvas.alertaTeto80).toBe(false);
    expect(salvas.alertaLimiteCategoria).toBe(false);

    const contexto = await firstValueFrom(service.carregarContextoInicial());
    expect(contexto.preferencias.alertaTeto80).toBe(false);
    expect(contexto.preferencias.alertaLimiteCategoria).toBe(false);
  });

  it('deve limpar dados locais e encerrar sessão ao excluir conta (RF25)', async () => {
    await firstValueFrom(service.carregarContextoInicial());
    expect(localStorage.getItem(MOCK_PERFIL_FINANCEIRO_STORAGE_KEY)).toBeTruthy();

    await firstValueFrom(service.excluirConta());

    expect(localStorage.getItem(MOCK_PERFIL_FINANCEIRO_STORAGE_KEY)).toBeNull();
    expect(clearSessionSpy).toHaveBeenCalledTimes(1);
  });
});
