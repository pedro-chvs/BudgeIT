import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import {
  DashboardResumoData,
  DashboardService,
  calcularPoupadoDoMes,
  calcularTotalPoupadoAcumulado,
} from '../../core/services/dashboard.service';
import { Dashboard } from './dashboard';

registerLocaleData(localePt);

describe('Dashboard', () => {
  let dadosMockResposta: DashboardResumoData;

  const mockDashboardService = {
    obterDadosDashboard: () => of(dadosMockResposta),
  };

  beforeEach(async () => {
    dadosMockResposta = {
      perfil: {
        idPerfil: 'perfil-1',
        tipoRenda: 'FIXA',
        rendaMensal: 4500,
        gastosFixosMensais: 1850,
        metaEconomiaMensal: 900,
        tetoGastosGlobal: 3600,
      },
      resumoAtual: {
        idResumo: 'resumo-atual',
        mesReferencia: '2026-12',
        rendaTotal: 4500,
        totalDespesas: 3250,
        totalGastosFixos: 1850,
        valorPoupado: 1250,
        totalEssenciais: 2200,
        totalNaoEssenciais: 1050,
      },
      historicoResumos: [
        {
          idResumo: 'resumo-ant-1',
          mesReferencia: '2026-11',
          rendaTotal: 4500,
          totalDespesas: 4920,
          totalGastosFixos: 1850,
          valorPoupado: -420,
          totalEssenciais: 2920,
          totalNaoEssenciais: 2000,
        },
      ],
      mesesEncerradosNoAcesso: ['2026-11'],
      totalPoupadoAcumulado: 830,
      saldoMesAtual: 1250,
    };

    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        provideRouter([]),
        { provide: DashboardService, useValue: mockDashboardService },
      ],
    }).compileComponents();
  });

  it('deve calcular corretamente o poupado positivo e negativo e abater do acumulado (RD05)', () => {
    expect(calcularPoupadoDoMes(4500, 3250)).toBe(1250);
    expect(calcularPoupadoDoMes(4500, 4920)).toBe(-420);

    const acumulado = calcularTotalPoupadoAcumulado([
      dadosMockResposta.resumoAtual,
      ...dadosMockResposta.historicoResumos,
    ]);
    expect(acumulado).toBe(830);
  });

  it('deve renderizar o resumo mensal, banner de encerramento (RF22) e histórico', () => {
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('h1')?.textContent).toContain('Resumo mensal');
    expect(element.querySelector('.closure-banner')?.textContent).toContain('Novembro de 2026');
    expect(element.querySelector('.history-table')?.textContent).toContain('Novembro de 2026');
  });

  it('deve destacar em vermelho quando o poupado do mês atual for negativo (RD05)', () => {
    dadosMockResposta = {
      ...dadosMockResposta,
      resumoAtual: {
        ...dadosMockResposta.resumoAtual,
        totalDespesas: 5150,
        valorPoupado: -650,
      },
      totalPoupadoAcumulado: -1070,
      saldoMesAtual: -650,
    };

    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    const cardsNegativos = element.querySelectorAll('.kpi-card-negative');
    const valoresNegativos = element.querySelectorAll('.kpi-value.value-negative');

    expect(cardsNegativos.length).toBe(2);
    expect(valoresNegativos.length).toBe(2);
    expect(element.textContent).toContain('Déficit mensal — reduz o total poupado');
  });
});