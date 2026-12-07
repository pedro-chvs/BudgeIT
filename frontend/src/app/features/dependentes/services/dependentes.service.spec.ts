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
});
