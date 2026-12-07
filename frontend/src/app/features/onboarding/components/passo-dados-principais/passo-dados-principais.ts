import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { EstadoCivil, OPCOES_ESTADO_CIVIL, UFS, Uf } from '../../../../core/models';
import { DadosPrincipaisOnboarding } from '../../models/onboarding.model';
import { LocalidadesService } from '../../services/localidades.service';
import {
  aplicarMascaraCelular,
  celularBrasileiroValidator,
} from '../../utils/onboarding-formatters.util';

@Component({
  selector: 'app-passo-dados-principais',
  imports: [ReactiveFormsModule],
  templateUrl: './passo-dados-principais.html',
  styleUrl: './passo-dados-principais.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PassoDadosPrincipais implements OnInit {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly localidadesService = inject(LocalidadesService);
  private readonly destroyRef = inject(DestroyRef);

  readonly dadosIniciais = input<DadosPrincipaisOnboarding | null>(null);
  readonly avancar = output<DadosPrincipaisOnboarding>();

  protected readonly opcoesEstadoCivil = OPCOES_ESTADO_CIVIL;
  protected readonly ufs = UFS;
  protected readonly cidadesDisponiveis = signal<readonly string[]>([]);
  protected readonly carregandoCidades = signal(false);

  protected readonly formulario = this.formBuilder.group({
    estadoCivil: ['' as EstadoCivil | '', [Validators.required]],
    celular: ['', [celularBrasileiroValidator]],
    uf: ['' as Uf | '', [Validators.required]],
    cidade: [{ value: '', disabled: true }, [Validators.required]],
  });

  ngOnInit(): void {
    const iniciais = this.dadosIniciais();
    if (!iniciais) {
      return;
    }

    this.formulario.patchValue({
      estadoCivil: iniciais.estadoCivil,
      celular: aplicarMascaraCelular(iniciais.celular),
      uf: iniciais.uf,
    });

    this.carregarCidadesParaUf(iniciais.uf, iniciais.cidade);
  }

  protected onCelularInput(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const formatado = aplicarMascaraCelular(inputElement.value);

    if (formatado !== inputElement.value) {
      inputElement.value = formatado;
    }

    this.formulario.controls.celular.setValue(formatado);
  }

  protected onUfChange(): void {
    const ufSelecionada = this.formulario.controls.uf.value;
    this.formulario.controls.cidade.setValue('');
    this.formulario.controls.cidade.markAsUntouched();

    if (!ufSelecionada) {
      this.cidadesDisponiveis.set([]);
      this.formulario.controls.cidade.disable();
      return;
    }

    this.carregarCidadesParaUf(ufSelecionada, null);
  }

  protected campoInvalido(campo: 'estadoCivil' | 'celular' | 'uf' | 'cidade'): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  protected obterErroCelular(): string | null {
    if (!this.campoInvalido('celular')) {
      return null;
    }

    const control = this.formulario.controls.celular;
    if (control.hasError('required')) {
      return 'Informe seu número de celular.';
    }

    return 'Informe um celular válido com DDD no formato (00) 00000-0000.';
  }

  protected onSubmit(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const valores = this.formulario.getRawValue();
    if (!valores.estadoCivil || !valores.uf) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.avancar.emit({
      estadoCivil: valores.estadoCivil,
      celular: valores.celular,
      uf: valores.uf,
      cidade: valores.cidade.trim(),
    });
  }

  private carregarCidadesParaUf(uf: Uf, cidadePreSelecionada: string | null): void {
    this.carregandoCidades.set(true);
    this.formulario.controls.cidade.disable();

    this.localidadesService
      .listarCidadesPorUf(uf)
      .pipe(
        finalize(() => this.carregandoCidades.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((cidades) => {
        if (this.formulario.controls.uf.value !== uf) {
          return;
        }

        const listaFinal =
          cidadePreSelecionada && !cidades.includes(cidadePreSelecionada)
            ? [cidadePreSelecionada, ...cidades]
            : cidades;

        this.cidadesDisponiveis.set(listaFinal);
        this.formulario.controls.cidade.enable();

        if (cidadePreSelecionada) {
          this.formulario.controls.cidade.setValue(cidadePreSelecionada);
        }
      });
  }
}
