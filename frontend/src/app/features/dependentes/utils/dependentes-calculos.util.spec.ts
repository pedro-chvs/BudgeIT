import { Despesa } from '../../../core/models';
import { DependenteRegistro } from '../models/dependentes-feature.model';
import {
  calcularResumoDependentesMes,
  converterRegistroParaCoreDependente,
  normalizarDependenteParaRegistro,
  obterResumoMetadadosDependente,
} from './dependentes-calculos.util';

describe('dependentes-calculos.util', () => {
  const dependentes: readonly DependenteRegistro[] = [
    {
      idDependente: 'dep-maria',
      nomeDependente: 'Maria',
      tipoDependente: 'PESSOA',
      grauParentesco: 'Filho(a)',
      tipoAnimal: null,
      genero: 'FEMININO',
      generoPet: null,
      gastosFixosMensais: 800,
    },
    {
      idDependente: 'dep-thor',
      nomeDependente: 'Thor',
      tipoDependente: 'PET',
      grauParentesco: null,
      tipoAnimal: 'Cachorro',
      genero: null,
      generoPet: 'Macho',
      gastosFixosMensais: 250,
    },
  ];

  const despesas: readonly Despesa[] = [
    {
      idDespesa: 'd1',
      valorDespesa: 600,
      dataDespesa: '2026-10-12',
      essencial: true,
      observacao: 'Aluguel',
      tags: [],
      idCategoria: 'cat-moradia',
      idDependente: null,
    },
    {
      idDespesa: 'd2',
      valorDespesa: 300,
      dataDespesa: '2026-10-10',
      essencial: true,
      observacao: 'Escola',
      tags: [],
      idCategoria: 'cat-educacao',
      idDependente: 'dep-maria',
    },
    {
      idDespesa: 'd3',
      valorDespesa: 100,
      dataDespesa: '2026-10-08',
      essencial: true,
      observacao: 'Ração',
      tags: [],
      idCategoria: 'cat-alimentacao',
      idDependente: 'dep-thor',
    },
  ];

  it('deve calcular despesas por pessoa/pet sem incluir gastosFixosMensais nos totais (RD06)', () => {
    const resumo = calcularResumoDependentesMes(despesas, dependentes, 'Ana');

    expect(resumo.totalDependentes).toBe(2);
    expect(resumo.totalDespesasNoMes).toBe(1000);
    expect(resumo.gastoDependentesNoMes).toBe(400);
    expect(resumo.percentualDependentesNoTotal).toBe(40);
    expect(resumo.gastosFixosDependentes).toBe(1050);

    const segmentoUsuario = resumo.segmentosPorPessoa.find((item) => item.isUsuario);
    expect(segmentoUsuario?.valorGasto).toBe(600);
    expect(segmentoUsuario?.percentual).toBe(60);
  });

  it('deve formatar metadados corretamente para Pessoa e Animal doméstico', () => {
    expect(obterResumoMetadadosDependente(dependentes[0])).toBe('Pessoa • Filho(a) • Feminino');
    expect(obterResumoMetadadosDependente(dependentes[1])).toBe(
      'Animal doméstico • Cachorro • Macho'
    );
  });

  it('deve adaptar bidirecionalmente entre DependenteRegistro (PRJ4) e core/models/Dependente', () => {
    const corePessoa = converterRegistroParaCoreDependente(dependentes[0]);
    expect(corePessoa.naturezaDependente).toBe('PESSOA');
    expect(normalizarDependenteParaRegistro(corePessoa)).toEqual(dependentes[0]);

    const corePet = converterRegistroParaCoreDependente(dependentes[1]);
    expect(corePet.naturezaDependente).toBe('PET');
    expect(normalizarDependenteParaRegistro(corePet)).toEqual(dependentes[1]);
  });
});
