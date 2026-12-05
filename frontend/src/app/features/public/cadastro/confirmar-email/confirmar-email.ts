import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize, interval, Subscription, takeWhile } from 'rxjs';
import { AuthService, TAMANHO_CODIGO_ATIVACAO } from '../../../../core/services/auth.service';
import { CadastroFluxoService } from '../../../../core/services/cadastro-fluxo.service';
import { extrairMensagemErroBackend } from '../../shared/auth-error.util';

const COOLDOWN_REENVIO_SEGUNDOS = 30;
const PADRAO_CODIGO_ATIVACAO = new RegExp(`^\\d{${TAMANHO_CODIGO_ATIVACAO}}$`);
const MENSAGEM_ERRO_CONFIRMACAO =
  'Código de ativação inválido ou expirado. Verifique o código ou solicite um novo envio.';
const MENSAGEM_ERRO_REENVIO =
  'Não foi possível reenviar o código agora. Tente novamente em instantes.';
const MENSAGEM_SUCESSO_REENVIO_PADRAO =
  'Novo código de ativação enviado para o seu e-mail. O código anterior foi invalidado.';

@Component({
  selector: 'app-confirmar-email',
  imports: [ReactiveFormsModule],
  templateUrl: './confirmar-email.html',
  styleUrl: './confirmar-email.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmarEmail {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly cadastroFluxo = inject(CadastroFluxoService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private cooldownSubscription: Subscription | null = null;

  protected readonly tamanhoCodigo = TAMANHO_CODIGO_ATIVACAO;
  protected readonly email = this.cadastroFluxo.emailPendente;
  protected readonly confirmacaoForm = this.formBuilder.group({
    codigo: ['', [Validators.required, Validators.pattern(PADRAO_CODIGO_ATIVACAO)]],
  });

  protected readonly carregando = signal(false);
  protected readonly reenviando = signal(false);
  protected readonly segundosCooldown = signal(0);
  protected readonly mensagemErro = signal<string | null>(null);
  protected readonly mensagemSucesso = signal<string | null>(null);

  constructor() {
    this.confirmacaoForm.controls.codigo.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.mensagemErro()) {
        this.mensagemErro.set(null);
      }
    });

    this.destroyRef.onDestroy(() => {
      this.cooldownSubscription?.unsubscribe();
    });
  }

  protected onCodigoInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const apenasDigitos = input.value.replace(/\D/g, '').slice(0, TAMANHO_CODIGO_ATIVACAO);

    if (apenasDigitos !== input.value) {
      input.value = apenasDigitos;
      this.confirmacaoForm.controls.codigo.setValue(apenasDigitos);
    }
  }

  protected campoCodigoInvalido(): boolean {
    const control = this.confirmacaoForm.controls.codigo;
    return control.invalid && (control.touched || control.dirty);
  }

  protected obterErroCodigo(): string | null {
    const control = this.confirmacaoForm.controls.codigo;
    if (!this.campoCodigoInvalido()) {
      return null;
    }

    if (control.hasError('required')) {
      return 'Informe o código de ativação.';
    }

    if (control.hasError('pattern')) {
      return `O código de ativação deve conter exatamente ${TAMANHO_CODIGO_ATIVACAO} dígitos.`;
    }

    return null;
  }

  protected podeReenviar(): boolean {
    return !this.reenviando() && !this.carregando() && this.segundosCooldown() === 0;
  }

  protected reenviarCodigo(): void {
    const emailAtual = this.email();
    if (!emailAtual || !this.podeReenviar()) {
      return;
    }

    this.reenviando.set(true);
    this.mensagemErro.set(null);
    this.mensagemSucesso.set(null);

    this.authService
      .reenviarCodigoAtivacao({ email: emailAtual })
      .pipe(
        finalize(() => this.reenviando.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (resposta) => {
          this.confirmacaoForm.controls.codigo.reset('');
          this.mensagemSucesso.set(resposta.mensagem || MENSAGEM_SUCESSO_REENVIO_PADRAO);
          this.iniciarCooldownReenvio();
        },
        error: (erro: unknown) => {
          this.mensagemErro.set(extrairMensagemErroBackend(erro, MENSAGEM_ERRO_REENVIO));
        },
      });
  }

  protected onSubmit(): void {
    const emailAtual = this.email();
    if (this.carregando() || !emailAtual) {
      return;
    }

    if (this.confirmacaoForm.invalid) {
      this.confirmacaoForm.markAllAsTouched();
      return;
    }

    const { codigo } = this.confirmacaoForm.getRawValue();
    this.carregando.set(true);
    this.mensagemErro.set(null);
    this.mensagemSucesso.set(null);

    this.authService
      .confirmarEmail({ email: emailAtual, codigo })
      .pipe(
        finalize(() => this.carregando.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (resposta) => {
          this.cadastroFluxo.marcarEmailConfirmado(resposta.tokenCadastro);
          void this.router.navigate(['/cadastro/etapa-2']);
        },
        error: (erro: unknown) => {
          this.mensagemErro.set(extrairMensagemErroBackend(erro, MENSAGEM_ERRO_CONFIRMACAO));
        },
      });
  }

  protected voltar(): void {
    void this.router.navigate(['/cadastro']);
  }

  private iniciarCooldownReenvio(): void {
    this.cooldownSubscription?.unsubscribe();
    this.segundosCooldown.set(COOLDOWN_REENVIO_SEGUNDOS);

    this.cooldownSubscription = interval(1000)
      .pipe(
        takeWhile(() => this.segundosCooldown() > 0),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.segundosCooldown.update((restantes) => Math.max(0, restantes - 1));
      });
  }
}
