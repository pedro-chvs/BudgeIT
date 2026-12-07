import { EstadoCivil, Genero, Uf } from '../../../core/models';

export interface AtualizarPerfilRequest {
  readonly nomeUsuario: string;
  readonly sobrenomeUsuario: string;
  readonly dataNascimento: string;
  readonly genero: Genero;
  readonly estadoCivil: EstadoCivil | null;
  readonly celular: string | null;
  readonly uf: Uf | null;
  readonly cidade: string | null;
}

export interface StatusCadastralPerfil {
  readonly completo: boolean;
  readonly camposPendentes: readonly string[];
}
