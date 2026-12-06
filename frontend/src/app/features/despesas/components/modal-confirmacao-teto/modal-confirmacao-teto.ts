import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { ImpactoTetoDespesa } from '../../models/despesas-feature.model';
import {
  calcularProjecaoRegularizacao,
  formatarMoedaBr,
  MESES_REGULARIZACAO_MAX,
  MESES_REGULARIZACAO_MIN,
  MESES_REGULARIZACAO_PADRAO,
} from '../../utils/despesas-calculos.util';

const OPCOES_MESES_RAPIDAS: readonly number[] = [1, 2, 3, 6, 12];

@Component({
  selector: 'app-modal-confirmacao-teto',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './modal-confirmacao-teto.html',
  styleUrl: './modal-confirmacao-teto.scss',
})
export class ModalConfirmacaoTeto {
  readonly impacto = input.required<ImpactoTetoDespesa>();
  readonly salvando = input<boolean>(false);

  readonly confirmar = output<void>();
  readonly cancelar = output<void>();

  protected readonly numeroMeses = signal<number>(MESES_REGULARIZACAO_PADRAO);
  protected readonly opcoesMesesRapidas = OPCOES_MESES_RAPIDAS;
  protected readonly mesesMin = MESES_REGULARIZACAO_MIN;
  protected readonly mesesMax = MESES_REGULARIZACAO_MAX;

  protected readonly exibirProjecaoGlobal = computed(
    () =>
      this.impacto().global.status === 'ULTRAPASSADO' &&
      this.impacto().global.valorExcedido > 0
  );

  protected readonly projecaoGlobal = computed(() =>
    calcularProjecaoRegularizacao(
      this.impacto().global.valorExcedido,
      this.numeroMeses()
    )
  );

  protected readonly formatarMoeda = formatarMoedaBr;

  protected atualizarNumeroMeses(evento: Event): void {
    const valorBruto = Number((evento.target as HTMLInputElement).value);
    if (!Number.isFinite(valorBruto)) {
      return;
    }
    const limitado = Math.min(
      MESES_REGULARIZACAO_MAX,
      Math.max(MESES_REGULARIZACAO_MIN, Math.floor(valorBruto))
    );
    this.numeroMeses.set(limitado);
  }

  protected selecionarMesesRapido(meses: number): void {
    this.numeroMeses.set(meses);
  }
}
