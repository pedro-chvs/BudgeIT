import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BalancoMensal } from '../../models/despesas-feature.model';
import { avaliarTeto, formatarMoedaBr } from '../../utils/despesas-calculos.util';

@Component({
  selector: 'app-resumo-despesas',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './resumo-despesas.html',
  styleUrl: './resumo-despesas.scss',
})
export class ResumoDespesas {
  readonly balanco = input.required<BalancoMensal>();
  readonly tetoGastosGlobal = input<number>(0);

  protected readonly avaliacaoTetoGlobal = computed(() =>
    avaliarTeto(
      this.tetoGastosGlobal(),
      this.balanco().totalGasto,
      this.balanco().totalGasto
    )
  );

  protected readonly tetoGlobalAtingidoOuUltrapassado = computed(
    () => this.avaliacaoTetoGlobal().disparaAlerta
  );

  protected readonly formatarMoeda = formatarMoedaBr;
}
