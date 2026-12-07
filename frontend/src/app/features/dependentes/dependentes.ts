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
import { Categoria, Despesa, ResumoMensal } from '../../core/models';
import { DespesasPorPessoa } from './components/despesas-por-pessoa/despesas-por-pessoa';
import {
  FormularioDependente,
  SubmissaoDependenteEvento,
} from './components/formulario-dependente/formulario-dependente';
import { ListaDependentes } from './components/lista-dependentes/lista-dependentes';
import { ModalConfirmacaoRemocao } from './components/modal-confirmacao-remocao/modal-confirmacao-remocao';
import { ResumoPerfilDependentes } from './components/resumo-perfil-dependentes/resumo-perfil-dependentes';
import { TabelaDespesasDependentes } from './components/tabela-despesas-dependentes/tabela-despesas-dependentes';
import {
  DependenteRegistro,
  ResumoPerfilUsuario,
} from './models/dependentes-feature.model';
import { DependentesService } from './services/dependentes.service';
import {
  calcularResumoDependentesMes,
  extrairMesReferencia,
  formatarMoedaBr,
  listarOpcoesMesesDependentes,
  montarCardsDependentes,
  montarDespesasDependentes,
  obterMesAtualReferencia,
} from './utils/dependentes-calculos.util';

@Component({
  selector: 'app-dependentes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ResumoPerfilDependentes,
    DespesasPorPessoa,
    ListaDependentes,
    FormularioDependente,
    TabelaDespesasDependentes,
    ModalConfirmacaoRemocao,
  ],
  templateUrl: './dependentes.html',
  styleUrl: './dependentes.scss',
})
export class Dependentes implements OnInit {
  private readonly dependentesService = inject(DependentesService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly carregando = signal(true);
  protected readonly erroCarregamento = signal<string | null>(null);
  protected readonly salvando = signal(false);
  protected readonly removendo = signal(false);
  protected readonly mensagemFeedback = signal<string | null>(null);
  protected readonly erroOperacao = signal<string | null>(null);
  protected readonly versaoResetFormulario = signal(0);

  protected readonly dependentes = signal<readonly DependenteRegistro[]>([]);
  protected readonly despesas = signal<readonly Despesa[]>([]);
  protected readonly categorias = signal<readonly Categoria[]>([]);
  protected readonly resumosMensais = signal<readonly ResumoMensal[]>([]);
  protected readonly resumoPerfil = signal<ResumoPerfilUsuario | null>(null);

  protected readonly mesSelecionado = signal<string>(obterMesAtualReferencia());
  protected readonly dependenteEmEdicao = signal<DependenteRegistro | null>(null);
  protected readonly dependenteParaRemover = signal<DependenteRegistro | null>(null);

  protected readonly opcoesMeses = computed(() =>
    listarOpcoesMesesDependentes(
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

  protected readonly resumoMes = computed(() =>
    calcularResumoDependentesMes(
      this.despesasDoMes(),
      this.dependentes(),
      this.resumoPerfil()?.primeiroNome ?? 'Você'
    )
  );

  protected readonly cardsDependentes = computed(() =>
    montarCardsDependentes(this.dependentes(), this.despesasDoMes())
  );

  protected readonly despesasDosDependentes = computed(() =>
    montarDespesasDependentes(
      this.despesasDoMes(),
      this.categorias(),
      this.dependentes()
    )
  );

  protected readonly formatarMoeda = formatarMoedaBr;

  ngOnInit(): void {
    this.carregarDados();
  }

  protected carregarDados(): void {
    this.carregando.set(true);
    this.erroCarregamento.set(null);

    this.dependentesService
      .carregarContextoInicial()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (contexto) => {
          this.dependentes.set(contexto.dependentes);
          this.despesas.set(contexto.despesas);
          this.categorias.set(contexto.categorias);
          this.resumosMensais.set(contexto.resumosMensais);
          this.resumoPerfil.set(contexto.resumoPerfil);
          this.carregando.set(false);
        },
        error: () => {
          this.erroCarregamento.set(
            'Não foi possível carregar os dependentes. Tente novamente.'
          );
          this.carregando.set(false);
        },
      });
  }

  protected aoAlterarMes(evento: Event): void {
    this.mesSelecionado.set((evento.target as HTMLSelectElement).value);
  }

  protected iniciarEdicao(dependente: DependenteRegistro): void {
    this.erroOperacao.set(null);
    this.mensagemFeedback.set(null);
    this.dependenteEmEdicao.set(dependente);
  }

  protected cancelarEdicao(): void {
    this.dependenteEmEdicao.set(null);
  }

  protected aoSubmeterFormulario(evento: SubmissaoDependenteEvento): void {
    this.salvando.set(true);
    this.erroOperacao.set(null);
    this.mensagemFeedback.set(null);

    const requisicao$ = evento.idDependenteEmEdicao
      ? this.dependentesService.atualizarDependente(evento.idDependenteEmEdicao, evento.payload)
      : this.dependentesService.criarDependente(evento.payload);

    requisicao$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (salvo) => {
        if (evento.idDependenteEmEdicao) {
          this.dependentes.update((atuais) =>
            atuais.map((item) => (item.idDependente === salvo.idDependente ? salvo : item))
          );
          this.mensagemFeedback.set(
            `Dependente "${salvo.nomeDependente}" atualizado com sucesso.`
          );
        } else {
          this.dependentes.update((atuais) => [...atuais, salvo]);
          this.mensagemFeedback.set(
            `Dependente "${salvo.nomeDependente}" cadastrado com sucesso.`
          );
        }

        this.dependenteEmEdicao.set(null);
        this.versaoResetFormulario.update((versao) => versao + 1);
        this.salvando.set(false);
      },
      error: () => {
        this.erroOperacao.set('Não foi possível salvar o dependente. Tente novamente.');
        this.salvando.set(false);
      },
    });
  }

  protected solicitarRemocao(dependente: DependenteRegistro): void {
    this.erroOperacao.set(null);
    this.mensagemFeedback.set(null);
    this.dependenteParaRemover.set(dependente);
  }

  protected cancelarRemocao(): void {
    this.dependenteParaRemover.set(null);
  }

  protected confirmarRemocao(): void {
    const alvo = this.dependenteParaRemover();
    if (!alvo) {
      return;
    }

    this.removendo.set(true);
    this.erroOperacao.set(null);

    this.dependentesService
      .removerDependente(alvo.idDependente)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.dependentes.update((atuais) =>
            atuais.filter((item) => item.idDependente !== alvo.idDependente)
          );
          this.despesas.update((atuais) =>
            atuais.map((despesa) =>
              despesa.idDependente === alvo.idDependente
                ? { ...despesa, idDependente: null }
                : despesa
            )
          );

          if (this.dependenteEmEdicao()?.idDependente === alvo.idDependente) {
            this.dependenteEmEdicao.set(null);
            this.versaoResetFormulario.update((versao) => versao + 1);
          }

          this.dependenteParaRemover.set(null);
          this.removendo.set(false);
          this.mensagemFeedback.set(
            `Dependente "${alvo.nomeDependente}" removido com sucesso.`
          );
        },
        error: () => {
          this.erroOperacao.set('Não foi possível remover o dependente. Tente novamente.');
          this.removendo.set(false);
        },
      });
  }
}
