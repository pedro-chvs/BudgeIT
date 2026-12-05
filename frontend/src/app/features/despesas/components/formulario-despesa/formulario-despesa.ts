import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Categoria, Despesa } from '../../../../core/models';
import { observacaoObrigatoriaValidator } from '../../../../shared/validators/dominio.validators';
import {
  CriarDespesaRequest,
  ImpactoTetoDespesa,
  OpcaoSelecao,
  RascunhoImpactoDespesa,
} from '../../models/despesas-feature.model';
import {
  formatarMoedaBr,
  formatarValorParaInput,
  normalizarTag,
  obterDataHojeIso,
  parsearValorMonetario,
} from '../../utils/despesas-calculos.util';

const valorPositivoValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const valor = parsearValorMonetario(control.value);
  if (valor === null || valor <= 0) {
    return { valorInvalido: true };
  }
  return null;
};

export interface EnvioFormularioDespesa {
  readonly payload: CriarDespesaRequest;
  readonly idDespesaEmEdicao: string | null;
}

@Component({
  selector: 'app-formulario-despesa',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  templateUrl: './formulario-despesa.html',
  styleUrl: './formulario-despesa.scss',
})
export class FormularioDespesa {
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly categorias = input.required<readonly Categoria[]>();
  readonly opcoesVinculo = input.required<readonly OpcaoSelecao[]>();
  readonly despesaEmEdicao = input<Despesa | null>(null);
  readonly impactoTeto = input<ImpactoTetoDespesa | null>(null);
  readonly salvando = input<boolean>(false);
  readonly versaoReset = input<number>(0);

  readonly rascunhoAlterado = output<RascunhoImpactoDespesa>();
  readonly submeter = output<EnvioFormularioDespesa>();
  readonly cancelarEdicao = output<void>();

  protected readonly tags = signal<readonly string[]>([]);
  protected readonly novaTagTexto = signal('');
  protected readonly submetido = signal(false);
  protected readonly formatarMoeda = formatarMoedaBr;

  protected readonly formulario = this.formBuilder.group({
    valorTexto: this.formBuilder.nonNullable.control('', [
      Validators.required,
      valorPositivoValidator,
    ]),
    dataDespesa: this.formBuilder.nonNullable.control(obterDataHojeIso(), [Validators.required]),
    idCategoria: this.formBuilder.nonNullable.control('', [Validators.required]),
    idDependente: this.formBuilder.nonNullable.control(''),
    essencial: this.formBuilder.control<boolean | null>(null, [Validators.required]),
    observacao: this.formBuilder.nonNullable.control('', [observacaoObrigatoriaValidator]),
  });

  private ultimaVersaoReset = 0;

  constructor() {
    this.formulario.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.emitirRascunho());

    effect(() => {
      const despesa = this.despesaEmEdicao();
      untracked(() => this.sincronizarComEdicao(despesa));
    });

    effect(() => {
      const versao = this.versaoReset();
      if (versao !== this.ultimaVersaoReset) {
        this.ultimaVersaoReset = versao;
        untracked(() => this.limparCampos());
      }
    });
  }

  protected atualizarTextoNovaTag(evento: Event): void {
    this.novaTagTexto.set((evento.target as HTMLInputElement).value);
  }

  protected aoPressionarTeclaTag(evento: KeyboardEvent): void {
    if (evento.key !== 'Enter') {
      return;
    }
    evento.preventDefault();
    this.adicionarTagAtual();
  }

  protected adicionarTagAtual(): void {
    const tagNormalizada = normalizarTag(this.novaTagTexto());
    if (!tagNormalizada) {
      this.novaTagTexto.set('');
      return;
    }

    if (!this.tags().includes(tagNormalizada)) {
      this.tags.update((atuais) => [...atuais, tagNormalizada]);
    }
    this.novaTagTexto.set('');
  }

  protected removerTag(tagAlvo: string): void {
    this.tags.update((atuais) => atuais.filter((tag) => tag !== tagAlvo));
  }

  protected aoCancelarEdicao(): void {
    this.limparCampos();
    this.cancelarEdicao.emit();
  }

  protected aoSubmeter(): void {
    this.submetido.set(true);
    this.formulario.markAllAsTouched();

    if (this.formulario.invalid) {
      return;
    }

    const valores = this.formulario.getRawValue();
    const valorNumerico = parsearValorMonetario(valores.valorTexto);
    if (valorNumerico === null || valorNumerico <= 0 || valores.essencial === null) {
      return;
    }

    const payload: CriarDespesaRequest = {
      valorDespesa: valorNumerico,
      dataDespesa: valores.dataDespesa,
      idCategoria: valores.idCategoria,
      idDependente: valores.idDependente || null,
      essencial: valores.essencial,
      observacao: valores.observacao.trim(),
      tags: [...this.tags()],
    };

    this.submeter.emit({
      payload,
      idDespesaEmEdicao: this.despesaEmEdicao()?.idDespesa ?? null,
    });
  }

  protected campoInvalido(nomeCampo: keyof typeof this.formulario.controls): boolean {
    const controle = this.formulario.controls[nomeCampo];
    return controle.invalid && (controle.touched || this.submetido());
  }

  private sincronizarComEdicao(despesa: Despesa | null): void {
    this.submetido.set(false);
    this.novaTagTexto.set('');

    if (!despesa) {
      this.limparCampos();
      return;
    }

    this.formulario.setValue(
      {
        valorTexto: formatarValorParaInput(despesa.valorDespesa),
        dataDespesa: despesa.dataDespesa,
        idCategoria: despesa.idCategoria,
        idDependente: despesa.idDependente ?? '',
        essencial: despesa.essencial,
        observacao: despesa.observacao,
      },
      { emitEvent: false }
    );
    this.formulario.markAsPristine();
    this.formulario.markAsUntouched();
    this.tags.set([...despesa.tags]);
    this.emitirRascunho();
  }

  private limparCampos(): void {
    this.submetido.set(false);
    this.novaTagTexto.set('');
    this.tags.set([]);
    this.formulario.reset(
      {
        valorTexto: '',
        dataDespesa: obterDataHojeIso(),
        idCategoria: '',
        idDependente: '',
        essencial: null,
        observacao: '',
      },
      { emitEvent: false }
    );
    this.emitirRascunho();
  }

  private emitirRascunho(): void {
    const valores = this.formulario.getRawValue();
    this.rascunhoAlterado.emit({
      valorDespesa: parsearValorMonetario(valores.valorTexto),
      dataDespesa: valores.dataDespesa,
      idCategoria: valores.idCategoria,
      idDespesaEmEdicao: this.despesaEmEdicao()?.idDespesa ?? null,
    });
  }
}
