import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  GENEROS_PET,
  Genero,
  GeneroPet,
  GRAUS_PARENTESCO,
  GrauParentesco,
  OPCOES_GENERO,
  TIPOS_ANIMAL,
  TipoAnimal,
} from '../../../../core/models';
import { textoObrigatorioValidator } from '../../../../shared/validators/dominio.validators';
import {
  CriarDependenteRequest,
  DependenteRegistro,
  TipoDependenteDominio,
} from '../../models/dependentes-feature.model';
import {
  converterTextoMoedaParaNumero,
  formatarMoedaBr,
  mascararInputMoedaBrl,
  MAX_TAMANHO_NOME_DEPENDENTE,
} from '../../utils/dependentes-calculos.util';

export interface SubmissaoDependenteEvento {
  readonly payload: CriarDependenteRequest;
  readonly idDependenteEmEdicao: string | null;
}

@Component({
  selector: 'app-formulario-dependente',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  templateUrl: './formulario-dependente.html',
  styleUrl: './formulario-dependente.scss',
})
export class FormularioDependente {
  private readonly formBuilder = inject(NonNullableFormBuilder);

  readonly dependenteEmEdicao = input<DependenteRegistro | null>(null);
  readonly salvando = input<boolean>(false);
  readonly versaoReset = input<number>(0);

  readonly submeter = output<SubmissaoDependenteEvento>();
  readonly cancelarEdicao = output<void>();

  protected readonly grausParentesco = GRAUS_PARENTESCO;
  protected readonly opcoesGenero = OPCOES_GENERO;
  protected readonly tiposAnimal = TIPOS_ANIMAL;
  protected readonly generosPet = GENEROS_PET;
  protected readonly maxTamanhoNome = MAX_TAMANHO_NOME_DEPENDENTE;

  protected readonly tipoSelecionado = signal<TipoDependenteDominio>('PESSOA');

  protected readonly formulario = this.formBuilder.group({
    tipoDependente: ['PESSOA' as TipoDependenteDominio, [Validators.required]],
    nomeDependente: [
      '',
      [textoObrigatorioValidator, Validators.maxLength(MAX_TAMANHO_NOME_DEPENDENTE)],
    ],
    grauParentesco: ['' as GrauParentesco | '', [Validators.required]],
    genero: ['' as Genero | ''],
    tipoAnimal: ['' as TipoAnimal | ''],
    generoPet: ['' as GeneroPet | ''],
    gastosFixosTexto: [''],
  });

  constructor() {
    this.atualizarValidadoresPorTipo('PESSOA');

    effect(() => {
      const emEdicao = this.dependenteEmEdicao();
      if (!emEdicao) {
        this.resetarFormulario('PESSOA');
        return;
      }

      this.tipoSelecionado.set(emEdicao.tipoDependente);
      this.atualizarValidadoresPorTipo(emEdicao.tipoDependente);
      this.formulario.reset(
        {
          tipoDependente: emEdicao.tipoDependente,
          nomeDependente: emEdicao.nomeDependente,
          grauParentesco: emEdicao.grauParentesco ?? '',
          genero: emEdicao.genero ?? '',
          tipoAnimal: emEdicao.tipoAnimal ?? '',
          generoPet: emEdicao.generoPet ?? '',
          gastosFixosTexto:
            emEdicao.gastosFixosMensais > 0 ? formatarMoedaBr(emEdicao.gastosFixosMensais) : '',
        },
        { emitEvent: false }
      );
    });

    effect(() => {
      const versao = this.versaoReset();
      if (versao > 0 && !this.dependenteEmEdicao()) {
        this.resetarFormulario('PESSOA');
      }
    });
  }

  protected onTipoChange(tipo: TipoDependenteDominio): void {
    this.tipoSelecionado.set(tipo);
    this.formulario.controls.tipoDependente.setValue(tipo);
    this.atualizarValidadoresPorTipo(tipo);
  }

  protected onGastosInput(evento: Event): void {
    const inputElement = evento.target as HTMLInputElement;
    const { texto } = mascararInputMoedaBrl(inputElement.value);

    if (texto !== inputElement.value) {
      inputElement.value = texto;
    }

    this.formulario.controls.gastosFixosTexto.setValue(texto);
  }

  protected campoInvalido(campo: 'nomeDependente' | 'grauParentesco' | 'tipoAnimal'): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  protected aoSubmeter(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const valores = this.formulario.getRawValue();
    const tipo = valores.tipoDependente;
    const gastosFixosMensais = converterTextoMoedaParaNumero(valores.gastosFixosTexto);

    const payload: CriarDependenteRequest = {
      nomeDependente: valores.nomeDependente.trim(),
      tipoDependente: tipo,
      grauParentesco: tipo === 'PESSOA' && valores.grauParentesco ? valores.grauParentesco : null,
      tipoAnimal: tipo === 'PET' && valores.tipoAnimal ? valores.tipoAnimal : null,
      genero: tipo === 'PESSOA' && valores.genero ? valores.genero : null,
      generoPet: tipo === 'PET' && valores.generoPet ? valores.generoPet : null,
      gastosFixosMensais,
    };

    this.submeter.emit({
      payload,
      idDependenteEmEdicao: this.dependenteEmEdicao()?.idDependente ?? null,
    });
  }

  private atualizarValidadoresPorTipo(tipo: TipoDependenteDominio): void {
    const grauControl = this.formulario.controls.grauParentesco;
    const generoControl = this.formulario.controls.genero;
    const animalControl = this.formulario.controls.tipoAnimal;
    const generoPetControl = this.formulario.controls.generoPet;

    if (tipo === 'PESSOA') {
      grauControl.setValidators([Validators.required]);
      animalControl.clearValidators();
      animalControl.setValue('');
      generoPetControl.setValue('');
    } else {
      animalControl.setValidators([Validators.required]);
      grauControl.clearValidators();
      grauControl.setValue('');
      generoControl.setValue('');
    }

    grauControl.updateValueAndValidity();
    animalControl.updateValueAndValidity();
    grauControl.markAsUntouched();
    animalControl.markAsUntouched();
  }

  private resetarFormulario(tipoAtual: TipoDependenteDominio): void {
    this.tipoSelecionado.set(tipoAtual);
    this.formulario.reset(
      {
        tipoDependente: tipoAtual,
        nomeDependente: '',
        grauParentesco: '',
        genero: '',
        tipoAnimal: '',
        generoPet: '',
        gastosFixosTexto: '',
      },
      { emitEvent: false }
    );
    this.atualizarValidadoresPorTipo(tipoAtual);
  }
}
