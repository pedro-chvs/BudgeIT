import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { PerfilFinanceiro } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { AbaPerfilFinanceiro } from './components/aba-perfil-financeiro/aba-perfil-financeiro';
import { AbaPreferencias } from './components/aba-preferencias/aba-preferencias';
import { AbaSeguranca } from './components/aba-seguranca/aba-seguranca';
import {
  AbaConfiguracoes,
  AlterarSenhaRequest,
  AtualizarPerfilFinanceiroRequest,
  PreferenciasNotificacao,
} from './models/configuracoes-feature.model';
import { ConfiguracoesService } from './services/configuracoes.service';
import { PREFERENCIAS_NOTIFICACAO_PADRAO } from './utils/configuracoes-calculos.util';

interface DefinicaoAba {
  readonly id: AbaConfiguracoes;
  readonly label: string;
}

const ABAS_CONFIGURACOES: readonly DefinicaoAba[] = [
  { id: 'perfil-financeiro', label: 'Perfil Financeiro' },
  { id: 'seguranca', label: 'Segurança' },
  { id: 'preferencias', label: 'Preferências' },
];

@Component({
  selector: 'app-configuracoes',
  imports: [RouterLink, AbaPerfilFinanceiro, AbaSeguranca, AbaPreferencias],
  templateUrl: './configuracoes.html',
  styleUrl: './configuracoes.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Configuracoes {
  private readonly configuracoesService = inject(ConfiguracoesService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly abas = ABAS_CONFIGURACOES;
  protected readonly abaAtiva = signal<AbaConfiguracoes>('perfil-financeiro');
  protected readonly carregando = signal(true);
  protected readonly contextoCarregado = signal(false);
  protected readonly perfilFinanceiro = signal<PerfilFinanceiro | null>(null);
  protected readonly preferencias = signal<PreferenciasNotificacao>({
    ...PREFERENCIAS_NOTIFICACAO_PADRAO,
  });

  protected readonly salvandoPerfil = signal(false);
  protected readonly alterandoSenha = signal(false);
  protected readonly salvandoPreferencias = signal(false);
  protected readonly excluindoConta = signal(false);
  protected readonly resetSenhaTrigger = signal(0);

  protected readonly mensagemSucesso = signal<string | null>(null);
  protected readonly mensagemErro = signal<string | null>(null);

  protected readonly emailUsuario = computed(() => this.authService.usuarioAtual()?.emailUsuario ?? '');

  constructor() {
    this.carregarDadosIniciais();
  }

  protected carregarDadosIniciais(): void {
    this.carregando.set(true);
    this.contextoCarregado.set(false);
    this.mensagemErro.set(null);

    this.configuracoesService
      .carregarContextoInicial()
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (contexto) => {
          this.perfilFinanceiro.set(contexto.perfilFinanceiro);
          this.preferencias.set(contexto.preferencias);
          this.contextoCarregado.set(true);
        },
        error: (erro: unknown) => {
          this.mensagemErro.set(
            this.extrairMensagemErro(
              erro,
              'Não foi possível carregar suas configurações no momento.'
            )
          );
        },
      });
  }

  protected selecionarAba(aba: AbaConfiguracoes): void {
    this.abaAtiva.set(aba);
    this.limparFeedback();
  }

  protected aoPressionarTeclaAba(evento: KeyboardEvent, indiceAtual: number): void {
    const ultimoIndice = this.abas.length - 1;
    let proximoIndice: number | null = null;

    if (evento.key === 'ArrowRight') {
      proximoIndice = indiceAtual === ultimoIndice ? 0 : indiceAtual + 1;
    } else if (evento.key === 'ArrowLeft') {
      proximoIndice = indiceAtual === 0 ? ultimoIndice : indiceAtual - 1;
    } else if (evento.key === 'Home') {
      proximoIndice = 0;
    } else if (evento.key === 'End') {
      proximoIndice = ultimoIndice;
    }

    if (proximoIndice === null) {
      return;
    }

    evento.preventDefault();
    const proximaAba = this.abas[proximoIndice];
    this.selecionarAba(proximaAba.id);
    const botaoDestino = document.getElementById(`tab-${proximaAba.id}`);
    botaoDestino?.focus();
  }

  protected onSalvarPerfilFinanceiro(payload: AtualizarPerfilFinanceiroRequest): void {
    this.limparFeedback();
    this.salvandoPerfil.set(true);

    this.configuracoesService
      .atualizarPerfilFinanceiro(payload)
      .pipe(finalize(() => this.salvandoPerfil.set(false)))
      .subscribe({
        next: (perfilAtualizado) => {
          this.perfilFinanceiro.set(perfilAtualizado);
          this.mensagemSucesso.set(
            'Alterações financeiras salvas com sucesso. Seu teto global já está atualizado.'
          );
        },
        error: (erro: unknown) => {
          this.mensagemErro.set(
            this.extrairMensagemErro(
              erro,
              'Não foi possível salvar as alterações financeiras. Tente novamente.'
            )
          );
        },
      });
  }

  protected onAlterarSenha(payload: AlterarSenhaRequest): void {
    this.limparFeedback();
    this.alterandoSenha.set(true);

    this.configuracoesService
      .alterarSenha(payload)
      .pipe(finalize(() => this.alterandoSenha.set(false)))
      .subscribe({
        next: (resposta) => {
          this.resetSenhaTrigger.update((valor) => valor + 1);
          this.mensagemSucesso.set(resposta.mensagem || 'Senha alterada com sucesso.');
        },
        error: (erro: unknown) => {
          this.mensagemErro.set(
            this.extrairMensagemErro(
              erro,
              'Não foi possível alterar sua senha no momento. Verifique os dados informados.'
            )
          );
        },
      });
  }

  protected onSalvarPreferencias(preferenciasAtualizadas: PreferenciasNotificacao): void {
    this.limparFeedback();
    this.salvandoPreferencias.set(true);

    this.configuracoesService
      .salvarPreferencias(preferenciasAtualizadas)
      .pipe(finalize(() => this.salvandoPreferencias.set(false)))
      .subscribe({
        next: (salvas) => {
          this.preferencias.set(salvas);
          this.mensagemSucesso.set('Preferências de alertas e notificações salvas com sucesso.');
        },
        error: (erro: unknown) => {
          this.mensagemErro.set(
            this.extrairMensagemErro(
              erro,
              'Não foi possível salvar suas preferências no momento.'
            )
          );
        },
      });
  }

  protected onSairConta(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }

  protected onExcluirConta(): void {
    this.limparFeedback();
    this.excluindoConta.set(true);

    this.configuracoesService
      .excluirConta()
      .pipe(finalize(() => this.excluindoConta.set(false)))
      .subscribe({
        next: () => {
          void this.router.navigate(['/']);
        },
        error: (erro: unknown) => {
          this.mensagemErro.set(
            this.extrairMensagemErro(
              erro,
              'Não foi possível excluir sua conta no momento. Tente novamente.'
            )
          );
        },
      });
  }

  protected limparFeedback(): void {
    this.mensagemSucesso.set(null);
    this.mensagemErro.set(null);
  }

  private extrairMensagemErro(erro: unknown, mensagemPadrao: string): string {
    if (erro instanceof HttpErrorResponse && erro.error && typeof erro.error === 'object') {
      const corpo = erro.error as Record<string, unknown>;
      const mensagemApi = corpo['mensagem'] ?? corpo['message'];
      if (typeof mensagemApi === 'string' && mensagemApi.trim().length > 0) {
        return mensagemApi.trim();
      }
    }

    if (erro instanceof Error && erro.message.trim().length > 0) {
      return erro.message.trim();
    }

    return mensagemPadrao;
  }
}
