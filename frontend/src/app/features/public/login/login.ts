import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { AuthSplitLayout } from '../shared/auth-split-layout/auth-split-layout';

const TAMANHO_MINIMO_SENHA = 6;
const ROTA_POS_LOGIN_PADRAO = '/app/inicio';

export const MENSAGEM_ERRO_CREDENCIAIS = 'E-mail ou senha incorretos';
export const MENSAGEM_ERRO_CONTA_PENDENTE =
  'Confirme seu e-mail e conclua o cadastro antes de entrar.';
export const MENSAGEM_ERRO_CONEXAO =
  'Não foi possível conectar ao servidor. Tente novamente em instantes.';
export const MENSAGEM_CADASTRO_CONCLUIDO =
  'Conta criada com sucesso! Faça login para continuar.';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, AuthSplitLayout],
  templateUrl: './login.html',
  styleUrl: './login.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loginForm = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', [Validators.required, Validators.minLength(TAMANHO_MINIMO_SENHA)]],
    manterConectado: [false],
  });

  protected readonly mostrarSenha = signal(false);
  protected readonly mostrarAjuda = signal(false);
  protected readonly carregando = signal(false);
  protected readonly erroAutenticacao = signal<string | null>(null);
  protected readonly avisoCadastroConcluido = signal(
    this.route.snapshot.queryParamMap.get('cadastroConcluido') === 'true'
  );
  protected readonly mensagemCadastroConcluido = MENSAGEM_CADASTRO_CONCLUIDO;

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
    if (this.carregando()) {
      return;
    }

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const { email, senha, manterConectado } = this.loginForm.getRawValue();
    this.carregando.set(true);
    this.erroAutenticacao.set(null);
    this.avisoCadastroConcluido.set(false);

    this.authService
      .login({ email: email.trim().toLowerCase(), senha }, manterConectado)
      .pipe(
        finalize(() => this.carregando.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          void this.router.navigateByUrl(this.obterDestinoPosLogin());
        },
        error: (erro: unknown) => {
          this.erroAutenticacao.set(this.obterMensagemErroAutenticacao(erro));
        },
      });
  }

  private obterDestinoPosLogin(): string {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl')?.trim();
    if (!returnUrl || !returnUrl.startsWith('/') || returnUrl.startsWith('//')) {
      return ROTA_POS_LOGIN_PADRAO;
    }

    if (returnUrl === '/login') {
      return ROTA_POS_LOGIN_PADRAO;
    }

    return returnUrl;
  }

  private obterMensagemErroAutenticacao(erro: unknown): string {
    if (!(erro instanceof HttpErrorResponse)) {
      return MENSAGEM_ERRO_CREDENCIAIS;
    }

    if (erro.status === 401 || erro.status === 400) {
      return MENSAGEM_ERRO_CREDENCIAIS;
    }

    if (erro.status === 403) {
      return MENSAGEM_ERRO_CONTA_PENDENTE;
    }

    if (erro.status === 0 || erro.status >= 500) {
      return MENSAGEM_ERRO_CONEXAO;
    }

    return MENSAGEM_ERRO_CREDENCIAIS;
  }
}
