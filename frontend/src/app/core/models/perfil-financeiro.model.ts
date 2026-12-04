export type RegimeRenda = 'FIXA' | 'VARIAVEL';

export interface PerfilFinanceiro {
  idPerfil: string;
  tipoRenda: RegimeRenda;
  rendaMensal: number;
  gastosFixosMensais: number;
  metaEconomiaMensal: number;
  tetoGastosGlobal: number;
}
