import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ObjetivoExibicao } from '../../models/objetivos-feature.model';
import { formatarMoedaBr } from '../../utils/objetivos-calculos.util';

@Component({
  selector: 'app-modal-confirmacao-remocao',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './modal-confirmacao-remocao.html',
  styleUrl: './modal-confirmacao-remocao.scss',
})
export class ModalConfirmacaoRemocao {
  readonly objetivo = input.required<ObjetivoExibicao>();
  readonly removendo = input<boolean>(false);

  readonly confirmar = output<void>();
  readonly cancelar = output<void>();

  protected readonly formatarMoeda = formatarMoedaBr;
}
