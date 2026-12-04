import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

const TAMANHO_MINIMO_SENHA = 6;
export const MENSAGEM_ERRO_CREDENCIAIS = 'E-mail ou senha incorretos';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly formBuilder = inject(NonNullableFormBuilder);

  protected readonly loginForm = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', [Validators.required, Validators.minLength(TAMANHO_MINIMO_SENHA)]],
    manterConectado: [false],
  });

  protected readonly mostrarSenha = signal(false);
  protected readonly mostrarAjuda = signal(false);
  protected readonly carregando = signal(false);
  protected readonly erroAutenticacao = signal<string | null>(null);

  constructor() {
    this.loginForm.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.erroAutenticacao()) {
        this.erroAutenticacao.set(null);
      }
    });
  }

  protected alternarVisibilidadeSenha(): void {
    this.mostrarSenha.update((visivel) => !visivel);
  }

  protected alternarAjuda(): void {
    this.mostrarAjuda.update((aberta) => !aberta);
  }

  protected campoInvalido(campo: 'email' | 'senha'): boolean {
    const control = this.loginForm.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  protected obterErroEmail(): string | null {
    const control = this.loginForm.controls.email;
    if (!this.campoInvalido('email')) {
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

  protected obterErroSenha(): string | null {
    const control = this.loginForm.controls.senha;
    if (!this.campoInvalido('senha')) {
      return null;
    }

    if (control.hasError('required')) {
      return 'Informe sua senha.';
    }

    if (control.hasError('minlength')) {
      return `A senha deve ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`;
    }

    return null;
  }

  protected onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.erroAutenticacao.set(null);
  }
}
