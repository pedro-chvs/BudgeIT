import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import {
  EstadoCivil,
  Genero,
  OPCOES_ESTADO_CIVIL,
  OPCOES_GENERO,
  UFS,
  Uf,
  Usuario,
} from '../../core/models';
import { textoObrigatorioValidator } from '../../shared/validators/dominio.validators';
import { AtualizarPerfilRequest } from './models/perfil.model';
import { PerfilService } from './services/perfil.service';
import {
  aplicarMascaraTelefoneNacional,
  avaliarStatusCadastral,
  dataNascimentoIsoValidator,
  extrairMensagemErroPerfil,
  formatarDataCurtaPtBr,
  formatarMesAnoCriacao,
  normalizarDataParaInput,
  obterIniciaisUsuario,
  telefoneNacionalOpcionalValidator,
} from './utils/perfil-formatters.util';

const MAX_TAMANHO_NOME = 100;

type CampoEditavelPerfil =
  | 'nomeUsuario'
  | 'sobrenomeUsuario'
  | 'dataNascimento'
  | 'genero'
  | 'estadoCivil'
  | 'celular'
  | 'uf'
  | 'cidade';

@Component({
  selector: 'app-perfil',
  imports: [ReactiveFormsModule],
  templateUrl: './perfil.html',
  styleUrl: './perfil.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Perfil implements OnInit {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly perfilService = inject(PerfilService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly usuarioAtual = this.perfilService.usuarioAtual;
  protected readonly opcoesGenero = OPCOES_GENERO;
  protected readonly opcoesEstadoCivil = OPCOES_ESTADO_CIVIL;
  protected readonly ufs = UFS;
  protected readonly dataMaximaNascimento = this.obterDataHojeIso();

  protected readonly cidadesDisponiveis = signal<readonly string[]>([]);
  protected readonly carregandoCidades = signal(false);
  protected readonly salvando = signal(false);
  protected readonly mensagemSucesso = signal<string | null>(null);
  protected readonly mensagemErro = signal<string | null>(null);

  protected readonly iniciaisUsuario = computed(() => {
    const usuario = this.usuarioAtual();
    return obterIniciaisUsuario(
      usuario?.nomeUsuario,
      usuario?.sobrenomeUsuario,
      usuario?.emailUsuario
    );
  });

  protected readonly nomeCompleto = computed(() => {
    const usuario = this.usuarioAtual();
    if (!usuario) {
      return 'Usuário BudgeIT';
    }

    const completo = `${usuario.nomeUsuario} ${usuario.sobrenomeUsuario}`.trim();
    return completo || usuario.emailUsuario;
  });

  protected readonly dataCriacaoExtenso = computed(() =>
    formatarMesAnoCriacao(this.usuarioAtual()?.dataCriacao)
  );

  protected readonly dataCriacaoFormatada = computed(() =>
    formatarDataCurtaPtBr(this.usuarioAtual()?.dataCriacao)
  );

  protected readonly statusCadastral = computed(() =>
    avaliarStatusCadastral(this.usuarioAtual())
  );

  protected readonly formulario = this.formBuilder.group({
    nomeUsuario: ['', [textoObrigatorioValidator, Validators.maxLength(MAX_TAMANHO_NOME)]],
    sobrenomeUsuario: ['', [textoObrigatorioValidator, Validators.maxLength(MAX_TAMANHO_NOME)]],
    dataNascimento: ['', [dataNascimentoIsoValidator]],
    genero: ['' as Genero | '', [Validators.required]],
    estadoCivil: ['' as EstadoCivil | ''],
    celular: ['', [telefoneNacionalOpcionalValidator]],
    uf: ['' as Uf | ''],
    cidade: [{ value: '', disabled: true }],
  });

  ngOnInit(): void {
    const usuario = this.usuarioAtual();
    if (usuario) {
      this.sincronizarFormularioComUsuario(usuario);
    }

    this.formulario.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.mensagemSucesso()) {
          this.mensagemSucesso.set(null);
        }
        if (this.mensagemErro()) {
          this.mensagemErro.set(null);
        }
      });
  }

  protected onCelularInput(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const formatado = aplicarMascaraTelefoneNacional(inputElement.value);

    if (formatado !== inputElement.value) {
      inputElement.value = formatado;
    }

    const control = this.formulario.controls.celular;
    control.setValue(formatado);
    control.markAsDirty();
  }

  protected onUfChange(): void {
    const ufSelecionada = this.formulario.controls.uf.value;
    const cidadeControl = this.formulario.controls.cidade;

    cidadeControl.setValue('', { emitEvent: false });
    cidadeControl.markAsUntouched();

    if (!ufSelecionada) {
      this.cidadesDisponiveis.set([]);
      cidadeControl.clearValidators();
      cidadeControl.disable({ emitEvent: false });
      cidadeControl.updateValueAndValidity({ emitEvent: false });
      return;
    }

    cidadeControl.setValidators([textoObrigatorioValidator]);
    cidadeControl.updateValueAndValidity({ emitEvent: false });
    this.carregarCidadesParaUf(ufSelecionada, null, false);
  }

  protected descartarAlteracoes(): void {
    this.limparFeedback();
    const usuario = this.usuarioAtual();
    if (usuario) {
      this.sincronizarFormularioComUsuario(usuario);
    }
  }

  protected fecharFeedbackSucesso(): void {
    this.mensagemSucesso.set(null);
  }

  protected fecharFeedbackErro(): void {
    this.mensagemErro.set(null);
  }

  protected campoInvalido(campo: CampoEditavelPerfil): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  protected obterErroNome(campo: 'nomeUsuario' | 'sobrenomeUsuario'): string | null {
    if (!this.campoInvalido(campo)) {
      return null;
    }

    const control = this.formulario.controls[campo];
    const rotulo = campo === 'nomeUsuario' ? 'nome' : 'sobrenome';
    if (control.hasError('required')) {
      return `Informe seu ${rotulo}.`;
    }

    if (control.hasError('maxlength')) {
      return `Use no máximo ${MAX_TAMANHO_NOME} caracteres.`;
    }

    return null;
  }

  protected obterErroDataNascimento(): string | null {
    if (!this.campoInvalido('dataNascimento')) {
      return null;
    }

    const control = this.formulario.controls.dataNascimento;
    if (control.hasError('required')) {
      return 'Informe sua data de nascimento.';
    }

    if (control.hasError('dataFutura')) {
      return 'A data de nascimento não pode ser futura.';
    }

    return 'Informe uma data de nascimento válida.';
  }

  protected obterErroCelular(): string | null {
    if (!this.campoInvalido('celular')) {
      return null;
    }

    return 'Informe um telefone válido com DDD no formato (00) 00000-0000.';
  }

  protected podeSalvar(): boolean {
    return (
      this.formulario.valid &&
      this.formulario.dirty &&
      !this.salvando() &&
      !this.carregandoCidades()
    );
  }

  protected onSubmit(): void {
    this.limparFeedback();

    if (this.formulario.invalid || this.salvando() || this.carregandoCidades()) {
      this.formulario.markAllAsTouched();
      return;
    }

    const valores = this.formulario.getRawValue();
    if (!valores.genero) {
      this.formulario.markAllAsTouched();
      return;
    }

    const payload: AtualizarPerfilRequest = {
      nomeUsuario: valores.nomeUsuario.trim(),
      sobrenomeUsuario: valores.sobrenomeUsuario.trim(),
      dataNascimento: valores.dataNascimento.trim(),
      genero: valores.genero,
      estadoCivil: valores.estadoCivil || null,
      celular: valores.celular.trim() || null,
      uf: valores.uf || null,
      cidade: valores.uf ? valores.cidade.trim() || null : null,
    };

    this.salvando.set(true);

    this.perfilService
      .atualizarPerfil(payload)
      .pipe(
        finalize(() => this.salvando.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (usuarioAtualizado) => {
          this.sincronizarFormularioComUsuario(usuarioAtualizado);
          this.mensagemSucesso.set('Alterações salvas com sucesso.');
        },
        error: (erro: unknown) => {
          this.mensagemErro.set(extrairMensagemErroPerfil(erro));
        },
      });
  }

  private sincronizarFormularioComUsuario(usuario: Usuario): void {
    const ufAtual = usuario.uf ?? '';
    const cidadeAtual = usuario.cidade?.trim() ?? '';

    this.formulario.patchValue(
      {
        nomeUsuario: usuario.nomeUsuario,
        sobrenomeUsuario: usuario.sobrenomeUsuario,
        dataNascimento: normalizarDataParaInput(usuario.dataNascimento),
        genero: usuario.genero ?? '',
        estadoCivil: usuario.estadoCivil ?? '',
        celular: usuario.celular ? aplicarMascaraTelefoneNacional(usuario.celular) : '',
        uf: ufAtual,
      },
      { emitEvent: false }
    );

    const cidadeControl = this.formulario.controls.cidade;
    if (ufAtual) {
      cidadeControl.setValidators([textoObrigatorioValidator]);
      this.carregarCidadesParaUf(ufAtual, cidadeAtual || null, true);
    } else {
      this.cidadesDisponiveis.set([]);
      cidadeControl.clearValidators();
      cidadeControl.setValue('', { emitEvent: false });
      cidadeControl.disable({ emitEvent: false });
      cidadeControl.updateValueAndValidity({ emitEvent: false });
    }

    this.formulario.markAsPristine();
    this.formulario.markAsUntouched();
  }

  private carregarCidadesParaUf(
    uf: Uf,
    cidadePreSelecionada: string | null,
    manterPristine: boolean
  ): void {
    const cidadeControl = this.formulario.controls.cidade;
    this.carregandoCidades.set(true);
    cidadeControl.disable({ emitEvent: false });

    this.perfilService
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
        cidadeControl.enable({ emitEvent: false });
        cidadeControl.setValue(cidadePreSelecionada ?? '', { emitEvent: false });
        cidadeControl.updateValueAndValidity({ emitEvent: false });

        if (manterPristine) {
          cidadeControl.markAsPristine();
          cidadeControl.markAsUntouched();
        }
      });
  }

  private limparFeedback(): void {
    this.mensagemSucesso.set(null);
    this.mensagemErro.set(null);
  }

  private obterDataHojeIso(): string {
    const hoje = new Date();
    const ano = String(hoje.getFullYear()).padStart(4, '0');
    const mes = String(hoje.getMonth() + 1).padStart(2, '0');
    const dia = String(hoje.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  }
}
