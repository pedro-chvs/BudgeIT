import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CATEGORIAS_PADRAO } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { CategoriasService } from './categorias.service';

describe('CategoriasService', () => {
  let service: CategoriasService;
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
              idUsuario: 'user-categorias-test',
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

    service = TestBed.inject(CategoriasService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    environment.useMocks = useMocksOriginal;
    localStorage.clear();
  });

  it('deve fornecer as 6 categorias padrão (RF03), criar personalizada (RF04) e atualizar teto (RF05) no mock', async () => {
    const contexto = await firstValueFrom(service.carregarContextoInicial());
    const nomesPadrao = contexto.categorias
      .filter((item) => !item.personalizada)
      .map((item) => item.nomeCategoria);

    expect(nomesPadrao).toEqual([...CATEGORIAS_PADRAO]);

    const nova = await firstValueFrom(
      service.criarCategoria({ nomeCategoria: '  Assinaturas  ', limiteMensal: 150 })
    );
    expect(nova.nomeCategoria).toBe('Assinaturas');
    expect(nova.limiteMensal).toBe(150);
    expect(nova.personalizada).toBe(true);

    const atualizada = await firstValueFrom(
      service.atualizarTetoCategoria(nova.idCategoria, { limiteMensal: 0 })
    );
    expect(atualizada.limiteMensal).toBe(0);
  });

  it('deve chamar os endpoints REST do PRJ4 quando useMocks for false', () => {
    environment.useMocks = false;

    service.criarCategoria({ nomeCategoria: 'Pets', limiteMensal: 300 }).subscribe();
    const reqPost = httpMock.expectOne(`${environment.apiUrl}/api/categorias`);
    expect(reqPost.request.method).toBe('POST');
    expect(reqPost.request.body).toEqual({ nomeCategoria: 'Pets', limiteMensal: 300 });
    reqPost.flush({
      idCategoria: 'cat-pets',
      nomeCategoria: 'Pets',
      limiteMensal: 300,
      personalizada: true,
    });

    service.atualizarTetoCategoria('cat-pets', { limiteMensal: 450 }).subscribe();
    const reqPut = httpMock.expectOne(`${environment.apiUrl}/api/categorias/cat-pets/teto`);
    expect(reqPut.request.method).toBe('PUT');
    expect(reqPut.request.body).toEqual({ limiteMensal: 450 });
    reqPut.flush({
      idCategoria: 'cat-pets',
      nomeCategoria: 'Pets',
      limiteMensal: 450,
      personalizada: true,
    });
  });

  it('deve carregar contexto inicial via forkJoin e normalizar respostas quando useMocks for false', async () => {
    environment.useMocks = false;

    const contextoPromise = firstValueFrom(service.carregarContextoInicial());
    httpMock.expectOne(`${environment.apiUrl}/api/categorias`).flush([
      {
        idCategoria: 'cat-1',
        nomeCategoria: 'Moradia',
        limiteMensal: '1800.00',
        personalizada: false,
      },
    ]);
    httpMock.expectOne(`${environment.apiUrl}/api/despesas`).flush([
      {
        idDespesa: 'd-1',
        valorDespesa: '400.00',
        dataDespesa: '2026-12-02',
        essencial: true,
        observacao: 'Condomínio',
        tags: null,
        idCategoria: 'cat-1',
      },
    ]);
    httpMock.expectOne(`${environment.apiUrl}/api/dependentes`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/api/resumos-mensais`).flush([]);

    const contexto = await contextoPromise;
    expect(contexto.categorias[0].limiteMensal).toBe(1800);
    expect(contexto.despesas[0].tags).toEqual([]);
  });
});
