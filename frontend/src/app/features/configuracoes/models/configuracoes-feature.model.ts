import { PerfilFinanceiro, TipoRenda } from '../../../core/models';

export type AbaConfiguracoes = 'perfil-financeiro' | 'seguranca' | 'preferencias';

export interface AtualizarPerfilFinanceiroRequest {
  readonly tipoRenda: TipoRenda;
  readonly rendaMensal: number;
  readonly gastosFixosMensais: number;
  readonly metaEconomiaMensal: number;
  readonly tetoGastosGlobal: number;
}

export interface AlterarSenhaRequest {
  readonly senhaAtual: string;
  readonly novaSenha: string;
  readonly confirmacaoNovaSenha: string;
}

export interface PreferenciasNotificacao {
  readonly alertaTeto80: boolean;
  readonly alertaTeto90: boolean;
  readonly alertaTeto100: boolean;
  readonly notificacaoExcessoTeto: boolean;
  readonly alertaLimiteCategoria: boolean;
}

export interface ContextoConfiguracoes {
  readonly perfilFinanceiro: PerfilFinanceiro | null;
  readonly preferencias: PreferenciasNotificacao;
}

export interface MensagemConfiguracaoResponse {
  readonly mensagem: string;
}

export type NivelForcaSenha = 'vazia' | 'fraca' | 'media' | 'forte';

export interface CriteriosForcaSenha {
  readonly tamanhoMinimo: boolean;
  readonly temMaiuscula: boolean;
  readonly temMinuscula: boolean;
  readonly temNumero: boolean;
  readonly temEspecial: boolean;
}

export interface AvaliacaoForcaSenha {
  readonly nivel: NivelForcaSenha;
  readonly label: string;
  readonly pontuacao: number;
  readonly criterios: CriteriosForcaSenha;
}

export type TipoDivergenciaTeto = 'igual' | 'acima' | 'abaixo' | 'acima-renda';

export interface AvaliacaoDivergenciaTeto {
  readonly tetoRecomendado: number;
  readonly diferenca: number;
  readonly diverge: boolean;
  readonly tipo: TipoDivergenciaTeto;
  readonly severidade: 'ok' | 'aviso' | 'perigo';
  readonly mensagem: string;
}
