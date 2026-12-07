import {
  normalizarCategoriaObjetivo,
  normalizarEstadoCivil,
  normalizarGenero,
  normalizarGeneroPet,
  normalizarGrauParentesco,
  normalizarTipoAnimal,
  normalizarTipoDependente,
  normalizarTipoRenda,
  normalizarUf,
  obterLabelCategoriaObjetivo,
  obterLabelEstadoCivil,
  obterLabelGenero,
  obterLabelGeneroPet,
  obterLabelGrauParentesco,
  obterLabelTipoAnimal,
  obterLabelTipoDependente,
  obterLabelTipoRenda,
  OPCOES_CATEGORIA_OBJETIVO,
  OPCOES_ESTADO_CIVIL,
  OPCOES_GENERO,
  OPCOES_GENERO_PET,
  OPCOES_GRAU_PARENTESCO,
  OPCOES_TIPO_ANIMAL,
  OPCOES_TIPO_DEPENDENTE,
  OPCOES_TIPO_RENDA,
} from './listas-fechadas';

describe('listas-fechadas (contratos PRJ4 e fallback legado)', () => {
  it('deve manter a cardinalidade oficial das listas fechadas do Anexo do PRJ2/PRJ4', () => {
    expect(OPCOES_TIPO_RENDA).toHaveLength(2);
    expect(OPCOES_TIPO_DEPENDENTE).toHaveLength(2);
    expect(OPCOES_GENERO).toHaveLength(5);
    expect(OPCOES_GENERO_PET).toHaveLength(3);
    expect(OPCOES_ESTADO_CIVIL).toHaveLength(6);
    expect(OPCOES_GRAU_PARENTESCO).toHaveLength(22);
    expect(OPCOES_TIPO_ANIMAL).toHaveLength(19);
    expect(OPCOES_CATEGORIA_OBJETIVO).toHaveLength(8);
  });

  it('deve resolver corretamente os rótulos acentuados para exibição na interface (RNF04)', () => {
    expect(obterLabelTipoRenda('FIXA')).toBe('Fixa');
    expect(obterLabelTipoRenda('VARIAVEL')).toBe('Variável');
    expect(obterLabelTipoDependente('PESSOA')).toBe('Pessoa');
    expect(obterLabelTipoDependente('PET')).toBe('Animal doméstico');
    expect(obterLabelGenero('NAO_BINARIO')).toBe('Não-Binário');
    expect(obterLabelGeneroPet('FEMEA')).toBe('Fêmea');
    expect(obterLabelEstadoCivil('SOLTEIRO')).toBe('Solteiro(a)');
    expect(obterLabelEstadoCivil('VIUVO')).toBe('Viúvo(a)');
    expect(obterLabelGrauParentesco('CONJUGE')).toBe('Cônjuge');
    expect(obterLabelGrauParentesco('TIO_AVO')).toBe('Tio-avô(ó)');
    expect(obterLabelTipoAnimal('PORQUINHO_DA_INDIA')).toBe('Porquinho-da-índia');
    expect(obterLabelTipoAnimal('BOI_VACA')).toBe('Boi/Vaca');
    expect(obterLabelCategoriaObjetivo('SAUDE_E_BEM_ESTAR')).toBe('Saúde e Bem-Estar');
    expect(obterLabelCategoriaObjetivo('NEGOCIOS_E_RENDA_EXTRA')).toBe('Negócios e Renda Extra');
    expect(obterLabelGenero(null)).toBeNull();
  });

  it('deve normalizar códigos PRJ4 e rótulos acentuados de volta para enums UPPER_SNAKE_CASE', () => {
    for (const opcao of OPCOES_GENERO) {
      expect(normalizarGenero(opcao.valor)).toBe(opcao.valor);
      expect(normalizarGenero(opcao.label)).toBe(opcao.valor);
    }

    for (const opcao of OPCOES_GENERO_PET) {
      expect(normalizarGeneroPet(opcao.valor)).toBe(opcao.valor);
      expect(normalizarGeneroPet(opcao.label)).toBe(opcao.valor);
    }

    for (const opcao of OPCOES_ESTADO_CIVIL) {
      expect(normalizarEstadoCivil(opcao.valor)).toBe(opcao.valor);
      expect(normalizarEstadoCivil(opcao.label)).toBe(opcao.valor);
    }

    for (const opcao of OPCOES_GRAU_PARENTESCO) {
      expect(normalizarGrauParentesco(opcao.valor)).toBe(opcao.valor);
      expect(normalizarGrauParentesco(opcao.label)).toBe(opcao.valor);
    }

    for (const opcao of OPCOES_TIPO_ANIMAL) {
      expect(normalizarTipoAnimal(opcao.valor)).toBe(opcao.valor);
      expect(normalizarTipoAnimal(opcao.label)).toBe(opcao.valor);
    }

    for (const opcao of OPCOES_CATEGORIA_OBJETIVO) {
      expect(normalizarCategoriaObjetivo(opcao.valor)).toBe(opcao.valor);
      expect(normalizarCategoriaObjetivo(opcao.label)).toBe(opcao.valor);
    }
  });

  it('deve converter valores legados de TipoRenda salvos no localStorage (SALARIO, FREELANCE, INVESTIMENTO)', () => {
    expect(normalizarTipoRenda('FIXA')).toBe('FIXA');
    expect(normalizarTipoRenda('Fixa')).toBe('FIXA');
    expect(normalizarTipoRenda('SALARIO')).toBe('FIXA');
    expect(normalizarTipoRenda('Salário')).toBe('FIXA');

    expect(normalizarTipoRenda('VARIAVEL')).toBe('VARIAVEL');
    expect(normalizarTipoRenda('Variável')).toBe('VARIAVEL');
    expect(normalizarTipoRenda('FREELANCE')).toBe('VARIAVEL');
    expect(normalizarTipoRenda('INVESTIMENTO')).toBe('VARIAVEL');

    expect(normalizarTipoRenda('DESCONHECIDO')).toBeNull();
    expect(normalizarTipoRenda(null)).toBeNull();
  });

  it('deve converter valores legados de TipoDependente salvos no localStorage (FILHO, CONJUGE, OUTRO)', () => {
    expect(normalizarTipoDependente('PESSOA')).toBe('PESSOA');
    expect(normalizarTipoDependente('PET')).toBe('PET');
    expect(normalizarTipoDependente('Animal doméstico')).toBe('PET');

    expect(normalizarTipoDependente('FILHO')).toBe('PESSOA');
    expect(normalizarTipoDependente('CONJUGE')).toBe('PESSOA');
    expect(normalizarTipoDependente('OUTRO')).toBe('PESSOA');
    expect(normalizarTipoDependente('OUTRO', { naturezaDependente: 'PET' })).toBe('PET');
    expect(normalizarTipoDependente('OUTRO', { tipoAnimal: 'Cachorro' })).toBe('PET');
    expect(normalizarTipoDependente('OUTRO', { generoPet: 'Fêmea' })).toBe('PET');
    expect(normalizarTipoDependente(null, { naturezaDependente: 'PESSOA' })).toBe('PESSOA');
    expect(normalizarTipoDependente(null)).toBeNull();
  });

  it('deve normalizar siglas de UF válidas e rejeitar inválidas', () => {
    expect(normalizarUf('ce')).toBe('CE');
    expect(normalizarUf(' SP ')).toBe('SP');
    expect(normalizarUf('XX')).toBeNull();
    expect(normalizarUf(null)).toBeNull();
  });
});
