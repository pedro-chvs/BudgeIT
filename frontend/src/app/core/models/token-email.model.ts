export type TipoTokenEmail = 'CONFIRMACAO_EMAIL' | 'REDEFINICAO_SENHA';

export interface TokenEmail {
  idToken: string;
  valorToken: string;
  tipoToken: TipoTokenEmail;
  expiraEm: string;
  tentativasErradas: number;
  usado: boolean;
}
