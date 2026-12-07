import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import { ContextoObjetivos } from '../models/objetivos-feature.model';
import { ObjetivosService } from './objetivos.service';

describe('ObjetivosService', () => {
  let service: ObjetivosService;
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
              idUsuario: 'user-objetivos-test',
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

    service = TestBed.inject(ObjetivosService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    environment.useMocks = useMocksOriginal;
    localStorage.clear();
  });

  it('deve persistir mock isolado e respeitar RF20, RF21, RD07 e RD08', async () => {
    const contextoInicial = await firstValueFrom(service.carregarContextoInicial());
    expect(contextoInicial.objetivos.length).toBe(2);
    expect(localStorage.getItem('budgeit_mock_objetivos_v1_user-objetivos-test')).toBeTruthy();

    // Total poupado fallback = 8400, distribuído inicial = 6000, poupado livre = 2400
    const aportado = await firstValueFrom(
      service.adicionarValor('obj-mock-2', { valor: 1000 })
    );
    expect(aportado.valorGuardado).toBe(1800);

    // RD07: tentar aportar mais do que o poupado livre restante (1400) deve falhar
    await expect(
      firstValueFrom(service.adicionarValor('obj-mock-2', { valor: 1500 }))
    ).rejects.toThrow(/poupado livre/i);

    // RD08: definir outro objetivo como objetivo final desmarca o anterior
    await firstValueFrom(service.definirObjetivoFinal('obj-mock-2'));
    const aposTroca = await firstValueFrom(service.carregarContextoInicial());
    expect(aposTroca.objetivos.filter((item) => item.objetivoFinal).map((i) => i.idObjetivo)).toEqual([
      'obj-mock-2',
    ]);

    // RF20 + RF21: criar novo e remover devolve valor guardado ao poupado livre
    const criado = await firstValueFrom(
      service.criarObjetivo({
        categoriaObjetivo: 'LAZER_E_VIAGENS',
        valorObjetivo: 4500,
        dataLimite: '2028-12-07',
        motivo: '  Viagem em família  ',
        objetivoFinal: false,
      })
    );
    expect(criado.motivo).toBe('Viagem em família');
    expect(criado.valorGuardado).toBe(0);

    await firstValueFrom(service.removerObjetivo('obj-mock-1'));
    const aposRemocao = await firstValueFrom(service.carregarContextoInicial());
    expect(aposRemocao.objetivos.some((item) => item.idObjetivo === 'obj-mock-1')).toBe(false);
  });

  it('deve definir o primeiro objetivo automaticamente como objetivo final quando a conta não tiver objetivos', async () => {
    localStorage.setItem('budgeit_mock_objetivos_v1_user-objetivos-test', JSON.stringify([]));

    const primeiro = await firstValueFrom(
      service.criarObjetivo({
        categoriaObjetivo: 'MORADIA_E_BENS',
        valorObjetivo: 50000,
        dataLimite: '2031-12-07',
        motivo: 'Entrada do apartamento',
        objetivoFinal: false,
      })
    );

    expect(primeiro.objetivoFinal).toBe(true);
  });

  it('deve consumir endpoints REST alinhados ao PRJ4 e adaptar DTO legado quando useMocks for false', () => {
    environment.useMocks = false;

    let resultadoContexto: ContextoObjetivos | null = null;
    service.carregarContextoInicial().subscribe((res) => {
      resultadoContexto = res;
    });

    const reqObj = httpMock.expectOne(`${environment.apiUrl}/api/objetivos`);
    expect(reqObj.request.method).toBe('GET');
    reqObj.flush([
      {
        id: 'obj-java-1',
        nome: 'Moradia e Bens',
        valorObjetivo: 80000,
        valorAcumulado: 12000,
        prazo: '2031-05-10',
        motivacao: 'Comprar casa própria',
        objetivoFinal: true,
      },
    ]);

    const reqResumos = httpMock.expectOne(`${environment.apiUrl}/api/resumos-mensais`);
    expect(reqResumos.request.method).toBe('GET');
    reqResumos.flush([]);

    expect(resultadoContexto).not.toBeNull();
    expect(resultadoContexto!.objetivos[0]).toEqual({
      idObjetivo: 'obj-java-1',
      categoriaObjetivo: 'MORADIA_E_BENS',
      valorObjetivo: 80000,
      valorGuardado: 12000,
      dataLimite: '2031-05-10',
      motivo: 'Comprar casa própria',
      objetivoFinal: true,
    });

    service
      .criarObjetivo({
        categoriaObjetivo: 'MOBILIDADE',
        valorObjetivo: 25000,
        dataLimite: '2028-12-07',
        motivo: 'Trocar o carro',
        objetivoFinal: false,
      })
      .subscribe();

    const reqPost = httpMock.expectOne(`${environment.apiUrl}/api/objetivos`);
    expect(reqPost.request.method).toBe('POST');
    expect(reqPost.request.body).toEqual({
      categoriaObjetivo: 'MOBILIDADE',
      valorObjetivo: 25000,
      dataLimite: '2028-12-07',
      motivo: 'Trocar o carro',
      objetivoFinal: false,
    });
    reqPost.flush({ idObjetivo: 'obj-novo', valorGuardado: 0, ...reqPost.request.body });

    service.adicionarValor('obj-novo', { valor: 500 }).subscribe();
    const reqAporte = httpMock.expectOne(
      `${environment.apiUrl}/api/objetivos/obj-novo/adicionar-valor`
    );
    expect(reqAporte.request.method).toBe('PATCH');
    expect(reqAporte.request.body).toEqual({ valor: 500 });
    reqAporte.flush({
      idObjetivo: 'obj-novo',
      categoriaObjetivo: 'MOBILIDADE',
      valorObjetivo: 25000,
      valorGuardado: 500,
      dataLimite: '2028-12-07',
      motivo: 'Trocar o carro',
      objetivoFinal: false,
    });

    service.definirObjetivoFinal('obj-novo').subscribe();
    const reqFinal = httpMock.expectOne(
      `${environment.apiUrl}/api/objetivos/obj-novo/objetivo-final`
    );
    expect(reqFinal.request.method).toBe('PATCH');
    reqFinal.flush({
      idObjetivo: 'obj-novo',
      categoriaObjetivo: 'MOBILIDADE',
      valorObjetivo: 25000,
      valorGuardado: 500,
      dataLimite: '2028-12-07',
      motivo: 'Trocar o carro',
      objetivoFinal: true,
    });

    service.removerObjetivo('obj-novo').subscribe();
    const reqDel = httpMock.expectOne(`${environment.apiUrl}/api/objetivos/obj-novo`);
    expect(reqDel.request.method).toBe('DELETE');
    reqDel.flush(null);
  });
});
