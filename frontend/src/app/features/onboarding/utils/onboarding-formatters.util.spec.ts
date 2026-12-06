import { FormControl } from '@angular/forms';
import {
  aplicarMascaraCelular,
  calcularDataLimitePorMeses,
  celularBrasileiroValidator,
  converterTextoMoedaParaNumero,
  formatarMoedaBrl,
  mascararInputMoedaBrl,
  valorMonetarioPositivoValidator,
} from './onboarding-formatters.util';

describe('onboarding-formatters.util', () => {
  describe('celular', () => {
    it('deve aplicar máscara (00) 00000-0000 e limitar a 11 dígitos', () => {
      expect(aplicarMascaraCelular('')).toBe('');
      expect(aplicarMascaraCelular('85')).toBe('(85');
      expect(aplicarMascaraCelular('8599988')).toBe('(85) 99988');
      expect(aplicarMascaraCelular('85999887766')).toBe('(85) 99988-7766');
      expect(aplicarMascaraCelular('(85) 99988-7766999')).toBe('(85) 99988-7766');
    });

    it('deve validar celular obrigatório e com 11 dígitos', () => {
      expect(celularBrasileiroValidator(new FormControl(''))).toEqual({ required: true });
      expect(celularBrasileiroValidator(new FormControl('(85) 9998-7766'))).toEqual({
        celularInvalido: true,
      });
      expect(celularBrasileiroValidator(new FormControl('(85) 99988-7766'))).toBeNull();
    });
  });

  describe('moeda BRL', () => {
    it('deve mascarar e converter valores monetários corretamente', () => {
      expect(mascararInputMoedaBrl('')).toEqual({ texto: '', valor: 0 });
      expect(mascararInputMoedaBrl('350000')).toEqual({ texto: 'R$ 3.500,00', valor: 3500 });
      expect(converterTextoMoedaParaNumero('R$ 1.250,50')).toBe(1250.5);
      expect(formatarMoedaBrl(0)).toBe('R$ 0,00');
    });

    it('deve exigir valor monetário positivo no validator', () => {
      const validator = valorMonetarioPositivoValidator();
      expect(validator(new FormControl(''))).toEqual({ required: true });
      expect(validator(new FormControl('R$ 0,00'))).toEqual({ valorDeveSerPositivo: true });
      expect(validator(new FormControl('R$ 150,00'))).toBeNull();
    });
  });

  describe('calcularDataLimitePorMeses', () => {
    it('deve somar meses corretamente para as faixas oficiais de prazo', () => {
      const base = new Date(2026, 4, 15);
      expect(calcularDataLimitePorMeses(3, base)).toBe('2026-08-15');
      expect(calcularDataLimitePorMeses(12, base)).toBe('2027-05-15');
      expect(calcularDataLimitePorMeses(24, base)).toBe('2028-05-15');
      expect(calcularDataLimitePorMeses(60, base)).toBe('2031-05-15');
      expect(calcularDataLimitePorMeses(120, base)).toBe('2036-05-15');
      expect(calcularDataLimitePorMeses(240, base)).toBe('2046-05-15');
    });

    it('deve ajustar o dia quando o mês de destino possuir menos dias', () => {
      const base = new Date(2026, 0, 31);
      expect(calcularDataLimitePorMeses(1, base)).toBe('2026-02-28');
    });
  });
});
