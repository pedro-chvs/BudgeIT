import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ObjetivoExibicao, ObjetivoRegistro } from '../../models/objetivos-feature.model';
import { formatarMoedaBr } from '../../utils/objetivos-calculos.util';

@Component({
  selector: 'app-card-objetivo-final',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './card-objetivo-final.html',
  styleUrl: './card-objetivo-final.scss',
})
export class CardObjetivoFinal {
  readonly objetivoFinal = input<ObjetivoExibicao | null>(null);
  readonly possuiObjetivos = input<boolean>(false);
  readonly possuiPoupadoLivre = input<boolean>(false);

  readonly adicionarValor = output<ObjetivoRegistro>();
  readonly removerObjetivo = output<ObjetivoRegistro>();

  protected readonly formatarMoeda = formatarMoedaBr;
}
