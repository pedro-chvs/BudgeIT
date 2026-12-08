import {
  Categoria,
  Dependente,
  Despesa,
  normalizarGenero,
  normalizarGeneroPet,
  normalizarGrauParentesco,
  normalizarTipoAnimal,
  normalizarTipoDependente,
  obterLabelGenero,
  obterLabelGeneroPet,
  obterLabelGrauParentesco,
  obterLabelTipoAnimal,
  ResumoMensal,
} from '../../../core/models';
import {
  CardDependenteView,
  DespesaDependenteItem,
  OpcaoMesDependentes,
  ResumoDependentesMes,
  SegmentoDespesaPessoa,
} from '../models/dependentes-feature.model';

export const LIMITE_MESES_HISTORICO_DEPENDENTES = 6;
export const MAX_TAMANHO_NOME_DEPENDENTE = 80;

const DIVISOR_CENTAVOS = 100;
const MAX_DIGITOS_VALOR_MONETARIO = 11;
const TOTAL_VARIANTES_COR_SEGMENTO = 5;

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
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export interface ValorMonetarioMascarado {
  readonly texto: string;
  readonly valor: number;
}

export function arredondarMoeda(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

export function formatarMoedaBr(valor: number): string {
  const seguro = Number.isFinite(valor) ? valor : 0;
  return FORMATADOR_MOEDA_BR.format(seguro).replace(/\u00a0/g, ' ');
}

export function mascararInputMoedaBrl(valorBruto: string): ValorMonetarioMascarado {
  const digitos = valorBruto.replace(/\D/g, '').slice(0, MAX_DIGITOS_VALOR_MONETARIO);
  if (digitos.length === 0) {
    return { texto: '', valor: 0 };
  }

  const valor = arredondarMoeda(Number(digitos) / DIVISOR_CENTAVOS);
  return {
    texto: formatarMoedaBr(valor),
    valor,
  };
}

export function converterTextoMoedaParaNumero(texto: string): number {
  const digitos = texto.replace(/\D/g, '').slice(0, MAX_DIGITOS_VALOR_MONETARIO);
  if (digitos.length === 0) {
    return 0;
  }

  return arredondarMoeda(Number(digitos) / DIVISOR_CENTAVOS);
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
  quantidade: number = LIMITE_MESES_HISTORICO_DEPENDENTES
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

export function listarOpcoesMesesDependentes(
  mesAtual: string,
  despesas: readonly Despesa[],
  resumosMensais: readonly ResumoMensal[]
): readonly OpcaoMesDependentes[] {
  const mesesUnicos = new Set<string>(
    listarUltimosMesesReferencia(mesAtual, LIMITE_MESES_HISTORICO_DEPENDENTES)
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

export interface DependenteArmazenadoLegado {
  readonly idDependente?: string;
  readonly nomeDependente?: string;
  readonly tipoDependente?: string | null;
  readonly naturezaDependente?: string | null;
  readonly grauParentesco?: string | null;
  readonly tipoAnimal?: string | null;
  readonly genero?: string | null;
  readonly generoPet?: string | null;
  readonly gastosFixosMensais?: number | string;
}

export function obterResumoMetadadosDependente(dependente: Dependente): string {
  if (dependente.tipoDependente === 'PESSOA') {
    const partes: string[] = ['Pessoa'];
    const labelParentesco = obterLabelGrauParentesco(dependente.grauParentesco);
    if (labelParentesco) {
      partes.push(labelParentesco);
    }
    const labelGenero = obterLabelGenero(dependente.genero);
    if (labelGenero) {
      partes.push(labelGenero);
    }
    return partes.join(' • ');
  }

  const partes: string[] = ['Animal doméstico'];
  const labelAnimal = obterLabelTipoAnimal(dependente.tipoAnimal);
  if (labelAnimal) {
    partes.push(labelAnimal);
  }
  const labelGeneroPet = obterLabelGeneroPet(dependente.generoPet);
  if (labelGeneroPet) {
    partes.push(labelGeneroPet);
  }
  return partes.join(' • ');
}

/**
 * Normaliza registros de Dependente vindos do contrato PRJ4 ou de snapshots legados no localStorage
 * (ex.: tipoDependente FILHO|CONJUGE|OUTRO, naturezaDependente e rótulos acentuados).
 */
export function normalizarDependenteArmazenado(origem: Dependente | DependenteArmazenadoLegado): Dependente {
  const legado = origem as DependenteArmazenadoLegado;
  const tipo =
    normalizarTipoDependente(legado.tipoDependente, {
      naturezaDependente: legado.naturezaDependente,
      tipoAnimal: legado.tipoAnimal,
      generoPet: legado.generoPet,
    }) ?? 'PESSOA';

  const gastosBrutos = Number(legado.gastosFixosMensais ?? 0);

  return {
    idDependente: String(legado.idDependente ?? '').trim(),
    nomeDependente: String(legado.nomeDependente ?? '').trim(),
    tipoDependente: tipo,
    grauParentesco: tipo === 'PESSOA' ? normalizarGrauParentesco(legado.grauParentesco) : null,
    tipoAnimal: tipo === 'PET' ? normalizarTipoAnimal(legado.tipoAnimal) : null,
    genero: tipo === 'PESSOA' ? normalizarGenero(legado.genero) : null,
    generoPet: tipo === 'PET' ? normalizarGeneroPet(legado.generoPet) : null,
    gastosFixosMensais: arredondarMoeda(Math.max(0, Number.isFinite(gastosBrutos) ? gastosBrutos : 0)),
  };
}

/**
 * Calcula indicadores do mês e distribuição de despesas por pessoa/pet.
 * RD06: gastosFixosMensais entra EXCLUSIVAMENTE no campo informativo gastosFixosDependentes
 * e NUNCA nos totais de despesas, percentuais ou segmentos de gasto do mês.
 */
export function calcularResumoDependentesMes(
  despesasDoMes: readonly Despesa[],
  dependentes: readonly Dependente[],
  primeiroNomeUsuario: string
): ResumoDependentesMes {
  const totalDespesasNoMes = arredondarMoeda(
    despesasDoMes.reduce((soma, despesa) => soma + despesa.valorDespesa, 0)
  );

  const gastoUsuarioNoMes = arredondarMoeda(
    despesasDoMes
      .filter((despesa) => !despesa.idDependente)
      .reduce((soma, despesa) => soma + despesa.valorDespesa, 0)
  );

  const gastosPorDependente = new Map<string, number>();
  let gastoDependentesNoMes = 0;

  for (const despesa of despesasDoMes) {
    if (!despesa.idDependente) {
      continue;
    }

    gastoDependentesNoMes += despesa.valorDespesa;
    const acumulado = gastosPorDependente.get(despesa.idDependente) ?? 0;
    gastosPorDependente.set(despesa.idDependente, arredondarMoeda(acumulado + despesa.valorDespesa));
  }

  gastoDependentesNoMes = arredondarMoeda(gastoDependentesNoMes);

  const percentualDependentesNoTotal =
    totalDespesasNoMes > 0 ? Math.round((gastoDependentesNoMes / totalDespesasNoMes) * 100) : 0;

  const gastosFixosDependentes = arredondarMoeda(
    dependentes.reduce((soma, dep) => soma + dep.gastosFixosMensais, 0)
  );

  const nomeSeguro = primeiroNomeUsuario.trim() || 'Você';
  const segmentos: SegmentoDespesaPessoa[] = [
    {
      id: 'usuario',
      nomeCurto: nomeSeguro,
      rotuloLegenda: `${nomeSeguro} (você)`,
      valorGasto: gastoUsuarioNoMes,
      percentual:
        totalDespesasNoMes > 0 ? Math.round((gastoUsuarioNoMes / totalDespesasNoMes) * 100) : 0,
      isUsuario: true,
      varianteCor: 0,
    },
  ];

  dependentes.forEach((dependente, indice) => {
    const valorGasto = gastosPorDependente.get(dependente.idDependente) ?? 0;
    segmentos.push({
      id: dependente.idDependente,
      nomeCurto: dependente.nomeDependente,
      rotuloLegenda: dependente.nomeDependente,
      valorGasto,
      percentual:
        totalDespesasNoMes > 0 ? Math.round((valorGasto / totalDespesasNoMes) * 100) : 0,
      isUsuario: false,
      varianteCor: ((indice + 1) % (TOTAL_VARIANTES_COR_SEGMENTO - 1)) + 1,
    });
  });

  return {
    totalDependentes: dependentes.length,
    gastoDependentesNoMes,
    totalDespesasNoMes,
    percentualDependentesNoTotal,
    gastosFixosDependentes,
    segmentosPorPessoa: segmentos,
  };
}

export function montarCardsDependentes(
  dependentes: readonly Dependente[],
  despesasDoMes: readonly Despesa[]
): readonly CardDependenteView[] {
  return dependentes.map((dependente) => {
    const gastoNoMes = arredondarMoeda(
      despesasDoMes
        .filter((despesa) => despesa.idDependente === dependente.idDependente)
        .reduce((soma, despesa) => soma + despesa.valorDespesa, 0)
    );

    return {
      dependente,
      metadadosResumo: obterResumoMetadadosDependente(dependente),
      gastoNoMes,
    };
  });
}

export function montarDespesasDependentes(
  despesasDoMes: readonly Despesa[],
  categorias: readonly Categoria[],
  dependentes: readonly Dependente[]
): readonly DespesaDependenteItem[] {
  const nomesCategorias = new Map(
    categorias.map((categoria) => [categoria.idCategoria, categoria.nomeCategoria])
  );
  const nomesDependentes = new Map(
    dependentes.map((dependente) => [dependente.idDependente, dependente.nomeDependente])
  );

  return despesasDoMes
    .filter((despesa) => Boolean(despesa.idDependente))
    .sort((primeira, segunda) => segunda.dataDespesa.localeCompare(primeira.dataDespesa))
    .map((despesa) => ({
      despesa,
      nomeCategoria: nomesCategorias.get(despesa.idCategoria) ?? 'Categoria',
      nomeDependente: despesa.idDependente
        ? (nomesDependentes.get(despesa.idDependente) ?? 'Dependente')
        : 'Dependente',
    }));
}
