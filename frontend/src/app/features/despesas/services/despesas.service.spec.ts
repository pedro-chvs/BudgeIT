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
});
