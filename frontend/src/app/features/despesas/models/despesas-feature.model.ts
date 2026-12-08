import {
  Categoria,
  Dependente,
  Despesa,
  PerfilFinanceiro,
  ResumoMensal,
} from '../../../core/models';

export interface CriarDespesaRequest {
  readonly valorDespesa: number;
  readonly dataDespesa: string;
  readonly essencial: boolean;
  readonly observacao: string;
  readonly tags: readonly string[];
  readonly idCategoria: string;
  readonly idDependente: string | null;
}

export type AtualizarDespesaRequest = CriarDespesaRequest;

export type FiltroClassificacaoDespesa = 'TODAS' | 'ESSENCIAL' | 'NAO_ESSENCIAL';

export interface FiltroExtratoDespesas {
  readonly mesReferencia: string;
  readonly vinculo: string;
  readonly idCategoria: string;
  readonly classificacao: FiltroClassificacaoDespesa;
  readonly tag: string;
}

export interface BalancoMensal {
  readonly totalGasto: number;
  readonly totalEssenciais: number;
  readonly totalNaoEssenciais: number;
  readonly percentualEssenciais: number;
  readonly percentualNaoEssenciais: number;
}

export type StatusTeto = 'SEM_TETO' | 'OK' | 'ATINGIDO' | 'ULTRAPASSADO';

export interface AvaliacaoTeto {
  readonly teto: number;
  readonly totalAtual: number;
  readonly totalProjetado: number;
  readonly percentualProjetado: number;
  readonly valorExcedido: number;
  readonly status: StatusTeto;
  readonly disparaAlerta: boolean;
}

export interface ImpactoTetoDespesa {
  readonly mesReferencia: string;
  readonly categoriaNome: string | null;
  readonly categoria: AvaliacaoTeto | null;
  readonly global: AvaliacaoTeto;
  readonly requerConfirmacao: boolean;
}

export interface ProjecaoRegularizacao {
  readonly valorExcedido: number;
  readonly numeroMeses: number;
  readonly corteMensalSugerido: number;
}

export interface PontoEvolucaoMensal {
  readonly mesReferencia: string;
  readonly rotuloCurto: string;
  readonly totalEssenciais: number;
  readonly totalNaoEssenciais: number;
  readonly totalDespesas: number;
  readonly ultrapassaTeto: boolean;
}

export interface AlertaTetoAtivo {
  readonly tipo: 'GLOBAL' | 'CATEGORIA';
  readonly titulo: string;
  readonly totalGasto: number;
  readonly teto: number;
  readonly valorExcedido: number;
  readonly status: 'ATINGIDO' | 'ULTRAPASSADO';
}

export interface ContextoDespesas {
  readonly categorias: readonly Categoria[];
  readonly dependentes: readonly Dependente[];
  readonly perfilFinanceiro: PerfilFinanceiro;
  readonly resumosMensais: readonly ResumoMensal[];
  readonly despesas: readonly Despesa[];
}

export interface OpcaoSelecao {
  readonly valor: string;
  readonly rotulo: string;
}

export interface SubmissaoDespesaEvento {
  readonly payload: CriarDespesaRequest;
  readonly idDespesaEmEdicao: string | null;
  readonly impactoTeto: ImpactoTetoDespesa;
}

export interface RascunhoImpactoDespesa {
  readonly valorDespesa: number | null;
  readonly dataDespesa: string;
  readonly idCategoria: string;
  readonly idDespesaEmEdicao: string | null;
}
