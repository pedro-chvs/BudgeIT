import {
  CATEGORIAS_OBJETIVO,
  CategoriaObjetivo,
  PrazoObjetivo,
  ResumoMensal,
} from '../../../core/models';

export const OPCOES_CATEGORIA_OBJETIVO = [
  { codigo: 'SEGURANCA_E_DIVIDAS', label: CATEGORIAS_OBJETIVO[0] },
  { codigo: 'MORADIA_E_BENS', label: CATEGORIAS_OBJETIVO[1] },
  { codigo: 'MOBILIDADE', label: CATEGORIAS_OBJETIVO[2] },
  { codigo: 'EDUCACAO_E_CARREIRA', label: CATEGORIAS_OBJETIVO[3] },
  { codigo: 'FAMILIA_E_EVENTOS', label: CATEGORIAS_OBJETIVO[4] },
  { codigo: 'LAZER_E_VIAGENS', label: CATEGORIAS_OBJETIVO[5] },
  { codigo: 'SAUDE_E_BEM_ESTAR', label: CATEGORIAS_OBJETIVO[6] },
  { codigo: 'NEGOCIOS_E_RENDA_EXTRA', label: CATEGORIAS_OBJETIVO[7] },
] as const;

export type CategoriaObjetivoEnum = (typeof OPCOES_CATEGORIA_OBJETIVO)[number]['codigo'];

export interface OpcaoCategoriaObjetivo {
  readonly codigo: CategoriaObjetivoEnum;
  readonly label: CategoriaObjetivo;
}

export interface ObjetivoRegistro {
  readonly idObjetivo: string;
  readonly categoriaObjetivo: CategoriaObjetivoEnum;
  readonly valorObjetivo: number;
  readonly valorGuardado: number;
  readonly dataLimite: string;
  readonly motivo: string;
  readonly objetivoFinal: boolean;
}

export interface ObjetivoApiDto {
  readonly idObjetivo?: string;
  readonly id?: string;
  readonly categoriaObjetivo?: string;
  readonly nome?: string;
  readonly valorObjetivo?: number | string;
  readonly valorGuardado?: number | string;
  readonly valorAcumulado?: number | string;
  readonly dataLimite?: string;
  readonly prazo?: string;
  readonly motivo?: string;
  readonly motivacao?: string;
  readonly objetivoFinal?: boolean;
}

export interface CriarObjetivoRequest {
  readonly categoriaObjetivo: CategoriaObjetivoEnum;
  readonly valorObjetivo: number;
  readonly dataLimite: string;
  readonly motivo: string;
  readonly objetivoFinal: boolean;
}

export interface AdicionarValorObjetivoRequest {
  readonly valor: number;
}

export interface ContextoObjetivos {
  readonly objetivos: readonly ObjetivoRegistro[];
  readonly resumosMensais: readonly ResumoMensal[];
}

export interface ResumoPoupanca {
  readonly totalPoupado: number;
  readonly totalDistribuido: number;
  readonly poupadoLivre: number;
  readonly totalPoupadoNegativo: boolean;
  readonly possuiPoupadoLivre: boolean;
}

export type StatusPrazoObjetivo = 'EM_ANDAMENTO' | 'MENOS_DE_UM_MES' | 'ENCERRADO';

export interface InfoPrazoObjetivo {
  readonly dataLimiteFormatada: string;
  readonly mesesRestantes: number;
  readonly status: StatusPrazoObjetivo;
  readonly descricaoRestante: string;
  readonly textoCompleto: string;
}

export interface ObjetivoExibicao {
  readonly objetivo: ObjetivoRegistro;
  readonly nomeCategoria: string;
  readonly percentualProgresso: number;
  readonly valorFaltante: number;
  readonly atingido: boolean;
  readonly prazoInfo: InfoPrazoObjetivo;
}

export interface EnvioNovoObjetivo {
  readonly categoriaObjetivo: CategoriaObjetivoEnum;
  readonly valorObjetivo: number;
  readonly prazo: PrazoObjetivo;
  readonly motivo: string;
  readonly definirComoObjetivoFinal: boolean;
}
