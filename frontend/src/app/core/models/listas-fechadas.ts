export interface OpcaoListaFechada<T extends string = string> {
  readonly valor: T;
  readonly label: string;
}

export const OPCOES_TIPO_RENDA = [
  { valor: 'FIXA', label: 'Fixa' },
  { valor: 'VARIAVEL', label: 'Variável' },
] as const;

export type TipoRenda = (typeof OPCOES_TIPO_RENDA)[number]['valor'];

export const TIPOS_RENDA = OPCOES_TIPO_RENDA.map((opcao) => opcao.valor) as readonly TipoRenda[];

export const OPCOES_TIPO_DEPENDENTE = [
  { valor: 'PESSOA', label: 'Pessoa' },
  { valor: 'PET', label: 'Animal doméstico' },
] as const;

export type TipoDependente = (typeof OPCOES_TIPO_DEPENDENTE)[number]['valor'];

export const TIPOS_DEPENDENTE = OPCOES_TIPO_DEPENDENTE.map(
  (opcao) => opcao.valor
) as readonly TipoDependente[];

export const OPCOES_GENERO = [
  { valor: 'MASCULINO', label: 'Masculino' },
  { valor: 'FEMININO', label: 'Feminino' },
  { valor: 'NAO_BINARIO', label: 'Não-Binário' },
  { valor: 'OUTRO', label: 'Outro' },
  { valor: 'PREFIRO_NAO_INFORMAR', label: 'Prefiro não informar' },
] as const;

export type Genero = (typeof OPCOES_GENERO)[number]['valor'];

export type OpcaoGenero = OpcaoListaFechada<Genero>;

export const GENEROS = OPCOES_GENERO.map((opcao) => opcao.valor) as readonly Genero[];

export const OPCOES_GENERO_PET = [
  { valor: 'MACHO', label: 'Macho' },
  { valor: 'FEMEA', label: 'Fêmea' },
  { valor: 'OUTRO', label: 'Outro' },
] as const;

export type GeneroPet = (typeof OPCOES_GENERO_PET)[number]['valor'];

export const GENEROS_PET = OPCOES_GENERO_PET.map((opcao) => opcao.valor) as readonly GeneroPet[];

export const OPCOES_ESTADO_CIVIL = [
  { valor: 'SOLTEIRO', label: 'Solteiro(a)' },
  { valor: 'NAMORANDO', label: 'Namorando' },
  { valor: 'CASADO', label: 'Casado(a)' },
  { valor: 'DIVORCIADO', label: 'Divorciado(a)' },
  { valor: 'VIUVO', label: 'Viúvo(a)' },
  { valor: 'OUTROS', label: 'Outros' },
] as const;

export type EstadoCivil = (typeof OPCOES_ESTADO_CIVIL)[number]['valor'];

export const ESTADOS_CIVIS = OPCOES_ESTADO_CIVIL.map(
  (opcao) => opcao.valor
) as readonly EstadoCivil[];

export const OPCOES_GRAU_PARENTESCO = [
  { valor: 'CONJUGE', label: 'Cônjuge' },
  { valor: 'COMPANHEIRO', label: 'Companheiro(a)' },
  { valor: 'PAI', label: 'Pai' },
  { valor: 'MAE', label: 'Mãe' },
  { valor: 'FILHO', label: 'Filho(a)' },
  { valor: 'AVO', label: 'Avô(ó)' },
  { valor: 'NETO', label: 'Neto(a)' },
  { valor: 'BISAVO', label: 'Bisavô(ó)' },
  { valor: 'BISNETO', label: 'Bisneto(a)' },
  { valor: 'IRMAO', label: 'Irmão(ã)' },
  { valor: 'TIO', label: 'Tio(a)' },
  { valor: 'SOBRINHO', label: 'Sobrinho(a)' },
  { valor: 'PRIMO', label: 'Primo(a)' },
  { valor: 'TIO_AVO', label: 'Tio-avô(ó)' },
  { valor: 'SOBRINHO_NETO', label: 'Sobrinho-neto(a)' },
  { valor: 'SOGRO', label: 'Sogro(a)' },
  { valor: 'GENRO', label: 'Genro' },
  { valor: 'NORA', label: 'Nora' },
  { valor: 'PADRASTO', label: 'Padrasto' },
  { valor: 'MADRASTA', label: 'Madrasta' },
  { valor: 'ENTEADO', label: 'Enteado(a)' },
  { valor: 'CUNHADO', label: 'Cunhado(a)' },
] as const;

export type GrauParentesco = (typeof OPCOES_GRAU_PARENTESCO)[number]['valor'];

export const GRAUS_PARENTESCO = OPCOES_GRAU_PARENTESCO.map(
  (opcao) => opcao.valor
) as readonly GrauParentesco[];

export const OPCOES_TIPO_ANIMAL = [
  { valor: 'CACHORRO', label: 'Cachorro' },
  { valor: 'GATO', label: 'Gato' },
  { valor: 'PASSARO', label: 'Pássaro' },
  { valor: 'PEIXE', label: 'Peixe' },
  { valor: 'COELHO', label: 'Coelho' },
  { valor: 'HAMSTER', label: 'Hamster' },
  { valor: 'PORQUINHO_DA_INDIA', label: 'Porquinho-da-índia' },
  { valor: 'CAVALO', label: 'Cavalo' },
  { valor: 'BOI_VACA', label: 'Boi/Vaca' },
  { valor: 'PORCO', label: 'Porco' },
  { valor: 'CABRA', label: 'Cabra' },
  { valor: 'OVELHA', label: 'Ovelha' },
  { valor: 'GALINHA', label: 'Galinha' },
  { valor: 'TARTARUGA', label: 'Tartaruga' },
  { valor: 'JABUTI', label: 'Jabuti' },
  { valor: 'IGUANA', label: 'Iguana' },
  { valor: 'FURAO', label: 'Furão' },
  { valor: 'CHINCHILA', label: 'Chinchila' },
  { valor: 'OUTROS', label: 'Outros' },
] as const;

export type TipoAnimal = (typeof OPCOES_TIPO_ANIMAL)[number]['valor'];

export const TIPOS_ANIMAL = OPCOES_TIPO_ANIMAL.map((opcao) => opcao.valor) as readonly TipoAnimal[];

export const OPCOES_CATEGORIA_OBJETIVO = [
  { valor: 'SEGURANCA_E_DIVIDAS', label: 'Segurança e Dívidas' },
  { valor: 'MORADIA_E_BENS', label: 'Moradia e Bens' },
  { valor: 'MOBILIDADE', label: 'Mobilidade' },
  { valor: 'EDUCACAO_E_CARREIRA', label: 'Educação e Carreira' },
  { valor: 'FAMILIA_E_EVENTOS', label: 'Família e Eventos' },
  { valor: 'LAZER_E_VIAGENS', label: 'Lazer e Viagens' },
  { valor: 'SAUDE_E_BEM_ESTAR', label: 'Saúde e Bem-Estar' },
  { valor: 'NEGOCIOS_E_RENDA_EXTRA', label: 'Negócios e Renda Extra' },
] as const;

export type CategoriaObjetivo = (typeof OPCOES_CATEGORIA_OBJETIVO)[number]['valor'];

export const CATEGORIAS_OBJETIVO = OPCOES_CATEGORIA_OBJETIVO.map(
  (opcao) => opcao.valor
) as readonly CategoriaObjetivo[];

export interface OpcaoPrazoObjetivo {
  readonly codigo: PrazoObjetivo;
  readonly label: string;
  readonly meses: number;
}

export const PRAZOS_OBJETIVO = [
  { codigo: 'PRAZO_IMEDIATO', label: 'Prazo imediato (3m)', meses: 3 },
  { codigo: 'CURTO_PRAZO', label: 'Curto prazo (12m)', meses: 12 },
  { codigo: 'MEDIO_CURTO_PRAZO', label: 'Médio-curto prazo (24m)', meses: 24 },
  { codigo: 'MEDIO_PRAZO', label: 'Médio prazo (60m)', meses: 60 },
  { codigo: 'MEDIO_LONGO_PRAZO', label: 'Médio-longo prazo (120m)', meses: 120 },
  { codigo: 'LONGO_PRAZO', label: 'Longo prazo (240m)', meses: 240 },
] as const;

export type PrazoObjetivo = (typeof PRAZOS_OBJETIVO)[number]['codigo'];

export const UFS = [
  'AC',
  'AL',
  'AP',
  'AM',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MT',
  'MS',
  'MG',
  'PA',
  'PB',
  'PR',
  'PE',
  'PI',
  'RJ',
  'RN',
  'RS',
  'RO',
  'RR',
  'SC',
  'SP',
  'SE',
  'TO',
] as const;

export type Uf = (typeof UFS)[number];

export const CATEGORIAS_PADRAO = [
  'Moradia',
  'Alimentação',
  'Transporte',
  'Saúde',
  'Educação',
  'Lazer',
] as const;

export type CategoriaPadrao = (typeof CATEGORIAS_PADRAO)[number];

export interface ContextoLegadoTipoDependente {
  readonly naturezaDependente?: string | null;
  readonly tipoAnimal?: string | null;
  readonly generoPet?: string | null;
}

function normalizarChaveEnum(valor: string): string {
  return valor
    .trim()
    .replace(/\([^)]*\)/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function obterLabelOpcao<T extends string>(
  opcoes: readonly OpcaoListaFechada<T>[],
  valor: T | null | undefined
): string | null {
  if (!valor) {
    return null;
  }

  return opcoes.find((opcao) => opcao.valor === valor)?.label ?? null;
}

export function normalizarOpcaoEnum<T extends string>(
  opcoes: readonly OpcaoListaFechada<T>[],
  valor: string | null | undefined
): T | null {
  if (!valor || valor.trim().length === 0) {
    return null;
  }

  const chave = normalizarChaveEnum(valor);
  if (!chave) {
    return null;
  }

  const encontrada = opcoes.find(
    (opcao) => opcao.valor === chave || normalizarChaveEnum(opcao.label) === chave
  );

  return encontrada ? encontrada.valor : null;
}

export function obterLabelTipoRenda(valor: TipoRenda | null | undefined): string | null {
  return obterLabelOpcao(OPCOES_TIPO_RENDA, valor);
}

export function normalizarTipoRenda(valor: string | null | undefined): TipoRenda | null {
  const direto = normalizarOpcaoEnum(OPCOES_TIPO_RENDA, valor);
  if (direto) {
    return direto;
  }

  if (!valor) {
    return null;
  }

  const chave = normalizarChaveEnum(valor);
  if (chave === 'SALARIO') {
    return 'FIXA';
  }
  if (chave === 'INVESTIMENTO' || chave === 'FREELANCE') {
    return 'VARIAVEL';
  }

  return null;
}

export function obterLabelTipoDependente(valor: TipoDependente | null | undefined): string | null {
  return obterLabelOpcao(OPCOES_TIPO_DEPENDENTE, valor);
}

export function normalizarTipoDependente(
  valor: string | null | undefined,
  contexto?: ContextoLegadoTipoDependente
): TipoDependente | null {
  const direto = normalizarOpcaoEnum(OPCOES_TIPO_DEPENDENTE, valor);
  if (direto) {
    return direto;
  }

  if (contexto?.naturezaDependente) {
    const porNatureza = normalizarOpcaoEnum(OPCOES_TIPO_DEPENDENTE, contexto.naturezaDependente);
    if (porNatureza) {
      return porNatureza;
    }
  }

  const chave = valor ? normalizarChaveEnum(valor) : '';
  if (chave === 'FILHO' || chave === 'CONJUGE' || chave === 'FAMILIAR') {
    return 'PESSOA';
  }

  if (contexto?.tipoAnimal || contexto?.generoPet) {
    return 'PET';
  }

  if (chave === 'OUTRO') {
    return 'PESSOA';
  }

  return null;
}

export function obterLabelGenero(valor: Genero | null | undefined): string | null {
  return obterLabelOpcao(OPCOES_GENERO, valor);
}

export function normalizarGenero(valor: string | null | undefined): Genero | null {
  return normalizarOpcaoEnum(OPCOES_GENERO, valor);
}

export function obterLabelGeneroPet(valor: GeneroPet | null | undefined): string | null {
  return obterLabelOpcao(OPCOES_GENERO_PET, valor);
}

export function normalizarGeneroPet(valor: string | null | undefined): GeneroPet | null {
  return normalizarOpcaoEnum(OPCOES_GENERO_PET, valor);
}

export function obterLabelEstadoCivil(valor: EstadoCivil | null | undefined): string | null {
  return obterLabelOpcao(OPCOES_ESTADO_CIVIL, valor);
}

export function normalizarEstadoCivil(valor: string | null | undefined): EstadoCivil | null {
  return normalizarOpcaoEnum(OPCOES_ESTADO_CIVIL, valor);
}

export function obterLabelGrauParentesco(valor: GrauParentesco | null | undefined): string | null {
  return obterLabelOpcao(OPCOES_GRAU_PARENTESCO, valor);
}

export function normalizarGrauParentesco(valor: string | null | undefined): GrauParentesco | null {
  return normalizarOpcaoEnum(OPCOES_GRAU_PARENTESCO, valor);
}

export function obterLabelTipoAnimal(valor: TipoAnimal | null | undefined): string | null {
  return obterLabelOpcao(OPCOES_TIPO_ANIMAL, valor);
}

export function normalizarTipoAnimal(valor: string | null | undefined): TipoAnimal | null {
  return normalizarOpcaoEnum(OPCOES_TIPO_ANIMAL, valor);
}

export function obterLabelCategoriaObjetivo(
  valor: CategoriaObjetivo | null | undefined
): string | null {
  return obterLabelOpcao(OPCOES_CATEGORIA_OBJETIVO, valor);
}

export function normalizarCategoriaObjetivo(
  valor: string | null | undefined
): CategoriaObjetivo | null {
  return normalizarOpcaoEnum(OPCOES_CATEGORIA_OBJETIVO, valor);
}

export function normalizarUf(valor: string | null | undefined): Uf | null {
  if (!valor) {
    return null;
  }

  const sigla = valor.trim().toUpperCase();
  return UFS.find((uf) => uf === sigla) ?? null;
}
