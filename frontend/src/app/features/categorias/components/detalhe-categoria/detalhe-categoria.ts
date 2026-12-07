import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
} from '@angular/forms';
import {
  DespesaCategoriaItem,
  ResumoCategoriaMensal,
} from '../../models/categorias-feature.model';
import {
  calcularProjecaoRegularizacaoCategoria,
  formatarDataBr,
  formatarMoedaBr,
  formatarValorParaInput,
  MESES_REGULARIZACAO_MAX,
  MESES_REGULARIZACAO_MIN,
  MESES_REGULARIZACAO_PADRAO,
  OPCOES_MESES_REGULARIZACAO,
  parsearValorMonetario,
} from '../../utils/categorias-calculos.util';

export interface SalvarTetoEvento {
  readonly idCategoria: string;
  readonly limiteMensal: number;
}

function tetoOpcionalValidator(control: AbstractControl): ValidationErrors | null {
  const bruto = String(control.value ?? '').trim();
  if (!bruto) {
    return null;
  }

  const parsed = parsearValorMonetario(bruto);
  if (parsed === null || parsed < 0) {
    return { tetoInvalido: true };
  }

  return null;
}

@Component({
  selector: 'app-detalhe-categoria',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  templateUrl: './detalhe-categoria.html',
  styleUrl: './detalhe-categoria.scss',
})
export class DetalheCategoria {
  private readonly formBuilder = inject(NonNullableFormBuilder);

  readonly resumo = input<ResumoCategoriaMensal | null>(null);
  readonly despesas = input.required<readonly DespesaCategoriaItem[]>();
  readonly salvandoTeto = input<boolean>(false);

  readonly salvarTeto = output<SalvarTetoEvento>();

  protected readonly numeroMeses = signal<number>(MESES_REGULARIZACAO_PADRAO);
  protected readonly opcoesMesesRapidas = OPCOES_MESES_REGULARIZACAO;
  protected readonly mesesMin = MESES_REGULARIZACAO_MIN;
  protected readonly mesesMax = MESES_REGULARIZACAO_MAX;

  protected readonly tetoForm = this.formBuilder.group({
    limiteMensalTexto: ['', [tetoOpcionalValidator]],
  });

  protected readonly exibirProjecaoRegularizacao = computed(() => {
    const atual = this.resumo();
    if (!atual) {
      return false;
    }

    return (
      atual.avaliacaoTeto.status === 'ULTRAPASSADO' &&
      atual.avaliacaoTeto.valorExcedido > 0
    );
  });

  protected readonly projecaoRegularizacao = computed(() => {
    const excedido = this.resumo()?.avaliacaoTeto.valorExcedido ?? 0;
    return calcularProjecaoRegularizacaoCategoria(excedido, this.numeroMeses());
  });

  protected readonly formatarMoeda = formatarMoedaBr;
  protected readonly formatarData = formatarDataBr;

  constructor() {
    effect(() => {
      const atual = this.resumo();
      if (!atual) {
        this.tetoForm.reset({ limiteMensalTexto: '' }, { emitEvent: false });
        return;
      }

      const textoInicial =
        atual.categoria.limiteMensal > 0
          ? formatarValorParaInput(atual.categoria.limiteMensal)
          : '';
      this.tetoForm.reset({ limiteMensalTexto: textoInicial }, { emitEvent: false });
      this.numeroMeses.set(MESES_REGULARIZACAO_PADRAO);
    });
  }

  protected campoTetoInvalido(): boolean {
    const control = this.tetoForm.controls.limiteMensalTexto;
    return control.invalid && (control.touched || control.dirty);
  }

  protected aoSubmeterTeto(): void {
    const atual = this.resumo();
    if (!atual) {
      return;
    }

    if (this.tetoForm.invalid) {
      this.tetoForm.markAllAsTouched();
      return;
    }

    const bruto = this.tetoForm.controls.limiteMensalTexto.value.trim();
    const limiteMensal = bruto ? (parsearValorMonetario(bruto) ?? 0) : 0;

    this.salvarTeto.emit({
      idCategoria: atual.categoria.idCategoria,
      limiteMensal,
    });
  }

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
