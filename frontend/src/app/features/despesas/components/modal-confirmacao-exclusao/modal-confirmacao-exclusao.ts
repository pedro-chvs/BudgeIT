import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Despesa } from '../../../../core/models';
import { formatarDataBr, formatarMoedaBr } from '../../utils/despesas-calculos.util';

@Component({
  selector: 'app-modal-confirmacao-exclusao',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './modal-confirmacao-exclusao.html',
  styleUrl: './modal-confirmacao-exclusao.scss',
})
export class ModalConfirmacaoExclusao {
  readonly despesa = input.required<Despesa>();
  readonly nomeCategoria = input<string>('');
  readonly excluindo = input<boolean>(false);

  readonly confirmar = output<void>();
  readonly cancelar = output<void>();

  protected readonly formatarMoeda = formatarMoedaBr;
  protected readonly formatarData = formatarDataBr;
}
