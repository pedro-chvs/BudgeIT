import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  OnInit,
  output,
} from '@angular/core';
import {
  FormArray,
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  CategoriaObjetivo,
  OPCOES_CATEGORIA_OBJETIVO,
  PRAZOS_OBJETIVO,
  PrazoObjetivo,
} from '../../../../core/models';
import { ObjetivoOnboardingDraft } from '../../models/onboarding.model';
import {
  converterTextoMoedaParaNumero,
  formatarMoedaBrl,
  mascararInputMoedaBrl,
  valorMonetarioPositivoValidator,
} from '../../utils/onboarding-formatters.util';

type ObjetivoFormGroup = FormGroup<{
  categoriaObjetivo: FormControl<CategoriaObjetivo | ''>;
  motivo: FormControl<string>;
  valorObjetivoTexto: FormControl<string>;
  prazo: FormControl<PrazoObjetivo | ''>;
  objetivoFinal: FormControl<boolean>;
}>;

@Component({
  selector: 'app-passo-objetivo',
  imports: [ReactiveFormsModule],
  templateUrl: './passo-objetivo.html',
  styleUrl: './passo-objetivo.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PassoObjetivo implements OnInit {
  private readonly formBuilder = inject(NonNullableFormBuilder);

  readonly objetivosIniciais = input<readonly ObjetivoOnboardingDraft[]>([]);
  readonly enviando = input(false);
  readonly erroSubmissao = input<string | null>(null);

  readonly voltar = output<readonly ObjetivoOnboardingDraft[]>();
  readonly concluir = output<readonly ObjetivoOnboardingDraft[]>();

  protected readonly categoriasObjetivo = OPCOES_CATEGORIA_OBJETIVO;
  protected readonly prazosObjetivo = PRAZOS_OBJETIVO;

  protected readonly formulario = this.formBuilder.group({
    objetivos: this.formBuilder.array<ObjetivoFormGroup>([]),
  });

  protected get objetivosArray(): FormArray<ObjetivoFormGroup> {
    return this.formulario.controls.objetivos;
  }

  ngOnInit(): void {
    const iniciais = this.objetivosIniciais();
    if (iniciais.length === 0) {
      this.objetivosArray.push(this.criarGrupoObjetivo(null, true));
      return;
    }

    const indicePrincipal = iniciais.findIndex((item) => item.objetivoFinal);
    const indiceEfetivo = indicePrincipal >= 0 ? indicePrincipal : 0;

    iniciais.forEach((objetivo, indice) => {
      this.objetivosArray.push(this.criarGrupoObjetivo(objetivo, indice === indiceEfetivo));
    });
  }

  protected adicionarOutroObjetivo(): void {
    const ehPrimeiro = this.objetivosArray.length === 0;
    this.objetivosArray.push(this.criarGrupoObjetivo(null, ehPrimeiro));
  }

  protected removerObjetivo(indice: number): void {
    if (this.objetivosArray.length <= 1) {
      return;
    }

    const eraPrincipal = this.objetivosArray.at(indice).controls.objetivoFinal.value;
    this.objetivosArray.removeAt(indice);

    if (eraPrincipal && this.objetivosArray.length > 0) {
      this.definirObjetivoFinal(0);
    }
  }

  protected definirObjetivoFinal(indiceSelecionado: number): void {
    this.objetivosArray.controls.forEach((grupo, indice) => {
      grupo.controls.objetivoFinal.setValue(indice === indiceSelecionado);
    });
  }

  protected onValorObjetivoInput(indice: number, event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const { texto } = mascararInputMoedaBrl(inputElement.value);

    if (texto !== inputElement.value) {
      inputElement.value = texto;
    }

    this.objetivosArray.at(indice).controls.valorObjetivoTexto.setValue(texto);
  }

  protected campoInvalido(
    indice: number,
    campo: 'categoriaObjetivo' | 'valorObjetivoTexto' | 'prazo'
  ): boolean {
    const control = this.objetivosArray.at(indice).controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  protected obterErroValor(indice: number): string | null {
    if (!this.campoInvalido(indice, 'valorObjetivoTexto')) {
      return null;
    }

    const control = this.objetivosArray.at(indice).controls.valorObjetivoTexto;
    if (control.hasError('required')) {
      return 'Informe o valor objetivado.';
    }

    return 'O valor objetivado deve ser maior que zero.';
  }

  protected onVoltar(): void {
    this.voltar.emit(this.extrairRascunhosValidosOuParciais());
  }

  protected onSubmit(): void {
    if (this.enviando()) {
      return;
    }

    if (this.formulario.invalid || this.objetivosArray.length === 0) {
      this.formulario.markAllAsTouched();
      return;
    }

    const objetivos = this.objetivosArray.controls
      .map((grupo): ObjetivoOnboardingDraft | null => {
        const valores = grupo.getRawValue();
        if (!valores.categoriaObjetivo || !valores.prazo) {
          return null;
        }

        return {
          categoriaObjetivo: valores.categoriaObjetivo,
          valorObjetivo: converterTextoMoedaParaNumero(valores.valorObjetivoTexto),
          prazo: valores.prazo,
          motivo: valores.motivo.trim(),
          objetivoFinal: valores.objetivoFinal,
        };
      })
      .filter((item): item is ObjetivoOnboardingDraft => item !== null);

    if (objetivos.length !== this.objetivosArray.length) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.concluir.emit(this.garantirPrincipalUnico(objetivos));
  }

  private criarGrupoObjetivo(
    inicial: ObjetivoOnboardingDraft | null,
    objetivoFinal: boolean
  ): ObjetivoFormGroup {
    return this.formBuilder.group({
      categoriaObjetivo: [
        (inicial?.categoriaObjetivo ?? '') as CategoriaObjetivo | '',
        [Validators.required],
      ],
      motivo: [inicial?.motivo ?? ''],
      valorObjetivoTexto: [
        inicial && inicial.valorObjetivo > 0 ? formatarMoedaBrl(inicial.valorObjetivo) : '',
        [valorMonetarioPositivoValidator()],
      ],
      prazo: [(inicial?.prazo ?? '') as PrazoObjetivo | '', [Validators.required]],
      objetivoFinal: [objetivoFinal],
    });
  }

  private extrairRascunhosValidosOuParciais(): readonly ObjetivoOnboardingDraft[] {
    const rascunhos = this.objetivosArray.controls
      .map((grupo): ObjetivoOnboardingDraft | null => {
        const valores = grupo.getRawValue();
        if (!valores.categoriaObjetivo || !valores.prazo) {
          return null;
        }

        return {
          categoriaObjetivo: valores.categoriaObjetivo,
          valorObjetivo: converterTextoMoedaParaNumero(valores.valorObjetivoTexto),
          prazo: valores.prazo,
          motivo: valores.motivo.trim(),
          objetivoFinal: valores.objetivoFinal,
        };
      })
      .filter((item): item is ObjetivoOnboardingDraft => item !== null);

    return this.garantirPrincipalUnico(rascunhos);
  }

  private garantirPrincipalUnico(
    objetivos: readonly ObjetivoOnboardingDraft[]
  ): readonly ObjetivoOnboardingDraft[] {
    if (objetivos.length === 0) {
      return [];
    }

    const indicePrincipal = objetivos.findIndex((item) => item.objetivoFinal);
    const indiceEfetivo = indicePrincipal >= 0 ? indicePrincipal : 0;

    return objetivos.map((item, indice) => ({
      ...item,
      objetivoFinal: indice === indiceEfetivo,
    }));
  }
}
