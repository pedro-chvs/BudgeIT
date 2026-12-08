import { Categoria, Despesa, ResumoMensal } from '../../../core/models';
import {
  AvaliacaoTetoCategoria,
  OpcaoMesCategoria,
  ProjecaoRegularizacaoCategoria,
  ResumoCategoriaMensal,
  StatusTetoCategoria,
} from '../models/categorias-feature.model';

export const LIMITE_MESES_HISTORICO_CATEGORIAS = 6;
export const MESES_REGULARIZACAO_MIN = 1;
export const MESES_REGULARIZACAO_PADRAO = 3;
export const MESES_REGULARIZACAO_MAX = 24;
export const OPCOES_MESES_REGULARIZACAO: readonly number[] = [1, 2, 3, 6, 12];
export const MAX_TAMANHO_NOME_CATEGORIA = 60;

const NOMES_MESES: readonly string[] = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const FORMATADOR_MOEDA_BR = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function arredondarMoeda(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

export function formatarMoedaBr(valor: number): string {
  return FORMATADOR_MOEDA_BR.format(Number.isFinite(valor) ? valor : 0);
}

export function parsearValorMonetario(entrada: string | number | null | undefined): number | null {
  if (typeof entrada === 'number') {
    return Number.isFinite(entrada) ? arredondarMoeda(entrada) : null;
  }

  if (typeof entrada !== 'string') {
    return null;
  }

  const limpo = entrada.replaceAll('R$', '').replaceAll(/\s+/g, '').trim();
  if (!limpo) {
    return null;
  }

  const possuiVirgula = limpo.includes(',');
  const normalizado = possuiVirgula ? limpo.replaceAll('.', '').replace(',', '.') : limpo;

  if (!/^-?\d+(\.\d+)?$/.test(normalizado)) {
    return null;
  }

  const numero = Number(normalizado);
  return Number.isFinite(numero) ? arredondarMoeda(numero) : null;
}

export function formatarValorParaInput(valor: number | null | undefined): string {
  const seguro = typeof valor === 'number' && Number.isFinite(valor) && valor > 0 ? valor : 0;
  return arredondarMoeda(seguro).toFixed(2).replace('.', ',');
}

export function formatarDataBr(dataIso: string): string {
  const partes = dataIso.split('-');
  if (partes.length !== 3) {
    return dataIso;
  }
  const [ano, mes, dia] = partes;
  return `${dia}/${mes}/${ano}`;
}

export function extrairMesReferencia(dataIso: string): string {
  const correspondencia = /^(\d{4}-\d{2})/.exec(dataIso.trim());
  return correspondencia ? correspondencia[1] : '';
}

export function obterMesAtualReferencia(dataReferencia: Date = new Date()): string {
  const ano = dataReferencia.getFullYear();
  const mes = String(dataReferencia.getMonth() + 1).padStart(2, '0');
  return `${ano}-${mes}`;
}

export function formatarMesReferencia(mesReferencia: string): string {
  const partes = mesReferencia.split('-');
  if (partes.length !== 2) {
    return mesReferencia;
  }

  const ano = Number(partes[0]);
  const indiceMes = Number(partes[1]) - 1;
  const nomeMes = NOMES_MESES[indiceMes];

  if (!nomeMes || Number.isNaN(ano)) {
    return mesReferencia;
  }

  return `${nomeMes} de ${ano}`;
}

export function listarUltimosMesesReferencia(
  mesFinal: string,
  quantidade: number = LIMITE_MESES_HISTORICO_CATEGORIAS
): readonly string[] {
  const partes = mesFinal.split('-');
  if (partes.length !== 2) {
    return [];
  }

  const anoBase = Number(partes[0]);
  const mesBase = Number(partes[1]) - 1;
  if (Number.isNaN(anoBase) || Number.isNaN(mesBase)) {
    return [];
  }

  const meses: string[] = [];
  for (let deslocamento = quantidade - 1; deslocamento >= 0; deslocamento -= 1) {
    const data = new Date(anoBase, mesBase - deslocamento, 1);
    meses.push(obterMesAtualReferencia(data));
  }

  return meses;
}

export function listarOpcoesMesesCategorias(
  mesAtual: string,
  despesas: readonly Despesa[],
  resumosMensais: readonly ResumoMensal[]
): readonly OpcaoMesCategoria[] {
  const mesesUnicos = new Set<string>(
    listarUltimosMesesReferencia(mesAtual, LIMITE_MESES_HISTORICO_CATEGORIAS)
  );

  for (const resumo of resumosMensais) {
    if (resumo.mesReferencia) {
      mesesUnicos.add(resumo.mesReferencia);
    }
  }

  for (const despesa of despesas) {
    const mes = extrairMesReferencia(despesa.dataDespesa);
    if (mes) {
      mesesUnicos.add(mes);
    }
  }

  return Array.from(mesesUnicos)
    .sort((a, b) => b.localeCompare(a))
    .map((mes) => ({
      valor: mes,
      rotulo: formatarMesReferencia(mes),
    }));
}

export function normalizarTextoBusca(texto: string): string {
  return texto
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export function categoriaDuplicada(
  nomeCategoria: string,
  categorias: readonly Categoria[]
): boolean {
  const normalizado = normalizarTextoBusca(nomeCategoria);
  if (!normalizado) {
    return false;
  }

  return categorias.some(
    (categoria) => normalizarTextoBusca(categoria.nomeCategoria) === normalizado
  );
}

/**
 * Avalia o teto de uma categoria em tempo real (RF09 — nunca persistido).
 * Quando limiteMensal for 0, null, undefined ou negativo, trata explicitamente como SEM_TETO,
 * sem disparar alerta vermelho (RF09) nem projeção de regularização (RF24).
 */
export function avaliarTetoCategoria(
  limiteMensal: number | null | undefined,
  totalGasto: number
): AvaliacaoTetoCategoria {
  const gastoNormalizado = arredondarMoeda(Math.max(0, Number.isFinite(totalGasto) ? totalGasto : 0));

  if (limiteMensal === null || limiteMensal === undefined || !Number.isFinite(limiteMensal) || limiteMensal <= 0) {
    return {
      teto: 0,
      totalGasto: gastoNormalizado,
      percentualGasto: 0,
      percentualBarra: 0,
      valorExcedido: 0,
      status: 'SEM_TETO',
      disparaAlerta: false,
    };
  }

  const tetoNormalizado = arredondarMoeda(limiteMensal);
  const percentualGasto = Math.round((gastoNormalizado / tetoNormalizado) * 100);
  const percentualBarra = Math.min(100, Math.max(0, percentualGasto));

  let status: StatusTetoCategoria = 'OK';
  let valorExcedido = 0;

  if (gastoNormalizado > tetoNormalizado) {
    status = 'ULTRAPASSADO';
    valorExcedido = arredondarMoeda(gastoNormalizado - tetoNormalizado);
  } else if (gastoNormalizado === tetoNormalizado) {
    status = 'ATINGIDO';
  }

  return {
    teto: tetoNormalizado,
    totalGasto: gastoNormalizado,
    percentualGasto,
    percentualBarra,
    valorExcedido,
    status,
    disparaAlerta: status === 'ATINGIDO' || status === 'ULTRAPASSADO',
  };
}

/**
 * Projeção de regularização da categoria (RF24): valor excedido dividido pelo número de meses escolhido.
 */
export function calcularProjecaoRegularizacaoCategoria(
  valorExcedido: number,
  numeroMeses: number
): ProjecaoRegularizacaoCategoria {
  const mesesValidos = Number.isFinite(numeroMeses)
    ? Math.min(MESES_REGULARIZACAO_MAX, Math.max(MESES_REGULARIZACAO_MIN, Math.floor(numeroMeses)))
    : MESES_REGULARIZACAO_PADRAO;

  const excedidoSeguro = Math.max(0, arredondarMoeda(Number.isFinite(valorExcedido) ? valorExcedido : 0));
  const corteMensalSugerido =
    excedidoSeguro > 0 ? arredondarMoeda(excedidoSeguro / mesesValidos) : 0;

  return {
    valorExcedido: excedidoSeguro,
    numeroMeses: mesesValidos,
    corteMensalSugerido,
  };
}

export function montarResumosCategoriasMensais(
  categorias: readonly Categoria[],
  despesasDoMes: readonly Despesa[]
): readonly ResumoCategoriaMensal[] {
  return categorias.map((categoria) => {
    const despesasDaCategoria = despesasDoMes.filter(
      (despesa) => despesa.idCategoria === categoria.idCategoria
    );
    const totalGasto = arredondarMoeda(
      despesasDaCategoria.reduce((soma, despesa) => soma + despesa.valorDespesa, 0)
    );

    return {
      categoria,
      totalGasto,
      quantidadeDespesas: despesasDaCategoria.length,
      avaliacaoTeto: avaliarTetoCategoria(categoria.limiteMensal, totalGasto),
    };
  });
}

export function filtrarResumosCategoriasPorBusca(
  resumos: readonly ResumoCategoriaMensal[],
  despesasDoMes: readonly Despesa[],
  termoBusca: string
): readonly ResumoCategoriaMensal[] {
  const termoNormalizado = normalizarTextoBusca(termoBusca);
  if (!termoNormalizado) {
    return resumos;
  }

  return resumos.filter((resumo) => {
    const correspondeNomeCategoria = normalizarTextoBusca(resumo.categoria.nomeCategoria).includes(
      termoNormalizado
    );
    if (correspondeNomeCategoria) {
      return true;
    }

    return despesasDoMes.some(
      (despesa) =>
        despesa.idCategoria === resumo.categoria.idCategoria &&
        normalizarTextoBusca(despesa.observacao).includes(termoNormalizado)
    );
  });
}

export function filtrarDespesasDaCategoria(
  despesasDoMes: readonly Despesa[],
  idCategoria: string,
  nomeCategoria: string,
  termoBusca: string
): readonly Despesa[] {
  const despesasDaCategoria = despesasDoMes
    .filter((despesa) => despesa.idCategoria === idCategoria)
    .sort((primeira, segunda) => segunda.dataDespesa.localeCompare(primeira.dataDespesa));

  const termoNormalizado = normalizarTextoBusca(termoBusca);
  if (!termoNormalizado) {
    return despesasDaCategoria;
  }

  if (normalizarTextoBusca(nomeCategoria).includes(termoNormalizado)) {
    return despesasDaCategoria;
  }

  return despesasDaCategoria.filter((despesa) =>
    normalizarTextoBusca(despesa.observacao).includes(termoNormalizado)
  );
}
