import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  OnInit,
  output,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { GastosOnboarding } from '../../models/onboarding.model';
import {
  converterTextoMoedaParaNumero,
  formatarMoedaBrl,
  mascararInputMoedaBrl,
} from '../../utils/onboarding-formatters.util';

@Component({
  selector: 'app-passo-gastos',
  imports: [ReactiveFormsModule],
  templateUrl: './passo-gastos.html',
  styleUrl: './passo-gastos.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PassoGastos implements OnInit {
  private readonly formBuilder = inject(NonNullableFormBuilder);

  readonly dadosIniciais = input<GastosOnboarding | null>(null);
  readonly voltar = output<GastosOnboarding>();
  readonly avancar = output<GastosOnboarding>();

  protected readonly formulario = this.formBuilder.group({
    gastosFixosTexto: [''],
    possuiDependentes: [false],
  });

  ngOnInit(): void {
    const iniciais = this.dadosIniciais();
    if (!iniciais) {
      return;
    }

    this.formulario.patchValue({
      gastosFixosTexto:
        iniciais.gastosFixosMensais > 0 ? formatarMoedaBrl(iniciais.gastosFixosMensais) : '',
      possuiDependentes: iniciais.possuiDependentes,
    });
  }

  protected onGastosInput(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const { texto } = mascararInputMoedaBrl(inputElement.value);

    if (texto !== inputElement.value) {
      inputElement.value = texto;
    }

    this.formulario.controls.gastosFixosTexto.setValue(texto);
  }

  protected onVoltar(): void {
    this.voltar.emit(this.montarResultado());
  }

  protected onSubmit(): void {
    this.avancar.emit(this.montarResultado());
  }

  private montarResultado(): GastosOnboarding {
    const valores = this.formulario.getRawValue();
    return {
      gastosFixosMensais: converterTextoMoedaParaNumero(valores.gastosFixosTexto),
      possuiDependentes: valores.possuiDependentes,
    };
  }
}
