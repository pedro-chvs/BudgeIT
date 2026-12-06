import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

const ANO_MINIMO_NASCIMENTO = 1900;

export function metaEconomiaValidator(
  rendaControlName = 'rendaMensal',
  metaControlName = 'metaEconomiaMensal'
): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const renda = Number(group.get(rendaControlName)?.value);
    const meta = Number(group.get(metaControlName)?.value);

    if (Number.isNaN(renda) || Number.isNaN(meta)) {
      return null;
    }

    return meta > renda ? { metaMaiorQueRenda: true } : null;
  };
}

export const observacaoObrigatoriaValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const valor = control.value;
  if (typeof valor !== 'string' || valor.trim().length === 0) {
    return { observacaoObrigatoria: true };
  }
  return null;
};

export const textoObrigatorioValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const valor = control.value;
  if (typeof valor !== 'string' || valor.trim().length === 0) {
    return { required: true };
  }
  return null;
};

export function dataNascimentoPartesValidator(
  diaControlName = 'dia',
  mesControlName = 'mes',
  anoControlName = 'ano'
): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const diaBruto = String(group.get(diaControlName)?.value ?? '').trim();
    const mesBruto = String(group.get(mesControlName)?.value ?? '').trim();
    const anoBruto = String(group.get(anoControlName)?.value ?? '').trim();

    if (!diaBruto || !mesBruto || !anoBruto) {
      return { dataIncompleta: true };
    }

    if (!/^\d{1,2}$/.test(diaBruto) || !/^\d{1,2}$/.test(mesBruto) || !/^\d{4}$/.test(anoBruto)) {
      return { dataInvalida: true };
    }

    const dia = Number(diaBruto);
    const mes = Number(mesBruto);
    const ano = Number(anoBruto);
    const hoje = new Date();
    const anoAtual = hoje.getFullYear();

    if (ano < ANO_MINIMO_NASCIMENTO || ano > anoAtual || mes < 1 || mes > 12 || dia < 1 || dia > 31) {
      return { dataInvalida: true };
    }

    const data = new Date(ano, mes - 1, dia);
    const dataExisteNoCalendario =
      data.getFullYear() === ano && data.getMonth() === mes - 1 && data.getDate() === dia;

    if (!dataExisteNoCalendario) {
      return { dataInvalida: true };
    }

    const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
    if (data > inicioHoje) {
      return { dataFutura: true };
    }

    return null;
  };
}
