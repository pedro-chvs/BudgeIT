import { EstadoCivil, Genero, Uf } from './listas-fechadas';

export interface Usuario {
  idUsuario: string;
  nomeUsuario: string;
  sobrenomeUsuario: string;
  emailUsuario: string;
  emailVerificado: boolean;
  dataCriacao: string;
  dataNascimento?: string | null;
  genero?: Genero | null;
  estadoCivil?: EstadoCivil | null;
  celular?: string | null;
  uf?: Uf | null;
  cidade?: string | null;
  onboardingConcluido?: boolean;
}
