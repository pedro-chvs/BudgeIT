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
import { switchMap } from 'rxjs';
import {
  Categoria,
  Dependente,
  Despesa,
  obterLabelGrauParentesco,
  obterLabelTipoAnimal,
  PerfilFinanceiro,
  ResumoMensal,
} from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { EvolucaoSeisMeses } from './components/evolucao-seis-meses/evolucao-seis-meses';
import { ExtratoDespesas } from './components/extrato-despesas/extrato-despesas';
import {
  EnvioFormularioDespesa,
  FormularioDespesa,
} from './components/formulario-despesa/formulario-despesa';
import { ModalConfirmacaoExclusao } from './components/modal-confirmacao-exclusao/modal-confirmacao-exclusao';
import { ModalConfirmacaoTeto } from './components/modal-confirmacao-teto/modal-confirmacao-teto';
import { ResumoDespesas } from './components/resumo-despesas/resumo-despesas';
import {
  FiltroExtratoDespesas,
  ImpactoTetoDespesa,
  OpcaoSelecao,
  RascunhoImpactoDespesa,
  SubmissaoDespesaEvento,
} from './models/despesas-feature.model';
import { DespesasService } from './services/despesas.service';
import {
  calcularAlertasTetoDoMes,
  calcularBalancoMensal,
  calcularImpactoTetoDespesa,
  construirEvolucaoSeisMeses,
  extrairMesReferencia,
  extrairTagsDisponiveis,
  filtrarDespesas,
  formatarMoedaBr,
  listarOpcoesMeses,
  obterMesAtualReferencia,
  VINCULO_PROPRIO_USUARIO,
} from './utils/despesas-calculos.util';

@Component({
  selector: 'app-despesas',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ResumoDespesas,
    EvolucaoSeisMeses,
    ExtratoDespesas,
    FormularioDespesa,
    ModalConfirmacaoTeto,
    ModalConfirmacaoExclusao,
  ],
  templateUrl: './despesas.html',
  styleUrl: './despesas.scss',
})
export class Despesas implements OnInit {
  private readonly despesasService = inject(DespesasService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly carregando = signal(true);
  protected readonly erroCarregamento = signal<string | null>(null);
  protected readonly salvando = signal(false);
  protected readonly excluindo = signal(false);
  protected readonly mensagemFeedback = signal<string | null>(null);
  protected readonly erroOperacao = signal<string | null>(null);

  protected readonly categorias = signal<readonly Categoria[]>([]);
  protected readonly dependentes = signal<readonly Dependente[]>([]);
  protected readonly perfilFinanceiro = signal<PerfilFinanceiro | null>(null);
  protected readonly resumosMensais = signal<readonly ResumoMensal[]>([]);
  protected readonly despesas = signal<readonly Despesa[]>([]);

  protected readonly filtro = signal<FiltroExtratoDespesas>({
    mesReferencia: obterMesAtualReferencia(),
    vinculo: '',
    idCategoria: '',
    classificacao: 'TODAS',
    tag: '',
  });

  protected readonly despesaEmEdicao = signal<Despesa | null>(null);
  protected readonly despesaParaExcluir = signal<Despesa | null>(null);
  protected readonly submissaoPendenteTeto = signal<SubmissaoDespesaEvento | null>(null);
  protected readonly rascunhoFormulario = signal<RascunhoImpactoDespesa | null>(null);
  protected readonly versaoResetFormulario = signal(0);

  protected readonly nomeUsuarioAtual = computed(
    () => this.authService.usuarioAtual()?.nomeUsuario ?? 'Você'
  );

  protected readonly tetoGastosGlobal = computed(
    () => this.perfilFinanceiro()?.tetoGastosGlobal ?? 0
  );

  protected readonly despesasDoMes = computed(() => {
    const mes = this.filtro().mesReferencia;
    return this.despesas().filter(
      (despesa) => extrairMesReferencia(despesa.dataDespesa) === mes
    );
  });

  protected readonly balancoMensal = computed(() =>
    calcularBalancoMensal(this.despesasDoMes())
  );

  protected readonly alertasTetoAtivos = computed(() =>
    calcularAlertasTetoDoMes(
      this.despesasDoMes(),
      this.categorias(),
      this.tetoGastosGlobal()
    )
  );

  protected readonly evolucaoSeisMeses = computed(() =>
    construirEvolucaoSeisMeses(
      this.filtro().mesReferencia,
      this.resumosMensais(),
      this.despesas(),
      this.tetoGastosGlobal()
    )
  );

  protected readonly despesasFiltradas = computed(() =>
    filtrarDespesas(this.despesas(), this.filtro())
  );

  protected readonly opcoesMeses = computed(() =>
    listarOpcoesMeses(
      obterMesAtualReferencia(),
      this.despesas(),
      this.resumosMensais()
    )
  );

  protected readonly tagsDisponiveis = computed(() =>
    extrairTagsDisponiveis(this.despesasDoMes())
  );

  protected readonly nomesCategorias = computed<Readonly<Record<string, string>>>(() => {
    const mapa: Record<string, string> = {};
    for (const categoria of this.categorias()) {
      mapa[categoria.idCategoria] = categoria.nomeCategoria;
    }
    return mapa;
  });

  protected readonly nomesVinculos = computed<Readonly<Record<string, string>>>(() => {
    const mapa: Record<string, string> = {};
    for (const dependente of this.dependentes()) {
      mapa[dependente.idDependente] = dependente.nomeDependente;
    }
    return mapa;
  });

  protected readonly opcoesVinculoFormulario = computed<readonly OpcaoSelecao[]>(() => [
    { valor: '', rotulo: `${this.nomeUsuarioAtual()} (próprio usuário)` },
    ...this.dependentes().map((dependente) => ({
      valor: dependente.idDependente,
      rotulo: this.formatarRotuloDependente(dependente),
    })),
  ]);

  protected readonly opcoesVinculoFiltro = computed<readonly OpcaoSelecao[]>(() => [
    { valor: '', rotulo: 'Todos' },
    { valor: VINCULO_PROPRIO_USUARIO, rotulo: `${this.nomeUsuarioAtual()} (próprio)` },
    ...this.dependentes().map((dependente) => ({
      valor: dependente.idDependente,
      rotulo: this.formatarRotuloDependente(dependente),
    })),
  ]);

  protected readonly impactoTetoTempoReal = computed<ImpactoTetoDespesa | null>(() => {
    const rascunho = this.rascunhoFormulario();
    if (
      !rascunho ||
      rascunho.valorDespesa === null ||
      rascunho.valorDespesa <= 0 ||
      !rascunho.idCategoria ||
      !rascunho.dataDespesa
    ) {
      return null;
    }

    return calcularImpactoTetoDespesa({
      valorDespesa: rascunho.valorDespesa,
      dataDespesa: rascunho.dataDespesa,
      idCategoria: rascunho.idCategoria,
      idDespesaEmEdicao: rascunho.idDespesaEmEdicao,
      despesas: this.despesas(),
      categorias: this.categorias(),
      tetoGastosGlobal: this.tetoGastosGlobal(),
    });
  });

  protected readonly formatarMoeda = formatarMoedaBr;

  ngOnInit(): void {
    this.carregarDados();
  }

  protected carregarDados(): void {
    this.carregando.set(true);
    this.erroCarregamento.set(null);

    this.despesasService
      .carregarContextoInicial()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (contexto) => {
          this.categorias.set(contexto.categorias);
          this.dependentes.set(contexto.dependentes);
          this.perfilFinanceiro.set(contexto.perfilFinanceiro);
          this.resumosMensais.set(contexto.resumosMensais);
          this.despesas.set(contexto.despesas);
          this.carregando.set(false);
        },
        error: () => {
          this.erroCarregamento.set(
            'Não foi possível carregar as despesas. Tente novamente.'
          );
          this.carregando.set(false);
        },
      });
  }

  protected atualizarMesCabecalho(evento: Event): void {
    const mesReferencia = (evento.target as HTMLSelectElement).value;
    this.filtro.update((atual) => ({ ...atual, mesReferencia, tag: '' }));
  }

  protected aoAlterarFiltro(novoFiltro: FiltroExtratoDespesas): void {
    const mudouMes = novoFiltro.mesReferencia !== this.filtro().mesReferencia;
    this.filtro.set(mudouMes ? { ...novoFiltro, tag: '' } : novoFiltro);
  }

  protected aoLimparFiltros(): void {
    this.filtro.update((atual) => ({
      mesReferencia: atual.mesReferencia,
      vinculo: '',
      idCategoria: '',
      classificacao: 'TODAS',
      tag: '',
    }));
  }

  protected aoAlterarRascunho(rascunho: RascunhoImpactoDespesa): void {
    this.rascunhoFormulario.set(rascunho);
  }

  protected aoSubmeterFormulario(evento: EnvioFormularioDespesa): void {
    if (this.salvando()) {
      return;
    }

    this.erroOperacao.set(null);
    this.mensagemFeedback.set(null);
    this.salvando.set(true);

    this.despesasService
      .validarTeto({
        valorDespesa: evento.payload.valorDespesa,
        dataDespesa: evento.payload.dataDespesa,
        idCategoria: evento.payload.idCategoria,
        idDespesaIgnorada: evento.idDespesaEmEdicao,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (impactoTeto) => {
          const submissao: SubmissaoDespesaEvento = {
            payload: evento.payload,
            idDespesaEmEdicao: evento.idDespesaEmEdicao,
            impactoTeto,
          };

          if (impactoTeto.requerConfirmacao) {
            this.salvando.set(false);
            this.submissaoPendenteTeto.set(submissao);
            return;
          }

          this.executarSalvamento(submissao);
        },
        error: () => {
          this.erroOperacao.set('Não foi possível validar o teto de gastos. Tente novamente.');
          this.salvando.set(false);
        },
      });
  }

  protected confirmarSalvamentoComAlerta(): void {
    const pendente = this.submissaoPendenteTeto();
    if (!pendente) {
      return;
    }
    this.executarSalvamento(pendente);
  }

  protected cancelarConfirmacaoTeto(): void {
    this.submissaoPendenteTeto.set(null);
  }

  protected iniciarEdicao(despesa: Despesa): void {
    this.erroOperacao.set(null);
    this.mensagemFeedback.set(null);
    this.despesaEmEdicao.set(despesa);
  }

  protected cancelarEdicao(): void {
    this.despesaEmEdicao.set(null);
  }

  protected solicitarExclusao(despesa: Despesa): void {
    this.erroOperacao.set(null);
    this.mensagemFeedback.set(null);
    this.despesaParaExcluir.set(despesa);
  }

  protected cancelarExclusao(): void {
    this.despesaParaExcluir.set(null);
  }

  protected confirmarExclusao(): void {
    const alvo = this.despesaParaExcluir();
    if (!alvo) {
      return;
    }

    this.excluindo.set(true);
    this.erroOperacao.set(null);

    this.despesasService
      .excluirDespesa(alvo.idDespesa)
      .pipe(
        switchMap(() => this.despesasService.listarResumosMensais()),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (resumos) => {
          this.despesas.update((atuais) =>
            atuais.filter((item) => item.idDespesa !== alvo.idDespesa)
          );
          this.resumosMensais.set(resumos);

          if (this.despesaEmEdicao()?.idDespesa === alvo.idDespesa) {
            this.despesaEmEdicao.set(null);
            this.versaoResetFormulario.update((v) => v + 1);
          }

          this.despesaParaExcluir.set(null);
          this.excluindo.set(false);
          this.mensagemFeedback.set('Despesa excluída com sucesso.');
        },
        error: () => {
          this.erroOperacao.set('Não foi possível excluir a despesa. Tente novamente.');
          this.excluindo.set(false);
        },
      });
  }

  private executarSalvamento(submissao: SubmissaoDespesaEvento): void {
    this.salvando.set(true);
    this.erroOperacao.set(null);

    const requisicao$ = submissao.idDespesaEmEdicao
      ? this.despesasService.atualizarDespesa(submissao.idDespesaEmEdicao, submissao.payload)
      : this.despesasService.criarDespesa(submissao.payload);

    let despesaSalva: Despesa | null = null;

    requisicao$
      .pipe(
        switchMap((salva) => {
          despesaSalva = salva;
          return this.despesasService.listarResumosMensais();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (resumos) => {
          if (!despesaSalva) {
            this.salvando.set(false);
            return;
          }

          const salva = despesaSalva;
          if (submissao.idDespesaEmEdicao) {
            this.despesas.update((atuais) =>
              atuais.map((item) => (item.idDespesa === salva.idDespesa ? salva : item))
            );
            this.mensagemFeedback.set('Despesa atualizada com sucesso.');
          } else {
            this.despesas.update((atuais) => [salva, ...atuais]);
            this.mensagemFeedback.set('Despesa registrada com sucesso.');
          }

          this.resumosMensais.set(resumos);

          const mesDaDespesa = extrairMesReferencia(salva.dataDespesa);
          if (mesDaDespesa && mesDaDespesa !== this.filtro().mesReferencia) {
            this.filtro.update((atual) => ({ ...atual, mesReferencia: mesDaDespesa, tag: '' }));
          }

          this.submissaoPendenteTeto.set(null);
          this.despesaEmEdicao.set(null);
          this.versaoResetFormulario.update((v) => v + 1);
          this.salvando.set(false);
        },
        error: () => {
          this.erroOperacao.set('Não foi possível salvar a despesa. Tente novamente.');
          this.submissaoPendenteTeto.set(null);
          this.salvando.set(false);
        },
      });
  }

  private formatarRotuloDependente(dependente: Dependente): string {
    const isPet = dependente.tipoDependente === 'PET';
    const detalhe = isPet
      ? (obterLabelTipoAnimal(dependente.tipoAnimal) ?? 'Pet')
      : (obterLabelGrauParentesco(dependente.grauParentesco) ?? 'Dependente');
    return `${dependente.nomeDependente} (${detalhe})`;
  }
}
