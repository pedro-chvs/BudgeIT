import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import {
  ANO_COPYRIGHT,
  DOCUMENTOS_INSTITUCIONAIS,
  DUVIDAS_FREQUENTES,
  EMAIL_SUPORTE,
  IdSecaoLanding,
  PASSOS_COMO_UTILIZAR,
  PILARES_PLATAFORMA,
  ROTA_CADASTRO,
  ROTA_DASHBOARD,
  ROTA_DESPESAS,
  ROTA_LOGIN,
  SECOES_NAVEGACAO,
  TipoDocumentoInstitucional,
} from './landing-page.model';

@Component({
  selector: 'app-landing-page',
  imports: [RouterLink],
  templateUrl: './landing-page.html',
  styleUrl: './landing-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'fecharDocumentoInstitucional()',
  },
})
export class LandingPage {
  private readonly authService = inject(AuthService);
  private readonly document = inject(DOCUMENT);

  protected readonly rotaDashboard = ROTA_DASHBOARD;
  protected readonly rotaDespesas = ROTA_DESPESAS;
  protected readonly rotaLogin = ROTA_LOGIN;
  protected readonly rotaCadastro = ROTA_CADASTRO;
  protected readonly emailSuporte = EMAIL_SUPORTE;
  protected readonly anoCopyright = ANO_COPYRIGHT;

  protected readonly secoesNavegacao = SECOES_NAVEGACAO;
  protected readonly pilaresPlataforma = PILARES_PLATAFORMA;
  protected readonly passosComoUtilizar = PASSOS_COMO_UTILIZAR;
  protected readonly duvidasFrequentes = DUVIDAS_FREQUENTES;

  protected readonly isAutenticado = this.authService.isAuthenticated;
  protected readonly usuarioAtual = this.authService.usuarioAtual;

  protected readonly saudacaoSessao = computed(() => {
    const primeiroNome = this.usuarioAtual()?.nomeUsuario?.trim();
    return primeiroNome ? `Sessão ativa — Olá, ${primeiroNome}` : 'Sessão ativa';
  });

  protected readonly duvidaAbertaId = signal<string | null>(DUVIDAS_FREQUENTES[0]?.id ?? null);
  protected readonly tipoDocumentoAberto = signal<TipoDocumentoInstitucional | null>(null);

  protected readonly documentoAberto = computed(() => {
    const tipo = this.tipoDocumentoAberto();
    return tipo ? DOCUMENTOS_INSTITUCIONAIS[tipo] : null;
  });

  protected navegarParaSecao(secaoId: IdSecaoLanding): void {
    const destino = this.document.getElementById(secaoId);
    if (destino && typeof destino.scrollIntoView === 'function') {
      destino.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  protected alternarDuvida(duvidaId: string): void {
    this.duvidaAbertaId.update((atual) => (atual === duvidaId ? null : duvidaId));
  }

  protected isDuvidaAberta(duvidaId: string): boolean {
    return this.duvidaAbertaId() === duvidaId;
  }

  protected abrirDocumentoInstitucional(tipo: TipoDocumentoInstitucional): void {
    this.tipoDocumentoAberto.set(tipo);
  }

  protected fecharDocumentoInstitucional(): void {
    if (this.tipoDocumentoAberto() !== null) {
      this.tipoDocumentoAberto.set(null);
    }
  }
}
