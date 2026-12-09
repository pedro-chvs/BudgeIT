import { Categoria, Despesa, ResumoMensal } from '../../../core/models';
import {
  AlertaTetoAtivo,
  AvaliacaoTeto,
  BalancoMensal,
  FiltroExtratoDespesas,
  ImpactoTetoDespesa,
  OpcaoSelecao,
  PontoEvolucaoMensal,
  ProjecaoRegularizacao,
  StatusTeto,
  ValidacaoTetoDespesaResponse,
} from '../models/despesas-feature.model';

export const VINCULO_PROPRIO_USUARIO = 'PROPRIO';
export const LIMITE_MESES_EVOLUCAO = 6;
export const ITENS_POR_PAGINA_PADRAO = 8;
export const MESES_REGULARIZACAO_MIN = 1;
export const MESES_REGULARIZACAO_PADRAO = 3;
export const MESES_REGULARIZACAO_MAX = 24;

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

const NOMES_MESES_CURTOS: readonly string[] = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

const FORMATADOR_MOEDA_BR = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export interface ParametrosCalculoImpactoTeto {
  readonly valorDespesa: number;
  readonly dataDespesa: string;
  readonly idCategoria: string;
  readonly idDespesaEmEdicao: string | null;
  readonly despesas: readonly Despesa[];
  readonly categorias: readonly Categoria[];
  readonly tetoGastosGlobal: number;
}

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
  const normalizado = possuiVirgula
    ? limpo.replaceAll('.', '').replace(',', '.')
    : limpo;

  if (!/^-?\d+(\.\d+)?$/.test(normalizado)) {
    return null;
  }

  const numero = Number(normalizado);
  return Number.isFinite(numero) ? arredondarMoeda(numero) : null;
}

export function formatarValorParaInput(valor: number): string {
  return arredondarMoeda(valor).toFixed(2).replace('.', ',');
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

export function obterDataHojeIso(dataReferencia: Date = new Date()): string {
  const ano = dataReferencia.getFullYear();
  const mes = String(dataReferencia.getMonth() + 1).padStart(2, '0');
  const dia = String(dataReferencia.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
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

export function formatarMesCurto(mesReferencia: string): string {
  const partes = mesReferencia.split('-');
  if (partes.length !== 2) {
    return mesReferencia;
  }

  const indiceMes = Number(partes[1]) - 1;
  return NOMES_MESES_CURTOS[indiceMes] ?? mesReferencia;
}

export function listarUltimosMesesReferencia(
  mesFinal: string,
  quantidade: number = LIMITE_MESES_EVOLUCAO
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

export function normalizarTag(texto: string): string {
  return texto
    .trim()
    .replace(/^#+/, '')
    .replaceAll(/\s+/g, '-')
    .toLowerCase();
}

/**
 * Calcula o balanço consolidado do mês considerando exclusivamente despesas lançadas
 * (RF12, RD03 e RD06 — gastos fixos mensais não entram no cálculo).
 */
export function calcularBalancoMensal(despesasDoMes: readonly Despesa[]): BalancoMensal {
  let totalEssenciais = 0;
  let totalNaoEssenciais = 0;

  for (const despesa of despesasDoMes) {
    if (despesa.essencial) {
      totalEssenciais += despesa.valorDespesa;
    } else {
      totalNaoEssenciais += despesa.valorDespesa;
    }
  }

  totalEssenciais = arredondarMoeda(totalEssenciais);
  totalNaoEssenciais = arredondarMoeda(totalNaoEssenciais);
  const totalGasto = arredondarMoeda(totalEssenciais + totalNaoEssenciais);

  if (totalGasto <= 0) {
    return {
      totalGasto: 0,
      totalEssenciais: 0,
      totalNaoEssenciais: 0,
      percentualEssenciais: 0,
      percentualNaoEssenciais: 0,
    };
  }

  const percentualEssenciais = Math.round((totalEssenciais / totalGasto) * 100);
  const percentualNaoEssenciais = 100 - percentualEssenciais;

  return {
    totalGasto,
    totalEssenciais,
    totalNaoEssenciais,
    percentualEssenciais,
    percentualNaoEssenciais,
  };
}

/**
 * Avalia teto conforme RF09: alerta quando teto configurado (> 0) é atingido ou ultrapassado (>=).
 */
export function avaliarTeto(
  teto: number,
  totalAtual: number,
  totalProjetado: number
): AvaliacaoTeto {
  const tetoNormalizado = arredondarMoeda(Math.max(0, teto));
  const atualNormalizado = arredondarMoeda(Math.max(0, totalAtual));
  const projetadoNormalizado = arredondarMoeda(Math.max(0, totalProjetado));

  if (tetoNormalizado <= 0) {
    return {
      teto: 0,
      totalAtual: atualNormalizado,
      totalProjetado: projetadoNormalizado,
      percentualProjetado: 0,
      valorExcedido: 0,
      status: 'SEM_TETO',
      disparaAlerta: false,
    };
  }

  const percentualProjetado = Math.round((projetadoNormalizado / tetoNormalizado) * 100);
  let status: StatusTeto = 'OK';
  let valorExcedido = 0;

  if (projetadoNormalizado > tetoNormalizado) {
    status = 'ULTRAPASSADO';
    valorExcedido = arredondarMoeda(projetadoNormalizado - tetoNormalizado);
  } else if (projetadoNormalizado === tetoNormalizado) {
    status = 'ATINGIDO';
  }

  return {
    teto: tetoNormalizado,
    totalAtual: atualNormalizado,
    totalProjetado: projetadoNormalizado,
    percentualProjetado,
    valorExcedido,
    status,
    disparaAlerta: status === 'ATINGIDO' || status === 'ULTRAPASSADO',
  };
}

/**
 * Calcula o impacto em tempo real de uma despesa (nova ou em edição) no teto da categoria
 * e no teto global do mês da despesa (RF09, RNF03, RD06).
 */
export function calcularImpactoTetoDespesa(
  parametros: ParametrosCalculoImpactoTeto
): ImpactoTetoDespesa {
  const mesReferencia = extrairMesReferencia(parametros.dataDespesa);
  const valorIncremento = Math.max(0, arredondarMoeda(parametros.valorDespesa));

  const despesasBaseMes = parametros.despesas.filter(
    (despesa) =>
      extrairMesReferencia(despesa.dataDespesa) === mesReferencia &&
      despesa.idDespesa !== parametros.idDespesaEmEdicao
  );

  const totalGlobalAtual = arredondarMoeda(
    despesasBaseMes.reduce((soma, despesa) => soma + despesa.valorDespesa, 0)
  );
  const totalGlobalProjetado = arredondarMoeda(totalGlobalAtual + valorIncremento);
  const global = avaliarTeto(
    parametros.tetoGastosGlobal,
    totalGlobalAtual,
    totalGlobalProjetado
  );

  const categoriaEncontrada = parametros.categorias.find(
    (categoria) => categoria.idCategoria === parametros.idCategoria
  );

  let avaliacaoCategoria: AvaliacaoTeto | null = null;
  if (categoriaEncontrada) {
    const totalCategoriaAtual = arredondarMoeda(
      despesasBaseMes
        .filter((despesa) => despesa.idCategoria === categoriaEncontrada.idCategoria)
        .reduce((soma, despesa) => soma + despesa.valorDespesa, 0)
    );
    const totalCategoriaProjetado = arredondarMoeda(totalCategoriaAtual + valorIncremento);
    avaliacaoCategoria = avaliarTeto(
      categoriaEncontrada.limiteMensal,
      totalCategoriaAtual,
      totalCategoriaProjetado
    );
  }

  return {
    mesReferencia,
    categoriaNome: categoriaEncontrada?.nomeCategoria ?? null,
    categoria: avaliacaoCategoria,
    global,
    requerConfirmacao: Boolean(avaliacaoCategoria?.disparaAlerta || global.disparaAlerta),
  };
}

function resolverStatusTeto(
  teto: number,
  atingido: boolean,
  ultrapassado: boolean
): StatusTeto {
  if (teto <= 0) {
    return 'SEM_TETO';
  }
  if (ultrapassado) {
    return 'ULTRAPASSADO';
  }
  if (atingido) {
    return 'ATINGIDO';
  }
  return 'OK';
}

export function mapearValidacaoTetoParaImpacto(
  resposta: ValidacaoTetoDespesaResponse
): ImpactoTetoDespesa {
  const limiteCategoria = arredondarMoeda(Math.max(0, Number(resposta.limiteCategoria ?? 0)));
  const statusCategoria = resolverStatusTeto(
    limiteCategoria,
    Boolean(resposta.tetoCategoriaAtingido),
    Boolean(resposta.tetoCategoriaUltrapassado)
  );
  const avaliacaoCategoria: AvaliacaoTeto | null =
    resposta.idCategoria || resposta.nomeCategoria
      ? {
          teto: limiteCategoria,
          totalAtual: arredondarMoeda(Math.max(0, Number(resposta.gastoAtualCategoria ?? 0))),
          totalProjetado: arredondarMoeda(
            Math.max(0, Number(resposta.gastoProjetadoCategoria ?? 0))
          ),
          percentualProjetado: Math.round(Number(resposta.percentualCategoria) || 0),
          valorExcedido: arredondarMoeda(Math.max(0, Number(resposta.excessoCategoria ?? 0))),
          status: statusCategoria,
          disparaAlerta: statusCategoria === 'ATINGIDO' || statusCategoria === 'ULTRAPASSADO',
        }
      : null;

  const tetoGlobal = arredondarMoeda(Math.max(0, Number(resposta.tetoGlobal ?? 0)));
  const statusGlobal = resolverStatusTeto(
    tetoGlobal,
    Boolean(resposta.tetoGlobalAtingido),
    Boolean(resposta.tetoGlobalUltrapassado)
  );
  const avaliacaoGlobal: AvaliacaoTeto = {
    teto: tetoGlobal,
    totalAtual: arredondarMoeda(Math.max(0, Number(resposta.gastoAtualGlobal ?? 0))),
    totalProjetado: arredondarMoeda(Math.max(0, Number(resposta.gastoProjetadoGlobal ?? 0))),
    percentualProjetado: Math.round(Number(resposta.percentualGlobal) || 0),
    valorExcedido: arredondarMoeda(Math.max(0, Number(resposta.excessoGlobal ?? 0))),
    status: statusGlobal,
    disparaAlerta: statusGlobal === 'ATINGIDO' || statusGlobal === 'ULTRAPASSADO',
  };

  return {
    mesReferencia: String(resposta.mesReferencia ?? ''),
    categoriaNome: resposta.nomeCategoria || null,
    categoria: avaliacaoCategoria,
    global: avaliacaoGlobal,
    requerConfirmacao: Boolean(resposta.requerConfirmacao),
  };
}

/**
 * Projeção de regularização (RF24): valor excedido dividido pelo número de meses (>= 1).
 */
export function calcularProjecaoRegularizacao(
  valorExcedido: number,
  numeroMeses: number
): ProjecaoRegularizacao {
  const mesesValidos = Number.isFinite(numeroMeses)
    ? Math.min(MESES_REGULARIZACAO_MAX, Math.max(MESES_REGULARIZACAO_MIN, Math.floor(numeroMeses)))
    : MESES_REGULARIZACAO_PADRAO;

  const excedidoSeguro = Math.max(0, arredondarMoeda(valorExcedido));
  const corteMensalSugerido =
    excedidoSeguro > 0 ? arredondarMoeda(excedidoSeguro / mesesValidos) : 0;

  return {
    valorExcedido: excedidoSeguro,
    numeroMeses: mesesValidos,
    corteMensalSugerido,
  };
}

/**
 * Calcula alertas ativos de teto atingido/ultrapassado no mês selecionado (RF09 — calculado no momento, não persistido).
 */
export function calcularAlertasTetoDoMes(
  despesasDoMes: readonly Despesa[],
  categorias: readonly Categoria[],
  tetoGastosGlobal: number
): readonly AlertaTetoAtivo[] {
  const alertas: AlertaTetoAtivo[] = [];
  const totalGlobal = arredondarMoeda(
    despesasDoMes.reduce((soma, despesa) => soma + despesa.valorDespesa, 0)
  );

  const avaliacaoGlobal = avaliarTeto(tetoGastosGlobal, totalGlobal, totalGlobal);
  if (avaliacaoGlobal.status === 'ATINGIDO' || avaliacaoGlobal.status === 'ULTRAPASSADO') {
    alertas.push({
      tipo: 'GLOBAL',
      titulo: 'Teto mensal global',
      totalGasto: totalGlobal,
      teto: avaliacaoGlobal.teto,
      valorExcedido: avaliacaoGlobal.valorExcedido,
      status: avaliacaoGlobal.status,
    });
  }

  for (const categoria of categorias) {
    if (categoria.limiteMensal <= 0) {
      continue;
    }

    const totalCategoria = arredondarMoeda(
      despesasDoMes
        .filter((despesa) => despesa.idCategoria === categoria.idCategoria)
        .reduce((soma, despesa) => soma + despesa.valorDespesa, 0)
    );
    const avaliacaoCategoria = avaliarTeto(categoria.limiteMensal, totalCategoria, totalCategoria);

    if (avaliacaoCategoria.status === 'ATINGIDO' || avaliacaoCategoria.status === 'ULTRAPASSADO') {
      alertas.push({
        tipo: 'CATEGORIA',
        titulo: `Categoria ${categoria.nomeCategoria}`,
        totalGasto: totalCategoria,
        teto: avaliacaoCategoria.teto,
        valorExcedido: avaliacaoCategoria.valorExcedido,
        status: avaliacaoCategoria.status,
      });
    }
  }

  return alertas;
}

/**
 * Filtra despesas combinando mês, pessoa/pet, categoria, classificação e uma tag por vez (RF11).
 */
export function filtrarDespesas(
  despesas: readonly Despesa[],
  filtro: FiltroExtratoDespesas
): readonly Despesa[] {
  const tagNormalizada = filtro.tag ? normalizarTag(filtro.tag) : '';

  return despesas
    .filter((despesa) => {
      if (filtro.mesReferencia && extrairMesReferencia(despesa.dataDespesa) !== filtro.mesReferencia) {
        return false;
      }

      if (filtro.vinculo === VINCULO_PROPRIO_USUARIO && despesa.idDependente) {
        return false;
      }

      if (
        filtro.vinculo &&
        filtro.vinculo !== VINCULO_PROPRIO_USUARIO &&
        despesa.idDependente !== filtro.vinculo
      ) {
        return false;
      }

      if (filtro.idCategoria && despesa.idCategoria !== filtro.idCategoria) {
        return false;
      }

      if (filtro.classificacao === 'ESSENCIAL' && !despesa.essencial) {
        return false;
      }

      if (filtro.classificacao === 'NAO_ESSENCIAL' && despesa.essencial) {
        return false;
      }

      if (
        tagNormalizada &&
        !despesa.tags.some((tag) => normalizarTag(tag) === tagNormalizada)
      ) {
        return false;
      }

      return true;
    })
    .sort((primeira, segunda) => segunda.dataDespesa.localeCompare(primeira.dataDespesa));
}

/**
 * Monta a série dos últimos 6 meses (RF23) a partir dos resumos mensais,
 * usando despesas lançadas quando não houver resumo fechado para o mês.
 */
export function construirEvolucaoSeisMeses(
  mesFinal: string,
  resumosMensais: readonly ResumoMensal[],
  despesas: readonly Despesa[],
  tetoGastosGlobal: number
): readonly PontoEvolucaoMensal[] {
  const meses = listarUltimosMesesReferencia(mesFinal, LIMITE_MESES_EVOLUCAO);
  const resumosPorMes = new Map(resumosMensais.map((resumo) => [resumo.mesReferencia, resumo]));

  return meses.map((mesReferencia) => {
    const resumo = resumosPorMes.get(mesReferencia);
    const despesasDoMes = despesas.filter(
      (despesa) => extrairMesReferencia(despesa.dataDespesa) === mesReferencia
    );

    if (resumo && despesasDoMes.length === 0) {
      const totalDespesas = arredondarMoeda(resumo.totalDespesas);
      return {
        mesReferencia,
        rotuloCurto: formatarMesCurto(mesReferencia),
        totalEssenciais: arredondarMoeda(resumo.totalEssenciais),
        totalNaoEssenciais: arredondarMoeda(resumo.totalNaoEssenciais),
        totalDespesas,
        ultrapassaTeto: tetoGastosGlobal > 0 && totalDespesas >= tetoGastosGlobal,
      };
    }

    const balanco = calcularBalancoMensal(despesasDoMes);
    return {
      mesReferencia,
      rotuloCurto: formatarMesCurto(mesReferencia),
      totalEssenciais: balanco.totalEssenciais,
      totalNaoEssenciais: balanco.totalNaoEssenciais,
      totalDespesas: balanco.totalGasto,
      ultrapassaTeto: tetoGastosGlobal > 0 && balanco.totalGasto >= tetoGastosGlobal,
    };
  });
}

export function extrairTagsDisponiveis(despesas: readonly Despesa[]): readonly string[] {
  const tagsUnicas = new Set<string>();
  for (const despesa of despesas) {
    for (const tag of despesa.tags) {
      const normalizada = normalizarTag(tag);
      if (normalizada) {
        tagsUnicas.add(normalizada);
      }
    }
  }
  return Array.from(tagsUnicas).sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

export function listarOpcoesMeses(
  mesAtual: string,
  despesas: readonly Despesa[],
  resumosMensais: readonly ResumoMensal[]
): readonly OpcaoSelecao[] {
  const mesesUnicos = new Set<string>(listarUltimosMesesReferencia(mesAtual, LIMITE_MESES_EVOLUCAO));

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
