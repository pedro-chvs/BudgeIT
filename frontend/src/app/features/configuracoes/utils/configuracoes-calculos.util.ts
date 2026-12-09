import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import {
  AvaliacaoDivergenciaTeto,
  AvaliacaoForcaSenha,
  CriteriosForcaSenha,
  PreferenciasNotificacao,
} from '../models/configuracoes-feature.model';

export const TAMANHO_MINIMO_NOVA_SENHA = 6;

export const PREFERENCIAS_NOTIFICACAO_PADRAO: PreferenciasNotificacao = {
  alertaTeto80: true,
  alertaTeto90: true,
  alertaTeto100: true,
  notificacaoExcessoTeto: true,
  alertaLimiteCategoria: true,
};

const FORMATADOR_MOEDA_BR = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const FORMATADOR_MOEDA_SIMBOLO_BR = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function arredondarMoeda(valor: number): number {
  if (!Number.isFinite(valor)) {
    return 0;
  }

  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

export function formatarMoedaInput(valor: number): string {
  return FORMATADOR_MOEDA_BR.format(arredondarMoeda(Math.max(0, valor)));
}

export function formatarMoedaTexto(valor: number): string {
  return FORMATADOR_MOEDA_SIMBOLO_BR.format(arredondarMoeda(valor));
}

export function parsearMoedaInput(valorBruto: string | number | null | undefined): number | null {
  if (typeof valorBruto === 'number') {
    return Number.isFinite(valorBruto) ? arredondarMoeda(valorBruto) : null;
  }

  if (typeof valorBruto !== 'string') {
    return null;
  }

  const limpo = valorBruto.replace(/R\$/gi, '').replace(/\s+/g, '').trim();
  if (!limpo) {
    return null;
  }

  if (limpo.startsWith('-')) {
    return -1;
  }

  const temVirgula = limpo.includes(',');
  let normalizado = limpo;

  if (temVirgula) {
    normalizado = limpo.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) {
    normalizado = limpo.replace(/\./g, '');
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalizado)) {
    return null;
  }

  const numero = Number(normalizado);
  if (!Number.isFinite(numero)) {
    return null;
  }

  return arredondarMoeda(numero);
}

/**
 * RD02: Teto de gastos global recomendado = Renda Mensal - Meta de Economia Mensal.
 */
export function calcularTetoGlobalRecomendado(
  rendaMensal: number,
  metaEconomiaMensal: number
): number {
  const renda = arredondarMoeda(Math.max(0, rendaMensal));
  const meta = arredondarMoeda(Math.max(0, metaEconomiaMensal));
  return arredondarMoeda(Math.max(0, renda - meta));
}

export function avaliarDivergenciaTeto(
  rendaMensal: number,
  metaEconomiaMensal: number,
  tetoGastosGlobal: number
): AvaliacaoDivergenciaTeto {
  const renda = arredondarMoeda(Math.max(0, rendaMensal));
  const teto = arredondarMoeda(Math.max(0, tetoGastosGlobal));
  const tetoRecomendado = calcularTetoGlobalRecomendado(renda, metaEconomiaMensal);
  const diferenca = arredondarMoeda(teto - tetoRecomendado);

  if (Math.abs(diferenca) < 0.01) {
    return {
      tetoRecomendado,
      diferenca: 0,
      diverge: false,
      tipo: 'igual',
      severidade: 'ok',
      mensagem: 'Seu teto global está alinhado à recomendação (Renda mensal − Meta de economia).',
    };
  }

  if (teto > renda) {
    const excessoRenda = arredondarMoeda(teto - renda);
    return {
      tetoRecomendado,
      diferenca,
      diverge: true,
      tipo: 'acima-renda',
      severidade: 'perigo',
      mensagem: `O teto informado supera sua renda mensal em ${formatarMoedaTexto(excessoRenda)}, podendo gerar poupado negativo no mês (RD05).`,
    };
  }

  if (diferenca > 0) {
    return {
      tetoRecomendado,
      diferenca,
      diverge: true,
      tipo: 'acima',
      severidade: 'aviso',
      mensagem: `O teto está ${formatarMoedaTexto(diferenca)} acima do recomendado (${formatarMoedaTexto(tetoRecomendado)}), o que pode comprometer sua meta de economia mensal.`,
    };
  }

  const margemExtra = arredondarMoeda(Math.abs(diferenca));
  return {
    tetoRecomendado,
    diferenca,
    diverge: true,
    tipo: 'abaixo',
    severidade: 'aviso',
    mensagem: `O teto está ${formatarMoedaTexto(margemExtra)} abaixo do recomendado (${formatarMoedaTexto(tetoRecomendado)}), criando uma margem adicional de segurança.`,
  };
}

export const valorMonetarioNaoNegativoValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const bruto = control.value;
  if (bruto === null || bruto === undefined || String(bruto).trim() === '') {
    return { required: true };
  }

  const valor = parsearMoedaInput(bruto);
  if (valor === null) {
    return { valorMonetarioInvalido: true };
  }

  if (valor < 0) {
    return { valorNegativo: true };
  }

  return null;
};

/**
 * RD01: Meta de economia mensal não pode ser superior à renda mensal cadastrada no perfil.
 */
export function metaEconomiaContraRendaValidator(obterRendaMensal: () => number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const meta = parsearMoedaInput(control.value);
    if (meta === null || meta < 0) {
      return null;
    }

    const renda = arredondarMoeda(Math.max(0, obterRendaMensal()));
    return meta > renda ? { metaMaiorQueRenda: true } : null;
  };
}

export function avaliarForcaSenha(senha: string): AvaliacaoForcaSenha {
  const criterios: CriteriosForcaSenha = {
    tamanhoMinimo: senha.length >= TAMANHO_MINIMO_NOVA_SENHA,
    temMaiuscula: /[A-Z]/.test(senha),
    temMinuscula: /[a-z]/.test(senha),
    temNumero: /\d/.test(senha),
    temEspecial: /[^A-Za-z0-9\s]/.test(senha),
  };

  if (!senha) {
    return {
      nivel: 'vazia',
      label: 'Informe uma nova senha',
      pontuacao: 0,
      criterios,
    };
  }

  const pontuacao = [
    criterios.tamanhoMinimo,
    criterios.temMaiuscula,
    criterios.temMinuscula,
    criterios.temNumero,
    criterios.temEspecial,
  ].filter(Boolean).length;

  const atendeMinimoSeguro =
    criterios.tamanhoMinimo &&
    criterios.temMaiuscula &&
    criterios.temMinuscula &&
    criterios.temNumero;

  if (!atendeMinimoSeguro) {
    return {
      nivel: 'fraca',
      label: 'Fraca',
      pontuacao,
      criterios,
    };
  }

  if (criterios.temEspecial) {
    return {
      nivel: 'forte',
      label: 'Forte',
      pontuacao,
      criterios,
    };
  }

  return {
    nivel: 'media',
    label: 'Média',
    pontuacao,
    criterios,
  };
}

export const forcaSenhaValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const senha = typeof control.value === 'string' ? control.value : '';
  if (!senha) {
    return null;
  }

  const { criterios } = avaliarForcaSenha(senha);
  const valida =
    criterios.tamanhoMinimo &&
    criterios.temMaiuscula &&
    criterios.temMinuscula &&
    criterios.temNumero;

  return valida ? null : { senhaFraca: true };
};

export const senhasCoincidemConfigValidator: ValidatorFn = (
  group: AbstractControl
): ValidationErrors | null => {
  const novaSenha = group.get('novaSenha')?.value;
  const confirmacaoNovaSenha = group.get('confirmacaoNovaSenha')?.value;

  if (!novaSenha || !confirmacaoNovaSenha) {
    return null;
  }

  return novaSenha === confirmacaoNovaSenha ? null : { senhasDiferentes: true };
};

export const novaSenhaDiferenteAtualValidator: ValidatorFn = (
  group: AbstractControl
): ValidationErrors | null => {
  const senhaAtual = group.get('senhaAtual')?.value;
  const novaSenha = group.get('novaSenha')?.value;

  if (!senhaAtual || !novaSenha) {
    return null;
  }

  return senhaAtual === novaSenha ? { novaSenhaIgualAtual: true } : null;
};
