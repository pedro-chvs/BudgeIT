import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  calcularRendaTotalDoMes,
  RendaService,
  RendasMesResumo,
  somarRendasLancadas,
} from './renda.service';

describe('RendaService', () => {
  let service: RendaService;
  let httpMock: HttpTestingController;
  const originalUseMocks = environment.useMocks;

  beforeEach(() => {
    localStorage.clear();
    environment.useMocks = false;

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(RendaService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    environment.useMocks = originalUseMocks;
  });

  it('deve chamar GET /api/rendas/resumo?mesReferencia=YYYY-MM e normalizar resposta quando useMocks for false', async () => {
    const promise = firstValueFrom(service.listarPorMes(' 2026-12 '));

    const req = httpMock.expectOne(
      (request) =>
        request.url === `${environment.apiUrl}/api/rendas/resumo` &&
        request.params.get('mesReferencia') === '2026-12'
    );
    expect(req.request.method).toBe('GET');

    req.flush({
      mesReferencia: '2026-12',
      perfil: {
        idPerfil: 'perfil-1',
        tipoRenda: 'Fixa',
        rendaMensal: '4500.00',
        gastosFixosMensais: '1800.00',
        metaEconomiaMensal: '900.00',
        tetoGastosGlobal: '3600.00',
      },
      rendas: [
        {
          idRenda: 'renda-1',
          descricaoRenda: 'Freela API',
          valorRenda: '1250.55',
          dataRenda: '2026-12-10',
          tipoRenda: 'Variável',
        },
      ],
      totalLancadoNoMes: '1250.55',
      rendaTotalDoMes: '5750.55',
    } as unknown as RendasMesResumo);

    const resumo = await promise;
    expect(resumo.perfil.tipoRenda).toBe('FIXA');
    expect(resumo.rendas[0].tipoRenda).toBe('VARIAVEL');
    expect(resumo.rendas[0].valorRenda).toBe(1250.55);
    expect(resumo.rendaTotalDoMes).toBe(5750.55);
  });

  it('deve enviar POST, PUT e DELETE em /api/rendas com payload normalizado e ID codificado', async () => {
    const criarPromise = firstValueFrom(
      service.criar({
        descricaoRenda: '  Bônus semestral  ',
        valorRenda: 1500.556,
        dataRenda: ' 2026-12-15 ',
        tipoRenda: 'VARIAVEL',
      })
    );

    const reqPost = httpMock.expectOne(`${environment.apiUrl}/api/rendas`);
    expect(reqPost.request.method).toBe('POST');
    expect(reqPost.request.body).toEqual({
      descricaoRenda: 'Bônus semestral',
      valorRenda: 1500.56,
      dataRenda: '2026-12-15',
      tipoRenda: 'VARIAVEL',
    });
    reqPost.flush({ idRenda: 'renda/01', ...reqPost.request.body });
    const criada = await criarPromise;
    expect(criada.idRenda).toBe('renda/01');

    const atualizarPromise = firstValueFrom(
      service.atualizar('renda/01', {
        descricaoRenda: '  Bônus ajustado  ',
        valorRenda: 1800.124,
        dataRenda: '2026-12-16',
        tipoRenda: 'FIXA',
      })
    );

    const reqPut = httpMock.expectOne(`${environment.apiUrl}/api/rendas/renda%2F01`);
    expect(reqPut.request.method).toBe('PUT');
    expect(reqPut.request.body).toEqual({
      descricaoRenda: 'Bônus ajustado',
      valorRenda: 1800.12,
      dataRenda: '2026-12-16',
      tipoRenda: 'FIXA',
    });
    reqPut.flush({ idRenda: 'renda/01', ...reqPut.request.body });
    const atualizada = await atualizarPromise;
    expect(atualizada.valorRenda).toBe(1800.12);

    const excluirPromise = firstValueFrom(service.excluir('renda/01'));
    const reqDelete = httpMock.expectOne(`${environment.apiUrl}/api/rendas/renda%2F01`);
    expect(reqDelete.request.method).toBe('DELETE');
    reqDelete.flush(null);
    await excluirPromise;
  });

  it('deve aplicar RD04 corretamente para renda FIXA e VARIAVEL e suportar CRUD no modo mock', async () => {
    const lancamentos = [
      {
        idRenda: 'r-1',
        descricaoRenda: 'Freela',
        valorRenda: 1000,
        dataRenda: '2026-12-05',
        tipoRenda: 'VARIAVEL' as const,
      },
    ];
    expect(somarRendasLancadas(lancamentos)).toBe(1000);
    expect(calcularRendaTotalDoMes('FIXA', 4500, lancamentos)).toBe(5500);
    expect(calcularRendaTotalDoMes('VARIAVEL', 4500, lancamentos)).toBe(1000);

    environment.useMocks = true;
    const criada = await firstValueFrom(
      service.criar({
        descricaoRenda: 'Consultoria',
        valorRenda: 950,
        dataRenda: '2026-12-20',
        tipoRenda: 'VARIAVEL',
      })
    );

    const resumo = await firstValueFrom(service.listarPorMes('2026-12', 'VARIAVEL'));
    expect(resumo.rendas.some((item) => item.idRenda === criada.idRenda)).toBe(true);

    await firstValueFrom(service.excluir(criada.idRenda));
    const aposExclusao = await firstValueFrom(service.listarPorMes('2026-12', 'VARIAVEL'));
    expect(aposExclusao.rendas.some((item) => item.idRenda === criada.idRenda)).toBe(false);
  });
});
