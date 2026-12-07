import { FormControl } from '@angular/forms';
import { ResumoMensal } from '../../../core/models';
import { ObjetivoRegistro } from '../models/objetivos-feature.model';
import {
  adaptarObjetivoDto,
  calcularDataLimitePorMeses,
  calcularInfoPrazo,
  calcularObjetivoExibicao,
  calcularResumoPoupanca,
  converterPrazoParaDataLimite,
  converterTextoMoedaParaNumero,
  formatarMoedaBr,
  garantirObjetivoFinalUnico,
  mascararInputMoedaBrl,
  normalizarCategoriaObjetivo,
  obterLabelCategoriaObjetivo,
  validarAporteObjetivo,
  valorMonetarioPositivoValidator,
} from './objetivos-calculos.util';

const RESUMO_BASE: ResumoMensal = {
  idResumo: 'res-1',
  mesReferencia: '2026-11',
  rendaTotal: 6000,
  totalDespesas: 4000,
  totalGastosFixos: 1500,
  valorPoupado: 2000,
  totalEssenciais: 2800,
  totalNaoEssenciais: 1200,
};

const OBJETIVO_BASE: ObjetivoRegistro = {
  idObjetivo: 'obj-1',
  categoriaObjetivo: 'SEGURANCA_E_DIVIDAS',
  valorObjetivo: 10000,
  valorGuardado: 5200,
  dataLimite: '2028-07-07',
  motivo: 'Ter uma reserva de emergência para seis meses de despesas.',
  objetivoFinal: true,
};

describe('objetivos-calculos.util', () => {
  it('deve formatar e mascarar valores monetários em BRL preservando negativos (RD05)', () => {
    expect(formatarMoedaBr(5200)).toBe('R$ 5.200,00');
    expect(formatarMoedaBr(-420.5)).toBe('-R$ 420,50');
    expect(mascararInputMoedaBrl('123456')).toEqual({ texto: 'R$ 1.234,56', valor: 1234.56 });
    expect(mascararInputMoedaBrl('')).toEqual({ texto: '', valor: 0 });
    expect(converterTextoMoedaParaNumero('R$ 2.500,75')).toBe(2500.75);
  });

  it('deve validar valor monetário positivo no Reactive Forms', () => {
    const validator = valorMonetarioPositivoValidator();

    expect(validator(new FormControl(''))).toEqual({ required: true });
    expect(validator(new FormControl('R$ 0,00'))).toEqual({ valorDeveSerPositivo: true });
    expect(validator(new FormControl('R$ 10,00'))).toBeNull();
  });

  it('deve normalizar categorias tanto em enum PRJ4 quanto em rótulos do Anexo', () => {
    expect(normalizarCategoriaObjetivo('MORADIA_E_BENS')).toBe('MORADIA_E_BENS');
    expect(normalizarCategoriaObjetivo('Moradia e Bens')).toBe('MORADIA_E_BENS');
    expect(normalizarCategoriaObjetivo('Saúde e Bem-Estar')).toBe('SAUDE_E_BEM_ESTAR');
    expect(obterLabelCategoriaObjetivo('NEGOCIOS_E_RENDA_EXTRA')).toBe('Negócios e Renda Extra');
  });

  it('deve adaptar DTOs no formato PRJ4 e no formato legado de Objetivo.java', () => {
    const adaptado = adaptarObjetivoDto({
      id: 'obj-legado',
      nome: 'Mobilidade',
      valorObjetivo: 40000,
      valorAcumulado: 8500,
      prazo: '2029-12-01',
      motivacao: 'Trocar de carro',
      objetivoFinal: false,
    });

    expect(adaptado).toEqual({
      idObjetivo: 'obj-legado',
      categoriaObjetivo: 'MOBILIDADE',
      valorObjetivo: 40000,
      valorGuardado: 8500,
      dataLimite: '2029-12-01',
      motivo: 'Trocar de carro',
      objetivoFinal: false,
    });
  });

  it('deve converter faixas de prazo em dataLimite ajustando dias inexistentes', () => {
    const base = new Date(2026, 0, 31);
    expect(calcularDataLimitePorMeses(1, base)).toBe('2026-02-28');
    expect(converterPrazoParaDataLimite('MEDIO_CURTO_PRAZO', new Date(2026, 11, 7))).toBe(
      '2028-12-07'
    );
  });

  it('nunca deve exibir meses negativos para prazos no mês atual ou já vencidos', () => {
    const hoje = new Date(2026, 11, 7);

    const vencido = calcularInfoPrazo('2026-10-01', hoje);
    expect(vencido.mesesRestantes).toBe(0);
    expect(vencido.status).toBe('ENCERRADO');
    expect(vencido.descricaoRestante).toBe('prazo encerrado');

    const mesmoMes = calcularInfoPrazo('2026-12-20', hoje);
    expect(mesmoMes.mesesRestantes).toBe(0);
    expect(mesmoMes.status).toBe('MENOS_DE_UM_MES');
    expect(mesmoMes.descricaoRestante).toBe('menos de 1 mês');

    const umMes = calcularInfoPrazo('2027-01-07', hoje);
    expect(umMes.mesesRestantes).toBe(1);
    expect(umMes.descricaoRestante).toBe('falta 1 mês');

    const dezenoveMeses = calcularInfoPrazo('2028-07-07', hoje);
    expect(dezenoveMeses.mesesRestantes).toBe(19);
    expect(dezenoveMeses.descricaoRestante).toBe('faltam 19 meses');
  });

  it('deve calcular resumo de poupança respeitando RD05 e RD07 (positivo e negativo)', () => {
    const resumoPositivo = calcularResumoPoupanca(
      [RESUMO_BASE, { ...RESUMO_BASE, idResumo: 'res-2', valorPoupado: 5000 }],
      [OBJETIVO_BASE]
    );

    expect(resumoPositivo).toEqual({
      totalPoupado: 7000,
      totalDistribuido: 5200,
      poupadoLivre: 1800,
      totalPoupadoNegativo: false,
      possuiPoupadoLivre: true,
    });

    const resumoNegativo = calcularResumoPoupanca(
      [{ ...RESUMO_BASE, valorPoupado: -650 }],
      [OBJETIVO_BASE]
    );

    expect(resumoNegativo.totalPoupado).toBe(-650);
    expect(resumoNegativo.poupadoLivre).toBe(0);
    expect(resumoNegativo.totalPoupadoNegativo).toBe(true);
    expect(resumoNegativo.possuiPoupadoLivre).toBe(false);
  });

  it('deve limitar progresso visual a 100% e sinalizar objetivo atingido', () => {
    const atingido = calcularObjetivoExibicao(
      { ...OBJETIVO_BASE, valorObjetivo: 5000, valorGuardado: 6200 },
      new Date(2026, 11, 7)
    );

    expect(atingido.percentualProgresso).toBe(100);
    expect(atingido.valorFaltante).toBe(0);
    expect(atingido.atingido).toBe(true);
  });

  it('deve garantir apenas um objetivo final por vez (RD08)', () => {
    const lista: readonly ObjetivoRegistro[] = [
      { ...OBJETIVO_BASE, idObjetivo: 'obj-1', objetivoFinal: true },
      { ...OBJETIVO_BASE, idObjetivo: 'obj-2', objetivoFinal: true },
    ];

    const normalizada = garantirObjetivoFinalUnico(lista);
    expect(normalizada.map((item) => item.objetivoFinal)).toEqual([true, false]);

    const trocada = garantirObjetivoFinalUnico(normalizada, 'obj-2');
    expect(trocada.map((item) => item.objetivoFinal)).toEqual([false, true]);
  });

  it('deve impedir aportes acima do poupado livre ou sem saldo disponível (RF21/RD07)', () => {
    const resumoComSaldo = calcularResumoPoupanca(
      [{ ...RESUMO_BASE, valorPoupado: 6000 }],
      [OBJETIVO_BASE]
    );

    expect(validarAporteObjetivo(0, resumoComSaldo)).toContain('maior que zero');
    expect(validarAporteObjetivo(800.01, resumoComSaldo)).toContain('não pode ultrapassar');
    expect(validarAporteObjetivo(800, resumoComSaldo)).toBeNull();

    const resumoSemSaldo = calcularResumoPoupanca(
      [{ ...RESUMO_BASE, valorPoupado: -100 }],
      [OBJETIVO_BASE]
    );
    expect(validarAporteObjetivo(50, resumoSemSaldo)).toContain('Não há poupado livre');
  });
});
