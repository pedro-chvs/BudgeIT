import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Genero, OPCOES_GENERO } from '../../../../core/models';
import { AuthService } from '../../../../core/services/auth.service';
import { CadastroFluxoService } from '../../../../core/services/cadastro-fluxo.service';
import {
  dataNascimentoPartesValidator,
  textoObrigatorioValidator,
} from '../../../../shared/validators/dominio.validators';
import { extrairMensagemErroBackend } from '../../shared/auth-error.util';
import { AuthSplitLayout } from '../../shared/auth-split-layout/auth-split-layout';

interface OpcaoMes {
  readonly valor: string;
  readonly label: string;
}

const MESES_ANO: readonly OpcaoMes[] = [
  { valor: '01', label: 'Janeiro' },
  { valor: '02', label: 'Fevereiro' },
  { valor: '03', label: 'Março' },
  { valor: '04', label: 'Abril' },
  { valor: '05', label: 'Maio' },
  { valor: '06', label: 'Junho' },
  { valor: '07', label: 'Julho' },
  { valor: '08', label: 'Agosto' },
  { valor: '09', label: 'Setembro' },
  { valor: '10', label: 'Outubro' },
  { valor: '11', label: 'Novembro' },
  { valor: '12', label: 'Dezembro' },
];

const MENSAGEM_ERRO_ETAPA2 =
  'Não foi possível concluir o cadastro. Revise os dados informados e tente novamente.';

@Component({
  selector: 'app-cadastro-etapa2',
  imports: [ReactiveFormsModule, RouterLink, AuthSplitLayout],
  templateUrl: './cadastro-etapa2.html',
  styleUrl: './cadastro-etapa2.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CadastroEtapa2 {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly cadastroFluxo = inject(CadastroFluxoService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly opcoesMes = MESES_ANO;
  protected readonly opcoesGenero = OPCOES_GENERO;
  protected readonly carregando = signal(false);
  protected readonly erroSubmissao = signal<string | null>(null);

  protected readonly etapa2Form = this.formBuilder.group({
    nome: ['', [textoObrigatorioValidator]],
    sobrenome: ['', [textoObrigatorioValidator]],
    dataNascimento: this.formBuilder.group(
      {
        dia: ['', [Validators.required]],
        mes: ['', [Validators.required]],
        ano: ['', [Validators.required]],
      },
      { validators: [dataNascimentoPartesValidator()] }
    ),
    genero: ['' as Genero | '', [Validators.required]],
  });

  constructor() {
    this.etapa2Form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.erroSubmissao()) {
        this.erroSubmissao.set(null);
      }
    });
  }

  protected onParteNumericaInput(campo: 'dia' | 'ano', maxDigitos: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const apenasDigitos = input.value.replace(/\D/g, '').slice(0, maxDigitos);

    if (apenasDigitos !== input.value) {
      input.value = apenasDigitos;
      this.etapa2Form.controls.dataNascimento.controls[campo].setValue(apenasDigitos);
    }
  }

  protected campoInvalido(campo: 'nome' | 'sobrenome' | 'genero'): boolean {
    const control = this.etapa2Form.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  protected dataNascimentoInvalida(): boolean {
    const grupo = this.etapa2Form.controls.dataNascimento;
    const algumInteragido =
      grupo.touched ||
      grupo.controls.dia.touched ||
      grupo.controls.mes.touched ||
      grupo.controls.ano.touched;

    return grupo.invalid && algumInteragido;
  }

  protected obterErroNome(): string | null {
    return this.campoInvalido('nome') ? 'Informe seu nome.' : null;
  }

  protected obterErroSobrenome(): string | null {
    return this.campoInvalido('sobrenome') ? 'Informe seu sobrenome.' : null;
  }

  protected obterErroDataNascimento(): string | null {
    if (!this.dataNascimentoInvalida()) {
      return null;
    }

    const grupo = this.etapa2Form.controls.dataNascimento;
    if (grupo.hasError('dataIncompleta')) {
      return 'Informe dia, mês e ano de nascimento.';
    }

    if (grupo.hasError('dataFutura')) {
      return 'A data de nascimento não pode estar no futuro.';
    }

    return 'Informe uma data de nascimento válida.';
  }

  protected obterErroGenero(): string | null {
    return this.campoInvalido('genero') ? 'Selecione um gênero.' : null;
  }

  protected voltar(): void {
    void this.router.navigate(['/cadastro']);
  }

  protected onSubmit(): void {
    const email = this.cadastroFluxo.emailPendente();
    if (this.carregando() || !email) {
      return;
    }

    if (this.etapa2Form.invalid) {
      this.etapa2Form.markAllAsTouched();
      return;
    }

    const { nome, sobrenome, dataNascimento, genero } = this.etapa2Form.getRawValue();
    if (!genero) {
      this.etapa2Form.controls.genero.markAsTouched();
      return;
    }

    const dataIso = this.formatarDataIso(dataNascimento.dia, dataNascimento.mes, dataNascimento.ano);
    const tokenCadastro = this.cadastroFluxo.tokenCadastro() ?? undefined;

    this.carregando.set(true);
    this.erroSubmissao.set(null);

    this.authService
      .concluirCadastroEtapa2({
        email,
        nome: nome.trim(),
        sobrenome: sobrenome.trim(),
        dataNascimento: dataIso,
        genero,
        tokenCadastro,
      })
      .pipe(
        finalize(() => this.carregando.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.cadastroFluxo.limparFluxo();
          if (this.authService.isLoggedIn()) {
            void this.router.navigate(['/onboarding']);
            return;
          }

          void this.router.navigate(['/login'], {
            queryParams: { cadastroConcluido: 'true' },
          });
        },
        error: (erro: unknown) => {
          this.erroSubmissao.set(extrairMensagemErroBackend(erro, MENSAGEM_ERRO_ETAPA2));
        },
      });
  }

  private formatarDataIso(dia: string, mes: string, ano: string): string {
    const diaFormatado = dia.trim().padStart(2, '0');
    const mesFormatado = mes.trim().padStart(2, '0');
    return `${ano.trim()}-${mesFormatado}-${diaFormatado}`;
  }
}
