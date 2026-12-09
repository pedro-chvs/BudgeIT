import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { environment } from '../../../../environments/environment';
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
  let httpMock: HttpTestingController;
  let clearSessionSpy: ReturnType<typeof vi.fn>;
  const useMocksOriginal = environment.useMocks;

  beforeEach(() => {
    localStorage.clear();
    environment.useMocks = true;
    clearSessionSpy = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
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
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    environment.useMocks = useMocksOriginal;
    localStorage.clear();
  });

  it('deve carregar contexto inicial e persistir budgeit_mock_perfil_financeiro', async () => {
    const contexto = await firstValueFrom(service.carregarContextoInicial());

    expect(contexto.perfilFinanceiro?.rendaMensal).toBeGreaterThan(0);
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
        rendaMensal: 7200,
        gastosFixosMensais: 2100,
        metaEconomiaMensal: 1500,
        tetoGastosGlobal: 4900,
      })
    );

    expect(atualizado.tipoRenda).toBe('VARIAVEL');
    expect(atualizado.rendaMensal).toBe(7200);
    expect(atualizado.gastosFixosMensais).toBe(2100);
    expect(atualizado.metaEconomiaMensal).toBe(1500);
    expect(atualizado.tetoGastosGlobal).toBe(4900);

    const salvoPerfil = JSON.parse(
      localStorage.getItem(MOCK_PERFIL_FINANCEIRO_STORAGE_KEY) ?? 'null'
    ) as PerfilFinanceiro;
    expect(salvoPerfil.rendaMensal).toBe(7200);
    expect(salvoPerfil.gastosFixosMensais).toBe(2100);
    expect(salvoPerfil.tetoGastosGlobal).toBe(4900);
    expect(salvoPerfil.metaEconomiaMensal).toBe(1500);

    const snapshotDespesas = JSON.parse(localStorage.getItem(chaveDespesas) ?? '{}') as {
      perfilFinanceiro: PerfilFinanceiro;
    };
    expect(snapshotDespesas.perfilFinanceiro.rendaMensal).toBe(7200);
    expect(snapshotDespesas.perfilFinanceiro.tetoGastosGlobal).toBe(4900);
    expect(snapshotDespesas.perfilFinanceiro.tipoRenda).toBe('VARIAVEL');
  });

  it('deve rejeitar meta de economia maior que a renda mensal informada (RD01)', async () => {
    await expect(
      firstValueFrom(
        service.atualizarPerfilFinanceiro({
          tipoRenda: 'FIXA',
          rendaMensal: 6500,
          gastosFixosMensais: 1900,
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

  it('deve consumir todos os endpoints REST do PRJ4 quando useMocks for false', async () => {
    environment.useMocks = false;

    const contextoPromise = firstValueFrom(service.carregarContextoInicial());
    const reqPerfilGet = httpMock.expectOne(`${environment.apiUrl}/api/perfil-financeiro`);
    expect(reqPerfilGet.request.method).toBe('GET');
    reqPerfilGet.flush({
      idPerfil: 'perfil-real',
      tipoRenda: 'Variável',
      rendaMensal: '7000.00',
      gastosFixosMensais: '2000.00',
      metaEconomiaMensal: '1400.00',
      tetoGastosGlobal: '5600.00',
    });

    const reqPrefGet = httpMock.expectOne(`${environment.apiUrl}/api/configuracoes/preferencias`);
    expect(reqPrefGet.request.method).toBe('GET');
    reqPrefGet.flush({
      alertaTeto80: true,
      alertaTeto90: false,
      alertaTeto100: true,
      notificacaoExcessoTeto: true,
      alertaLimiteCategoria: false,
    });

    const contexto = await contextoPromise;
    expect(contexto.perfilFinanceiro?.tipoRenda).toBe('VARIAVEL');
    expect(contexto.perfilFinanceiro?.tetoGastosGlobal).toBe(5600);
    expect(contexto.preferencias.alertaTeto90).toBe(false);

    const atualizarPerfilPromise = firstValueFrom(
      service.atualizarPerfilFinanceiro({
        tipoRenda: 'FIXA',
        rendaMensal: 7000,
        gastosFixosMensais: 2000,
        metaEconomiaMensal: 1200.556,
        tetoGastosGlobal: 5000.123,
      })
    );
    const reqPerfilPut = httpMock.expectOne(`${environment.apiUrl}/api/perfil-financeiro`);
    expect(reqPerfilPut.request.method).toBe('PUT');
    expect(reqPerfilPut.request.body).toEqual({
      tipoRenda: 'FIXA',
      rendaMensal: 7000,
      gastosFixosMensais: 2000,
      metaEconomiaMensal: 1200.56,
      tetoGastosGlobal: 5000.12,
    });
    reqPerfilPut.flush({
      idPerfil: 'perfil-real',
      tipoRenda: 'FIXA',
      rendaMensal: 7000,
      gastosFixosMensais: 2000,
      metaEconomiaMensal: 1200.56,
      tetoGastosGlobal: 5000.12,
    });
    const perfilAtualizado = await atualizarPerfilPromise;
    expect(perfilAtualizado.metaEconomiaMensal).toBe(1200.56);

    const alterarSenhaPromise = firstValueFrom(
      service.alterarSenha({
        senhaAtual: 'SenhaAtual1!',
        novaSenha: 'NovaSenha2@',
        confirmacaoNovaSenha: 'NovaSenha2@',
      })
    );
    const reqSenhaPut = httpMock.expectOne(`${environment.apiUrl}/api/usuarios/me/senha`);
    expect(reqSenhaPut.request.method).toBe('PUT');
    reqSenhaPut.flush({ mensagem: 'Senha alterada com sucesso.' });
    const senhaResp = await alterarSenhaPromise;
    expect(senhaResp.mensagem).toContain('sucesso');

    const salvarPrefPromise = firstValueFrom(
      service.salvarPreferencias({
        alertaTeto80: false,
        alertaTeto90: true,
        alertaTeto100: true,
        notificacaoExcessoTeto: false,
        alertaLimiteCategoria: true,
      })
    );
    const reqPrefPut = httpMock.expectOne(`${environment.apiUrl}/api/configuracoes/preferencias`);
    expect(reqPrefPut.request.method).toBe('PUT');
    reqPrefPut.flush(reqPrefPut.request.body);
    await salvarPrefPromise;

    const excluirPromise = firstValueFrom(service.excluirConta());
    const reqDelete = httpMock.expectOne(`${environment.apiUrl}/api/usuarios/me`);
    expect(reqDelete.request.method).toBe('DELETE');
    reqDelete.flush(null);
    await excluirPromise;
    expect(clearSessionSpy).toHaveBeenCalledTimes(1);
  });

  it('deve aplicar fallback de preferências padrão apenas em 404 e propagar erro 500 quando useMocks for false', async () => {
    environment.useMocks = false;

    const contexto404Promise = firstValueFrom(service.carregarContextoInicial());
    httpMock.expectOne(`${environment.apiUrl}/api/perfil-financeiro`).flush({
      idPerfil: 'perfil-real',
      tipoRenda: 'FIXA',
      rendaMensal: 6000,
      gastosFixosMensais: 1800,
      metaEconomiaMensal: 1200,
      tetoGastosGlobal: 4800,
    });
    httpMock
      .expectOne(`${environment.apiUrl}/api/configuracoes/preferencias`)
      .flush({ mensagem: 'Não encontrado' }, { status: 404, statusText: 'Not Found' });

    const contexto404 = await contexto404Promise;
    expect(contexto404.perfilFinanceiro?.rendaMensal).toBe(6000);
    expect(contexto404.preferencias.alertaTeto80).toBe(true);

    const contexto500Promise = firstValueFrom(service.carregarContextoInicial());
    httpMock.expectOne(`${environment.apiUrl}/api/perfil-financeiro`).flush({
      idPerfil: 'perfil-real',
      tipoRenda: 'FIXA',
      rendaMensal: 6000,
      gastosFixosMensais: 1800,
      metaEconomiaMensal: 1200,
      tetoGastosGlobal: 4800,
    });
    httpMock
      .expectOne(`${environment.apiUrl}/api/configuracoes/preferencias`)
      .flush({ mensagem: 'Erro interno' }, { status: 500, statusText: 'Internal Server Error' });

    await expect(contexto500Promise).rejects.toBeInstanceOf(HttpErrorResponse);
  });

  it('deve tratar 404 ou resposta vazia em GET /api/perfil-financeiro sem quebrar o forkJoin (RF16)', async () => {
    environment.useMocks = false;

    const contexto404Promise = firstValueFrom(service.carregarContextoInicial());
    httpMock
      .expectOne(`${environment.apiUrl}/api/perfil-financeiro`)
      .flush({ mensagem: 'Perfil não encontrado' }, { status: 404, statusText: 'Not Found' });
    httpMock.expectOne(`${environment.apiUrl}/api/configuracoes/preferencias`).flush({
      alertaTeto80: true,
      alertaTeto90: true,
      alertaTeto100: true,
      notificacaoExcessoTeto: true,
      alertaLimiteCategoria: true,
    });

    const contexto404 = await contexto404Promise;
    expect(contexto404.perfilFinanceiro).toBeNull();
    expect(contexto404.preferencias.alertaTeto80).toBe(true);

    const contextoVazioPromise = firstValueFrom(service.carregarContextoInicial());
    httpMock.expectOne(`${environment.apiUrl}/api/perfil-financeiro`).flush(null);
    httpMock.expectOne(`${environment.apiUrl}/api/configuracoes/preferencias`).flush({
      alertaTeto80: true,
      alertaTeto90: true,
      alertaTeto100: true,
      notificacaoExcessoTeto: true,
      alertaLimiteCategoria: true,
    });

    const contextoVazio = await contextoVazioPromise;
    expect(contextoVazio.perfilFinanceiro).toBeNull();
  });
});
