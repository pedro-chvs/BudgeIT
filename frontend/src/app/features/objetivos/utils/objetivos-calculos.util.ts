import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { PRAZOS_OBJETIVO, PrazoObjetivo, ResumoMensal } from '../../../core/models';
import {
  CategoriaObjetivoEnum,
  InfoPrazoObjetivo,
  ObjetivoApiDto,
  ObjetivoExibicao,
  ObjetivoRegistro,
  OPCOES_CATEGORIA_OBJETIVO,
  ResumoPoupanca,
} from '../models/objetivos-feature.model';

const DIVISOR_CENTAVOS = 100;
const MAX_DIGITOS_VALOR_MONETARIO = 11;
const PERCENTUAL_MAXIMO_VISUAL = 100;

export interface ValorMonetarioFormatado {
  readonly texto: string;
  readonly valor: number;
}

const FORMATADOR_MOEDA_BRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const MAPA_LABEL_POR_CODIGO: Readonly<Record<CategoriaObjetivoEnum, string>> =
  OPCOES_CATEGORIA_OBJETIVO.reduce(
    (acc, item) => ({ ...acc, [item.codigo]: item.label }),
    {} as Record<CategoriaObjetivoEnum, string>
  );

function normalizarTextoComparacao(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function arredondarMoeda(valor: number): number {
  if (!Number.isFinite(valor)) {
    return 0;
  }

  const arredondado = Math.round((valor + Number.EPSILON) * 100) / 100;
  return Object.is(arredondado, -0) ? 0 : arredondado;
}

export function formatarMoedaBr(valor: number): string {
  const numeroSeguro = arredondarMoeda(valor);
  return FORMATADOR_MOEDA_BRL.format(numeroSeguro).replace(/\u00a0/g, ' ');
}

export function mascararInputMoedaBrl(valorBruto: string): ValorMonetarioFormatado {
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

export function valorMonetarioPositivoValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const valorBruto = control.value;
    if (typeof valorBruto !== 'string' || valorBruto.trim().length === 0) {
      return { required: true };
    }

    const numero = converterTextoMoedaParaNumero(valorBruto);
    return numero > 0 ? null : { valorDeveSerPositivo: true };
  };
}

export function normalizarCategoriaObjetivo(
  valor: string | null | undefined
): CategoriaObjetivoEnum {
  if (!valor || valor.trim().length === 0) {
    return 'SEGURANCA_E_DIVIDAS';
  }

  const chaveNormalizada = normalizarTextoComparacao(valor);
  const encontrada = OPCOES_CATEGORIA_OBJETIVO.find(
    (opcao) =>
      opcao.codigo === chaveNormalizada ||
      normalizarTextoComparacao(opcao.label) === chaveNormalizada
  );

  return encontrada ? encontrada.codigo : 'SEGURANCA_E_DIVIDAS';
}

export function obterLabelCategoriaObjetivo(codigo: CategoriaObjetivoEnum): string {
  return MAPA_LABEL_POR_CODIGO[codigo] ?? OPCOES_CATEGORIA_OBJETIVO[0].label;
}

export function obterMesesDoPrazo(prazo: PrazoObjetivo): number {
  const opcao = PRAZOS_OBJETIVO.find((item) => item.codigo === prazo);
  return opcao ? opcao.meses : PRAZOS_OBJETIVO[0].meses;
}

export function calcularDataLimitePorMeses(meses: number, dataBase = new Date()): string {
  const anoBase = dataBase.getFullYear();
  const mesBase = dataBase.getMonth();
  const diaBase = dataBase.getDate();

  const totalMesesDestino = mesBase + meses;
  const anoDestino = anoBase + Math.floor(totalMesesDestino / 12);
  const mesDestino = ((totalMesesDestino % 12) + 12) % 12;

  // Ajusta para o último dia válido do mês de destino quando o dia base não existe (ex.: 31/01 + 1 mês)
  const ultimoDiaMesDestino = new Date(anoDestino, mesDestino + 1, 0).getDate();
  const diaFinal = Math.min(diaBase, ultimoDiaMesDestino);

  const anoFormatado = String(anoDestino).padStart(4, '0');
  const mesFormatado = String(mesDestino + 1).padStart(2, '0');
  const diaFormatado = String(diaFinal).padStart(2, '0');

  return `${anoFormatado}-${mesFormatado}-${diaFormatado}`;
}

export function converterPrazoParaDataLimite(
  prazo: PrazoObjetivo,
  dataBase = new Date()
): string {
  return calcularDataLimitePorMeses(obterMesesDoPrazo(prazo), dataBase);
}

function parsearDataIsoLocal(dataIso: string): Date | null {
  const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(dataIso.trim());
  if (!partes) {
    return null;
  }

  const ano = Number(partes[1]);
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);
  const data = new Date(ano, mes - 1, dia);

  const dataValida =
    data.getFullYear() === ano && data.getMonth() === mes - 1 && data.getDate() === dia;

  return dataValida ? data : null;
}

export function formatarDataBr(dataIso: string): string {
  const data = parsearDataIsoLocal(dataIso);
  if (!data) {
    return dataIso;
  }

  const dia = String(data.getDate()).padStart(2, '0');
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const ano = String(data.getFullYear()).padStart(4, '0');
  return `${dia}/${mes}/${ano}`;
}

export function calcularInfoPrazo(dataLimite: string, dataBase = new Date()): InfoPrazoObjetivo {
  const dataFormatada = formatarDataBr(dataLimite);
  const dataAlvo = parsearDataIsoLocal(dataLimite);

  if (!dataAlvo) {
    return {
      dataLimiteFormatada: dataFormatada,
      mesesRestantes: 0,
      status: 'ENCERRADO',
      descricaoRestante: 'prazo encerrado',
      textoCompleto: `Prazo: ${dataFormatada} • prazo encerrado`,
    };
  }

  const hoje = new Date(dataBase.getFullYear(), dataBase.getMonth(), dataBase.getDate());
  if (dataAlvo.getTime() < hoje.getTime()) {
    return {
      dataLimiteFormatada: dataFormatada,
      mesesRestantes: 0,
      status: 'ENCERRADO',
      descricaoRestante: 'prazo encerrado',
      textoCompleto: `Prazo: ${dataFormatada} • prazo encerrado`,
    };
  }

  let meses =
    (dataAlvo.getFullYear() - hoje.getFullYear()) * 12 + (dataAlvo.getMonth() - hoje.getMonth());
  if (dataAlvo.getDate() < hoje.getDate()) {
    meses -= 1;
  }

  const mesesSeguro = Math.max(0, meses);
  if (mesesSeguro === 0) {
    return {
      dataLimiteFormatada: dataFormatada,
      mesesRestantes: 0,
      status: 'MENOS_DE_UM_MES',
      descricaoRestante: 'menos de 1 mês',
      textoCompleto: `Prazo: ${dataFormatada} • menos de 1 mês`,
    };
  }

  const descricaoRestante =
    mesesSeguro === 1 ? 'falta 1 mês' : `faltam ${mesesSeguro} meses`;

  return {
    dataLimiteFormatada: dataFormatada,
    mesesRestantes: mesesSeguro,
    status: 'EM_ANDAMENTO',
    descricaoRestante,
    textoCompleto: `Prazo: ${dataFormatada} • ${descricaoRestante}`,
  };
}

/**
 * Adapta respostas no contrato oficial PRJ4, rótulos de listas-fechadas
 * ou atributos legados do esqueleto Objetivo.java para o modelo canônico da feature.
 */
export function adaptarObjetivoDto(dto: ObjetivoApiDto): ObjetivoRegistro {
  const idObjetivo = String(dto.idObjetivo ?? dto.id ?? '').trim();
  const categoriaObjetivo = normalizarCategoriaObjetivo(dto.categoriaObjetivo ?? dto.nome);
  const valorObjetivoBruto = Number(dto.valorObjetivo ?? 0);
  const valorGuardadoBruto = Number(dto.valorGuardado ?? dto.valorAcumulado ?? 0);
  const dataLimite = String(dto.dataLimite ?? dto.prazo ?? '').trim();
  const motivo = String(dto.motivo ?? dto.motivacao ?? '').trim();

  return {
    idObjetivo,
    categoriaObjetivo,
    valorObjetivo: arredondarMoeda(Math.max(0, valorObjetivoBruto)),
    valorGuardado: arredondarMoeda(Math.max(0, valorGuardadoBruto)),
    dataLimite,
    motivo,
    objetivoFinal: Boolean(dto.objetivoFinal),
  };
}

/**
 * RD05: Total poupado é a soma do valor poupado em cada mês (pode ser negativo).
 */
export function calcularTotalPoupado(resumosMensais: readonly ResumoMensal[]): number {
  const soma = resumosMensais.reduce((acc, resumo) => acc + resumo.valorPoupado, 0);
  return arredondarMoeda(soma);
}

/**
 * RF21 + RD05 + RD07: Calcula total poupado, total distribuído nos objetivos e poupado livre.
 */
export function calcularResumoPoupanca(
  resumosMensais: readonly ResumoMensal[],
  objetivos: readonly ObjetivoRegistro[]
): ResumoPoupanca {
  const totalPoupado = calcularTotalPoupado(resumosMensais);
  const totalDistribuido = arredondarMoeda(
    objetivos.reduce((acc, item) => acc + Math.max(0, item.valorGuardado), 0)
  );
  const poupadoLivre = arredondarMoeda(Math.max(0, totalPoupado - totalDistribuido));

  return {
    totalPoupado,
    totalDistribuido,
    poupadoLivre,
    totalPoupadoNegativo: totalPoupado < 0,
    possuiPoupadoLivre: totalPoupado > 0 && poupadoLivre > 0,
  };
}

export function calcularObjetivoExibicao(
  objetivo: ObjetivoRegistro,
  dataBase = new Date()
): ObjetivoExibicao {
  const percentualBruto =
    objetivo.valorObjetivo > 0 ? (objetivo.valorGuardado / objetivo.valorObjetivo) * 100 : 0;
  const percentualProgresso = Math.min(
    PERCENTUAL_MAXIMO_VISUAL,
    Math.max(0, Math.round(percentualBruto))
  );
  const valorFaltante = arredondarMoeda(
    Math.max(0, objetivo.valorObjetivo - objetivo.valorGuardado)
  );
  const atingido = objetivo.valorObjetivo > 0 && objetivo.valorGuardado >= objetivo.valorObjetivo;

  return {
    objetivo,
    nomeCategoria: obterLabelCategoriaObjetivo(objetivo.categoriaObjetivo),
    percentualProgresso,
    valorFaltante,
    atingido,
    prazoInfo: calcularInfoPrazo(objetivo.dataLimite, dataBase),
  };
}

/**
 * RD08: Garante que exista no máximo um objetivo com objetivoFinal = true.
 */
export function garantirObjetivoFinalUnico(
  objetivos: readonly ObjetivoRegistro[],
  idPreferencial?: string | null
): readonly ObjetivoRegistro[] {
  if (objetivos.length === 0) {
    return [];
  }

  if (idPreferencial && objetivos.some((item) => item.idObjetivo === idPreferencial)) {
    return objetivos.map((item) => ({
      ...item,
      objetivoFinal: item.idObjetivo === idPreferencial,
    }));
  }

  let jaMarcouPrincipal = false;
  return objetivos.map((item) => {
    if (item.objetivoFinal && !jaMarcouPrincipal) {
      jaMarcouPrincipal = true;
      return item;
    }

    if (item.objetivoFinal) {
      return { ...item, objetivoFinal: false };
    }

    return item;
  });
}

/**
 * RF21 + RD07: Valida o valor a adicionar garantindo valor > 0 e respeito estrito ao poupado livre.
 */
export function validarAporteObjetivo(
  valor: number,
  resumoPoupanca: ResumoPoupanca
): string | null {
  if (!resumoPoupanca.possuiPoupadoLivre) {
    return 'Não há poupado livre disponível para distribuir aos objetivos.';
  }

  if (!Number.isFinite(valor) || valor <= 0) {
    return 'Informe um valor maior que zero.';
  }

  const valorArredondado = arredondarMoeda(valor);
  const somaProjetada = arredondarMoeda(resumoPoupanca.totalDistribuido + valorArredondado);

  if (
    valorArredondado > resumoPoupanca.poupadoLivre ||
    somaProjetada > resumoPoupanca.totalPoupado
  ) {
    return `O valor não pode ultrapassar o poupado livre disponível (${formatarMoedaBr(
      resumoPoupanca.poupadoLivre
    )}).`;
  }

  return null;
}
