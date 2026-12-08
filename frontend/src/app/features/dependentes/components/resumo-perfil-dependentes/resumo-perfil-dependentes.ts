import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ResumoPerfilUsuario } from '../../models/dependentes-feature.model';
import { formatarMoedaBr } from '../../utils/dependentes-calculos.util';

@Component({
  selector: 'app-resumo-perfil-dependentes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './resumo-perfil-dependentes.html',
  styleUrl: './resumo-perfil-dependentes.scss',
})
export class ResumoPerfilDependentes {
  readonly perfil = input.required<ResumoPerfilUsuario>();

  protected readonly formatarMoeda = formatarMoedaBr;
}
