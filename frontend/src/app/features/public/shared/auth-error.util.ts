import { HttpErrorResponse } from '@angular/common/http';

export const MENSAGEM_ERRO_CONEXAO_AUTH =
  'Não foi possível conectar ao servidor. Tente novamente em instantes.';

export function extrairMensagemErroBackend(erro: unknown, fallback: string): string {
  if (!(erro instanceof HttpErrorResponse)) {
    return fallback;
  }

  if (erro.status === 0 || erro.status >= 500) {
    return MENSAGEM_ERRO_CONEXAO_AUTH;
  }

  const payload = erro.error;
  if (typeof payload === 'string' && payload.trim().length > 0) {
    return payload.trim();
  }

  if (payload && typeof payload === 'object') {
    const corpo = payload as Record<string, unknown>;
    const candidatos = [corpo['mensagem'], corpo['message'], corpo['detail'], corpo['erro']];

    for (const candidato of candidatos) {
      if (typeof candidato === 'string' && candidato.trim().length > 0) {
        return candidato.trim();
      }
    }
  }

  return fallback;
}
