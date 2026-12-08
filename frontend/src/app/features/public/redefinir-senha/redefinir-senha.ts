import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';

const TAMANHO_MINIMO_SENHA = 6;
const MOCK_TOKEN_VALIDO = 'mock-reset-token-budgeit';
const MOCK_TOKEN_EXPIRADO = 'expirado';
const STATUS_LINK_INVALIDO = new Set([400, 404, 410, 422]);

export type EtapaRedefinicao =
  | 'solicitar'
  | 'email-enviado'
  | 'nova-senha'
  | 'link-expirado'
  | 'sucesso';

function senhasCoincidemValidator(group: AbstractControl): ValidationErrors | null {
  const novaSenha = group.get('novaSenha')?.value;
  const confirmacaoSenha = group.get('confirmacaoSenha')?.value;

  if (!novaSenha || !confirmacaoSenha) {
    return null;
  }

  return novaSenha === confirmacaoSenha ? null : { senhasDiferentes: true };
}

@Component({
  selector: 'app-redefinir-senha',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './redefinir-senha.html',
  styleUrl: './redefinir-senha.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RedefinirSenha {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly modoMock = environment.useMocks;
  protected readonly usuarioLogado = this.authService.isAuthenticated;
  protected readonly etapa = signal<EtapaRedefinicao>('solicitar');
  protected readonly tokenRedefinicao = signal('');

  protected readonly mostrarNovaSenha = signal(false);
  protected readonly mostrarConfirmacaoSenha = signal(false);
  protected readonly carregando = signal(false);
  protected readonly erroMensagem = signal<string | null>(null);

  protected readonly solicitarForm = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
  });

  protected readonly novaSenhaForm = this.formBuilder.group(
    {
      novaSenha: ['', [Validators.required, Validators.minLength(TAMANHO_MINIMO_SENHA)]],
      confirmacaoSenha: ['', [Validators.required]],
    },
    { validators: senhasCoincidemValidator }
  );

  constructor() {
    const emailUsuarioLogado = this.authService.usuarioAtual()?.emailUsuario;
    if (emailUsuarioLogado) {
      this.solicitarForm.controls.email.setValue(emailUsuarioLogado);
    }

    this.route.data.pipe(takeUntilDestroyed()).subscribe((data) => {
      if (data['linkExpirado']) {
        this.tokenRedefinicao.set('');
        this.erroMensagem.set(null);
        this.etapa.set('link-expirado');
      }
    });

    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const temParametroToken = params.has('token');
      const token = params.get('token')?.trim() ?? '';

      if (!temParametroToken) {
        return;
      }

      if (!token || (this.modoMock && (token === 'expirado' || token === 'invalido'))) {
        this.tokenRedefinicao.set('');
        this.erroMensagem.set(null);
        this.etapa.set('link-expirado');
        return;
      }

      this.tokenRedefinicao.set(token);
      if (this.etapa() !== 'sucesso') {
        this.erroMensagem.set(null);
        this.etapa.set('nova-senha');
      }
    });

    this.solicitarForm.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.erroMensagem()) {
        this.erroMensagem.set(null);
      }
    });

    this.novaSenhaForm.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.erroMensagem()) {
        this.erroMensagem.set(null);
      }
    });
  }

  protected alternarVisibilidadeNovaSenha(): void {
    this.mostrarNovaSenha.update((visivel) => !visivel);
  }

  protected alternarVisibilidadeConfirmacaoSenha(): void {
    this.mostrarConfirmacaoSenha.update((visivel) => !visivel);
  }

  protected emailInvalido(): boolean {
    const control = this.solicitarForm.controls.email;
    return control.invalid && (control.touched || control.dirty);
  }

  protected obterErroEmail(): string | null {
    const control = this.solicitarForm.controls.email;
    if (!this.emailInvalido()) {
      return null;
    }

    if (control.hasError('required')) {
      return 'Informe seu e-mail.';
    }

    if (control.hasError('email')) {
      return 'Digite um e-mail válido.';
    }

    return null;
  }

  protected novaSenhaInvalida(): boolean {
    const control = this.novaSenhaForm.controls.novaSenha;
    return control.invalid && (control.touched || control.dirty);
  }

  protected obterErroNovaSenha(): string | null {
    const control = this.novaSenhaForm.controls.novaSenha;
    if (!this.novaSenhaInvalida()) {
      return null;
    }

    if (control.hasError('required')) {
      return 'Informe sua nova senha.';
    }

    if (control.hasError('minlength')) {
      return `A senha deve ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`;
    }

    return null;
  }

  protected confirmacaoSenhaInvalida(): boolean {
    const control = this.novaSenhaForm.controls.confirmacaoSenha;
    const interagido = control.touched || control.dirty;
    return interagido && (control.invalid || this.novaSenhaForm.hasError('senhasDiferentes'));
  }

  protected obterErroConfirmacaoSenha(): string | null {
    const control = this.novaSenhaForm.controls.confirmacaoSenha;
    if (!(control.touched || control.dirty)) {
      return null;
    }

    if (control.hasError('required')) {
      return 'Confirme sua nova senha.';
    }

    if (this.novaSenhaForm.hasError('senhasDiferentes')) {
      return 'As senhas informadas não coincidem.';
    }

    return null;
  }

  protected onSolicitarRedefinicao(): void {
    if (this.solicitarForm.invalid) {
      this.solicitarForm.markAllAsTouched();
      return;
    }

    const email = this.solicitarForm.controls.email.value.trim();
    this.erroMensagem.set(null);
    this.carregando.set(true);

    this.authService
      .solicitarRedefinicaoSenha({ email })
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: () => {
          this.etapa.set('email-enviado');
        },
        error: (err: HttpErrorResponse) => {
          const mensagemApi = err?.error?.message;
          this.erroMensagem.set(
            typeof mensagemApi === 'string' && mensagemApi.trim()
              ? mensagemApi
              : 'Não foi possível enviar o link de redefinição. Tente novamente.'
          );
        },
      });
  }

  protected onRedefinirSenha(): void {
    if (this.novaSenhaForm.invalid) {
      this.novaSenhaForm.markAllAsTouched();
      return;
    }

    const token = this.tokenRedefinicao();
    if (!token) {
      this.etapa.set('link-expirado');
      return;
    }

    const { novaSenha, confirmacaoSenha } = this.novaSenhaForm.getRawValue();
    this.erroMensagem.set(null);
    this.carregando.set(true);

    this.authService
      .redefinirSenha({ token, novaSenha, confirmacaoSenha })
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: () => {
          this.etapa.set('sucesso');
        },
        error: (err: HttpErrorResponse) => {
          if (STATUS_LINK_INVALIDO.has(err?.status)) {
            this.tokenRedefinicao.set('');
            this.erroMensagem.set(null);
            this.etapa.set('link-expirado');
            return;
          }

          const mensagemApi = err?.error?.message;
          this.erroMensagem.set(
            typeof mensagemApi === 'string' && mensagemApi.trim()
              ? mensagemApi
              : 'Não foi possível redefinir sua senha no momento. Tente novamente.'
          );
        },
      });
  }

  protected voltarParaSolicitacao(): void {
    this.erroMensagem.set(null);
    this.tokenRedefinicao.set('');
    this.novaSenhaForm.reset();
    this.etapa.set('solicitar');
    void this.router.navigate(['/redefinir-senha']);
  }

  protected simularLinkValido(): void {
    void this.router.navigate(['/redefinir-senha'], {
      queryParams: { token: MOCK_TOKEN_VALIDO },
    });
  }

  protected simularLinkExpirado(): void {
    void this.router.navigate(['/redefinir-senha'], {
      queryParams: { token: MOCK_TOKEN_EXPIRADO },
    });
  }
}