import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Objetivo } from '../../../../core/models';
import { ObjetivoExibicao } from '../../models/objetivos-feature.model';
import { formatarMoedaBr } from '../../utils/objetivos-calculos.util';

@Component({
  selector: 'app-lista-outros-objetivos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './lista-outros-objetivos.html',
  styleUrl: './lista-outros-objetivos.scss',
})
export class ListaOutrosObjetivos {
  readonly objetivos = input.required<readonly ObjetivoExibicao[]>();
  readonly possuiPoupadoLivre = input<boolean>(false);
  readonly definindoFinalId = input<string | null>(null);

  readonly adicionarValor = output<Objetivo>();
  readonly definirComoFinal = output<Objetivo>();
  readonly removerObjetivo = output<Objetivo>();

  protected readonly formatarMoeda = formatarMoedaBr;
}
