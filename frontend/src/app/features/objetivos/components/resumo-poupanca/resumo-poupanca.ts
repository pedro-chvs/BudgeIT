import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ResumoPoupanca } from '../../models/objetivos-feature.model';
import { formatarMoedaBr } from '../../utils/objetivos-calculos.util';

@Component({
  selector: 'app-resumo-poupanca',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './resumo-poupanca.html',
  styleUrl: './resumo-poupanca.scss',
})
export class ResumoPoupancaComponent {
  readonly resumo = input.required<ResumoPoupanca>();

  protected readonly formatarMoeda = formatarMoedaBr;
}
