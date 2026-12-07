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
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { startWith } from 'rxjs';
import { AlterarSenhaRequest } from '../../models/configuracoes-feature.model';
import {
  avaliarForcaSenha,
  forcaSenhaValidator,
  novaSenhaDiferenteAtualValidator,
  senhasCoincidemConfigValidator,
  TAMANHO_MINIMO_NOVA_SENHA,
} from '../../utils/configuracoes-calculos.util';

@Component({
  selector: 'app-aba-seguranca',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './aba-seguranca.html',
  styleUrl: './aba-seguranca.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AbaSeguranca {
  private readonly formBuilder = inject(NonNullableFormBuilder);

  readonly emailUsuario = input<string>('');
  readonly alterandoSenha = input(false);
  readonly excluindoConta = input(false);
  readonly resetSenhaTrigger = input(0);

  readonly alterarSenha = output<AlterarSenhaRequest>();
  readonly sairConta = output<void>();
  readonly excluirConta = output<void>();

  protected readonly tamanhoMinimoSenha = TAMANHO_MINIMO_NOVA_SENHA;
  protected readonly mostrarSenhaAtual = signal(false);
  protected readonly mostrarNovaSenha = signal(false);
  protected readonly mostrarConfirmacaoSenha = signal(false);
  protected readonly confirmandoSaida = signal(false);
  protected readonly modalExclusaoAberto = signal(false);

  protected readonly senhaForm = this.formBuilder.group(
    {
      senhaAtual: ['', [Validators.required]],
      novaSenha: ['', [Validators.required, forcaSenhaValidator]],
      confirmacaoNovaSenha: ['', [Validators.required]],
    },
    {
      validators: [senhasCoincidemConfigValidator, novaSenhaDiferenteAtualValidator],
    }
  );

  private readonly novaSenhaValor = toSignal(
    this.senhaForm.controls.novaSenha.valueChanges.pipe(
      startWith(this.senhaForm.controls.novaSenha.value)
    ),
    { initialValue: '' }
  );

  protected readonly forcaSenha = computed(() => avaliarForcaSenha(this.novaSenhaValor()));

  constructor() {
    effect(() => {
      const gatilho = this.resetSenhaTrigger();
      if (gatilho > 0) {
        this.limparFormulario();
      }
    });
  }

  protected alternarVisibilidade(campo: 'atual' | 'nova' | 'confirmacao'): void {
    if (campo === 'atual') {
      this.mostrarSenhaAtual.update((valor) => !valor);
      return;
    }
    if (campo === 'nova') {
      this.mostrarNovaSenha.update((valor) => !valor);
      return;
    }
    this.mostrarConfirmacaoSenha.update((valor) => !valor);
  }

  protected limparFormulario(): void {
    this.senhaForm.reset({
      senhaAtual: '',
      novaSenha: '',
      confirmacaoNovaSenha: '',
    });
    this.senhaForm.markAsPristine();
    this.senhaForm.markAsUntouched();
  }

  protected submeterAlteracaoSenha(): void {
    if (this.senhaForm.invalid) {
      this.senhaForm.markAllAsTouched();
      return;
    }

    const { senhaAtual, novaSenha, confirmacaoNovaSenha } = this.senhaForm.getRawValue();
    this.alterarSenha.emit({
      senhaAtual,
      novaSenha,
      confirmacaoNovaSenha,
    });
  }

  protected senhaAtualInvalida(): boolean {
    const controle = this.senhaForm.controls.senhaAtual;
    return controle.invalid && (controle.touched || controle.dirty);
  }

  protected obterErroSenhaAtual(): string | null {
    if (!this.senhaAtualInvalida()) {
      return null;
    }
    return 'Informe sua senha atual.';
  }

  protected novaSenhaInvalida(): boolean {
    const controle = this.senhaForm.controls.novaSenha;
    const interagido = controle.touched || controle.dirty;
    return interagido && (controle.invalid || this.senhaForm.hasError('novaSenhaIgualAtual'));
  }

  protected obterErroNovaSenha(): string | null {
    const controle = this.senhaForm.controls.novaSenha;
    if (!(controle.touched || controle.dirty)) {
      return null;
    }
    if (controle.hasError('required')) {
      return 'Informe a nova senha.';
    }
    if (controle.hasError('senhaFraca')) {
      return `Use pelo menos ${TAMANHO_MINIMO_NOVA_SENHA} caracteres com letra maiúscula, minúscula e número.`;
    }
    if (this.senhaForm.hasError('novaSenhaIgualAtual')) {
      return 'A nova senha deve ser diferente da senha atual.';
    }
    return null;
  }

  protected confirmacaoInvalida(): boolean {
    const controle = this.senhaForm.controls.confirmacaoNovaSenha;
    const interagido = controle.touched || controle.dirty;
    return interagido && (controle.invalid || this.senhaForm.hasError('senhasDiferentes'));
  }

  protected obterErroConfirmacao(): string | null {
    const controle = this.senhaForm.controls.confirmacaoNovaSenha;
    if (!(controle.touched || controle.dirty)) {
      return null;
    }
    if (controle.hasError('required')) {
      return 'Confirme a nova senha.';
    }
    if (this.senhaForm.hasError('senhasDiferentes')) {
      return 'As senhas informadas não coincidem.';
    }
    return null;
  }

  protected solicitarConfirmacaoSaida(): void {
    this.confirmandoSaida.set(true);
  }

  protected cancelarSaida(): void {
    this.confirmandoSaida.set(false);
  }

  protected confirmarSaida(): void {
    this.confirmandoSaida.set(false);
    this.sairConta.emit();
  }

  protected abrirModalExclusao(): void {
    this.modalExclusaoAberto.set(true);
  }

  protected fecharModalExclusao(): void {
    if (this.excluindoConta()) {
      return;
    }
    this.modalExclusaoAberto.set(false);
  }

  protected confirmarExclusaoConta(): void {
    this.excluirConta.emit();
  }
}
