import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Categoria, Dependente, Despesa, ResumoMensal } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import {
  DetalheCategoria,
  SalvarTetoEvento,
} from './components/detalhe-categoria/detalhe-categoria';
import { FormularioNovaCategoria } from './components/formulario-nova-categoria/formulario-nova-categoria';
import { ListaCategorias } from './components/lista-categorias/lista-categorias';
import {
  CriarCategoriaRequest,
  DespesaCategoriaItem,
} from './models/categorias-feature.model';
import { CategoriasService } from './services/categorias.service';
import {
  extrairMesReferencia,
  filtrarDespesasDaCategoria,
  filtrarResumosCategoriasPorBusca,
  listarOpcoesMesesCategorias,
  montarResumosCategoriasMensais,
  obterMesAtualReferencia,
} from './utils/categorias-calculos.util';

@Component({
  selector: 'app-categorias',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ListaCategorias, DetalheCategoria, FormularioNovaCategoria],
  templateUrl: './categorias.html',
  styleUrl: './categorias.scss',
})
export class Categorias implements OnInit {
  private readonly categoriasService = inject(CategoriasService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly carregando = signal(true);
  protected readonly erroCarregamento = signal<string | null>(null);
  protected readonly salvandoTeto = signal(false);
  protected readonly criandoCategoria = signal(false);
  protected readonly mensagemFeedback = signal<string | null>(null);
  protected readonly erroOperacao = signal<string | null>(null);
  protected readonly versaoResetFormulario = signal(0);

  protected readonly categorias = signal<readonly Categoria[]>([]);
  protected readonly despesas = signal<readonly Despesa[]>([]);
  protected readonly dependentes = signal<readonly Dependente[]>([]);
  protected readonly resumosMensais = signal<readonly ResumoMensal[]>([]);

  protected readonly mesSelecionado = signal<string>(obterMesAtualReferencia());
  protected readonly termoBusca = signal<string>('');
  protected readonly idCategoriaSelecionada = signal<string | null>(null);

  protected readonly nomeUsuarioAtual = computed(
    () => this.authService.usuarioAtual()?.nomeUsuario ?? 'Você'
  );

  protected readonly opcoesMeses = computed(() =>
    listarOpcoesMesesCategorias(
      obterMesAtualReferencia(),
      this.despesas(),
      this.resumosMensais()
    )
  );

  protected readonly despesasDoMes = computed(() => {
    const mes = this.mesSelecionado();
    return this.despesas().filter(
      (despesa) => extrairMesReferencia(despesa.dataDespesa) === mes
    );
  });

  protected readonly resumosCategorias = computed(() =>
    montarResumosCategoriasMensais(this.categorias(), this.despesasDoMes())
  );

  protected readonly resumosFiltrados = computed(() =>
    filtrarResumosCategoriasPorBusca(
      this.resumosCategorias(),
      this.despesasDoMes(),
      this.termoBusca()
    )
  );

  protected readonly idCategoriaEfetiva = computed<string | null>(() => {
    const filtrados = this.resumosFiltrados();
    if (filtrados.length === 0) {
      return null;
    }

    const selecionada = this.idCategoriaSelecionada();
    if (selecionada && filtrados.some((item) => item.categoria.idCategoria === selecionada)) {
      return selecionada;
    }

    return filtrados[0].categoria.idCategoria;
  });

  protected readonly resumoSelecionado = computed(() => {
    const id = this.idCategoriaEfetiva();
    if (!id) {
      return null;
    }

    return this.resumosFiltrados().find((item) => item.categoria.idCategoria === id) ?? null;
  });

  protected readonly nomesDependentes = computed<Readonly<Record<string, string>>>(() => {
    const mapa: Record<string, string> = {};
    for (const dependente of this.dependentes()) {
      mapa[dependente.idDependente] = dependente.nomeDependente;
    }
    return mapa;
  });

  protected readonly despesasDaCategoriaSelecionada = computed<readonly DespesaCategoriaItem[]>(() => {
    const atual = this.resumoSelecionado();
    if (!atual) {
      return [];
    }

    const filtradas = filtrarDespesasDaCategoria(
      this.despesasDoMes(),
      atual.categoria.idCategoria,
      atual.categoria.nomeCategoria,
      this.termoBusca()
    );
    const mapaDependentes = this.nomesDependentes();
    const nomeProprio = this.nomeUsuarioAtual();

    return filtradas.map((despesa) => ({
      despesa,
      nomeVinculo: despesa.idDependente
        ? (mapaDependentes[despesa.idDependente] ?? 'Dependente')
        : nomeProprio,
    }));
  });

  ngOnInit(): void {
    this.carregarDados();
  }

  protected carregarDados(): void {
    this.carregando.set(true);
    this.erroCarregamento.set(null);

    this.categoriasService
      .carregarContextoInicial()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (contexto) => {
          this.categorias.set(contexto.categorias);
          this.despesas.set(contexto.despesas);
          this.dependentes.set(contexto.dependentes);
          this.resumosMensais.set(contexto.resumosMensais);

          if (!this.idCategoriaSelecionada() && contexto.categorias.length > 0) {
            this.idCategoriaSelecionada.set(contexto.categorias[0].idCategoria);
          }

          this.carregando.set(false);
        },
        error: () => {
          this.erroCarregamento.set(
            'Não foi possível carregar as categorias. Tente novamente.'
          );
          this.carregando.set(false);
        },
      });
  }

  protected aoAlterarBusca(evento: Event): void {
    this.termoBusca.set((evento.target as HTMLInputElement).value);
  }

  protected aoAlterarMes(evento: Event): void {
    this.mesSelecionado.set((evento.target as HTMLSelectElement).value);
  }

  protected selecionarCategoria(idCategoria: string): void {
    this.idCategoriaSelecionada.set(idCategoria);
    this.erroOperacao.set(null);
  }

  protected aoSalvarTeto(evento: SalvarTetoEvento): void {
    this.salvandoTeto.set(true);
    this.erroOperacao.set(null);
    this.mensagemFeedback.set(null);

    this.categoriasService
      .atualizarTetoCategoria(evento.idCategoria, { limiteMensal: evento.limiteMensal })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (categoriaAtualizada) => {
          this.categorias.update((atuais) =>
            atuais.map((item) =>
              item.idCategoria === categoriaAtualizada.idCategoria ? categoriaAtualizada : item
            )
          );
          this.mensagemFeedback.set(
            categoriaAtualizada.limiteMensal > 0
              ? `Teto mensal de ${categoriaAtualizada.nomeCategoria} atualizado com sucesso.`
              : `Teto mensal de ${categoriaAtualizada.nomeCategoria} removido.`
          );
          this.salvandoTeto.set(false);
        },
        error: () => {
          this.erroOperacao.set('Não foi possível atualizar o teto da categoria. Tente novamente.');
          this.salvandoTeto.set(false);
        },
      });
  }

  protected aoCriarCategoria(payload: CriarCategoriaRequest): void {
    this.criandoCategoria.set(true);
    this.erroOperacao.set(null);
    this.mensagemFeedback.set(null);

    this.categoriasService
      .criarCategoria(payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (novaCategoria) => {
          this.categorias.update((atuais) => [...atuais, novaCategoria]);
          this.termoBusca.set('');
          this.idCategoriaSelecionada.set(novaCategoria.idCategoria);
          this.versaoResetFormulario.update((versao) => versao + 1);
          this.mensagemFeedback.set(
            `Categoria "${novaCategoria.nomeCategoria}" criada com sucesso.`
          );
          this.criandoCategoria.set(false);
        },
        error: (erro: unknown) => {
          const mensagem =
            erro instanceof Error && erro.message
              ? erro.message
              : 'Não foi possível criar a categoria. Tente novamente.';
          this.erroOperacao.set(mensagem);
          this.criandoCategoria.set(false);
        },
      });
  }
}
