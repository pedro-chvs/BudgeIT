import { computed, Injectable, signal } from '@angular/core';

const CADASTRO_FLUXO_STORAGE_KEY = 'budgeit_cadastro_fluxo';

export interface EstadoCadastroFluxo {
  readonly email: string;
  readonly emailConfirmado: boolean;
  readonly tokenCadastro: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class CadastroFluxoService {
  private readonly estadoSignal = signal<EstadoCadastroFluxo | null>(this.lerEstadoSalvo());

  readonly estado = this.estadoSignal.asReadonly();
  readonly emailPendente = computed(() => this.estadoSignal()?.email ?? null);
  readonly isEmailConfirmado = computed(() => Boolean(this.estadoSignal()?.emailConfirmado));
  readonly tokenCadastro = computed(() => this.estadoSignal()?.tokenCadastro ?? null);
  readonly possuiFluxoAtivo = computed(() => Boolean(this.estadoSignal()?.email));

  iniciarFluxo(email: string): void {
    const emailNormalizado = email.trim().toLowerCase();
    const novoEstado: EstadoCadastroFluxo = {
      email: emailNormalizado,
      emailConfirmado: false,
      tokenCadastro: null,
    };

    this.atualizarEstado(novoEstado);
  }

  marcarEmailConfirmado(tokenCadastro?: string | null): void {
    const atual = this.estadoSignal();
    if (!atual) {
      return;
    }

    const novoEstado: EstadoCadastroFluxo = {
      email: atual.email,
      emailConfirmado: true,
      tokenCadastro: tokenCadastro ?? atual.tokenCadastro,
    };

    this.atualizarEstado(novoEstado);
  }

  limparFluxo(): void {
    sessionStorage.removeItem(CADASTRO_FLUXO_STORAGE_KEY);
    this.estadoSignal.set(null);
  }

  private atualizarEstado(estado: EstadoCadastroFluxo): void {
    sessionStorage.setItem(CADASTRO_FLUXO_STORAGE_KEY, JSON.stringify(estado));
    this.estadoSignal.set(estado);
  }

  private lerEstadoSalvo(): EstadoCadastroFluxo | null {
    const bruto = sessionStorage.getItem(CADASTRO_FLUXO_STORAGE_KEY);
    if (!bruto) {
      return null;
    }

    try {
      const parsed = JSON.parse(bruto) as Partial<EstadoCadastroFluxo>;
      if (typeof parsed.email !== 'string' || parsed.email.trim().length === 0) {
        sessionStorage.removeItem(CADASTRO_FLUXO_STORAGE_KEY);
        return null;
      }

      return {
        email: parsed.email.trim().toLowerCase(),
        emailConfirmado: Boolean(parsed.emailConfirmado),
        tokenCadastro: typeof parsed.tokenCadastro === 'string' ? parsed.tokenCadastro : null,
      };
    } catch {
      sessionStorage.removeItem(CADASTRO_FLUXO_STORAGE_KEY);
      return null;
    }
  }
}
