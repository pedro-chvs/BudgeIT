export interface OpcaoGenero {
  readonly valor: Genero;
  readonly label: string;
}

export const OPCOES_GENERO = [
  { valor: 'MASCULINO', label: 'Masculino' },
  { valor: 'FEMININO', label: 'Feminino' },
  { valor: 'NAO_BINARIO', label: 'Não-Binário' },
  { valor: 'OUTRO', label: 'Outro' },
  { valor: 'PREFIRO_NAO_INFORMAR', label: 'Prefiro não informar' },
] as const;

export type Genero = (typeof OPCOES_GENERO)[number]['valor'];

export const GENEROS_USUARIO = OPCOES_GENERO;

export type GeneroUsuario = Genero;

export const GENEROS_PET = ['Macho', 'Fêmea', 'Outro'] as const;

export type GeneroPet = (typeof GENEROS_PET)[number];

export const ESTADOS_CIVIS = [
  'Solteiro(a)',
  'Namorando',
  'Casado(a)',
  'Divorciado(a)',
  'Viúvo(a)',
  'Outros',
] as const;

export type EstadoCivil = (typeof ESTADOS_CIVIS)[number];

export const GRAUS_PARENTESCO = [
  'Cônjuge',
  'Companheiro(a)',
  'Pai',
  'Mãe',
  'Filho(a)',
  'Avô(ó)',
  'Neto(a)',
  'Bisavô(ó)',
  'Bisneto(a)',
  'Irmão(ã)',
  'Tio(a)',
  'Sobrinho(a)',
  'Primo(a)',
  'Tio-avô(ó)',
  'Sobrinho-neto(a)',
  'Sogro(a)',
  'Genro',
  'Nora',
  'Padrasto',
  'Madrasta',
  'Enteado(a)',
  'Cunhado(a)',
] as const;

export type GrauParentesco = (typeof GRAUS_PARENTESCO)[number];

export const TIPOS_ANIMAL = [
  'Cachorro',
  'Gato',
  'Pássaro',
  'Peixe',
  'Coelho',
  'Hamster',
  'Porquinho-da-índia',
  'Cavalo',
  'Boi/Vaca',
  'Porco',
  'Cabra',
  'Ovelha',
  'Galinha',
  'Tartaruga',
  'Jabuti',
  'Iguana',
  'Furão',
  'Chinchila',
  'Outros',
] as const;

export type TipoAnimal = (typeof TIPOS_ANIMAL)[number];

export const CATEGORIAS_OBJETIVO = [
  'Segurança e Dívidas',
  'Moradia e Bens',
  'Mobilidade',
  'Educação e Carreira',
  'Família e Eventos',
  'Lazer e Viagens',
  'Saúde e Bem-Estar',
  'Negócios e Renda Extra',
] as const;

export type CategoriaObjetivo = (typeof CATEGORIAS_OBJETIVO)[number];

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
