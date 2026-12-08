import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable, of, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  Categoria,
  Dependente,
  Despesa,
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
  AtualizarTetoCategoriaRequest,
  ContextoCategorias,
  CriarCategoriaRequest,
} from '../models/categorias-feature.model';
import {
  arredondarMoeda,
  categoriaDuplicada,
  listarUltimosMesesReferencia,
  obterMesAtualReferencia,
} from '../utils/categorias-calculos.util';

/**
 * Contratos REST esperados no backend (alinhados ao PRJ4):
 * - GET  /api/categorias                         -> Categoria[]
 * - POST /api/categorias                         (body: CriarCategoriaRequest)         -> Categoria
 * - PUT  /api/categorias/{idCategoria}/teto      (body: AtualizarTetoCategoriaRequest) -> Categoria
 * - GET  /api/despesas                           -> Despesa[]
 * - GET  /api/dependentes                        -> Dependente[]
 * - GET  /api/resumos-mensais                    -> ResumoMensal[]
 *
 * Enquanto environment.useMocks estiver ativo, o mock abaixo permanece 100% isolado neste serviço
 * e compartilha o mesmo snapshot de localStorage adotado pela feature de Despesas.
 */

const MOCK_STORAGE_PREFIX = 'budgeit_mock_despesas_v1_';
const USUARIO_ANONIMO_STORAGE_KEY = 'anonimo';

interface MockEstadoCompartilhado {
  readonly categorias: readonly Categoria[];
  readonly dependentes: readonly Dependente[];
  readonly perfilFinanceiro: PerfilFinanceiro;
  readonly resumosMensais: readonly ResumoMensal[];
  readonly despesas: readonly Despesa[];
}

@Injectable({
  providedIn: 'root',
})
export class CategoriasService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  private readonly categoriasUrl = `${environment.apiUrl}/api/categorias`;
  private readonly despesasUrl = `${environment.apiUrl}/api/despesas`;
  private readonly dependentesUrl = `${environment.apiUrl}/api/dependentes`;
  private readonly resumosMensaisUrl = `${environment.apiUrl}/api/resumos-mensais`;

  carregarContextoInicial(): Observable<ContextoCategorias> {
    if (environment.useMocks) {
      const estado = this.obterOuInicializarEstadoMock();
      return of({
        categorias: [...estado.categorias],
        despesas: [...estado.despesas],
        dependentes: [...estado.dependentes],
        resumosMensais: [...estado.resumosMensais],
      });
    }

    return forkJoin({
      categorias: this.http
        .get<Categoria[]>(this.categoriasUrl)
        .pipe(map((lista) => lista.map((item) => this.normalizarCategoriaResposta(item)))),
      despesas: this.http
        .get<Despesa[]>(this.despesasUrl)
        .pipe(map((lista) => lista.map((item) => this.normalizarDespesaResposta(item)))),
      dependentes: this.http
        .get<Dependente[]>(this.dependentesUrl)
        .pipe(map((lista) => lista.map((item) => this.normalizarDependenteMock(item)))),
      resumosMensais: this.http.get<ResumoMensal[]>(this.resumosMensaisUrl),
    });
  }

  criarCategoria(payload: CriarCategoriaRequest): Observable<Categoria> {
    const payloadNormalizado: CriarCategoriaRequest = {
      nomeCategoria: payload.nomeCategoria.trim(),
      limiteMensal: this.normalizarTeto(payload.limiteMensal),
    };

    if (environment.useMocks) {
      return this.executarMockCriarCategoria(payloadNormalizado);
    }

    return this.http
      .post<Categoria>(this.categoriasUrl, payloadNormalizado)
      .pipe(map((item) => this.normalizarCategoriaResposta(item)));
  }

  atualizarTetoCategoria(
    idCategoria: string,
    payload: AtualizarTetoCategoriaRequest
  ): Observable<Categoria> {
    const payloadNormalizado: AtualizarTetoCategoriaRequest = {
      limiteMensal: this.normalizarTeto(payload.limiteMensal),
    };

    if (environment.useMocks) {
      return this.executarMockAtualizarTeto(idCategoria, payloadNormalizado);
    }

    return this.http
      .put<Categoria>(
        `${this.categoriasUrl}/${encodeURIComponent(idCategoria)}/teto`,
        payloadNormalizado
      )
      .pipe(map((item) => this.normalizarCategoriaResposta(item)));
  }

  private normalizarCategoriaResposta(categoria: Categoria): Categoria {
    return {
      idCategoria: String(categoria.idCategoria ?? ''),
      nomeCategoria: String(categoria.nomeCategoria ?? '').trim(),
      limiteMensal: this.normalizarTeto(Number(categoria.limiteMensal)),
      personalizada: Boolean(categoria.personalizada),
    };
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

  private normalizarTeto(valor: number): number {
    if (!Number.isFinite(valor) || valor <= 0) {
      return 0;
    }
    return arredondarMoeda(valor);
  }

  private executarMockCriarCategoria(payload: CriarCategoriaRequest): Observable<Categoria> {
    const estado = this.obterOuInicializarEstadoMock();

    if (categoriaDuplicada(payload.nomeCategoria, estado.categorias)) {
      return throwError(() => new Error('Já existe uma categoria com esse nome.'));
    }

    const novaCategoria: Categoria = {
      idCategoria: this.gerarIdMock(),
      nomeCategoria: payload.nomeCategoria,
      limiteMensal: payload.limiteMensal,
      personalizada: true,
    };

    this.salvarEstadoMock({
      ...estado,
      categorias: [...estado.categorias, novaCategoria],
    });

    return of(novaCategoria);
  }

  private executarMockAtualizarTeto(
    idCategoria: string,
    payload: AtualizarTetoCategoriaRequest
  ): Observable<Categoria> {
    const estado = this.obterOuInicializarEstadoMock();
    const existente = estado.categorias.find((item) => item.idCategoria === idCategoria);

    if (!existente) {
      return throwError(() => new Error('Categoria não encontrada.'));
    }

    const atualizada: Categoria = {
      ...existente,
      limiteMensal: payload.limiteMensal,
    };

    this.salvarEstadoMock({
      ...estado,
      categorias: estado.categorias.map((item) =>
        item.idCategoria === idCategoria ? atualizada : item
      ),
    });

    return of(atualizada);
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
      { idCategoria: 'cat-lazer', nomeCategoria: 'Lazer', limiteMensal: 400, personalizada: false },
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

    const totalDespesasMes = arredondarMoeda(
      despesas.reduce((soma, item) => soma + item.valorDespesa, 0)
    );
    const totalEssenciaisMes = arredondarMoeda(
      despesas.filter((item) => item.essencial).reduce((soma, item) => soma + item.valorDespesa, 0)
    );
    const totalNaoEssenciaisMes = arredondarMoeda(totalDespesasMes - totalEssenciaisMes);

    const resumosMensais: ResumoMensal[] = ultimosMeses.map((mes, indice) => {
      if (indice === ultimosMeses.length - 1) {
        return {
          idResumo: `resumo-${mes}`,
          mesReferencia: mes,
          rendaTotal: perfilFinanceiro.rendaMensal,
          totalDespesas: totalDespesasMes,
          totalGastosFixos: 2570,
          valorPoupado: arredondarMoeda(perfilFinanceiro.rendaMensal - totalDespesasMes),
          totalEssenciais: totalEssenciaisMes,
          totalNaoEssenciais: totalNaoEssenciaisMes,
        };
      }

      return {
        idResumo: `resumo-${mes}`,
        mesReferencia: mes,
        rendaTotal: perfilFinanceiro.rendaMensal,
        totalDespesas: 3300,
        totalGastosFixos: 2570,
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
      return `cat-${crypto.randomUUID()}`;
    }
    return `cat-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  }
}
