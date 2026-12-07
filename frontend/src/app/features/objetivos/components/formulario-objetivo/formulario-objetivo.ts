import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PRAZOS_OBJETIVO, PrazoObjetivo } from '../../../../core/models';
import { textoObrigatorioValidator } from '../../../../shared/validators/dominio.validators';
import {
  CategoriaObjetivoEnum,
  EnvioNovoObjetivo,
  OPCOES_CATEGORIA_OBJETIVO,
} from '../../models/objetivos-feature.model';
import {
  converterTextoMoedaParaNumero,
  mascararInputMoedaBrl,
  valorMonetarioPositivoValidator,
} from '../../utils/objetivos-calculos.util';

const MAX_TAMANHO_MOTIVO = 200;

@Component({
  selector: 'app-formulario-objetivo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  templateUrl: './formulario-objetivo.html',
  styleUrl: './formulario-objetivo.scss',
})
export class FormularioObjetivo {
  private readonly formBuilder = inject(NonNullableFormBuilder);

  readonly possuiObjetivosExistentes = input<boolean>(false);
  readonly salvando = input<boolean>(false);
  readonly versaoReset = input<number>(0);

  readonly criarObjetivo = output<EnvioNovoObjetivo>();

  protected readonly categoriasObjetivo = OPCOES_CATEGORIA_OBJETIVO;
  protected readonly prazosObjetivo = PRAZOS_OBJETIVO;
  protected readonly submetido = signal(false);

  protected readonly formulario = this.formBuilder.group({
    categoriaObjetivo: ['' as CategoriaObjetivoEnum | '', [Validators.required]],
    valorObjetivoTexto: ['', [valorMonetarioPositivoValidator()]],
    prazo: ['' as PrazoObjetivo | '', [Validators.required]],
    motivo: ['', [textoObrigatorioValidator, Validators.maxLength(MAX_TAMANHO_MOTIVO)]],
    definirComoObjetivoFinal: [false],
  });

  private ultimaVersaoReset = 0;

  constructor() {
    effect(() => {
      const versao = this.versaoReset();
      if (versao !== this.ultimaVersaoReset) {
        this.ultimaVersaoReset = versao;
        untracked(() => this.limparFormulario());
      }
    });
  }

  protected onValorObjetivoInput(evento: Event): void {
    const inputEl = evento.target as HTMLInputElement;
    const { texto } = mascararInputMoedaBrl(inputEl.value);

    if (texto !== inputEl.value) {
      inputEl.value = texto;
    }

    this.formulario.controls.valorObjetivoTexto.setValue(texto);
  }

  protected campoInvalido(
    campo: 'categoriaObjetivo' | 'valorObjetivoTexto' | 'prazo' | 'motivo'
  ): boolean {
    const controle = this.formulario.controls[campo];
    return controle.invalid && (controle.touched || this.submetido());
  }

  protected obterErroValor(): string | null {
    if (!this.campoInvalido('valorObjetivoTexto')) {
      return null;
    }

    const controle = this.formulario.controls.valorObjetivoTexto;
    if (controle.hasError('required')) {
      return 'Informe o valor objetivado.';
    }

    return 'O valor objetivado deve ser maior que zero.';
  }

  protected obterErroMotivo(): string | null {
    if (!this.campoInvalido('motivo')) {
      return null;
    }

    const controle = this.formulario.controls.motivo;
    if (controle.hasError('maxlength')) {
      return `O motivo pode ter no máximo ${MAX_TAMANHO_MOTIVO} caracteres.`;
    }

    return 'Informe o motivo deste objetivo.';
  }

  protected aoSubmeter(): void {
    if (this.salvando()) {
      return;
    }

    this.submetido.set(true);
    this.formulario.markAllAsTouched();

    if (this.formulario.invalid) {
      return;
    }

    const valores = this.formulario.getRawValue();
    const valorObjetivo = converterTextoMoedaParaNumero(valores.valorObjetivoTexto);
    if (!valores.categoriaObjetivo || !valores.prazo || valorObjetivo <= 0) {
      return;
    }

    this.criarObjetivo.emit({
      categoriaObjetivo: valores.categoriaObjetivo,
      valorObjetivo,
      prazo: valores.prazo,
      motivo: valores.motivo.trim(),
      definirComoObjetivoFinal: !this.possuiObjetivosExistentes()
        ? true
        : valores.definirComoObjetivoFinal,
    });
  }

  private limparFormulario(): void {
    this.submetido.set(false);
    this.formulario.reset({
      categoriaObjetivo: '',
      valorObjetivoTexto: '',
      prazo: '',
      motivo: '',
      definirComoObjetivoFinal: false,
    });
  }
}
