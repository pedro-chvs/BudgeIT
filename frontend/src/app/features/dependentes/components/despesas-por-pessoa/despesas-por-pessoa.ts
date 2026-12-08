import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { SegmentoDespesaPessoa } from '../../models/dependentes-feature.model';
import { formatarMoedaBr } from '../../utils/dependentes-calculos.util';

@Component({
  selector: 'app-despesas-por-pessoa',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './despesas-por-pessoa.html',
  styleUrl: './despesas-por-pessoa.scss',
})
export class DespesasPorPessoa {
  readonly segmentos = input.required<readonly SegmentoDespesaPessoa[]>();
  readonly totalDespesasNoMes = input.required<number>();

  protected readonly segmentosComGasto = computed(() =>
    this.segmentos().filter((segmento) => segmento.valorGasto > 0)
  );

  protected readonly formatarMoeda = formatarMoedaBr;
}
