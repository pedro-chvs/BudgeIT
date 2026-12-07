import {
  Genero,
  GeneroPet,
  GrauParentesco,
  OPCOES_TIPO_DEPENDENTE,
  TipoAnimal,
  TipoDependente,
  TIPOS_DEPENDENTE,
} from './listas-fechadas';

export { OPCOES_TIPO_DEPENDENTE, TIPOS_DEPENDENTE };
export type { TipoDependente };

export interface Dependente {
  idDependente: string;
  nomeDependente: string;
  tipoDependente: TipoDependente;
  grauParentesco?: GrauParentesco | null;
  tipoAnimal?: TipoAnimal | null;
  genero?: Genero | null;
  generoPet?: GeneroPet | null;
  gastosFixosMensais: number;
}
