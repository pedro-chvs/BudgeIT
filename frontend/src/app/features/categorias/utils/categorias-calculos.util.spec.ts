import { Categoria, Despesa } from '../../../core/models';
import {
  avaliarTetoCategoria,
  calcularProjecaoRegularizacaoCategoria,
  categoriaDuplicada,
  filtrarDespesasDaCategoria,
  filtrarResumosCategoriasPorBusca,
  montarResumosCategoriasMensais,
} from './categorias-calculos.util';

describe('categorias-calculos.util', () => {
  describe('avaliarTetoCategoria (RF09)', () => {
    it('deve tratar limiteMensal 0, null ou undefined como SEM_TETO sem alerta nem excesso', () => {
      for (const limite of [0, null, undefined, -100]) {
        const resultado = avaliarTetoCategoria(limite, 500);
        expect(resultado.status).toBe('SEM_TETO');
        expect(resultado.disparaAlerta).toBe(false);
        expect(resultado.valorExcedido).toBe(0);
        expect(resultado.percentualGasto).toBe(0);
      }
    });

    it('deve retornar OK quando gasto está abaixo do teto', () => {
      const resultado = avaliarTetoCategoria(500, 300);
      expect(resultado.status).toBe('OK');
      expect(resultado.percentualGasto).toBe(60);
      expect(resultado.percentualBarra).toBe(60);
      expect(resultado.valorExcedido).toBe(0);
      expect(resultado.disparaAlerta).toBe(false);
    });

    it('deve retornar ATINGIDO e disparar alerta quando gasto iguala o teto', () => {
      const resultado = avaliarTetoCategoria(400, 400);
      expect(resultado.status).toBe('ATINGIDO');
      expect(resultado.percentualGasto).toBe(100);
      expect(resultado.valorExcedido).toBe(0);
      expect(resultado.disparaAlerta).toBe(true);
    });

    it('deve retornar ULTRAPASSADO com valorExcedido quando gasto supera o teto', () => {
      const resultado = avaliarTetoCategoria(400, 470);
      expect(resultado.status).toBe('ULTRAPASSADO');
      expect(resultado.percentualGasto).toBe(118);
      expect(resultado.percentualBarra).toBe(100);
      expect(resultado.valorExcedido).toBe(70);
      expect(resultado.disparaAlerta).toBe(true);
    });
  });

  describe('calcularProjecaoRegularizacaoCategoria (RF24)', () => {
    it('deve dividir valor excedido pelo número de meses escolhido', () => {
      const projecao = calcularProjecaoRegularizacaoCategoria(120, 4);
      expect(projecao.valorExcedido).toBe(120);
      expect(projecao.numeroMeses).toBe(4);
      expect(projecao.corteMensalSugerido).toBe(30);
    });

    it('deve limitar meses ao intervalo permitido e zerar quando não há excesso', () => {
      const projecaoMin = calcularProjecaoRegularizacaoCategoria(90, 0);
      expect(projecaoMin.numeroMeses).toBe(1);
      expect(projecaoMin.corteMensalSugerido).toBe(90);

      const projecaoZero = calcularProjecaoRegularizacaoCategoria(0, 3);
      expect(projecaoZero.corteMensalSugerido).toBe(0);
    });
  });

  describe('busca e duplicidade', () => {
    const categorias: readonly Categoria[] = [
      { idCategoria: 'cat-1', nomeCategoria: 'Alimentação', limiteMensal: 800, personalizada: false },
      { idCategoria: 'cat-2', nomeCategoria: 'Lazer', limiteMensal: 400, personalizada: false },
    ];

    const despesas: readonly Despesa[] = [
      {
        idDespesa: 'd1',
        valorDespesa: 180,
        dataDespesa: '2026-10-09',
        essencial: false,
        observacao: 'Cinema e jantar',
        tags: [],
        idCategoria: 'cat-2',
        idDependente: null,
      },
      {
        idDespesa: 'd2',
        valorDespesa: 350,
        dataDespesa: '2026-10-10',
        essencial: true,
        observacao: 'Supermercado mensal',
        tags: [],
        idCategoria: 'cat-1',
        idDependente: null,
      },
    ];

    it('deve filtrar categorias por nome ou pela nota de uma despesa do mês', () => {
      const resumos = montarResumosCategoriasMensais(categorias, despesas);

      const porCategoria = filtrarResumosCategoriasPorBusca(resumos, despesas, 'alimentacao');
      expect(porCategoria.map((item) => item.categoria.idCategoria)).toEqual(['cat-1']);

      const porNota = filtrarResumosCategoriasPorBusca(resumos, despesas, 'cinema');
      expect(porNota.map((item) => item.categoria.idCategoria)).toEqual(['cat-2']);

      const despesasFiltradas = filtrarDespesasDaCategoria(despesas, 'cat-2', 'Lazer', 'cinema');
      expect(despesasFiltradas.length).toBe(1);
      expect(despesasFiltradas[0].idDespesa).toBe('d1');
    });

    it('deve detectar duplicidade ignorando maiúsculas e acentos', () => {
      expect(categoriaDuplicada('alimentacao', categorias)).toBe(true);
      expect(categoriaDuplicada('Pets', categorias)).toBe(false);
    });
  });
});
