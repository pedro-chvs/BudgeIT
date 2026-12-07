import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ResumoCategoriaMensal } from '../../models/categorias-feature.model';
import { formatarMoedaBr } from '../../utils/categorias-calculos.util';

@Component({
  selector: 'app-lista-categorias',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './lista-categorias.html',
  styleUrl: './lista-categorias.scss',
})
export class ListaCategorias {
  readonly resumos = input.required<readonly ResumoCategoriaMensal[]>();
  readonly idCategoriaSelecionada = input<string | null>(null);

  readonly selecionarCategoria = output<string>();

  protected readonly formatarMoeda = formatarMoedaBr;
}
