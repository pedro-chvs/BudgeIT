import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const TAMANHO_DIGITOS_CELULAR = 11;
const DIVISOR_CENTAVOS = 100;
const MAX_DIGITOS_VALOR_MONETARIO = 11;

export const MENSAGEM_ERRO_CONEXAO_ONBOARDING =
  'Não foi possível conectar ao servidor. Tente novamente em instantes.';

export interface ValorMonetarioFormatado {
  readonly texto: string;
  readonly valor: number;
}

const FORMATADOR_MOEDA_BRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function extrairDigitosCelular(valor: string): string {
  return valor.replace(/\D/g, '').slice(0, TAMANHO_DIGITOS_CELULAR);
}

export function aplicarMascaraCelular(valor: string): string {
  const digitos = extrairDigitosCelular(valor);
  if (digitos.length === 0) {
    return '';
  }

  if (digitos.length <= 2) {
    return `(${digitos}`;
  }

  if (digitos.length <= 7) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  }

  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

export const celularBrasileiroValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const valor = control.value;
  if (typeof valor !== 'string' || valor.trim().length === 0) {
    return { required: true };
  }

  const digitos = extrairDigitosCelular(valor);
  if (digitos.length !== TAMANHO_DIGITOS_CELULAR) {
    return { celularInvalido: true };
  }

  return null;
};

export function formatarMoedaBrl(valor: number): string {
  const numeroSeguro = Number.isFinite(valor) && valor >= 0 ? valor : 0;
  return FORMATADOR_MOEDA_BRL.format(numeroSeguro).replace(/\u00a0/g, ' ');
}

export function mascararInputMoedaBrl(valorBruto: string): ValorMonetarioFormatado {
  const digitos = valorBruto.replace(/\D/g, '').slice(0, MAX_DIGITOS_VALOR_MONETARIO);
  if (digitos.length === 0) {
    return { texto: '', valor: 0 };
  }

  const valor = Number(digitos) / DIVISOR_CENTAVOS;
  return {
    texto: formatarMoedaBrl(valor),
    valor,
  };
}

export function converterTextoMoedaParaNumero(texto: string): number {
  const digitos = texto.replace(/\D/g, '').slice(0, MAX_DIGITOS_VALOR_MONETARIO);
  if (digitos.length === 0) {
    return 0;
  }

  return Number(digitos) / DIVISOR_CENTAVOS;
}

export function valorMonetarioPositivoValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const valorBruto = control.value;
    if (typeof valorBruto !== 'string' || valorBruto.trim().length === 0) {
      return { required: true };
    }

    const numero = converterTextoMoedaParaNumero(valorBruto);
    return numero > 0 ? null : { valorDeveSerPositivo: true };
  };
}

export function calcularDataLimitePorMeses(meses: number, dataBase = new Date()): string {
  const anoBase = dataBase.getFullYear();
  const mesBase = dataBase.getMonth();
  const diaBase = dataBase.getDate();

  const totalMesesDestino = mesBase + meses;
  const anoDestino = anoBase + Math.floor(totalMesesDestino / 12);
  const mesDestino = ((totalMesesDestino % 12) + 12) % 12;

  // Garante ajuste seguro quando o dia de origem não existe no mês de destino (ex.: 31/01 + 1 mês)
  const ultimoDiaMesDestino = new Date(anoDestino, mesDestino + 1, 0).getDate();
  const diaFinal = Math.min(diaBase, ultimoDiaMesDestino);

  const anoFormatado = String(anoDestino).padStart(4, '0');
  const mesFormatado = String(mesDestino + 1).padStart(2, '0');
  const diaFormatado = String(diaFinal).padStart(2, '0');

  return `${anoFormatado}-${mesFormatado}-${diaFormatado}`;
}

export function extrairMensagemErroOnboarding(erro: unknown, fallback: string): string {
  if (!(erro instanceof HttpErrorResponse)) {
    return fallback;
  }

  if (erro.status === 0 || erro.status >= 500) {
    return MENSAGEM_ERRO_CONEXAO_ONBOARDING;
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
