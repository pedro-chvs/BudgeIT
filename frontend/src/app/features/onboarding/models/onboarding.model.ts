import {
  CategoriaObjetivo,
  EstadoCivil,
  Genero,
  GeneroPet,
  GrauParentesco,
  PrazoObjetivo,
  RegimeRenda,
  TipoAnimal,
  Uf,
} from '../../../core/models';

export type PassoOnboarding =
  | 'dados-principais'
  | 'renda'
  | 'gastos'
  | 'dependentes'
  | 'objetivo';

export type TipoDependenteOnboarding = 'PESSOA' | 'PET';

export interface DadosPrincipaisOnboarding {
  readonly estadoCivil: EstadoCivil;
  readonly celular: string;
  readonly uf: Uf;
  readonly cidade: string;
}

export interface RendaOnboarding {
  readonly tipoRenda: RegimeRenda;
  readonly rendaMensal: number;
}

export interface GastosOnboarding {
  readonly gastosFixosMensais: number;
  readonly possuiDependentes: boolean;
}

export interface DependenteOnboarding {
  readonly idTemporario: string;
  readonly nomeDependente: string;
  readonly tipoDependente: TipoDependenteOnboarding;
  readonly grauParentesco: GrauParentesco | null;
  readonly tipoAnimal: TipoAnimal | null;
  readonly genero: Genero | null;
  readonly generoPet: GeneroPet | null;
  readonly gastosFixosMensais: number;
}

export interface DependenteOnboardingRequest {
  readonly nomeDependente: string;
  readonly tipoDependente: TipoDependenteOnboarding;
  readonly grauParentesco: GrauParentesco | null;
  readonly tipoAnimal: TipoAnimal | null;
  readonly genero: Genero | null;
  readonly generoPet: GeneroPet | null;
  readonly gastosFixosMensais: number;
}

export interface ObjetivoOnboardingDraft {
  readonly categoriaObjetivo: CategoriaObjetivo;
  readonly valorObjetivo: number;
  readonly prazo: PrazoObjetivo;
  readonly motivo: string;
  readonly objetivoFinal: boolean;
}

export interface ObjetivoOnboardingRequest {
  readonly categoriaObjetivo: CategoriaObjetivo;
  readonly valorObjetivo: number;
  readonly dataLimite: string;
  readonly motivo: string;
  readonly objetivoFinal: boolean;
}

export interface PerfilFinanceiroOnboardingRequest {
  readonly tipoRenda: RegimeRenda;
  readonly rendaMensal: number;
  readonly gastosFixosMensais: number;
}

export interface ConcluirOnboardingRequest {
  readonly dadosPrincipais: DadosPrincipaisOnboarding;
  readonly perfilFinanceiro: PerfilFinanceiroOnboardingRequest;
  readonly dependentes: readonly DependenteOnboardingRequest[];
  readonly objetivos: readonly ObjetivoOnboardingRequest[];
}

export interface ConcluirOnboardingResponse {
  readonly mensagem: string;
  readonly concluido: boolean;
}
