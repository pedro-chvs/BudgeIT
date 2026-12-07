import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ObjetivoExibicao, ObjetivoRegistro } from '../../models/objetivos-feature.model';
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

  readonly adicionarValor = output<ObjetivoRegistro>();
  readonly definirComoFinal = output<ObjetivoRegistro>();
  readonly removerObjetivo = output<ObjetivoRegistro>();

  protected readonly formatarMoeda = formatarMoedaBr;
}
