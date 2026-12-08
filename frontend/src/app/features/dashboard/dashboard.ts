import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ResumoMensal } from '../../core/models/resumo-mensal.model';
import {
  CenarioMockDashboard,
  DashboardResumoData,
  DashboardService,
} from '../../core/services/dashboard.service';

const MESES_PT: Record<string, string> = {
  '01': 'Janeiro',
  '02': 'Fevereiro',
  '03': 'Março',
  '04': 'Abril',
  '05': 'Maio',
  '06': 'Junho',
  '07': 'Julho',
  '08': 'Agosto',
  '09': 'Setembro',
  '10': 'Outubro',
  '11': 'Novembro',
  '12': 'Dezembro',
};

@Component({
  selector: 'app-dashboard',
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {
  private readonly dashboardService = inject(DashboardService);

  protected readonly modoMock = environment.useMocks;
  protected readonly cenarioAtivo = signal<CenarioMockDashboard>('padrao');
  protected readonly carregando = signal(true);
  protected readonly erroMensagem = signal<string | null>(null);
  protected readonly dados = signal<DashboardResumoData | null>(null);

  protected readonly poupadoMesAtualNegativo = computed(() => {
    const resumo = this.dados()?.resumoAtual;
    return Boolean(resumo && resumo.valorPoupado < 0);
  });

  protected readonly totalPoupadoNegativo = computed(() => {
    const total = this.dados()?.totalPoupadoAcumulado ?? 0;
    return total < 0;
  });

  protected readonly percentualTetoUtilizado = computed(() => {
    const data = this.dados();
    if (!data || data.perfil.tetoGastosGlobal <= 0) {
      return 0;
    }

    const percentual = (data.resumoAtual.totalDespesas / data.perfil.tetoGastosGlobal) * 100;
    return Math.min(Math.round(percentual), 100);
  });

  protected readonly acimaDoTetoGlobal = computed(() => {
    const data = this.dados();
    if (!data || data.perfil.tetoGastosGlobal <= 0) {
      return false;
    }

    return data.resumoAtual.totalDespesas > data.perfil.tetoGastosGlobal;
  });

  protected readonly historicoOrdenado = computed<ResumoMensal[]>(() => {
    const lista = this.dados()?.historicoResumos ?? [];
    return [...lista].sort((a, b) => b.mesReferencia.localeCompare(a.mesReferencia));
  });

  constructor() {
    this.carregarDashboard();
  }

  protected carregarDashboard(cenario: CenarioMockDashboard = this.cenarioAtivo()): void {
    this.cenarioAtivo.set(cenario);
    this.carregando.set(true);
    this.erroMensagem.set(null);

    this.dashboardService
      .obterDadosDashboard(cenario)
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (resposta) => {
          this.dados.set(resposta);
        },
        error: () => {
          this.erroMensagem.set('Não foi possível carregar o resumo mensal no momento.');
        },
      });
  }

  protected formatarMesReferencia(mesReferencia: string): string {
    const [ano, mes] = mesReferencia.split('-');
    const nomeMes = MESES_PT[mes] ?? mes;
    return `${nomeMes} de ${ano}`;
  }

  protected formatarListaMeses(meses: string[]): string {
    return meses.map((item) => this.formatarMesReferencia(item)).join(', ');
  }

  protected percentualDespesas(parte: number, total: number): number {
    if (total <= 0) {
      return 0;
    }

    return Math.round((parte / total) * 100);
  }
}