import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { CadastroFluxoService } from '../../../../core/services/cadastro-fluxo.service';
import { extrairMensagemErroBackend } from '../../shared/auth-error.util';
import { AuthSplitLayout } from '../../shared/auth-split-layout/auth-split-layout';

const TAMANHO_MINIMO_SENHA = 6;
const MENSAGEM_ERRO_CADASTRO_ETAPA1 =
  'Não foi possível iniciar o cadastro. Verifique os dados informados.';

@Component({
  selector: 'app-cadastro-etapa1',
  imports: [ReactiveFormsModule, RouterLink, AuthSplitLayout],
  templateUrl: './cadastro-etapa1.html',
  styleUrl: './cadastro-etapa1.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CadastroEtapa1 {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly cadastroFluxo = inject(CadastroFluxoService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly etapa1Form = this.formBuilder.group({
    email: [this.cadastroFluxo.emailPendente() ?? '', [Validators.required, Validators.email]],
    senha: ['', [Validators.required, Validators.minLength(TAMANHO_MINIMO_SENHA)]],
  });

  protected readonly mostrarSenha = signal(false);
  protected readonly carregando = signal(false);
  protected readonly erroSubmissao = signal<string | null>(null);

  constructor() {
    this.etapa1Form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.erroSubmissao()) {
        this.erroSubmissao.set(null);
      }
    });
  }

  protected alternarVisibilidadeSenha(): void {
    this.mostrarSenha.update((visivel) => !visivel);
  }

  protected campoInvalido(campo: 'email' | 'senha'): boolean {
    const control = this.etapa1Form.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  protected obterErroEmail(): string | null {
    const control = this.etapa1Form.controls.email;
    if (!this.campoInvalido('email')) {
      return null;
    }

    if (control.hasError('required')) {
      return 'Insira um endereço de e-mail.';
    }

    if (control.hasError('email')) {
      return 'Digite um endereço de e-mail válido.';
    }

    return null;
  }

  protected obterErroSenha(): string | null {
    const control = this.etapa1Form.controls.senha;
    if (!this.campoInvalido('senha')) {
      return null;
    }

    if (control.hasError('required')) {
      return 'Insira uma senha.';
    }

    if (control.hasError('minlength')) {
      return `A senha deve ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`;
    }

    return null;
  }

  protected onSubmit(): void {
    if (this.carregando()) {
      return;
    }

    if (this.etapa1Form.invalid) {
      this.etapa1Form.markAllAsTouched();
      return;
    }

    const { email, senha } = this.etapa1Form.getRawValue();
    const emailNormalizado = email.trim().toLowerCase();

    this.carregando.set(true);
    this.erroSubmissao.set(null);

    this.authService
      .cadastrarEtapa1({ email: emailNormalizado, senha })
      .pipe(
        finalize(() => this.carregando.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (resposta) => {
          this.cadastroFluxo.iniciarFluxo(resposta.email || emailNormalizado);
          void this.router.navigate(['/cadastro/confirmar-email']);
        },
        error: (erro: unknown) => {
          this.erroSubmissao.set(extrairMensagemErroBackend(erro, MENSAGEM_ERRO_CADASTRO_ETAPA1));
        },
      });
  }
}
