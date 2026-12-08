import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  Genero,
  GeneroPet,
  GrauParentesco,
  obterLabelGenero,
  obterLabelGeneroPet,
  obterLabelGrauParentesco,
  obterLabelTipoAnimal,
  OPCOES_GENERO,
  OPCOES_GENERO_PET,
  OPCOES_GRAU_PARENTESCO,
  OPCOES_TIPO_ANIMAL,
  TipoAnimal,
  TipoDependente,
} from '../../../../core/models';
import { textoObrigatorioValidator } from '../../../../shared/validators/dominio.validators';
import { DependenteOnboarding } from '../../models/onboarding.model';
import {
  converterTextoMoedaParaNumero,
  formatarMoedaBrl,
  mascararInputMoedaBrl,
} from '../../utils/onboarding-formatters.util';

interface OpcaoTipoDependenteOnboarding {
  readonly valor: TipoDependente;
  readonly titulo: string;
  readonly descricao: string;
}

const OPCOES_TIPO_DEPENDENTE_ONBOARDING: readonly OpcaoTipoDependenteOnboarding[] = [
  {
    valor: 'PESSOA',
    titulo: 'Pessoa',
    descricao: 'Filho(a), cônjuge, pais ou outro familiar',
  },
  {
    valor: 'PET',
    titulo: 'Animal doméstico',
    descricao: 'Cachorro, gato, pássaro ou outro pet',
  },
];

@Component({
  selector: 'app-passo-dependentes',
  imports: [ReactiveFormsModule],
  templateUrl: './passo-dependentes.html',
  styleUrl: './passo-dependentes.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PassoDependentes implements OnInit {
  private readonly formBuilder = inject(NonNullableFormBuilder);

  readonly dependentesIniciais = input<readonly DependenteOnboarding[]>([]);
  readonly voltar = output<readonly DependenteOnboarding[]>();
  readonly avancar = output<readonly DependenteOnboarding[]>();

  protected readonly opcoesTipoDependente = OPCOES_TIPO_DEPENDENTE_ONBOARDING;
  protected readonly opcoesGrauParentesco = OPCOES_GRAU_PARENTESCO;
  protected readonly opcoesGenero = OPCOES_GENERO;
  protected readonly opcoesTipoAnimal = OPCOES_TIPO_ANIMAL;
  protected readonly opcoesGeneroPet = OPCOES_GENERO_PET;

  protected readonly tipoSelecionado = signal<TipoDependente>('PESSOA');
  protected readonly dependentes = signal<readonly DependenteOnboarding[]>([]);
  private proximoIndiceTemporario = 1;

  protected readonly formulario = this.formBuilder.group({
    tipoDependente: ['PESSOA' as TipoDependente, [Validators.required]],
    nomeDependente: ['', [textoObrigatorioValidator]],
    grauParentesco: ['' as GrauParentesco | '', [Validators.required]],
    genero: ['' as Genero | ''],
    tipoAnimal: ['' as TipoAnimal | ''],
    generoPet: ['' as GeneroPet | ''],
    gastosFixosTexto: [''],
  });

  ngOnInit(): void {
    const iniciais = this.dependentesIniciais();
    if (iniciais.length > 0) {
      this.dependentes.set([...iniciais]);
      this.proximoIndiceTemporario = iniciais.length + 1;
    }
    this.atualizarValidadoresPorTipo('PESSOA');
  }

  protected onTipoChange(tipo: TipoDependente): void {
    this.tipoSelecionado.set(tipo);
    this.formulario.controls.tipoDependente.setValue(tipo);
    this.atualizarValidadoresPorTipo(tipo);
  }

  protected onGastosInput(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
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

  protected onSalvarDependente(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const valores = this.formulario.getRawValue();
    const tipo = valores.tipoDependente;
    const gastosFixosMensais = converterTextoMoedaParaNumero(valores.gastosFixosTexto);

    const novoDependente: DependenteOnboarding = {
      idTemporario: `dep-${this.proximoIndiceTemporario++}`,
      nomeDependente: valores.nomeDependente.trim(),
      tipoDependente: tipo,
      grauParentesco: tipo === 'PESSOA' && valores.grauParentesco ? valores.grauParentesco : null,
      tipoAnimal: tipo === 'PET' && valores.tipoAnimal ? valores.tipoAnimal : null,
      genero: tipo === 'PESSOA' && valores.genero ? valores.genero : null,
      generoPet: tipo === 'PET' && valores.generoPet ? valores.generoPet : null,
      gastosFixosMensais,
    };

    this.dependentes.update((listaAtual) => [...listaAtual, novoDependente]);
    this.resetarFormulario(tipo);
  }

  protected removerDependente(idTemporario: string): void {
    this.dependentes.update((listaAtual) =>
      listaAtual.filter((item) => item.idTemporario !== idTemporario)
    );
  }

  protected formatarValor(valor: number): string {
    return formatarMoedaBrl(valor);
  }

  protected obterResumoDependente(dependente: DependenteOnboarding): string {
    if (dependente.tipoDependente === 'PESSOA') {
      const partes = [obterLabelGrauParentesco(dependente.grauParentesco) ?? 'Pessoa'];
      const labelGenero = obterLabelGenero(dependente.genero);
      if (labelGenero) {
        partes.push(labelGenero);
      }
      return partes.join(' • ');
    }

    const partes = [obterLabelTipoAnimal(dependente.tipoAnimal) ?? 'Animal doméstico'];
    const labelGeneroPet = obterLabelGeneroPet(dependente.generoPet);
    if (labelGeneroPet) {
      partes.push(labelGeneroPet);
    }
    return partes.join(' • ');
  }

  protected onVoltar(): void {
    this.voltar.emit(this.dependentes());
  }

  protected onAvancar(): void {
    this.avancar.emit(this.dependentes());
  }

  private atualizarValidadoresPorTipo(tipo: TipoDependente): void {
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

  private resetarFormulario(tipoAtual: TipoDependente): void {
    this.formulario.reset({
      tipoDependente: tipoAtual,
      nomeDependente: '',
      grauParentesco: '',
      genero: '',
      tipoAnimal: '',
      generoPet: '',
      gastosFixosTexto: '',
    });
    this.atualizarValidadoresPorTipo(tipoAtual);
  }
}
