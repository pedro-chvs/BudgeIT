import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { Usuario } from '../../../core/models';
import { StatusCadastralPerfil } from '../models/perfil.model';

export const ANO_MINIMO_NASCIMENTO = 1900;
export const MIN_DIGITOS_TELEFONE = 10;
export const MAX_DIGITOS_TELEFONE = 11;

export const MENSAGEM_ERRO_PADRAO_PERFIL =
  'Não foi possível salvar as alterações. Tente novamente em instantes.';
export const MENSAGEM_ERRO_CONEXAO_PERFIL =
  'Não foi possível conectar ao servidor. Tente novamente em instantes.';

const PADRAO_DATA_ISO = /^(\d{4})-(\d{2})-(\d{2})/;

const FORMATADOR_DATA_CURTA = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});

const FORMATADOR_MES_ANO = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export function obterIniciaisUsuario(
  nome: string | null | undefined,
  sobrenome: string | null | undefined,
  email?: string | null
): string {
  const primeiro = (nome ?? '').trim();
  const segundo = (sobrenome ?? '').trim();

  if (primeiro && segundo) {
    return `${primeiro[0]}${segundo[0]}`.toUpperCase();
  }

  if (primeiro) {
    return primeiro.slice(0, 2).toUpperCase();
  }

  const emailLimpo = (email ?? '').trim();
  if (emailLimpo) {
    return emailLimpo[0].toUpperCase();
  }

  return 'U';
}

export function extrairDigitosTelefone(valor: string): string {
  return valor.replace(/\D/g, '').slice(0, MAX_DIGITOS_TELEFONE);
}

export function aplicarMascaraTelefoneNacional(valor: string): string {
  const digitos = extrairDigitosTelefone(valor);
  if (digitos.length === 0) {
    return '';
  }

  if (digitos.length <= 2) {
    return `(${digitos}`;
  }

  if (digitos.length <= 6) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  }

  if (digitos.length <= MIN_DIGITOS_TELEFONE) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
  }

  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

export const telefoneNacionalOpcionalValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const valor = control.value;
  if (typeof valor !== 'string' || valor.trim().length === 0) {
    return null;
  }

  const digitos = extrairDigitosTelefone(valor);
  if (digitos.length < MIN_DIGITOS_TELEFONE || digitos.length > MAX_DIGITOS_TELEFONE) {
    return { telefoneInvalido: true };
  }

  return null;
};

export const dataNascimentoIsoValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const valor = typeof control.value === 'string' ? control.value.trim() : '';
  if (!valor) {
    return { required: true };
  }

  const correspondencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
  if (!correspondencia) {
    return { dataInvalida: true };
  }

  const ano = Number(correspondencia[1]);
  const mes = Number(correspondencia[2]);
  const dia = Number(correspondencia[3]);
  const hoje = new Date();

  if (
    ano < ANO_MINIMO_NASCIMENTO ||
    ano > hoje.getFullYear() ||
    mes < 1 ||
    mes > 12 ||
    dia < 1 ||
    dia > 31
  ) {
    return { dataInvalida: true };
  }

  const data = new Date(ano, mes - 1, dia);
  const existeNoCalendario =
    data.getFullYear() === ano && data.getMonth() === mes - 1 && data.getDate() === dia;

  if (!existeNoCalendario) {
    return { dataInvalida: true };
  }

  const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  if (data > inicioHoje) {
    return { dataFutura: true };
  }

  return null;
};

export function normalizarDataParaInput(dataIso: string | null | undefined): string {
  if (!dataIso) {
    return '';
  }

  const correspondencia = PADRAO_DATA_ISO.exec(dataIso.trim());
  if (!correspondencia) {
    return '';
  }

  return `${correspondencia[1]}-${correspondencia[2]}-${correspondencia[3]}`;
}

export function formatarDataCurtaPtBr(dataIso: string | null | undefined): string {
  const dataUtc = converterParaDataUtc(dataIso);
  if (!dataUtc) {
    return 'Não informada';
  }

  return FORMATADOR_DATA_CURTA.format(dataUtc);
}

export function formatarMesAnoCriacao(dataIso: string | null | undefined): string {
  const dataUtc = converterParaDataUtc(dataIso);
  if (!dataUtc) {
    return '';
  }

  return `Conta criada em ${FORMATADOR_MES_ANO.format(dataUtc)}`;
}

export function avaliarStatusCadastral(usuario: Usuario | null): StatusCadastralPerfil {
  if (!usuario) {
    return { completo: false, camposPendentes: [] };
  }

  const camposPendentes: string[] = [];
  if (!usuario.estadoCivil) {
    camposPendentes.push('Estado civil');
  }
  if (!usuario.celular?.trim()) {
    camposPendentes.push('Celular');
  }
  if (!usuario.uf) {
    camposPendentes.push('UF');
  }
  if (!usuario.cidade?.trim()) {
    camposPendentes.push('Cidade');
  }

  return {
    completo: camposPendentes.length === 0,
    camposPendentes,
  };
}

export function extrairMensagemErroPerfil(
  erro: unknown,
  fallback = MENSAGEM_ERRO_PADRAO_PERFIL
): string {
  if (!(erro instanceof HttpErrorResponse)) {
    return fallback;
  }

  if (erro.status === 0 || erro.status >= 500) {
    return MENSAGEM_ERRO_CONEXAO_PERFIL;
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

function converterParaDataUtc(dataIso: string | null | undefined): Date | null {
  if (!dataIso) {
    return null;
  }

  const correspondencia = PADRAO_DATA_ISO.exec(dataIso.trim());
  if (correspondencia) {
    const ano = Number(correspondencia[1]);
    const mes = Number(correspondencia[2]);
    const dia = Number(correspondencia[3]);
    const data = new Date(Date.UTC(ano, mes - 1, dia));
    const valida =
      data.getUTCFullYear() === ano &&
      data.getUTCMonth() === mes - 1 &&
      data.getUTCDate() === dia;

    return valida ? data : null;
  }

  const parsed = new Date(dataIso);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}
