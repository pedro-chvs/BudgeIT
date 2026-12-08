import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  output,
} from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Categoria } from '../../../../core/models';
import { textoObrigatorioValidator } from '../../../../shared/validators/dominio.validators';
import { CriarCategoriaRequest } from '../../models/categorias-feature.model';
import {
  categoriaDuplicada,
  MAX_TAMANHO_NOME_CATEGORIA,
  parsearValorMonetario,
} from '../../utils/categorias-calculos.util';

function tetoNovaCategoriaValidator(control: AbstractControl): ValidationErrors | null {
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
  selector: 'app-formulario-nova-categoria',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  templateUrl: './formulario-nova-categoria.html',
  styleUrl: './formulario-nova-categoria.scss',
})
export class FormularioNovaCategoria {
  private readonly formBuilder = inject(NonNullableFormBuilder);

  readonly categoriasExistentes = input<readonly Categoria[]>([]);
  readonly criando = input<boolean>(false);
  readonly versaoReset = input<number>(0);

  readonly criarCategoria = output<CriarCategoriaRequest>();

  protected readonly maxTamanhoNome = MAX_TAMANHO_NOME_CATEGORIA;

  protected readonly formulario = this.formBuilder.group({
    nomeCategoria: [
      '',
      [
        textoObrigatorioValidator,
        Validators.maxLength(MAX_TAMANHO_NOME_CATEGORIA),
        (control: AbstractControl): ValidationErrors | null =>
          categoriaDuplicada(String(control.value ?? ''), this.categoriasExistentes())
            ? { categoriaDuplicada: true }
            : null,
      ],
    ],
    limiteMensalTexto: ['', [tetoNovaCategoriaValidator]],
  });

  constructor() {
    effect(() => {
      this.categoriasExistentes();
      this.formulario.controls.nomeCategoria.updateValueAndValidity({ emitEvent: false });
    });

    effect(() => {
      const versao = this.versaoReset();
      if (versao > 0) {
        this.formulario.reset({
          nomeCategoria: '',
          limiteMensalTexto: '',
        });
      }
    });
  }

  protected campoInvalido(campo: 'nomeCategoria' | 'limiteMensalTexto'): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  protected aoSubmeter(): void {
    this.formulario.controls.nomeCategoria.updateValueAndValidity();

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const valores = this.formulario.getRawValue();
    const tetoBruto = valores.limiteMensalTexto.trim();
    const limiteMensal = tetoBruto ? (parsearValorMonetario(tetoBruto) ?? 0) : 0;

    this.criarCategoria.emit({
      nomeCategoria: valores.nomeCategoria.trim(),
      limiteMensal,
    });
  }
}
