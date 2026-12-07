import { CurrencyPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { startWith } from 'rxjs';
import { OPCOES_TIPO_RENDA, PerfilFinanceiro, TipoRenda } from '../../../../core/models';
import { AtualizarPerfilFinanceiroRequest } from '../../models/configuracoes-feature.model';
import {
  avaliarDivergenciaTeto,
  calcularTetoGlobalRecomendado,
  formatarMoedaInput,
  metaEconomiaContraRendaValidator,
  parsearMoedaInput,
  valorMonetarioNaoNegativoValidator,
} from '../../utils/configuracoes-calculos.util';

@Component({
  selector: 'app-aba-perfil-financeiro',
  imports: [CurrencyPipe, ReactiveFormsModule],
  templateUrl: './aba-perfil-financeiro.html',
  styleUrl: './aba-perfil-financeiro.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AbaPerfilFinanceiro {
  private readonly formBuilder = inject(NonNullableFormBuilder);

  readonly perfil = input.required<PerfilFinanceiro>();
  readonly salvando = input(false);
  readonly salvar = output<AtualizarPerfilFinanceiroRequest>();

  protected readonly opcoesTipoRenda = OPCOES_TIPO_RENDA;

  protected readonly form = this.formBuilder.group({
    tipoRenda: this.formBuilder.control<TipoRenda>('FIXA', [Validators.required]),
    metaEconomiaMensal: this.formBuilder.control('', [
      valorMonetarioNaoNegativoValidator,
      metaEconomiaContraRendaValidator(() => this.perfil().rendaMensal),
    ]),
    tetoGastosGlobal: this.formBuilder.control('', [valorMonetarioNaoNegativoValidator]),
  });

  private readonly valoresForm = toSignal(
    this.form.valueChanges.pipe(startWith(this.form.getRawValue())),
    { initialValue: this.form.getRawValue() }
  );

  protected readonly tipoRendaAtual = computed<TipoRenda>(
    () => this.valoresForm().tipoRenda ?? this.perfil().tipoRenda
  );

  protected readonly metaNumericaAtual = computed(() => {
    const parseado = parsearMoedaInput(this.valoresForm().metaEconomiaMensal);
    if (parseado === null || parseado < 0) {
      return this.perfil().metaEconomiaMensal;
    }
    return parseado;
  });

  protected readonly tetoNumericoAtual = computed(() => {
    const parseado = parsearMoedaInput(this.valoresForm().tetoGastosGlobal);
    if (parseado === null || parseado < 0) {
      return this.perfil().tetoGastosGlobal;
    }
    return parseado;
  });

  protected readonly tetoRecomendado = computed(() =>
    calcularTetoGlobalRecomendado(this.perfil().rendaMensal, this.metaNumericaAtual())
  );

  protected readonly divergenciaTeto = computed(() =>
    avaliarDivergenciaTeto(
      this.perfil().rendaMensal,
      this.metaNumericaAtual(),
      this.tetoNumericoAtual()
    )
  );

  protected readonly houveAlteracoes = computed(() => {
    const atual = this.perfil();
    const valores = this.valoresForm();
    const metaParseada = parsearMoedaInput(valores.metaEconomiaMensal);
    const tetoParseado = parsearMoedaInput(valores.tetoGastosGlobal);

    return (
      valores.tipoRenda !== atual.tipoRenda ||
      metaParseada !== atual.metaEconomiaMensal ||
      tetoParseado !== atual.tetoGastosGlobal
    );
  });

  constructor() {
    effect(() => {
      const perfilAtual = this.perfil();
      this.sincronizarFormularioComPerfil(perfilAtual);
    });
  }

  protected aplicarTetoRecomendado(): void {
    const recomendado = this.tetoRecomendado();
    const controle = this.form.controls.tetoGastosGlobal;
    controle.setValue(formatarMoedaInput(recomendado));
    controle.markAsDirty();
    controle.markAsTouched();
  }

  protected formatarCampoMonetario(campo: 'metaEconomiaMensal' | 'tetoGastosGlobal'): void {
    const controle = this.form.controls[campo];
    const valor = parsearMoedaInput(controle.value);
    if (valor !== null && valor >= 0) {
      controle.setValue(formatarMoedaInput(valor), { emitEvent: true });
    }
  }

  protected descartarAlteracoes(): void {
    this.sincronizarFormularioComPerfil(this.perfil());
  }

  protected submeter(): void {
    this.form.controls.metaEconomiaMensal.updateValueAndValidity();
    this.form.controls.tetoGastosGlobal.updateValueAndValidity();

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const bruto = this.form.getRawValue();
    const metaEconomiaMensal = parsearMoedaInput(bruto.metaEconomiaMensal);
    const tetoGastosGlobal = parsearMoedaInput(bruto.tetoGastosGlobal);

    if (metaEconomiaMensal === null || tetoGastosGlobal === null) {
      this.form.markAllAsTouched();
      return;
    }

    this.salvar.emit({
      tipoRenda: bruto.tipoRenda,
      metaEconomiaMensal,
      tetoGastosGlobal,
    });
  }

  protected campoInvalido(campo: 'metaEconomiaMensal' | 'tetoGastosGlobal'): boolean {
    const controle = this.form.controls[campo];
    return controle.invalid && (controle.touched || controle.dirty);
  }

  protected obterErroMeta(): string | null {
    const controle = this.form.controls.metaEconomiaMensal;
    if (!this.campoInvalido('metaEconomiaMensal')) {
      return null;
    }
    if (controle.hasError('required')) {
      return 'Informe a meta de economia mensal.';
    }
    if (controle.hasError('valorNegativo')) {
      return 'A meta de economia não pode ser negativa.';
    }
    if (controle.hasError('valorMonetarioInvalido')) {
      return 'Digite um valor monetário válido (ex.: 1.300,00).';
    }
    if (controle.hasError('metaMaiorQueRenda')) {
      return 'A meta de economia não pode ser maior que a renda mensal (RD01).';
    }
    return null;
  }

  protected obterErroTeto(): string | null {
    const controle = this.form.controls.tetoGastosGlobal;
    if (!this.campoInvalido('tetoGastosGlobal')) {
      return null;
    }
    if (controle.hasError('required')) {
      return 'Informe o teto de gastos global.';
    }
    if (controle.hasError('valorNegativo')) {
      return 'O teto de gastos global não pode ser negativo.';
    }
    if (controle.hasError('valorMonetarioInvalido')) {
      return 'Digite um valor monetário válido (ex.: 5.200,00).';
    }
    return null;
  }

  private sincronizarFormularioComPerfil(perfilAtual: PerfilFinanceiro): void {
    this.form.reset(
      {
        tipoRenda: perfilAtual.tipoRenda,
        metaEconomiaMensal: formatarMoedaInput(perfilAtual.metaEconomiaMensal),
        tetoGastosGlobal: formatarMoedaInput(perfilAtual.tetoGastosGlobal),
      },
      { emitEvent: true }
    );
    this.form.controls.metaEconomiaMensal.updateValueAndValidity({ emitEvent: false });
    this.form.markAsPristine();
    this.form.markAsUntouched();
  }
}
