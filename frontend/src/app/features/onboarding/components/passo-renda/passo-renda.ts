import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  OnInit,
  output,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TipoRenda } from '../../../../core/models';
import { RendaOnboarding } from '../../models/onboarding.model';
import {
  converterTextoMoedaParaNumero,
  formatarMoedaBrl,
  mascararInputMoedaBrl,
  valorMonetarioPositivoValidator,
} from '../../utils/onboarding-formatters.util';

interface OpcaoTipoRendaOnboarding {
  readonly valor: TipoRenda;
  readonly titulo: string;
  readonly descricao: string;
}

const OPCOES_TIPO_RENDA_ONBOARDING: readonly OpcaoTipoRendaOnboarding[] = [
  {
    valor: 'FIXA',
    titulo: 'Renda fixa',
    descricao: 'CLT, servidor público ou salário mensal definido',
  },
  {
    valor: 'VARIAVEL',
    titulo: 'Renda variável',
    descricao: 'Autônomo, freelancer, MEI ou comissionado',
  },
];

@Component({
  selector: 'app-passo-renda',
  imports: [ReactiveFormsModule],
  templateUrl: './passo-renda.html',
  styleUrl: './passo-renda.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PassoRenda implements OnInit {
  private readonly formBuilder = inject(NonNullableFormBuilder);

  readonly dadosIniciais = input<RendaOnboarding | null>(null);
  readonly voltar = output<RendaOnboarding | null>();
  readonly avancar = output<RendaOnboarding>();

  protected readonly opcoesRegimeRenda = OPCOES_TIPO_RENDA_ONBOARDING;

  protected readonly formulario = this.formBuilder.group({
    tipoRenda: ['FIXA' as TipoRenda, [Validators.required]],
    rendaMensalTexto: ['', [valorMonetarioPositivoValidator()]],
  });

  ngOnInit(): void {
    const iniciais = this.dadosIniciais();
    if (!iniciais) {
      return;
    }

    this.formulario.patchValue({
      tipoRenda: iniciais.tipoRenda,
      rendaMensalTexto: iniciais.rendaMensal > 0 ? formatarMoedaBrl(iniciais.rendaMensal) : '',
    });
  }

  protected onRendaInput(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const { texto } = mascararInputMoedaBrl(inputElement.value);

    if (texto !== inputElement.value) {
      inputElement.value = texto;
    }

    this.formulario.controls.rendaMensalTexto.setValue(texto);
  }

  protected rendaInvalida(): boolean {
    const control = this.formulario.controls.rendaMensalTexto;
    return control.invalid && (control.touched || control.dirty);
  }

  protected obterErroRenda(): string | null {
    if (!this.rendaInvalida()) {
      return null;
    }

    const control = this.formulario.controls.rendaMensalTexto;
    if (control.hasError('required')) {
      return 'Informe sua renda mensal aproximada.';
    }

    return 'A renda mensal deve ser maior que zero.';
  }

  protected onVoltar(): void {
    const valores = this.formulario.getRawValue();
    const rendaMensal = converterTextoMoedaParaNumero(valores.rendaMensalTexto);
    this.voltar.emit({
      tipoRenda: valores.tipoRenda,
      rendaMensal,
    });
  }

  protected onSubmit(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const valores = this.formulario.getRawValue();
    this.avancar.emit({
      tipoRenda: valores.tipoRenda,
      rendaMensal: converterTextoMoedaParaNumero(valores.rendaMensalTexto),
    });
  }
}
