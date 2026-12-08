import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable, of, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  Categoria,
  Dependente,
  Despesa,
  FiltroDespesa,
  normalizarGenero,
  normalizarGeneroPet,
  normalizarGrauParentesco,
  normalizarTipoAnimal,
  normalizarTipoDependente,
  PerfilFinanceiro,
  ResumoMensal,
} from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import {
  AtualizarDespesaRequest,
  ContextoDespesas,
  CriarDespesaRequest,
} from '../models/despesas-feature.model';
import {
  arredondarMoeda,
  calcularBalancoMensal,
  extrairMesReferencia,
  listarUltimosMesesReferencia,
  normalizarTag,
  obterMesAtualReferencia,
} from '../utils/despesas-calculos.util';

/**
 * Contratos REST esperados no backend (alinhados ao PRJ4):
 * - GET    /api/despesas?mesReferencia&idDependente&idCategoria&essencial&tag -> Despesa[]
 * - POST   /api/despesas                (body: CriarDespesaRequest)           -> Despesa
 * - PUT    /api/despesas/{idDespesa}    (body: AtualizarDespesaRequest)       -> Despesa
 * - DELETE /api/despesas/{idDespesa}                                          -> void
 * - GET    /api/categorias                                                    -> Categoria[]
 * - GET    /api/dependentes                                                   -> Dependente[]
 * - GET    /api/resumos-mensais                                               -> ResumoMensal[]
 * - GET    /api/perfil-financeiro                                             -> PerfilFinanceiro
 *
 * Enquanto environment.useMocks estiver ativo, o mock abaixo permanece 100% isolado neste serviço.
 */

const MOCK_DESPESAS_STORAGE_PREFIX = 'budgeit_mock_despesas_v1_';
const USUARIO_ANONIMO_STORAGE_KEY = 'anonimo';

interface MockDespesasEstado {
  readonly categorias: readonly Categoria[];
  readonly dependentes: readonly Dependente[];
  readonly perfilFinanceiro: PerfilFinanceiro;
  readonly resumosMensais: readonly ResumoMensal[];
  readonly despesas: readonly Despesa[];
}

@Injectable({
  providedIn: 'root',
})
export class DespesasService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  private readonly despesasUrl = `${environment.apiUrl}/api/despesas`;
  private readonly categoriasUrl = `${environment.apiUrl}/api/categorias`;
  private readonly dependentesUrl = `${environment.apiUrl}/api/dependentes`;
  private readonly resumosMensaisUrl = `${environment.apiUrl}/api/resumos-mensais`;
  private readonly perfilFinanceiroUrl = `${environment.apiUrl}/api/perfil-financeiro`;

  carregarContextoInicial(): Observable<ContextoDespesas> {
    if (environment.useMocks) {
      const estado = this.obterOuInicializarEstadoMock();
      return of({
        categorias: [...estado.categorias],
        dependentes: [...estado.dependentes],
        perfilFinanceiro: { ...estado.perfilFinanceiro },
        resumosMensais: [...estado.resumosMensais],
        despesas: [...estado.despesas],
      });
    }

    return forkJoin({
      categorias: this.http.get<Categoria[]>(this.categoriasUrl),
      dependentes: this.http
        .get<Dependente[]>(this.dependentesUrl)
        .pipe(map((lista) => lista.map((item) => this.normalizarDependenteMock(item)))),
      perfilFinanceiro: this.http.get<PerfilFinanceiro>(this.perfilFinanceiroUrl),
      resumosMensais: this.http.get<ResumoMensal[]>(this.resumosMensaisUrl),
      despesas: this.http
        .get<Despesa[]>(this.despesasUrl)
        .pipe(map((lista) => lista.map((item) => this.normalizarDespesaResposta(item)))),
    });
  }

  listarDespesas(filtro?: FiltroDespesa): Observable<readonly Despesa[]> {
    if (environment.useMocks) {
      const estado = this.obterOuInicializarEstadoMock();
      return of(this.aplicarFiltroMock(estado.despesas, filtro));
    }

    let params = new HttpParams();
    if (filtro?.mesReferencia) {
      params = params.set('mesReferencia', filtro.mesReferencia);
    }
    if (filtro?.idDependente) {
      params = params.set('idDependente', filtro.idDependente);
    }
    if (filtro?.idCategoria) {
      params = params.set('idCategoria', filtro.idCategoria);
    }
    if (typeof filtro?.essencial === 'boolean') {
      params = params.set('essencial', String(filtro.essencial));
    }
    if (filtro?.tag) {
      params = params.set('tag', normalizarTag(filtro.tag));
    }

    return this.http
      .get<Despesa[]>(this.despesasUrl, { params })
      .pipe(map((lista) => lista.map((item) => this.normalizarDespesaResposta(item))));
  }

  listarResumosMensais(): Observable<readonly ResumoMensal[]> {
    if (environment.useMocks) {
      return of([...this.obterOuInicializarEstadoMock().resumosMensais]);
    }

    return this.http.get<ResumoMensal[]>(this.resumosMensaisUrl);
  }

  criarDespesa(payload: CriarDespesaRequest): Observable<Despesa> {
    const payloadNormalizado = this.normalizarPayload(payload);

    if (environment.useMocks) {
      return this.executarMockCriarDespesa(payloadNormalizado);
    }

    return this.http
      .post<Despesa>(this.despesasUrl, payloadNormalizado)
      .pipe(map((item) => this.normalizarDespesaResposta(item)));
  }

  atualizarDespesa(idDespesa: string, payload: AtualizarDespesaRequest): Observable<Despesa> {
    const payloadNormalizado = this.normalizarPayload(payload);

    if (environment.useMocks) {
      return this.executarMockAtualizarDespesa(idDespesa, payloadNormalizado);
    }

    return this.http
      .put<Despesa>(`${this.despesasUrl}/${encodeURIComponent(idDespesa)}`, payloadNormalizado)
      .pipe(map((item) => this.normalizarDespesaResposta(item)));
  }

  excluirDespesa(idDespesa: string): Observable<void> {
    if (environment.useMocks) {
      return this.executarMockExcluirDespesa(idDespesa);
    }

    return this.http.delete<void>(`${this.despesasUrl}/${encodeURIComponent(idDespesa)}`);
  }

  private normalizarDespesaResposta(despesa: Despesa): Despesa {
    const tagsBrutas = Array.isArray(despesa.tags) ? despesa.tags : [];
    const valor = Number(despesa.valorDespesa);
    return {
      idDespesa: String(despesa.idDespesa ?? ''),
      valorDespesa: arredondarMoeda(Number.isFinite(valor) ? valor : 0),
      dataDespesa: String(despesa.dataDespesa ?? '').trim(),
      essencial: Boolean(despesa.essencial),
      observacao: String(despesa.observacao ?? '').trim(),
      tags: tagsBrutas.map((tag) => String(tag)).filter((tag) => tag.length > 0),
      idCategoria: String(despesa.idCategoria ?? ''),
      idDependente: despesa.idDependente ?? null,
    };
  }

  private normalizarPayload(payload: CriarDespesaRequest): CriarDespesaRequest {
    const tagsNormalizadas = Array.from(
      new Set(payload.tags.map((tag) => normalizarTag(tag)).filter((tag) => tag.length > 0))
    );

    return {
      valorDespesa: arredondarMoeda(payload.valorDespesa),
      dataDespesa: payload.dataDespesa.trim(),
      essencial: Boolean(payload.essencial),
      observacao: payload.observacao.trim(),
      tags: tagsNormalizadas,
      idCategoria: payload.idCategoria,
      idDependente: payload.idDependente || null,
    };
  }

  private executarMockCriarDespesa(payload: CriarDespesaRequest): Observable<Despesa> {
    const estado = this.obterOuInicializarEstadoMock();
    const novaDespesa: Despesa = {
      idDespesa: this.gerarIdMock(),
      valorDespesa: payload.valorDespesa,
      dataDespesa: payload.dataDespesa,
      essencial: payload.essencial,
      observacao: payload.observacao,
      tags: [...payload.tags],
      idCategoria: payload.idCategoria,
      idDependente: payload.idDependente,
    };

    const despesasAtualizadas = [novaDespesa, ...estado.despesas];
    const mesAfetado = extrairMesReferencia(novaDespesa.dataDespesa);
    const resumosAtualizados = this.recalcularResumoDoMesMock(
      estado,
      despesasAtualizadas,
      mesAfetado
    );

    this.salvarEstadoMock({
      ...estado,
      despesas: despesasAtualizadas,
      resumosMensais: resumosAtualizados,
    });

    return of(novaDespesa);
  }

  private executarMockAtualizarDespesa(
    idDespesa: string,
    payload: AtualizarDespesaRequest
  ): Observable<Despesa> {
    const estado = this.obterOuInicializarEstadoMock();
    const despesaAnterior = estado.despesas.find((item) => item.idDespesa === idDespesa);

    if (!despesaAnterior) {
      return throwError(() => new Error('Despesa não encontrada.'));
    }

    const despesaAtualizada: Despesa = {
      idDespesa,
      valorDespesa: payload.valorDespesa,
      dataDespesa: payload.dataDespesa,
      essencial: payload.essencial,
      observacao: payload.observacao,
      tags: [...payload.tags],
      idCategoria: payload.idCategoria,
      idDependente: payload.idDependente,
    };

    const despesasAtualizadas = estado.despesas.map((item) =>
      item.idDespesa === idDespesa ? despesaAtualizada : item
    );

    const mesAnterior = extrairMesReferencia(despesaAnterior.dataDespesa);
    const mesNovo = extrairMesReferencia(despesaAtualizada.dataDespesa);

    let resumosAtualizados = this.recalcularResumoDoMesMock(
      estado,
      despesasAtualizadas,
      mesAnterior
    );
    if (mesNovo !== mesAnterior) {
      resumosAtualizados = this.recalcularResumoDoMesMock(
        { ...estado, resumosMensais: resumosAtualizados },
        despesasAtualizadas,
        mesNovo
      );
    }

    this.salvarEstadoMock({
      ...estado,
      despesas: despesasAtualizadas,
      resumosMensais: resumosAtualizados,
    });

    return of(despesaAtualizada);
  }

  private executarMockExcluirDespesa(idDespesa: string): Observable<void> {
    const estado = this.obterOuInicializarEstadoMock();
    const despesaAlvo = estado.despesas.find((item) => item.idDespesa === idDespesa);

    if (!despesaAlvo) {
      return throwError(() => new Error('Despesa não encontrada.'));
    }

    const despesasAtualizadas = estado.despesas.filter((item) => item.idDespesa !== idDespesa);
    const mesAfetado = extrairMesReferencia(despesaAlvo.dataDespesa);
    const resumosAtualizados = this.recalcularResumoDoMesMock(
      estado,
      despesasAtualizadas,
      mesAfetado
    );

    this.salvarEstadoMock({
      ...estado,
      despesas: despesasAtualizadas,
      resumosMensais: resumosAtualizados,
    });

    return of(void 0);
  }

  private aplicarFiltroMock(
    despesas: readonly Despesa[],
    filtro?: FiltroDespesa
  ): readonly Despesa[] {
    if (!filtro) {
      return [...despesas];
    }

    const tagNormalizada = filtro.tag ? normalizarTag(filtro.tag) : '';
    return despesas.filter((despesa) => {
      if (filtro.mesReferencia && extrairMesReferencia(despesa.dataDespesa) !== filtro.mesReferencia) {
        return false;
      }
      if (filtro.idDependente && despesa.idDependente !== filtro.idDependente) {
        return false;
      }
      if (filtro.idCategoria && despesa.idCategoria !== filtro.idCategoria) {
        return false;
      }
      if (typeof filtro.essencial === 'boolean' && despesa.essencial !== filtro.essencial) {
        return false;
      }
      if (tagNormalizada && !despesa.tags.some((tag) => normalizarTag(tag) === tagNormalizada)) {
        return false;
      }
      return true;
    });
  }

  private recalcularResumoDoMesMock(
    estado: MockDespesasEstado,
    despesasAtualizadas: readonly Despesa[],
    mesReferencia: string
  ): readonly ResumoMensal[] {
    if (!mesReferencia) {
      return estado.resumosMensais;
    }

    const despesasDoMes = despesasAtualizadas.filter(
      (despesa) => extrairMesReferencia(despesa.dataDespesa) === mesReferencia
    );
    const balanco = calcularBalancoMensal(despesasDoMes);
    const totalGastosFixosInformativo = arredondarMoeda(
      estado.perfilFinanceiro.gastosFixosMensais +
        estado.dependentes.reduce((soma, dependente) => soma + dependente.gastosFixosMensais, 0)
    );
    const rendaMensal = estado.perfilFinanceiro.rendaMensal;
    const resumoExistente = estado.resumosMensais.find(
      (resumo) => resumo.mesReferencia === mesReferencia
    );

    const novoResumo: ResumoMensal = {
      idResumo: resumoExistente?.idResumo ?? `resumo-${mesReferencia}`,
      mesReferencia,
      rendaTotal: resumoExistente?.rendaTotal ?? rendaMensal,
      totalDespesas: balanco.totalGasto,
      totalGastosFixos: resumoExistente?.totalGastosFixos ?? totalGastosFixosInformativo,
      valorPoupado: arredondarMoeda((resumoExistente?.rendaTotal ?? rendaMensal) - balanco.totalGasto),
      totalEssenciais: balanco.totalEssenciais,
      totalNaoEssenciais: balanco.totalNaoEssenciais,
    };

    if (resumoExistente) {
      return estado.resumosMensais.map((resumo) =>
        resumo.mesReferencia === mesReferencia ? novoResumo : resumo
      );
    }

    return [...estado.resumosMensais, novoResumo];
  }

  private obterChaveStorageMock(): string {
    const usuarioId = this.authService.usuarioAtual()?.idUsuario ?? USUARIO_ANONIMO_STORAGE_KEY;
    return `${MOCK_DESPESAS_STORAGE_PREFIX}${usuarioId}`;
  }

  private obterOuInicializarEstadoMock(): MockDespesasEstado {
    const chave = this.obterChaveStorageMock();
    const bruto = localStorage.getItem(chave);

    if (bruto) {
      try {
        const parsed = JSON.parse(bruto) as Partial<MockDespesasEstado>;
        if (
          Array.isArray(parsed.categorias) &&
          Array.isArray(parsed.dependentes) &&
          Array.isArray(parsed.despesas) &&
          Array.isArray(parsed.resumosMensais) &&
          parsed.perfilFinanceiro
        ) {
          return {
            ...(parsed as MockDespesasEstado),
            dependentes: parsed.dependentes.map((item) => this.normalizarDependenteMock(item)),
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

  private normalizarDependenteMock(origem: unknown): Dependente {
    const item = (origem ?? {}) as Record<string, unknown>;
    const tipoDependente =
      normalizarTipoDependente(
        typeof item['tipoDependente'] === 'string' ? item['tipoDependente'] : null,
        {
          naturezaDependente:
            typeof item['naturezaDependente'] === 'string' ? item['naturezaDependente'] : null,
          tipoAnimal: typeof item['tipoAnimal'] === 'string' ? item['tipoAnimal'] : null,
          generoPet: typeof item['generoPet'] === 'string' ? item['generoPet'] : null,
        }
      ) ?? 'PESSOA';

    const gastos = Number(item['gastosFixosMensais'] ?? 0);

    return {
      idDependente: String(item['idDependente'] ?? ''),
      nomeDependente: String(item['nomeDependente'] ?? ''),
      tipoDependente,
      grauParentesco:
        tipoDependente === 'PESSOA'
          ? normalizarGrauParentesco(
              typeof item['grauParentesco'] === 'string' ? item['grauParentesco'] : null
            )
          : null,
      tipoAnimal:
        tipoDependente === 'PET'
          ? normalizarTipoAnimal(typeof item['tipoAnimal'] === 'string' ? item['tipoAnimal'] : null)
          : null,
      genero:
        tipoDependente === 'PESSOA'
          ? normalizarGenero(typeof item['genero'] === 'string' ? item['genero'] : null)
          : null,
      generoPet:
        tipoDependente === 'PET'
          ? normalizarGeneroPet(typeof item['generoPet'] === 'string' ? item['generoPet'] : null)
          : null,
      gastosFixosMensais: arredondarMoeda(Math.max(0, Number.isFinite(gastos) ? gastos : 0)),
    };
  }

  private salvarEstadoMock(estado: MockDespesasEstado): void {
    localStorage.setItem(this.obterChaveStorageMock(), JSON.stringify(estado));
  }

  private criarEstadoMockInicial(): MockDespesasEstado {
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
        idDespesa: 'desp-04',
        valorDespesa: 180,
        dataDespesa: `${mesAtual}-09`,
        essencial: false,
        observacao: 'Cinema e jantar',
        tags: ['fimdesemana'],
        idCategoria: 'cat-lazer',
        idDependente: null,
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
        idDespesa: 'desp-06',
        valorDespesa: 220,
        dataDespesa: `${mesAtual}-06`,
        essencial: true,
        observacao: 'Combustível da semana',
        tags: ['transporte'],
        idCategoria: 'cat-transporte',
        idDependente: null,
      },
      {
        idDespesa: 'desp-07',
        valorDespesa: 150,
        dataDespesa: `${mesAtual}-05`,
        essencial: false,
        observacao: 'Show ao vivo',
        tags: ['musica'],
        idCategoria: 'cat-lazer',
        idDependente: null,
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
      {
        idDespesa: 'desp-09',
        valorDespesa: 50,
        dataDespesa: `${mesAtual}-02`,
        essencial: false,
        observacao: 'Assinatura de jogos online',
        tags: ['games', 'mensal'],
        idCategoria: 'cat-lazer',
        idDependente: null,
      },
    ];

    const historicoAnterior: readonly { essenciais: number; naoEssenciais: number }[] = [
      { essenciais: 3400, naoEssenciais: 1950 },
      { essenciais: 2850, naoEssenciais: 1180 },
      { essenciais: 3500, naoEssenciais: 1620 },
      { essenciais: 3100, naoEssenciais: 1200 },
      { essenciais: 2550, naoEssenciais: 1000 },
    ];

    const balancoAtual = calcularBalancoMensal(despesas);
    const totalGastosFixosInformativo = 2570;

    const resumosMensais: ResumoMensal[] = ultimosMeses.map((mes, indice) => {
      if (indice === ultimosMeses.length - 1) {
        return {
          idResumo: `resumo-${mes}`,
          mesReferencia: mes,
          rendaTotal: perfilFinanceiro.rendaMensal,
          totalDespesas: balancoAtual.totalGasto,
          totalGastosFixos: totalGastosFixosInformativo,
          valorPoupado: arredondarMoeda(perfilFinanceiro.rendaMensal - balancoAtual.totalGasto),
          totalEssenciais: balancoAtual.totalEssenciais,
          totalNaoEssenciais: balancoAtual.totalNaoEssenciais,
        };
      }

      const dadosHistorico = historicoAnterior[indice] ?? { essenciais: 2400, naoEssenciais: 900 };
      const totalDespesas = arredondarMoeda(dadosHistorico.essenciais + dadosHistorico.naoEssenciais);
      return {
        idResumo: `resumo-${mes}`,
        mesReferencia: mes,
        rendaTotal: perfilFinanceiro.rendaMensal,
        totalDespesas,
        totalGastosFixos: totalGastosFixosInformativo,
        valorPoupado: arredondarMoeda(perfilFinanceiro.rendaMensal - totalDespesas),
        totalEssenciais: dadosHistorico.essenciais,
        totalNaoEssenciais: dadosHistorico.naoEssenciais,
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
      return crypto.randomUUID();
    }
    return `desp-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  }
}
