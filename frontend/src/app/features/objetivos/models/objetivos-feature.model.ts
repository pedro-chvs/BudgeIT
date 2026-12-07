import {
  CategoriaObjetivo,
  Objetivo,
  PrazoObjetivo,
  ResumoMensal,
} from '../../../core/models';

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
  readonly categoriaObjetivo: CategoriaObjetivo;
  readonly valorObjetivo: number;
  readonly dataLimite: string;
  readonly motivo: string;
  readonly objetivoFinal: boolean;
}

export interface AdicionarValorObjetivoRequest {
  readonly valor: number;
}

export interface ContextoObjetivos {
  readonly objetivos: readonly Objetivo[];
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
  readonly objetivo: Objetivo;
  readonly nomeCategoria: string;
  readonly percentualProgresso: number;
  readonly valorFaltante: number;
  readonly atingido: boolean;
  readonly prazoInfo: InfoPrazoObjetivo;
}

export interface EnvioNovoObjetivo {
  readonly categoriaObjetivo: CategoriaObjetivo;
  readonly valorObjetivo: number;
  readonly prazo: PrazoObjetivo;
  readonly motivo: string;
  readonly definirComoObjetivoFinal: boolean;
}
