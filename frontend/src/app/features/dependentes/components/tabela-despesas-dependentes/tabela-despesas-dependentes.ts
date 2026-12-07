import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DespesaDependenteItem } from '../../models/dependentes-feature.model';
import { formatarDataBr, formatarMoedaBr } from '../../utils/dependentes-calculos.util';

@Component({
  selector: 'app-tabela-despesas-dependentes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './tabela-despesas-dependentes.html',
  styleUrl: './tabela-despesas-dependentes.scss',
})
export class TabelaDespesasDependentes {
  readonly despesas = input.required<readonly DespesaDependenteItem[]>();

  protected readonly formatarData = formatarDataBr;
  protected readonly formatarMoeda = formatarMoedaBr;
}
