import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import { DespesasService } from './despesas.service';

describe('DespesasService', () => {
  let service: DespesasService;
  let httpMock: HttpTestingController;
  const useMocksOriginal = environment.useMocks;

  beforeEach(() => {
    localStorage.clear();
    environment.useMocks = true;

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            usuarioAtual: signal({
              idUsuario: 'user-despesas-test',
              nomeUsuario: 'Ana',
              sobrenomeUsuario: 'Souza',
              emailUsuario: 'ana@budgeit.com',
              emailVerificado: true,
              dataCriacao: '2026-01-01T00:00:00.000Z',
            }).asReadonly(),
          },
        },
      ],
    });

    service = TestBed.inject(DespesasService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    environment.useMocks = useMocksOriginal;
    localStorage.clear();
  });

  it('deve isolar o mock em chave própria no localStorage e suportar CRUD completo', async () => {
    const contextoInicial = await firstValueFrom(service.carregarContextoInicial());
    expect(contextoInicial.categorias.length).toBeGreaterThanOrEqual(6);
    expect(localStorage.getItem('budgeit_mock_despesas_v1_user-despesas-test')).toBeTruthy();

    const criada = await firstValueFrom(
      service.criarDespesa({
        valorDespesa: 85.5,
        dataDespesa: '2026-10-15',
        essencial: true,
        observacao: '  Farmácia do bairro  ',
        tags: ['#Saude', 'saude', 'mensal'],
        idCategoria: 'cat-saude',
        idDependente: null,
      })
    );

    expect(criada.observacao).toBe('Farmácia do bairro');
    expect(criada.tags).toEqual(['saude', 'mensal']);

    const atualizada = await firstValueFrom(
      service.atualizarDespesa(criada.idDespesa, {
        valorDespesa: 95,
        dataDespesa: '2026-10-15',
        essencial: false,
        observacao: 'Farmácia ajustada',
        tags: ['saude'],
        idCategoria: 'cat-saude',
        idDependente: 'dep-maria',
      })
    );

    expect(atualizada.valorDespesa).toBe(95);
    expect(atualizada.essencial).toBe(false);
    expect(atualizada.idDependente).toBe('dep-maria');

    await firstValueFrom(service.excluirDespesa(criada.idDespesa));
    const aposExclusao = await firstValueFrom(service.listarDespesas());
    expect(aposExclusao.some((item) => item.idDespesa === criada.idDespesa)).toBe(false);
  });

  it('deve chamar os endpoints REST alinhados ao PRJ4 quando useMocks for false', () => {
    environment.useMocks = false;

    service.criarDespesa({
      valorDespesa: 120,
      dataDespesa: '2026-10-18',
      essencial: true,
      observacao: 'Supermercado',
      tags: ['casa'],
      idCategoria: 'cat-alimentacao',
      idDependente: null,
    }).subscribe();

    const reqPost = httpMock.expectOne(`${environment.apiUrl}/api/despesas`);
    expect(reqPost.request.method).toBe('POST');
    expect(reqPost.request.body).toEqual({
      valorDespesa: 120,
      dataDespesa: '2026-10-18',
      essencial: true,
      observacao: 'Supermercado',
      tags: ['casa'],
      idCategoria: 'cat-alimentacao',
      idDependente: null,
    });
    reqPost.flush({ idDespesa: 'novo-1', ...reqPost.request.body });
  });

  it('deve consultar contexto inicial, filtros, resumos, PUT e DELETE com normalização quando useMocks for false', async () => {
    environment.useMocks = false;

    const contextoPromise = firstValueFrom(service.carregarContextoInicial());
    httpMock.expectOne(`${environment.apiUrl}/api/categorias`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/dependentes`).flush([
      {
        idDependente: 'dep-1',
        nomeDependente: 'Thor',
        tipoDependente: 'Pet',
        tipoAnimal: 'Cachorro',
        generoPet: 'Macho',
        gastosFixosMensais: 200,
      },
    ]);
    httpMock.expectOne(`${environment.apiUrl}/api/perfil-financeiro`).flush({
      idPerfil: 'perfil-1',
      tipoRenda: 'FIXA',
      rendaMensal: 5000,
      gastosFixosMensais: 1500,
      metaEconomiaMensal: 1000,
      tetoGastosGlobal: 4000,
    });
    httpMock.expectOne(`${environment.apiUrl}/api/resumos-mensais`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/despesas`).flush([
      {
        idDespesa: 'desp-1',
        valorDespesa: '150.50',
        dataDespesa: '2026-12-05',
        essencial: true,
        observacao: 'Mercado',
        tags: null,
        idCategoria: 'cat-1',
      },
    ]);

    const contexto = await contextoPromise;
    expect(contexto.dependentes[0].tipoDependente).toBe('PET');
    expect(contexto.despesas[0].tags).toEqual([]);
    expect(contexto.despesas[0].valorDespesa).toBe(150.5);

    const filtroPromise = firstValueFrom(
      service.listarDespesas({
        mesReferencia: '2026-12',
        idDependente: 'dep-1',
        idCategoria: 'cat-1',
        essencial: true,
        tag: '#Casa',
      })
    );
    const reqFiltro = httpMock.expectOne(
      (req) =>
        req.url === `${environment.apiUrl}/api/despesas` &&
        req.params.get('mesReferencia') === '2026-12' &&
        req.params.get('idDependente') === 'dep-1' &&
        req.params.get('idCategoria') === 'cat-1' &&
        req.params.get('essencial') === 'true' &&
        req.params.get('tag') === 'casa'
    );
    expect(reqFiltro.request.method).toBe('GET');
    reqFiltro.flush([]);
    await filtroPromise;

    const resumosPromise = firstValueFrom(service.listarResumosMensais());
    const reqResumos = httpMock.expectOne(`${environment.apiUrl}/api/resumos-mensais`);
    expect(reqResumos.request.method).toBe('GET');
    reqResumos.flush([]);
    await resumosPromise;

    const putPromise = firstValueFrom(
      service.atualizarDespesa('desp/1', {
        valorDespesa: 99.99,
        dataDespesa: '2026-12-06',
        essencial: false,
        observacao: 'Cinema',
        tags: ['lazer'],
        idCategoria: 'cat-lazer',
        idDependente: null,
      })
    );
    const reqPut = httpMock.expectOne(`${environment.apiUrl}/api/despesas/desp%2F1`);
    expect(reqPut.request.method).toBe('PUT');
    reqPut.flush({ idDespesa: 'desp/1', ...reqPut.request.body });
    await putPromise;

    const deletePromise = firstValueFrom(service.excluirDespesa('desp/1'));
    const reqDelete = httpMock.expectOne(`${environment.apiUrl}/api/despesas/desp%2F1`);
    expect(reqDelete.request.method).toBe('DELETE');
    reqDelete.flush(null);
    await deletePromise;
  });

  it('deve tratar 404 ou resposta vazia em GET /api/perfil-financeiro sem quebrar o forkJoin (RF16)', async () => {
    environment.useMocks = false;

    const contexto404Promise = firstValueFrom(service.carregarContextoInicial());
    httpMock.expectOne(`${environment.apiUrl}/api/categorias`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/dependentes`).flush([]);
    httpMock
      .expectOne(`${environment.apiUrl}/api/perfil-financeiro`)
      .flush({ mensagem: 'Perfil não encontrado' }, { status: 404, statusText: 'Not Found' });
    httpMock.expectOne(`${environment.apiUrl}/api/resumos-mensais`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/despesas`).flush([]);

    const contexto404 = await contexto404Promise;
    expect(contexto404.perfilFinanceiro).toBeNull();

    const contextoVazioPromise = firstValueFrom(service.carregarContextoInicial());
    httpMock.expectOne(`${environment.apiUrl}/api/categorias`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/dependentes`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/perfil-financeiro`).flush(null);
    httpMock.expectOne(`${environment.apiUrl}/api/resumos-mensais`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/despesas`).flush([]);

    const contextoVazio = await contextoVazioPromise;
    expect(contextoVazio.perfilFinanceiro).toBeNull();

    const erro500Promise = firstValueFrom(service.carregarContextoInicial()).then(
      () => null,
      (erro: unknown) => erro
    );
    httpMock.expectOne(`${environment.apiUrl}/api/categorias`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/dependentes`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/resumos-mensais`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/despesas`).flush([]);
    httpMock
      .expectOne(`${environment.apiUrl}/api/perfil-financeiro`)
      .flush({ mensagem: 'Erro interno' }, { status: 500, statusText: 'Internal Server Error' });

    const erro500 = await erro500Promise;
    expect(erro500).toMatchObject({ status: 500 });
  });

  it('deve chamar POST /api/despesas/validar-teto e mapear resposta para ImpactoTetoDespesa (RF09)', async () => {
    environment.useMocks = false;

    const validacaoPromise = firstValueFrom(
      service.validarTeto({
        valorDespesa: 350.556,
        dataDespesa: ' 2026-12-10 ',
        idCategoria: 'cat-alim',
        idDespesaIgnorada: null,
      })
    );

    const req = httpMock.expectOne(`${environment.apiUrl}/api/despesas/validar-teto`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      valorDespesa: 350.56,
      dataDespesa: '2026-12-10',
      idCategoria: 'cat-alim',
      idDespesaIgnorada: null,
    });

    req.flush({
      mesReferencia: '2026-12',
      idCategoria: 'cat-alim',
      nomeCategoria: 'Alimentação',
      limiteCategoria: 1000,
      gastoAtualCategoria: 750,
      gastoProjetadoCategoria: 1100.56,
      excessoCategoria: 100.56,
      percentualCategoria: 110.06,
      tetoCategoriaAtingido: true,
      tetoCategoriaUltrapassado: true,
      tetoGlobal: 4000,
      gastoAtualGlobal: 3200,
      gastoProjetadoGlobal: 3550.56,
      excessoGlobal: 0,
      percentualGlobal: 88.76,
      tetoGlobalAtingido: false,
      tetoGlobalUltrapassado: false,
      requerConfirmacao: true,
      alertas: ['Teto da categoria Alimentação será ultrapassado em R$ 100.56.'],
    });

    const impacto = await validacaoPromise;
    expect(impacto.mesReferencia).toBe('2026-12');
    expect(impacto.categoriaNome).toBe('Alimentação');
    expect(impacto.categoria?.status).toBe('ULTRAPASSADO');
    expect(impacto.categoria?.valorExcedido).toBe(100.56);
    expect(impacto.global.status).toBe('OK');
    expect(impacto.requerConfirmacao).toBe(true);
  });

  it('deve aplicar RD04 no mock de resumos para renda VARIAVEL somando apenas rendas lançadas no mês', async () => {
    environment.useMocks = true;
    const chaveMock = 'budgeit_mock_despesas_v1_user-despesas-test';
    await firstValueFrom(service.carregarContextoInicial());

    const estadoSalvo = JSON.parse(localStorage.getItem(chaveMock) ?? '{}') as {
      perfilFinanceiro: { tipoRenda: string; rendaMensal: number };
    };
    estadoSalvo.perfilFinanceiro.tipoRenda = 'VARIAVEL';
    estadoSalvo.perfilFinanceiro.rendaMensal = 6500;
    localStorage.setItem(chaveMock, JSON.stringify(estadoSalvo));

    await firstValueFrom(
      service.criarDespesa({
        valorDespesa: 200,
        dataDespesa: '2026-11-10',
        essencial: true,
        observacao: 'Compra sem renda lançada',
        tags: [],
        idCategoria: 'cat-saude',
        idDependente: null,
      })
    );

    let resumos = await firstValueFrom(service.listarResumosMensais());
    let resumoNov = resumos.find((item) => item.mesReferencia === '2026-11');
    expect(resumoNov?.rendaTotal).toBe(0);
    expect(resumoNov?.valorPoupado).toBe(-200);

    localStorage.setItem(
      'budgeit_mock_rendas',
      JSON.stringify([
        {
          idRenda: 'r-1',
          descricaoRenda: 'Freela',
          valorRenda: 1500,
          dataRenda: '2026-11-05',
          tipoRenda: 'VARIAVEL',
        },
        {
          idRenda: 'r-outro-mes',
          descricaoRenda: 'Outro mês',
          valorRenda: 900,
          dataRenda: '2026-10-05',
          tipoRenda: 'VARIAVEL',
        },
      ])
    );

    await firstValueFrom(
      service.criarDespesa({
        valorDespesa: 100,
        dataDespesa: '2026-11-12',
        essencial: false,
        observacao: 'Lazer com renda lançada',
        tags: [],
        idCategoria: 'cat-lazer',
        idDependente: null,
      })
    );

    resumos = await firstValueFrom(service.listarResumosMensais());
    resumoNov = resumos.find((item) => item.mesReferencia === '2026-11');
    expect(resumoNov?.rendaTotal).toBe(1500);
    expect(resumoNov?.totalDespesas).toBe(300);
    expect(resumoNov?.valorPoupado).toBe(1200);
  });
});
