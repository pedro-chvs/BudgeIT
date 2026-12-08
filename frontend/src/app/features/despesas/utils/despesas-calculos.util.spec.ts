import { Categoria, Despesa, ResumoMensal } from '../../../core/models';
import {
  avaliarTeto,
  calcularBalancoMensal,
  calcularImpactoTetoDespesa,
  calcularProjecaoRegularizacao,
  construirEvolucaoSeisMeses,
  filtrarDespesas,
  normalizarTag,
  parsearValorMonetario,
  VINCULO_PROPRIO_USUARIO,
} from './despesas-calculos.util';

const CATEGORIAS_BASE: readonly Categoria[] = [
  { idCategoria: 'cat-alim', nomeCategoria: 'Alimentação', limiteMensal: 500, personalizada: false },
  { idCategoria: 'cat-lazer', nomeCategoria: 'Lazer', limiteMensal: 0, personalizada: false },
];

const DESPESAS_BASE: readonly Despesa[] = [
  {
    idDespesa: 'd1',
    valorDespesa: 300,
    dataDespesa: '2026-10-10',
    essencial: true,
    observacao: 'Mercado da semana',
    tags: ['casa', 'mercado'],
    idCategoria: 'cat-alim',
    idDependente: null,
  },
  {
    idDespesa: 'd2',
    valorDespesa: 150,
    dataDespesa: '2026-10-12',
    essencial: false,
    observacao: 'Cinema com família',
    tags: ['fimdesemana'],
    idCategoria: 'cat-lazer',
    idDependente: 'dep-maria',
  },
  {
    idDespesa: 'd3',
    valorDespesa: 100,
    dataDespesa: '2026-09-20',
    essencial: true,
    observacao: 'Feira setembro',
    tags: ['casa'],
    idCategoria: 'cat-alim',
    idDependente: null,
  },
];

describe('despesas-calculos.util', () => {
  it('deve calcular o balanço mensal consolidando essenciais e não essenciais (RF12/RD03)', () => {
    const balanco = calcularBalancoMensal(DESPESAS_BASE.slice(0, 2));

    expect(balanco.totalGasto).toBe(450);
    expect(balanco.totalEssenciais).toBe(300);
    expect(balanco.totalNaoEssenciais).toBe(150);
    expect(balanco.percentualEssenciais).toBe(67);
    expect(balanco.percentualNaoEssenciais).toBe(33);
  });

  it('deve disparar alerta quando teto configurado é atingido exatamente ou ultrapassado (RF09)', () => {
    const atingido = avaliarTeto(500, 300, 500);
    expect(atingido.status).toBe('ATINGIDO');
    expect(atingido.disparaAlerta).toBe(true);
    expect(atingido.valorExcedido).toBe(0);

    const ultrapassado = avaliarTeto(500, 300, 620.5);
    expect(ultrapassado.status).toBe('ULTRAPASSADO');
    expect(ultrapassado.disparaAlerta).toBe(true);
    expect(ultrapassado.valorExcedido).toBe(120.5);

    const semTeto = avaliarTeto(0, 300, 900);
    expect(semTeto.status).toBe('SEM_TETO');
    expect(semTeto.disparaAlerta).toBe(false);
  });

  it('deve calcular impacto em tempo real na criação e subtrair valor anterior na edição (RF09/RNF03)', () => {
    const impactoCriacao = calcularImpactoTetoDespesa({
      valorDespesa: 200,
      dataDespesa: '2026-10-15',
      idCategoria: 'cat-alim',
      idDespesaEmEdicao: null,
      despesas: DESPESAS_BASE,
      categorias: CATEGORIAS_BASE,
      tetoGastosGlobal: 1000,
    });

    expect(impactoCriacao.categoria?.totalProjetado).toBe(500);
    expect(impactoCriacao.categoria?.status).toBe('ATINGIDO');
    expect(impactoCriacao.global.status).toBe('OK');
    expect(impactoCriacao.requerConfirmacao).toBe(true);

    const impactoEdicao = calcularImpactoTetoDespesa({
      valorDespesa: 400,
      dataDespesa: '2026-10-10',
      idCategoria: 'cat-alim',
      idDespesaEmEdicao: 'd1',
      despesas: DESPESAS_BASE,
      categorias: CATEGORIAS_BASE,
      tetoGastosGlobal: 550,
    });

    expect(impactoEdicao.categoria?.totalAtual).toBe(0);
    expect(impactoEdicao.categoria?.totalProjetado).toBe(400);
    expect(impactoEdicao.categoria?.disparaAlerta).toBe(false);
    expect(impactoEdicao.global.totalProjetado).toBe(550);
    expect(impactoEdicao.global.status).toBe('ATINGIDO');
    expect(impactoEdicao.requerConfirmacao).toBe(true);
  });

  it('deve calcular projeção de regularização dividindo valor excedido pelos meses >= 1 (RF24)', () => {
    const projecao = calcularProjecaoRegularizacao(300, 4);
    expect(projecao.valorExcedido).toBe(300);
    expect(projecao.numeroMeses).toBe(4);
    expect(projecao.corteMensalSugerido).toBe(75);

    const mesesInvalidos = calcularProjecaoRegularizacao(120, 0);
    expect(mesesInvalidos.numeroMeses).toBe(1);
    expect(mesesInvalidos.corteMensalSugerido).toBe(120);
  });

  it('deve filtrar despesas por mês, vínculo, categoria, classificação e uma tag por vez (RF11)', () => {
    const porProprioETag = filtrarDespesas(DESPESAS_BASE, {
      mesReferencia: '2026-10',
      vinculo: VINCULO_PROPRIO_USUARIO,
      idCategoria: 'cat-alim',
      classificacao: 'ESSENCIAL',
      tag: '#CASA',
    });
    expect(porProprioETag.map((d) => d.idDespesa)).toEqual(['d1']);

    const porDependente = filtrarDespesas(DESPESAS_BASE, {
      mesReferencia: '2026-10',
      vinculo: 'dep-maria',
      idCategoria: '',
      classificacao: 'NAO_ESSENCIAL',
      tag: '',
    });
    expect(porDependente.map((d) => d.idDespesa)).toEqual(['d2']);
  });

  it('deve montar evolução dos últimos 6 meses combinando resumos e despesas (RF23)', () => {
    const resumos: readonly ResumoMensal[] = [
      {
        idResumo: 'r-ago',
        mesReferencia: '2026-08',
        rendaTotal: 5000,
        totalDespesas: 1200,
        totalGastosFixos: 1500,
        valorPoupado: 3800,
        totalEssenciais: 900,
        totalNaoEssenciais: 300,
      },
    ];

    const serie = construirEvolucaoSeisMeses('2026-10', resumos, DESPESAS_BASE, 1000);
    expect(serie).toHaveLength(6);
    expect(serie[3].mesReferencia).toBe('2026-08');
    expect(serie[3].totalDespesas).toBe(1200);
    expect(serie[3].ultrapassaTeto).toBe(true);
    expect(serie[5].mesReferencia).toBe('2026-10');
    expect(serie[5].totalDespesas).toBe(450);
  });

  it('deve normalizar tags e parsear valores monetários em formato pt-BR', () => {
    expect(normalizarTag('  #Fim de Semana ')).toBe('fim-de-semana');
    expect(parsearValorMonetario('R$ 1.250,75')).toBe(1250.75);
    expect(parsearValorMonetario('420,50')).toBe(420.5);
    expect(parsearValorMonetario('abc')).toBeNull();
  });
});
