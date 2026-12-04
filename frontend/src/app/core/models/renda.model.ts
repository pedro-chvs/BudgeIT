export const TIPOS_RENDA = ['SALARIO', 'INVESTIMENTO', 'FREELANCE'] as const;

export type TipoRenda = (typeof TIPOS_RENDA)[number];

export interface Renda {
  idRenda: string;
  descricaoRenda: string;
  valorRenda: number;
  dataRenda: string;
  tipoRenda: TipoRenda;
}
