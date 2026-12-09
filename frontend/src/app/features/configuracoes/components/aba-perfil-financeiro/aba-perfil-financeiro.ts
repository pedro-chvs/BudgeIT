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
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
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

type CampoMonetarioPerfil =
  | 'rendaMensal'
  | 'gastosFixosMensais'
  | 'metaEconomiaMensal'
  | 'tetoGastosGlobal';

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
    rendaMensal: this.formBuilder.control('', [valorMonetarioNaoNegativoValidator]),
    gastosFixosMensais: this.formBuilder.control('', [valorMonetarioNaoNegativoValidator]),
    metaEconomiaMensal: this.formBuilder.control('', [
      valorMonetarioNaoNegativoValidator,
      metaEconomiaContraRendaValidator(() => this.obterRendaParaValidacao()),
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

  protected readonly rendaNumericaAtual = computed(() => {
    const parseado = parsearMoedaInput(this.valoresForm().rendaMensal);
    if (parseado === null || parseado < 0) {
      return this.perfil().rendaMensal;
    }
    return parseado;
  });

  protected readonly gastosFixosNumericoAtual = computed(() => {
    const parseado = parsearMoedaInput(this.valoresForm().gastosFixosMensais);
    if (parseado === null || parseado < 0) {
      return this.perfil().gastosFixosMensais;
    }
    return parseado;
  });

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
    calcularTetoGlobalRecomendado(this.rendaNumericaAtual(), this.metaNumericaAtual())
  );

  protected readonly divergenciaTeto = computed(() =>
    avaliarDivergenciaTeto(
      this.rendaNumericaAtual(),
      this.metaNumericaAtual(),
      this.tetoNumericoAtual()
    )
  );

  protected readonly houveAlteracoes = computed(() => {
    const atual = this.perfil();
    const valores = this.valoresForm();
    const rendaParseada = parsearMoedaInput(valores.rendaMensal);
    const gastosFixosParseados = parsearMoedaInput(valores.gastosFixosMensais);
    const metaParseada = parsearMoedaInput(valores.metaEconomiaMensal);
    const tetoParseado = parsearMoedaInput(valores.tetoGastosGlobal);

    return (
      valores.tipoRenda !== atual.tipoRenda ||
      rendaParseada !== atual.rendaMensal ||
      gastosFixosParseados !== atual.gastosFixosMensais ||
      metaParseada !== atual.metaEconomiaMensal ||
      tetoParseado !== atual.tetoGastosGlobal
    );
  });

  constructor() {
    effect(() => {
      const perfilAtual = this.perfil();
      this.sincronizarFormularioComPerfil(perfilAtual);
    });

    this.form.controls.rendaMensal.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.form.controls.metaEconomiaMensal.updateValueAndValidity({ emitEvent: false });
    });
  }

  protected aplicarTetoRecomendado(): void {
    const recomendado = this.tetoRecomendado();
    const controle = this.form.controls.tetoGastosGlobal;
    controle.setValue(formatarMoedaInput(recomendado));
    controle.markAsDirty();
    controle.markAsTouched();
  }

  protected formatarCampoMonetario(campo: CampoMonetarioPerfil): void {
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
    this.form.controls.rendaMensal.updateValueAndValidity();
    this.form.controls.gastosFixosMensais.updateValueAndValidity();
    this.form.controls.metaEconomiaMensal.updateValueAndValidity();
    this.form.controls.tetoGastosGlobal.updateValueAndValidity();

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const bruto = this.form.getRawValue();
    const rendaMensal = parsearMoedaInput(bruto.rendaMensal);
    const gastosFixosMensais = parsearMoedaInput(bruto.gastosFixosMensais);
    const metaEconomiaMensal = parsearMoedaInput(bruto.metaEconomiaMensal);
    const tetoGastosGlobal = parsearMoedaInput(bruto.tetoGastosGlobal);

    if (
      rendaMensal === null ||
      gastosFixosMensais === null ||
      metaEconomiaMensal === null ||
      tetoGastosGlobal === null
    ) {
      this.form.markAllAsTouched();
      return;
    }

    this.salvar.emit({
      tipoRenda: bruto.tipoRenda,
      rendaMensal,
      gastosFixosMensais,
      metaEconomiaMensal,
      tetoGastosGlobal,
    });
  }

  protected campoInvalido(campo: CampoMonetarioPerfil): boolean {
    const controle = this.form.controls[campo];
    const erroRD01 = campo === 'metaEconomiaMensal' && controle.hasError('metaMaiorQueRenda');
    return controle.invalid && (controle.touched || controle.dirty || erroRD01);
  }

  protected obterErroRenda(): string | null {
    const controle = this.form.controls.rendaMensal;
    if (!this.campoInvalido('rendaMensal')) {
      return null;
    }
    if (controle.hasError('required')) {
      return 'Informe a renda mensal.';
    }
    if (controle.hasError('valorNegativo')) {
      return 'A renda mensal não pode ser negativa.';
    }
    if (controle.hasError('valorMonetarioInvalido')) {
      return 'Digite um valor monetário válido (ex.: 6.000,00).';
    }
    return null;
  }

  protected obterErroGastosFixos(): string | null {
    const controle = this.form.controls.gastosFixosMensais;
    if (!this.campoInvalido('gastosFixosMensais')) {
      return null;
    }
    if (controle.hasError('required')) {
      return 'Informe os gastos fixos mensais aproximados.';
    }
    if (controle.hasError('valorNegativo')) {
      return 'Os gastos fixos mensais não podem ser negativos.';
    }
    if (controle.hasError('valorMonetarioInvalido')) {
      return 'Digite um valor monetário válido (ex.: 1.800,00).';
    }
    return null;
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

  private obterRendaParaValidacao(): number {
    const parseado = parsearMoedaInput(this.form.controls.rendaMensal.value);
    if (parseado === null || parseado < 0) {
      return this.perfil().rendaMensal;
    }
    return parseado;
  }

  private sincronizarFormularioComPerfil(perfilAtual: PerfilFinanceiro): void {
    this.form.reset(
      {
        tipoRenda: perfilAtual.tipoRenda,
        rendaMensal: formatarMoedaInput(perfilAtual.rendaMensal),
        gastosFixosMensais: formatarMoedaInput(perfilAtual.gastosFixosMensais),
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
