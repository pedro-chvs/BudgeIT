import { Usuario } from './usuario.model';

export interface LoginRequest {
  email: string;
  senha: string;
}

export interface LoginResponse {
  token: string;
  usuario: Usuario;
}

export interface CadastroEtapa1Request {
  nome: string;
  sobrenome: string;
  email: string;
}

export interface ConfirmarEmailRequest {
  email: string;
  codigo: string;
}

export interface CadastroEtapa2Request {
  email: string;
  senha: string;
  confirmacaoSenha: string;
}

export interface SolicitarRedefinicaoSenhaRequest {
  email: string;
}

export interface RedefinirSenhaRequest {
  token: string;
  novaSenha: string;
  confirmacaoSenha: string;
}
