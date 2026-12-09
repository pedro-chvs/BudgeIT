import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import { DependentesService } from './dependentes.service';

describe('DependentesService', () => {
  let service: DependentesService;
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
              idUsuario: 'user-dep-test',
              nomeUsuario: 'Ana',
              sobrenomeUsuario: 'Souza',
              emailUsuario: 'ana@budgeit.com',
              emailVerificado: true,
              estadoCivil: 'SOLTEIRO' as const,
              dataCriacao: '2026-01-01T00:00:00.000Z',
            }).asReadonly(),
          },
        },
      ],
    });

    service = TestBed.inject(DependentesService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    environment.useMocks = useMocksOriginal;
    localStorage.clear();
  });

  it('deve suportar CRUD completo no mock sem alterar valorPoupado (RF02/RD06)', async () => {
    const inicial = await firstValueFrom(service.carregarContextoInicial());
    const poupadoAntes = inicial.resumosMensais.at(-1)?.valorPoupado;

    const criado = await firstValueFrom(
      service.criarDependente({
        nomeDependente: '  Luna  ',
        tipoDependente: 'PET',
        grauParentesco: null,
        tipoAnimal: 'GATO',
        genero: null,
        generoPet: 'FEMEA',
        gastosFixosMensais: 180,
      })
    );

    expect(criado.nomeDependente).toBe('Luna');
    expect(criado.tipoDependente).toBe('PET');

    const atualizado = await firstValueFrom(
      service.atualizarDependente(criado.idDependente, {
        nomeDependente: 'Luna Silva',
        tipoDependente: 'PET',
        grauParentesco: null,
        tipoAnimal: 'GATO',
        genero: null,
        generoPet: 'FEMEA',
        gastosFixosMensais: 220,
      })
    );
    expect(atualizado.nomeDependente).toBe('Luna Silva');
    expect(atualizado.gastosFixosMensais).toBe(220);

    const aposUpdate = await firstValueFrom(service.carregarContextoInicial());
    expect(aposUpdate.resumosMensais.at(-1)?.valorPoupado).toBe(poupadoAntes);
    expect(aposUpdate.resumoPerfil.estadoCivil).toBe('Solteiro(a)');

    await firstValueFrom(service.removerDependente(criado.idDependente));
    const aposRemocao = await firstValueFrom(service.carregarContextoInicial());
    expect(
      aposRemocao.dependentes.some((item) => item.idDependente === criado.idDependente)
    ).toBe(false);
  });

  it('deve enviar payload PRJ4 (tipoDependente PESSOA | PET) nos endpoints REST quando useMocks for false', () => {
    environment.useMocks = false;

    const payload = {
      nomeDependente: 'Lucas',
      tipoDependente: 'PESSOA' as const,
      grauParentesco: 'FILHO' as const,
      tipoAnimal: null,
      genero: 'MASCULINO' as const,
      generoPet: null,
      gastosFixosMensais: 500,
    };

    service.criarDependente(payload).subscribe();
    const reqPost = httpMock.expectOne(`${environment.apiUrl}/api/dependentes`);
    expect(reqPost.request.method).toBe('POST');
    expect(reqPost.request.body).toEqual(payload);
    reqPost.flush({ idDependente: 'dep-lucas', ...payload });

    service.removerDependente('dep-lucas').subscribe();
    const reqDelete = httpMock.expectOne(`${environment.apiUrl}/api/dependentes/dep-lucas`);
    expect(reqDelete.request.method).toBe('DELETE');
    reqDelete.flush(null);
  });

  it('deve carregar contexto inicial e enviar PUT /api/dependentes/{id} quando useMocks for false', async () => {
    environment.useMocks = false;

    const contextoPromise = firstValueFrom(service.carregarContextoInicial());
    httpMock.expectOne(`${environment.apiUrl}/api/dependentes`).flush([
      {
        idDependente: 'dep-1',
        nomeDependente: 'Maria',
        tipoDependente: 'PESSOA',
        grauParentesco: 'FILHO',
        genero: 'FEMININO',
        gastosFixosMensais: 450,
      },
    ]);
    httpMock.expectOne(`${environment.apiUrl}/api/despesas`).flush([
      {
        idDespesa: 'd-1',
        valorDespesa: 120,
        dataDespesa: '2026-12-03',
        essencial: true,
        observacao: 'Material',
        tags: null,
        idCategoria: 'cat-1',
      },
    ]);
    httpMock.expectOne(`${environment.apiUrl}/api/categorias`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/perfil-financeiro`).flush({
      idPerfil: 'perfil-1',
      tipoRenda: 'FIXA',
      rendaMensal: 6000,
      gastosFixosMensais: 1800,
      metaEconomiaMensal: 1200,
      tetoGastosGlobal: 4800,
    });
    httpMock.expectOne(`${environment.apiUrl}/api/resumos-mensais`).flush([]);

    const contexto = await contextoPromise;
    expect(contexto.dependentes[0].nomeDependente).toBe('Maria');
    expect(contexto.despesas[0].tags).toEqual([]);
    expect(contexto.resumoPerfil.rendaMensal).toBe(6000);

    const putPromise = firstValueFrom(
      service.atualizarDependente('dep/1', {
        nomeDependente: '  Maria Clara  ',
        tipoDependente: 'PESSOA',
        grauParentesco: 'FILHO',
        tipoAnimal: 'CACHORRO',
        genero: 'FEMININO',
        generoPet: 'FEMEA',
        gastosFixosMensais: 500,
      })
    );
    const reqPut = httpMock.expectOne(`${environment.apiUrl}/api/dependentes/dep%2F1`);
    expect(reqPut.request.method).toBe('PUT');
    expect(reqPut.request.body).toEqual({
      nomeDependente: 'Maria Clara',
      tipoDependente: 'PESSOA',
      grauParentesco: 'FILHO',
      tipoAnimal: null,
      genero: 'FEMININO',
      generoPet: null,
      gastosFixosMensais: 500,
    });
    reqPut.flush({ idDependente: 'dep/1', ...reqPut.request.body });
    const atualizado = await putPromise;
    expect(atualizado.nomeDependente).toBe('Maria Clara');
  });

  it('deve tratar 404 ou resposta vazia em GET /api/perfil-financeiro sem quebrar o forkJoin (RF16)', async () => {
    environment.useMocks = false;

    const contexto404Promise = firstValueFrom(service.carregarContextoInicial());
    httpMock.expectOne(`${environment.apiUrl}/api/dependentes`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/despesas`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/categorias`).flush([]);
    httpMock
      .expectOne(`${environment.apiUrl}/api/perfil-financeiro`)
      .flush({ mensagem: 'Perfil não encontrado' }, { status: 404, statusText: 'Not Found' });
    httpMock.expectOne(`${environment.apiUrl}/api/resumos-mensais`).flush([]);

    const contexto404 = await contexto404Promise;
    expect(contexto404.perfilFinanceiro).toBeNull();
    expect(contexto404.resumoPerfil.rendaMensal).toBeNull();
    expect(contexto404.resumoPerfil.tipoRenda).toBeNull();

    const contextoVazioPromise = firstValueFrom(service.carregarContextoInicial());
    httpMock.expectOne(`${environment.apiUrl}/api/dependentes`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/despesas`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/categorias`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/perfil-financeiro`).flush(null);
    httpMock.expectOne(`${environment.apiUrl}/api/resumos-mensais`).flush([]);

    const contextoVazio = await contextoVazioPromise;
    expect(contextoVazio.perfilFinanceiro).toBeNull();

    const erro500Promise = firstValueFrom(service.carregarContextoInicial()).then(
      () => null,
      (erro: unknown) => erro
    );
    httpMock.expectOne(`${environment.apiUrl}/api/dependentes`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/despesas`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/categorias`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/resumos-mensais`).flush([]);
    httpMock
      .expectOne(`${environment.apiUrl}/api/perfil-financeiro`)
      .flush({ mensagem: 'Erro interno' }, { status: 500, statusText: 'Internal Server Error' });

    const erro500 = await erro500Promise;
    expect(erro500).toMatchObject({ status: 500 });
  });
});
