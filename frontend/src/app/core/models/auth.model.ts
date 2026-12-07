import { Genero } from './listas-fechadas';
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
  email: string;
  senha: string;
}

export interface CadastroEtapa1Response {
  email: string;
  mensagem?: string;
}

export interface ConfirmarEmailRequest {
  email: string;
  codigo: string;
}

export interface ConfirmarEmailResponse {
  email: string;
  emailVerificado: boolean;
  tokenCadastro?: string;
  mensagem?: string;
}

export interface ReenviarCodigoRequest {
  email: string;
}

export interface ReenviarCodigoResponse {
  mensagem: string;
}

export interface CadastroEtapa2Request {
  email: string;
  nome: string;
  sobrenome: string;
  dataNascimento: string;
  genero: Genero;
  tokenCadastro?: string;
}

export interface CadastroEtapa2Response {
  token?: string;
  usuario: Usuario;
  mensagem?: string;
}

export interface SolicitarRedefinicaoSenhaRequest {
  email: string;
}

export interface RedefinirSenhaRequest {
  token: string;
  novaSenha: string;
  confirmacaoSenha: string;
}

export interface AuthMensagemResponse {
  mensagem: string;
}
