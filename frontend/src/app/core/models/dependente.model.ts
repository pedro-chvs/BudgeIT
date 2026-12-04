import { GeneroPet, GeneroUsuario, GrauParentesco, TipoAnimal } from './listas-fechadas';

export const TIPOS_DEPENDENTE = ['FILHO', 'CONJUGE', 'OUTRO'] as const;

export type TipoDependente = (typeof TIPOS_DEPENDENTE)[number];

export type NaturezaDependente = 'PESSOA' | 'PET';

export interface Dependente {
  idDependente: string;
  nomeDependente: string;
  tipoDependente: TipoDependente;
  naturezaDependente?: NaturezaDependente;
  grauParentesco?: GrauParentesco | null;
  tipoAnimal?: TipoAnimal | null;
  genero?: GeneroUsuario | null;
  generoPet?: GeneroPet | null;
  gastosFixosMensais: number;
}
