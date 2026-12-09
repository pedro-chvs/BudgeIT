import { FormControl, FormGroup } from '@angular/forms';
import {
  avaliarDivergenciaTeto,
  avaliarForcaSenha,
  calcularTetoGlobalRecomendado,
  forcaSenhaValidator,
  formatarMoedaInput,
  metaEconomiaContraRendaValidator,
  novaSenhaDiferenteAtualValidator,
  parsearMoedaInput,
  senhasCoincidemConfigValidator,
  TAMANHO_MINIMO_NOVA_SENHA,
  valorMonetarioNaoNegativoValidator,
} from './configuracoes-calculos.util';

describe('configuracoes-calculos.util', () => {
  describe('formatação e parsing monetário', () => {
    it('deve formatar valores numéricos no padrão pt-BR', () => {
      expect(formatarMoedaInput(5200)).toBe('5.200,00');
      expect(formatarMoedaInput(1350.5)).toBe('1.350,50');
      expect(formatarMoedaInput(0)).toBe('0,00');
    });

    it('deve parsear corretamente entradas monetárias válidas', () => {
      expect(parsearMoedaInput('5.200,00')).toBe(5200);
      expect(parsearMoedaInput('R$ 1.350,75')).toBe(1350.75);
      expect(parsearMoedaInput('1200.5')).toBe(1200.5);
      expect(parsearMoedaInput('0')).toBe(0);
    });

    it('deve sinalizar valores negativos e entradas inválidas', () => {
      expect(parsearMoedaInput('-100')).toBe(-1);
      expect(parsearMoedaInput('abc')).toBeNull();
      expect(parsearMoedaInput('')).toBeNull();
    });
  });

  describe('RD01 e RD02 — cálculo e divergência do teto global', () => {
    it('deve calcular o teto recomendado como renda menos meta (RD02)', () => {
      expect(calcularTetoGlobalRecomendado(6500, 1300)).toBe(5200);
      expect(calcularTetoGlobalRecomendado(3000, 3500)).toBe(0);
    });

    it('deve identificar alinhamento quando teto iguala o recomendado', () => {
      const resultado = avaliarDivergenciaTeto(6500, 1300, 5200);
      expect(resultado.diverge).toBe(false);
      expect(resultado.tipo).toBe('igual');
      expect(resultado.severidade).toBe('ok');
    });

    it('deve emitir aviso quando teto diverge do recomendado dentro da renda', () => {
      const acima = avaliarDivergenciaTeto(6500, 1300, 5800);
      expect(acima.diverge).toBe(true);
      expect(acima.tipo).toBe('acima');
      expect(acima.severidade).toBe('aviso');

      const abaixo = avaliarDivergenciaTeto(6500, 1300, 4800);
      expect(abaixo.diverge).toBe(true);
      expect(abaixo.tipo).toBe('abaixo');
      expect(abaixo.severidade).toBe('aviso');
    });

    it('deve emitir severidade perigo quando teto ultrapassa a renda mensal (RD05)', () => {
      const resultado = avaliarDivergenciaTeto(6500, 1300, 7000);
      expect(resultado.diverge).toBe(true);
      expect(resultado.tipo).toBe('acima-renda');
      expect(resultado.severidade).toBe('perigo');
    });

    it('deve bloquear meta de economia superior à renda mensal (RD01)', () => {
      const validator = metaEconomiaContraRendaValidator(() => 5000);
      expect(validator(new FormControl('5.000,00'))).toBeNull();
      expect(validator(new FormControl('5.000,01'))).toEqual({ metaMaiorQueRenda: true });
    });

    it('deve validar campos monetários obrigatórios e não negativos', () => {
      expect(valorMonetarioNaoNegativoValidator(new FormControl(''))).toEqual({ required: true });
      expect(valorMonetarioNaoNegativoValidator(new FormControl('-50'))).toEqual({
        valorNegativo: true,
      });
      expect(valorMonetarioNaoNegativoValidator(new FormControl('invalido'))).toEqual({
        valorMonetarioInvalido: true,
      });
      expect(valorMonetarioNaoNegativoValidator(new FormControl('1.500,00'))).toBeNull();
    });
  });

  describe('força de senha e validadores de alteração de senha', () => {
    it('deve classificar força da senha como vazia, fraca, média e forte com mínimo de 6 caracteres', () => {
      expect(TAMANHO_MINIMO_NOVA_SENHA).toBe(6);
      expect(avaliarForcaSenha('').nivel).toBe('vazia');
      expect(avaliarForcaSenha('Abc12').nivel).toBe('fraca');
      expect(avaliarForcaSenha('abc123').nivel).toBe('fraca');
      expect(avaliarForcaSenha('Abc123').nivel).toBe('media');
      expect(avaliarForcaSenha('Abc12!').nivel).toBe('forte');
      expect(avaliarForcaSenha('Senha123').nivel).toBe('media');
      expect(avaliarForcaSenha('Senha123!').nivel).toBe('forte');
    });

    it('deve rejeitar senha fraca no validador reativo e aceitar senha válida com 6 caracteres', () => {
      expect(forcaSenhaValidator(new FormControl('fraca'))).toEqual({ senhaFraca: true });
      expect(forcaSenhaValidator(new FormControl('Abc12'))).toEqual({ senhaFraca: true });
      expect(forcaSenhaValidator(new FormControl('Abc123'))).toBeNull();
      expect(forcaSenhaValidator(new FormControl('Forte123'))).toBeNull();
    });

    it('deve validar igualdade entre nova senha e confirmação e diferença da senha atual', () => {
      const grupo = new FormGroup(
        {
          senhaAtual: new FormControl('Atual123'),
          novaSenha: new FormControl('Atual123'),
          confirmacaoNovaSenha: new FormControl('Outra123'),
        },
        { validators: [senhasCoincidemConfigValidator, novaSenhaDiferenteAtualValidator] }
      );

      expect(grupo.hasError('novaSenhaIgualAtual')).toBe(true);
      expect(grupo.hasError('senhasDiferentes')).toBe(true);

      grupo.setValue({
        senhaAtual: 'Atual123',
        novaSenha: 'NovaSenha1!',
        confirmacaoNovaSenha: 'NovaSenha1!',
      });

      expect(grupo.valid).toBe(true);
    });
  });
});
