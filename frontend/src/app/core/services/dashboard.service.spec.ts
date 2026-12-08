import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ResumoMensal } from '../models/resumo-mensal.model';
import {
  calcularPoupadoDoMes,
  calcularTotalPoupadoAcumulado,
  DashboardResumoData,
  DashboardService,
} from './dashboard.service';

describe('DashboardService', () => {
  let service: DashboardService;
  let httpMock: HttpTestingController;
  const originalUseMocks = environment.useMocks;

  beforeEach(() => {
    environment.useMocks = false;

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(DashboardService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    environment.useMocks = originalUseMocks;
  });

  it('deve consultar GET /api/dashboard/resumo e normalizar a resposta quando useMocks for false', async () => {
    const promise = firstValueFrom(service.obterDadosDashboard());

    const req = httpMock.expectOne(`${environment.apiUrl}/api/dashboard/resumo`);
    expect(req.request.method).toBe('GET');

    req.flush({
      perfil: {
        idPerfil: 'perfil-1',
        tipoRenda: 'Variável',
        rendaMensal: '5200.50',
        gastosFixosMensais: '1900.00',
        metaEconomiaMensal: '1000.00',
        tetoGastosGlobal: '4200.50',
      },
      resumoAtual: {
        idResumo: 'res-atual',
        mesReferencia: '2026-12',
        rendaTotal: '5200.50',
        totalDespesas: '3100.25',
        totalGastosFixos: '1900.00',
        valorPoupado: '2100.25',
        totalEssenciais: '2100.00',
        totalNaoEssenciais: '1000.25',
      },
      historicoResumos: [
        {
          idResumo: 'res-ant',
          mesReferencia: '2026-11',
          rendaTotal: 4500,
          totalDespesas: 4900,
          totalGastosFixos: 1900,
          valorPoupado: -400,
          totalEssenciais: 3000,
          totalNaoEssenciais: 1900,
        },
      ],
      mesesEncerradosNoAcesso: ['2026-11'],
      totalPoupadoAcumulado: '1700.25',
      saldoMesAtual: '2100.25',
    } as unknown as DashboardResumoData);

    const dados = await promise;
    expect(dados.perfil.tipoRenda).toBe('VARIAVEL');
    expect(dados.perfil.rendaMensal).toBe(5200.5);
    expect(dados.resumoAtual.valorPoupado).toBe(2100.25);
    expect(dados.historicoResumos[0].valorPoupado).toBe(-400);
    expect(dados.totalPoupadoAcumulado).toBe(1700.25);
    expect(dados.saldoMesAtual).toBe(2100.25);
  });

  it('deve propagar erro HTTP quando GET /api/dashboard/resumo falhar', async () => {
    const promise = firstValueFrom(service.obterDadosDashboard());

    const req = httpMock.expectOne(`${environment.apiUrl}/api/dashboard/resumo`);
    req.flush({ mensagem: 'Erro interno' }, { status: 500, statusText: 'Internal Server Error' });

    await expect(promise).rejects.toBeInstanceOf(HttpErrorResponse);
  });

  it('deve retornar cenários simulados quando environment.useMocks for true', async () => {
    environment.useMocks = true;

    const padrao = await firstValueFrom(service.obterDadosDashboard('padrao'));
    expect(padrao.resumoAtual.valorPoupado).toBeGreaterThan(0);

    const negativo = await firstValueFrom(service.obterDadosDashboard('mes-negativo'));
    expect(negativo.resumoAtual.valorPoupado).toBeLessThan(0);

    const pendentes = await firstValueFrom(service.obterDadosDashboard('meses-pendentes'));
    expect(pendentes.mesesEncerradosNoAcesso).toHaveLength(2);
  });

  it('deve calcular poupado mensal (incluindo negativo) e recalcular resumo encerrado (RD05/RF22)', () => {
    expect(calcularPoupadoDoMes(4500, 5150)).toBe(-650);

    const resumos: ResumoMensal[] = [
      {
        idResumo: 'r-1',
        mesReferencia: '2026-10',
        rendaTotal: 4500,
        totalDespesas: 3500,
        totalGastosFixos: 1850,
        valorPoupado: 1000,
        totalEssenciais: 2500,
        totalNaoEssenciais: 1000,
      },
      {
        idResumo: 'r-2',
        mesReferencia: '2026-11',
        rendaTotal: 4500,
        totalDespesas: 4900,
        totalGastosFixos: 1850,
        valorPoupado: -400,
        totalEssenciais: 2900,
        totalNaoEssenciais: 2000,
      },
    ];

    expect(calcularTotalPoupadoAcumulado(resumos)).toBe(600);

    const recalculados = service.recalcularResumoMes(resumos, 'r-2', {
      rendaTotal: 4500,
      totalDespesas: 4000,
      totalEssenciais: 2500,
      totalNaoEssenciais: 1500,
    });
    expect(recalculados[1].valorPoupado).toBe(500);
    expect(calcularTotalPoupadoAcumulado(recalculados)).toBe(1500);
  });
});
