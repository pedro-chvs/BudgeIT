import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Objetivo } from '../../../../core/models';
import { ObjetivoExibicao } from '../../models/objetivos-feature.model';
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

  readonly adicionarValor = output<Objetivo>();
  readonly removerObjetivo = output<Objetivo>();

  protected readonly formatarMoeda = formatarMoedaBr;
}
