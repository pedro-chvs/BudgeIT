import { CategoriaObjetivo } from './listas-fechadas';

export interface Objetivo {
  idObjetivo: string;
  categoriaObjetivo: CategoriaObjetivo;
  valorObjetivo: number;
  valorGuardado: number;
  dataLimite: string;
  motivo: string;
  objetivoFinal: boolean;
}
