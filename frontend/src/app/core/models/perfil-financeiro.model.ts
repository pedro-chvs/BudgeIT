import { TipoRenda } from './listas-fechadas';

export interface PerfilFinanceiro {
  idPerfil: string;
  tipoRenda: TipoRenda;
  rendaMensal: number;
  gastosFixosMensais: number;
  metaEconomiaMensal: number;
  tetoGastosGlobal: number;
}
