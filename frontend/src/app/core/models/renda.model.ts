import { OPCOES_TIPO_RENDA, TIPOS_RENDA, TipoRenda } from './listas-fechadas';

export { OPCOES_TIPO_RENDA, TIPOS_RENDA };
export type { TipoRenda };

export interface Renda {
  idRenda: string;
  descricaoRenda: string;
  valorRenda: number;
  dataRenda: string;
  tipoRenda: TipoRenda;
}
