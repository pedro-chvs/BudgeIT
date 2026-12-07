import {
  Categoria,
  Despesa,
  Genero,
  GeneroPet,
  GrauParentesco,
  PerfilFinanceiro,
  RegimeRenda,
  ResumoMensal,
  TipoAnimal,
} from '../../../core/models';

export type TipoDependenteDominio = 'PESSOA' | 'PET';

export interface DependenteRegistro {
  readonly idDependente: string;
  readonly nomeDependente: string;
  readonly tipoDependente: TipoDependenteDominio;
  readonly grauParentesco: GrauParentesco | null;
  readonly tipoAnimal: TipoAnimal | null;
  readonly genero: Genero | null;
  readonly generoPet: GeneroPet | null;
  readonly gastosFixosMensais: number;
}

export interface CriarDependenteRequest {
  readonly nomeDependente: string;
  readonly tipoDependente: TipoDependenteDominio;
  readonly grauParentesco: GrauParentesco | null;
  readonly tipoAnimal: TipoAnimal | null;
  readonly genero: Genero | null;
  readonly generoPet: GeneroPet | null;
  readonly gastosFixosMensais: number;
}

export type AtualizarDependenteRequest = CriarDependenteRequest;

export interface ResumoPerfilUsuario {
  readonly nomeCompleto: string;
  readonly primeiroNome: string;
  readonly rendaMensal: number;
  readonly tipoRenda: RegimeRenda;
  readonly estadoCivil: string | null;
  readonly cidadeUf: string | null;
  readonly celular: string | null;
}

export interface ContextoDependentes {
  readonly dependentes: readonly DependenteRegistro[];
  readonly despesas: readonly Despesa[];
  readonly categorias: readonly Categoria[];
  readonly perfilFinanceiro: PerfilFinanceiro;
  readonly resumosMensais: readonly ResumoMensal[];
  readonly resumoPerfil: ResumoPerfilUsuario;
}

export interface SegmentoDespesaPessoa {
  readonly id: string;
  readonly nomeCurto: string;
  readonly rotuloLegenda: string;
  readonly valorGasto: number;
  readonly percentual: number;
  readonly isUsuario: boolean;
  readonly varianteCor: number;
}

export interface CardDependenteView {
  readonly dependente: DependenteRegistro;
  readonly metadadosResumo: string;
  readonly gastoNoMes: number;
}

export interface ResumoDependentesMes {
  readonly totalDependentes: number;
  readonly gastoDependentesNoMes: number;
  readonly totalDespesasNoMes: number;
  readonly percentualDependentesNoTotal: number;
  readonly gastosFixosDependentes: number;
  readonly segmentosPorPessoa: readonly SegmentoDespesaPessoa[];
}

export interface DespesaDependenteItem {
  readonly despesa: Despesa;
  readonly nomeCategoria: string;
  readonly nomeDependente: string;
}

export interface OpcaoMesDependentes {
  readonly valor: string;
  readonly rotulo: string;
}
