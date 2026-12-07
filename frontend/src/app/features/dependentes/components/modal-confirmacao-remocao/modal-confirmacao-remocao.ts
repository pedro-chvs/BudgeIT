import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DependenteRegistro } from '../../models/dependentes-feature.model';
import {
  formatarMoedaBr,
  obterResumoMetadadosDependente,
} from '../../utils/dependentes-calculos.util';

@Component({
  selector: 'app-modal-confirmacao-remocao',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './modal-confirmacao-remocao.html',
  styleUrl: './modal-confirmacao-remocao.scss',
})
export class ModalConfirmacaoRemocao {
  readonly dependente = input.required<DependenteRegistro>();
  readonly removendo = input<boolean>(false);

  readonly confirmar = output<void>();
  readonly cancelar = output<void>();

  protected readonly formatarMoeda = formatarMoedaBr;
  protected readonly obterResumo = obterResumoMetadadosDependente;
}
