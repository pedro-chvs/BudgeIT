import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { Categoria, Despesa } from '../../../../core/models';
import {
  FiltroClassificacaoDespesa,
  FiltroExtratoDespesas,
  OpcaoSelecao,
} from '../../models/despesas-feature.model';
import {
  formatarDataBr,
  formatarMoedaBr,
  ITENS_POR_PAGINA_PADRAO,
} from '../../utils/despesas-calculos.util';

@Component({
  selector: 'app-extrato-despesas',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './extrato-despesas.html',
  styleUrl: './extrato-despesas.scss',
})
export class ExtratoDespesas {
  readonly despesasFiltradas = input.required<readonly Despesa[]>();
  readonly filtro = input.required<FiltroExtratoDespesas>();
  readonly opcoesMeses = input.required<readonly OpcaoSelecao[]>();
  readonly opcoesVinculoFiltro = input.required<readonly OpcaoSelecao[]>();
  readonly categorias = input.required<readonly Categoria[]>();
  readonly tagsDisponiveis = input.required<readonly string[]>();
  readonly nomesCategorias = input.required<Readonly<Record<string, string>>>();
  readonly nomesVinculos = input.required<Readonly<Record<string, string>>>();
  readonly nomeUsuarioAtual = input<string>('Você');
  readonly idDespesaEmEdicao = input<string | null>(null);

  readonly filtroAlterado = output<FiltroExtratoDespesas>();
  readonly limparFiltros = output<void>();
  readonly editarDespesa = output<Despesa>();
  readonly excluirDespesa = output<Despesa>();

  protected readonly paginaAtual = signal(1);
  protected readonly itensPorPagina = ITENS_POR_PAGINA_PADRAO;

  protected readonly totalDespesas = computed(() => this.despesasFiltradas().length);
  protected readonly totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.totalDespesas() / this.itensPorPagina))
  );

  protected readonly despesasPaginadas = computed(() => {
    const inicio = (this.paginaAtual() - 1) * this.itensPorPagina;
    return this.despesasFiltradas().slice(inicio, inicio + this.itensPorPagina);
  });

  protected readonly quantidadeExibida = computed(() => this.despesasPaginadas().length);

  protected readonly formatarMoeda = formatarMoedaBr;
  protected readonly formatarData = formatarDataBr;

  constructor() {
    effect(() => {
      const maximo = this.totalPaginas();
      if (this.paginaAtual() > maximo) {
        this.paginaAtual.set(maximo);
      }
    });
  }

  protected atualizarMes(evento: Event): void {
    const mesReferencia = (evento.target as HTMLSelectElement).value;
    this.paginaAtual.set(1);
    this.filtroAlterado.emit({ ...this.filtro(), mesReferencia });
  }

  protected atualizarVinculo(evento: Event): void {
    const vinculo = (evento.target as HTMLSelectElement).value;
    this.paginaAtual.set(1);
    this.filtroAlterado.emit({ ...this.filtro(), vinculo });
  }

  protected atualizarCategoria(evento: Event): void {
    const idCategoria = (evento.target as HTMLSelectElement).value;
    this.paginaAtual.set(1);
    this.filtroAlterado.emit({ ...this.filtro(), idCategoria });
  }

  protected atualizarClassificacao(evento: Event): void {
    const classificacao = (evento.target as HTMLSelectElement)
      .value as FiltroClassificacaoDespesa;
    this.paginaAtual.set(1);
    this.filtroAlterado.emit({ ...this.filtro(), classificacao });
  }

  protected atualizarTag(evento: Event): void {
    const tag = (evento.target as HTMLSelectElement).value;
    this.paginaAtual.set(1);
    this.filtroAlterado.emit({ ...this.filtro(), tag });
  }

  protected aoLimparFiltros(): void {
    this.paginaAtual.set(1);
    this.limparFiltros.emit();
  }

  protected paginaAnterior(): void {
    if (this.paginaAtual() > 1) {
      this.paginaAtual.update((pagina) => pagina - 1);
    }
  }

  protected proximaPagina(): void {
    if (this.paginaAtual() < this.totalPaginas()) {
      this.paginaAtual.update((pagina) => pagina + 1);
    }
  }

  protected obterNomeCategoria(idCategoria: string): string {
    return this.nomesCategorias()[idCategoria] ?? 'Categoria';
  }

  protected obterNomeVinculo(idDependente?: string | null): string {
    if (!idDependente) {
      return this.nomeUsuarioAtual();
    }
    return this.nomesVinculos()[idDependente] ?? 'Dependente';
  }
}
