import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Dependente } from '../../../../core/models';
import { CardDependenteView } from '../../models/dependentes-feature.model';
import { formatarMoedaBr } from '../../utils/dependentes-calculos.util';

@Component({
  selector: 'app-lista-dependentes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './lista-dependentes.html',
  styleUrl: './lista-dependentes.scss',
})
export class ListaDependentes {
  readonly cards = input.required<readonly CardDependenteView[]>();
  readonly idDependenteEmEdicao = input<string | null>(null);

  readonly editarDependente = output<Dependente>();
  readonly removerDependente = output<Dependente>();

  protected readonly formatarMoeda = formatarMoedaBr;
}
