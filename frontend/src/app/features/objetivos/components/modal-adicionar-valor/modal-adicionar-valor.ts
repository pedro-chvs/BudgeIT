import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { ObjetivoExibicao, ResumoPoupanca } from '../../models/objetivos-feature.model';
import {
  arredondarMoeda,
  converterTextoMoedaParaNumero,
  formatarMoedaBr,
  mascararInputMoedaBrl,
  validarAporteObjetivo,
} from '../../utils/objetivos-calculos.util';

@Component({
  selector: 'app-modal-adicionar-valor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './modal-adicionar-valor.html',
  styleUrl: './modal-adicionar-valor.scss',
})
export class ModalAdicionarValor {
  readonly objetivo = input.required<ObjetivoExibicao>();
  readonly resumoPoupanca = input.required<ResumoPoupanca>();
  readonly salvando = input<boolean>(false);
  readonly erroServidor = input<string | null>(null);

  readonly confirmar = output<number>();
  readonly cancelar = output<void>();

  protected readonly valorTexto = signal('');
  protected readonly submetido = signal(false);
  protected readonly formatarMoeda = formatarMoedaBr;

  protected readonly valorNumerico = computed(() =>
    converterTextoMoedaParaNumero(this.valorTexto())
  );

  protected readonly erroValidacao = computed<string | null>(() => {
    const resumo = this.resumoPoupanca();
    if (!resumo.possuiPoupadoLivre) {
      return 'Não há poupado livre disponível para distribuir aos objetivos.';
    }

    if (!this.submetido() && this.valorTexto().trim().length === 0) {
      return null;
    }

    return validarAporteObjetivo(this.valorNumerico(), resumo);
  });

  protected readonly podeConfirmar = computed(() => {
    if (this.salvando() || !this.resumoPoupanca().possuiPoupadoLivre) {
      return false;
    }

    return validarAporteObjetivo(this.valorNumerico(), this.resumoPoupanca()) === null;
  });

  protected readonly novoValorGuardado = computed(() =>
    arredondarMoeda(this.objetivo().objetivo.valorGuardado + this.valorNumerico())
  );

  protected readonly poupadoLivreAposAporte = computed(() =>
    arredondarMoeda(Math.max(0, this.resumoPoupanca().poupadoLivre - this.valorNumerico()))
  );

  protected onValorInput(evento: Event): void {
    const inputEl = evento.target as HTMLInputElement;
    const { texto } = mascararInputMoedaBrl(inputEl.value);

    if (texto !== inputEl.value) {
      inputEl.value = texto;
    }

    this.valorTexto.set(texto);
  }

  protected aoSubmeter(evento: Event): void {
    evento.preventDefault();
    this.submetido.set(true);

    if (!this.podeConfirmar()) {
      return;
    }

    this.confirmar.emit(this.valorNumerico());
  }
}
