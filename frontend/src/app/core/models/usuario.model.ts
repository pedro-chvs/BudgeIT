import { EstadoCivil, GeneroUsuario, Uf } from './listas-fechadas';

export interface Usuario {
  id: string;
  nome: string;
  sobrenome: string;
  email: string;
  emailVerificado: boolean;
  dataCadastro: string;
  dataNascimento?: string | null;
  genero?: GeneroUsuario | null;
  estadoCivil?: EstadoCivil | null;
  celular?: string | null;
  uf?: Uf | null;
  cidade?: string | null;
}
