import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, Observable, of, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  Categoria,
  Dependente,
  Despesa,
  normalizarEstadoCivil,
  normalizarTipoRenda,
  obterLabelEstadoCivil,
  PerfilFinanceiro,
  ResumoMensal,
} from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import {
  AtualizarDependenteRequest,
  ContextoDependentes,
  CriarDependenteRequest,
  ResumoPerfilUsuario,
} from '../models/dependentes-feature.model';
import {
  arredondarMoeda,
  DependenteArmazenadoLegado,
  listarUltimosMesesReferencia,
  normalizarDependenteArmazenado,
  obterMesAtualReferencia,
} from '../utils/dependentes-calculos.util';

/**
 * Contratos REST esperados no backend (alinhados ao PRJ4):
 * - GET    /api/dependentes                  -> Dependente[]
 * - POST   /api/dependentes                  (body: CriarDependenteRequest)     -> Dependente
 * - PUT    /api/dependentes/{idDependente}   (body: AtualizarDependenteRequest) -> Dependente
 * - DELETE /api/dependentes/{idDependente}                                      -> void
 * - GET    /api/despesas                     -> Despesa[]
 * - GET    /api/categorias                   -> Categoria[]
 * - GET    /api/perfil-financeiro            -> PerfilFinanceiro
 * - GET    /api/resumos-mensais              -> ResumoMensal[]
 *
 * Enquanto environment.useMocks estiver ativo, o mock permanece 100% isolado neste serviço
 * e compartilha o mesmo snapshot de localStorage adotado pela feature de Despesas.
 */

const MOCK_STORAGE_PREFIX = 'budgeit_mock_despesas_v1_';
const MOCK_ONBOARDING_STORAGE_PREFIX = 'budgeit_mock_onboarding_';
const USUARIO_ANONIMO_STORAGE_KEY = 'anonimo';

interface MockEstadoCompartilhado {
  readonly categorias: readonly Categoria[];
  readonly dependentes: readonly Dependente[];
  readonly perfilFinanceiro: PerfilFinanceiro;
  readonly resumosMensais: readonly ResumoMensal[];
  readonly despesas: readonly Despesa[];
}

interface MockOnboardingParcial {
  readonly dadosPrincipais?: {
    readonly estadoCivil?: string | null;
    readonly celular?: string | null;
    readonly uf?: string | null;
    readonly cidade?: string | null;
  };
}

@Injectable({
  providedIn: 'root',
})
export class DependentesService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  private readonly dependentesUrl = `${environment.apiUrl}/api/dependentes`;
  private readonly despesasUrl = `${environment.apiUrl}/api/despesas`;
  private readonly categoriasUrl = `${environment.apiUrl}/api/categorias`;
  private readonly perfilFinanceiroUrl = `${environment.apiUrl}/api/perfil-financeiro`;
  private readonly resumosMensaisUrl = `${environment.apiUrl}/api/resumos-mensais`;

  carregarContextoInicial(): Observable<ContextoDependentes> {
    if (environment.useMocks) {
      const estado = this.obterOuInicializarEstadoMock();

      return of({
        dependentes: [...estado.dependentes],
        despesas: [...estado.despesas],
        categorias: [...estado.categorias],
        perfilFinanceiro: { ...estado.perfilFinanceiro },
        resumosMensais: [...estado.resumosMensais],
        resumoPerfil: this.montarResumoPerfil(estado.perfilFinanceiro),
      });
    }

    return forkJoin({
      dependentes: this.http
        .get<(Dependente | DependenteArmazenadoLegado)[]>(this.dependentesUrl)
        .pipe(map((lista) => lista.map((item) => normalizarDependenteArmazenado(item)))),
      despesas: this.http
        .get<Despesa[]>(this.despesasUrl)
        .pipe(
          map((lista) =>
            lista.map((item) => ({
              ...item,
              tags: Array.isArray(item.tags) ? item.tags : [],
              idDependente: item.idDependente ?? null,
            }))
          )
        ),
      categorias: this.http.get<Categoria[]>(this.categoriasUrl),
      perfilFinanceiro: this.http.get<PerfilFinanceiro | null>(this.perfilFinanceiroUrl).pipe(
        map((resposta) => this.normalizarPerfilFinanceiro(resposta)),
        catchError((erro: unknown) => {
          if (erro instanceof HttpErrorResponse && erro.status === 404) {
            return of(null);
          }
          return throwError(() => erro);
        })
      ),
      resumosMensais: this.http.get<ResumoMensal[]>(this.resumosMensaisUrl),
    }).pipe(
      map((resposta) => ({
        ...resposta,
        resumoPerfil: this.montarResumoPerfil(resposta.perfilFinanceiro),
      }))
    );
  }

  criarDependente(payload: CriarDependenteRequest): Observable<Dependente> {
    const payloadNormalizado = this.normalizarPayload(payload);

    if (environment.useMocks) {
      return this.executarMockCriar(payloadNormalizado);
    }

    return this.http
      .post<Dependente | DependenteArmazenadoLegado>(this.dependentesUrl, payloadNormalizado)
      .pipe(map((resposta) => normalizarDependenteArmazenado(resposta)));
  }

  atualizarDependente(
    idDependente: string,
    payload: AtualizarDependenteRequest
  ): Observable<Dependente> {
    const payloadNormalizado = this.normalizarPayload(payload);

    if (environment.useMocks) {
      return this.executarMockAtualizar(idDependente, payloadNormalizado);
    }

    return this.http
      .put<Dependente | DependenteArmazenadoLegado>(
        `${this.dependentesUrl}/${encodeURIComponent(idDependente)}`,
        payloadNormalizado
      )
      .pipe(map((resposta) => normalizarDependenteArmazenado(resposta)));
  }

  removerDependente(idDependente: string): Observable<void> {
    if (environment.useMocks) {
      return this.executarMockRemover(idDependente);
    }

    return this.http.delete<void>(`${this.dependentesUrl}/${encodeURIComponent(idDependente)}`);
  }

  private normalizarPayload(payload: CriarDependenteRequest): CriarDependenteRequest {
    const isPessoa = payload.tipoDependente === 'PESSOA';

    return {
      nomeDependente: payload.nomeDependente.trim(),
      tipoDependente: payload.tipoDependente,
      grauParentesco: isPessoa ? (payload.grauParentesco ?? null) : null,
      tipoAnimal: !isPessoa ? (payload.tipoAnimal ?? null) : null,
      genero: isPessoa ? (payload.genero ?? null) : null,
      generoPet: !isPessoa ? (payload.generoPet ?? null) : null,
      gastosFixosMensais: arredondarMoeda(
        Math.max(0, Number.isFinite(payload.gastosFixosMensais) ? payload.gastosFixosMensais : 0)
      ),
    };
  }

  private executarMockCriar(payload: CriarDependenteRequest): Observable<Dependente> {
    const estado = this.obterOuInicializarEstadoMock();
    const novoRegistro: Dependente = {
      idDependente: this.gerarIdMock(),
      ...payload,
    };

    const dependentesAtualizados = [...estado.dependentes, novoRegistro];

    this.salvarEstadoMock({
      ...estado,
      dependentes: dependentesAtualizados,
      resumosMensais: this.atualizarGastosFixosInformativosNosResumos(
        estado.resumosMensais,
        estado.perfilFinanceiro,
        dependentesAtualizados
      ),
    });

    return of(novoRegistro);
  }

  private executarMockAtualizar(
    idDependente: string,
    payload: AtualizarDependenteRequest
  ): Observable<Dependente> {
    const estado = this.obterOuInicializarEstadoMock();
    const existe = estado.dependentes.some((item) => item.idDependente === idDependente);

    if (!existe) {
      return throwError(() => new Error('Dependente não encontrado.'));
    }

    const atualizado: Dependente = {
      idDependente,
      ...payload,
    };

    const dependentesAtualizados = estado.dependentes.map((item) =>
      item.idDependente === idDependente ? atualizado : item
    );

    this.salvarEstadoMock({
      ...estado,
      dependentes: dependentesAtualizados,
      resumosMensais: this.atualizarGastosFixosInformativosNosResumos(
        estado.resumosMensais,
        estado.perfilFinanceiro,
        dependentesAtualizados
      ),
    });

    return of(atualizado);
  }

  private executarMockRemover(idDependente: string): Observable<void> {
    const estado = this.obterOuInicializarEstadoMock();
    const existe = estado.dependentes.some((item) => item.idDependente === idDependente);

    if (!existe) {
      return throwError(() => new Error('Dependente não encontrado.'));
    }

    const dependentesAtualizados = estado.dependentes.filter(
      (item) => item.idDependente !== idDependente
    );

    // Preserva o histórico e os totais de despesas desvinculando o dependente removido
    const despesasAtualizadas = estado.despesas.map((despesa) =>
      despesa.idDependente === idDependente ? { ...despesa, idDependente: null } : despesa
    );

    this.salvarEstadoMock({
      ...estado,
      dependentes: dependentesAtualizados,
      despesas: despesasAtualizadas,
      resumosMensais: this.atualizarGastosFixosInformativosNosResumos(
        estado.resumosMensais,
        estado.perfilFinanceiro,
        dependentesAtualizados
      ),
    });

    return of(void 0);
  }

  /**
   * RD06: atualiza exclusivamente o campo informativo totalGastosFixos,
   * sem jamais alterar totalDespesas, valorPoupado, totalEssenciais ou totalNaoEssenciais.
   */
  private atualizarGastosFixosInformativosNosResumos(
    resumos: readonly ResumoMensal[],
    perfil: PerfilFinanceiro,
    dependentes: readonly Dependente[]
  ): readonly ResumoMensal[] {
    const totalGastosFixos = arredondarMoeda(
      perfil.gastosFixosMensais +
        dependentes.reduce((soma, item) => soma + item.gastosFixosMensais, 0)
    );

    return resumos.map((resumo) => ({
      ...resumo,
      totalGastosFixos,
    }));
  }

  private normalizarPerfilFinanceiro(origem: unknown): PerfilFinanceiro | null {
    if (!origem || typeof origem !== 'object') {
      return null;
    }

    const registro = origem as Partial<Record<keyof PerfilFinanceiro, unknown>>;
    const idPerfil = String(registro.idPerfil ?? '').trim();
    const possuiCamposNumericos =
      registro.rendaMensal !== undefined ||
      registro.gastosFixosMensais !== undefined ||
      registro.metaEconomiaMensal !== undefined ||
      registro.tetoGastosGlobal !== undefined;

    if (!idPerfil && !possuiCamposNumericos) {
      return null;
    }

    const lerNumero = (valor: unknown): number => {
      const numero = Number(valor ?? 0);
      return Number.isFinite(numero) ? arredondarMoeda(Math.max(0, numero)) : 0;
    };

    return {
      idPerfil,
      tipoRenda:
        normalizarTipoRenda(typeof registro.tipoRenda === 'string' ? registro.tipoRenda : null) ??
        'FIXA',
      rendaMensal: lerNumero(registro.rendaMensal),
      gastosFixosMensais: lerNumero(registro.gastosFixosMensais),
      metaEconomiaMensal: lerNumero(registro.metaEconomiaMensal),
      tetoGastosGlobal: lerNumero(registro.tetoGastosGlobal),
    };
  }

  private montarResumoPerfil(perfilFinanceiro: PerfilFinanceiro | null): ResumoPerfilUsuario {
    const usuario = this.authService.usuarioAtual();
    const dadosOnboarding = environment.useMocks ? this.lerDadosOnboardingMock() : null;

    const primeiroNome = usuario?.nomeUsuario?.trim() || 'Você';
    const sobrenome = usuario?.sobrenomeUsuario?.trim() || '';
    const nomeCompleto = sobrenome ? `${primeiroNome} ${sobrenome}` : primeiroNome;

    const estadoCivilBruto = usuario?.estadoCivil ?? dadosOnboarding?.dadosPrincipais?.estadoCivil ?? null;
    const estadoCivilNormalizado = normalizarEstadoCivil(estadoCivilBruto);
    const estadoCivil = obterLabelEstadoCivil(estadoCivilNormalizado) ?? estadoCivilBruto;
    const celular = usuario?.celular ?? dadosOnboarding?.dadosPrincipais?.celular ?? null;
    const cidade = usuario?.cidade ?? dadosOnboarding?.dadosPrincipais?.cidade ?? null;
    const uf = usuario?.uf ?? dadosOnboarding?.dadosPrincipais?.uf ?? null;

    let cidadeUf: string | null = null;
    if (cidade && uf) {
      cidadeUf = `${cidade}, ${uf}`;
    } else if (cidade) {
      cidadeUf = cidade;
    } else if (uf) {
      cidadeUf = uf;
    }

    return {
      nomeCompleto,
      primeiroNome,
      rendaMensal: perfilFinanceiro ? perfilFinanceiro.rendaMensal : null,
      tipoRenda: perfilFinanceiro ? perfilFinanceiro.tipoRenda : null,
      estadoCivil,
      cidadeUf,
      celular,
    };
  }

  private lerDadosOnboardingMock(): MockOnboardingParcial | null {
    const usuarioId = this.authService.usuarioAtual()?.idUsuario ?? USUARIO_ANONIMO_STORAGE_KEY;
    const bruto = localStorage.getItem(`${MOCK_ONBOARDING_STORAGE_PREFIX}${usuarioId}`);
    if (!bruto) {
      return null;
    }

    try {
      return JSON.parse(bruto) as MockOnboardingParcial;
    } catch {
      return null;
    }
  }

  private obterChaveStorageMock(): string {
    const usuarioId = this.authService.usuarioAtual()?.idUsuario ?? USUARIO_ANONIMO_STORAGE_KEY;
    return `${MOCK_STORAGE_PREFIX}${usuarioId}`;
  }

  private obterOuInicializarEstadoMock(): MockEstadoCompartilhado {
    const chave = this.obterChaveStorageMock();
    const bruto = localStorage.getItem(chave);

    if (bruto) {
      try {
        const parsed = JSON.parse(bruto) as Partial<MockEstadoCompartilhado>;
        if (
          Array.isArray(parsed.categorias) &&
          Array.isArray(parsed.dependentes) &&
          Array.isArray(parsed.despesas) &&
          Array.isArray(parsed.resumosMensais) &&
          parsed.perfilFinanceiro
        ) {
          return {
            ...(parsed as MockEstadoCompartilhado),
            dependentes: parsed.dependentes.map((item) =>
              normalizarDependenteArmazenado(item as DependenteArmazenadoLegado)
            ),
          };
        }
      } catch {
        localStorage.removeItem(chave);
      }
    }

    const estadoInicial = this.criarEstadoMockInicial();
    this.salvarEstadoMock(estadoInicial);
    return estadoInicial;
  }

  private salvarEstadoMock(estado: MockEstadoCompartilhado): void {
    localStorage.setItem(this.obterChaveStorageMock(), JSON.stringify(estado));
  }

  private criarEstadoMockInicial(): MockEstadoCompartilhado {
    const mesAtual = obterMesAtualReferencia();
    const ultimosMeses = listarUltimosMesesReferencia(mesAtual, 6);

    const categorias: readonly Categoria[] = [
      { idCategoria: 'cat-moradia', nomeCategoria: 'Moradia', limiteMensal: 1800, personalizada: false },
      { idCategoria: 'cat-alimentacao', nomeCategoria: 'Alimentação', limiteMensal: 1200, personalizada: false },
      { idCategoria: 'cat-transporte', nomeCategoria: 'Transporte', limiteMensal: 600, personalizada: false },
      { idCategoria: 'cat-saude', nomeCategoria: 'Saúde', limiteMensal: 500, personalizada: false },
      { idCategoria: 'cat-educacao', nomeCategoria: 'Educação', limiteMensal: 550, personalizada: false },
      { idCategoria: 'cat-lazer', nomeCategoria: 'Lazer', limiteMensal: 600, personalizada: false },
    ];

    const dependentes: readonly Dependente[] = [
      {
        idDependente: 'dep-maria',
        nomeDependente: 'Maria',
        tipoDependente: 'PESSOA',
        grauParentesco: 'FILHO',
        tipoAnimal: null,
        genero: 'FEMININO',
        generoPet: null,
        gastosFixosMensais: 450,
      },
      {
        idDependente: 'dep-thor',
        nomeDependente: 'Thor',
        tipoDependente: 'PET',
        grauParentesco: null,
        tipoAnimal: 'CACHORRO',
        genero: null,
        generoPet: 'MACHO',
        gastosFixosMensais: 220,
      },
    ];

    const perfilFinanceiro: PerfilFinanceiro = {
      idPerfil: 'perfil-mock-1',
      tipoRenda: 'FIXA',
      rendaMensal: 6500,
      gastosFixosMensais: 1900,
      metaEconomiaMensal: 1300,
      tetoGastosGlobal: 5200,
    };

    const despesas: readonly Despesa[] = [
      {
        idDespesa: 'desp-01',
        valorDespesa: 1450,
        dataDespesa: `${mesAtual}-12`,
        essencial: true,
        observacao: 'Aluguel e condomínio do apartamento',
        tags: ['casa', 'mensal'],
        idCategoria: 'cat-moradia',
        idDependente: null,
      },
      {
        idDespesa: 'desp-02',
        valorDespesa: 420,
        dataDespesa: `${mesAtual}-11`,
        essencial: true,
        observacao: 'Mercado do mês',
        tags: ['casa'],
        idCategoria: 'cat-alimentacao',
        idDependente: null,
      },
      {
        idDespesa: 'desp-03',
        valorDespesa: 160,
        dataDespesa: `${mesAtual}-10`,
        essencial: true,
        observacao: 'Ração premium',
        tags: ['pet'],
        idCategoria: 'cat-alimentacao',
        idDependente: 'dep-thor',
      },
      {
        idDespesa: 'desp-05',
        valorDespesa: 200,
        dataDespesa: `${mesAtual}-07`,
        essencial: true,
        observacao: 'Mensalidade escolar',
        tags: ['escola'],
        idCategoria: 'cat-educacao',
        idDependente: 'dep-maria',
      },
      {
        idDespesa: 'desp-08',
        valorDespesa: 90,
        dataDespesa: `${mesAtual}-04`,
        essencial: false,
        observacao: 'Passeio no parque',
        tags: ['familia'],
        idCategoria: 'cat-lazer',
        idDependente: 'dep-maria',
      },
    ];

    const totalDespesas = arredondarMoeda(
      despesas.reduce((soma, item) => soma + item.valorDespesa, 0)
    );
    const totalEssenciais = arredondarMoeda(
      despesas.filter((item) => item.essencial).reduce((soma, item) => soma + item.valorDespesa, 0)
    );
    const totalNaoEssenciais = arredondarMoeda(totalDespesas - totalEssenciais);
    const totalGastosFixos = 2570;

    const resumosMensais: ResumoMensal[] = ultimosMeses.map((mes, indice) => {
      if (indice === ultimosMeses.length - 1) {
        return {
          idResumo: `resumo-${mes}`,
          mesReferencia: mes,
          rendaTotal: perfilFinanceiro.rendaMensal,
          totalDespesas,
          totalGastosFixos,
          valorPoupado: arredondarMoeda(perfilFinanceiro.rendaMensal - totalDespesas),
          totalEssenciais,
          totalNaoEssenciais,
        };
      }

      return {
        idResumo: `resumo-${mes}`,
        mesReferencia: mes,
        rendaTotal: perfilFinanceiro.rendaMensal,
        totalDespesas: 3300,
        totalGastosFixos,
        valorPoupado: arredondarMoeda(perfilFinanceiro.rendaMensal - 3300),
        totalEssenciais: 2400,
        totalNaoEssenciais: 900,
      };
    });

    return {
      categorias,
      dependentes,
      perfilFinanceiro,
      resumosMensais,
      despesas,
    };
  }

  private gerarIdMock(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `dep-${crypto.randomUUID()}`;
    }
    return `dep-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  }
}
