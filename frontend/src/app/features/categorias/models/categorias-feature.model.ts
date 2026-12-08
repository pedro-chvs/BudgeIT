import { Categoria, Dependente, Despesa, ResumoMensal } from '../../../core/models';

export interface CriarCategoriaRequest {
  readonly nomeCategoria: string;
  readonly limiteMensal: number;
}

export interface AtualizarTetoCategoriaRequest {
  readonly limiteMensal: number;
}

export type StatusTetoCategoria = 'SEM_TETO' | 'OK' | 'ATINGIDO' | 'ULTRAPASSADO';

export interface AvaliacaoTetoCategoria {
  readonly teto: number;
  readonly totalGasto: number;
  readonly percentualGasto: number;
  readonly percentualBarra: number;
  readonly valorExcedido: number;
  readonly status: StatusTetoCategoria;
  readonly disparaAlerta: boolean;
}

export interface ProjecaoRegularizacaoCategoria {
  readonly valorExcedido: number;
  readonly numeroMeses: number;
  readonly corteMensalSugerido: number;
}

export interface ResumoCategoriaMensal {
  readonly categoria: Categoria;
  readonly totalGasto: number;
  readonly quantidadeDespesas: number;
  readonly avaliacaoTeto: AvaliacaoTetoCategoria;
}

export interface DespesaCategoriaItem {
  readonly despesa: Despesa;
  readonly nomeVinculo: string;
}

export interface ContextoCategorias {
  readonly categorias: readonly Categoria[];
  readonly despesas: readonly Despesa[];
  readonly dependentes: readonly Dependente[];
  readonly resumosMensais: readonly ResumoMensal[];
}

export interface OpcaoMesCategoria {
  readonly valor: string;
  readonly rotulo: string;
}
