import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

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
