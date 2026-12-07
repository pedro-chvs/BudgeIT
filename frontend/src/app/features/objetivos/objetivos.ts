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
import { ResumoMensal } from '../../core/models';
import { CardObjetivoFinal } from './components/card-objetivo-final/card-objetivo-final';
import { FormularioObjetivo } from './components/formulario-objetivo/formulario-objetivo';
import { ListaOutrosObjetivos } from './components/lista-outros-objetivos/lista-outros-objetivos';
import { ModalAdicionarValor } from './components/modal-adicionar-valor/modal-adicionar-valor';
import { ModalConfirmacaoRemocao } from './components/modal-confirmacao-remocao/modal-confirmacao-remocao';
import { ResumoPoupancaComponent } from './components/resumo-poupanca/resumo-poupanca';
import {
  CriarObjetivoRequest,
  EnvioNovoObjetivo,
  ObjetivoExibicao,
  ObjetivoRegistro,
} from './models/objetivos-feature.model';
import { ObjetivosService } from './services/objetivos.service';
import {
  calcularObjetivoExibicao,
  calcularResumoPoupanca,
  converterPrazoParaDataLimite,
  formatarMoedaBr,
  garantirObjetivoFinalUnico,
  validarAporteObjetivo,
} from './utils/objetivos-calculos.util';

const DICAS_SEGUIR_OBJETIVOS: readonly string[] = [
  'Dá direção aos seus gastos e ajuda a priorizar o essencial',
  'Um prazo claro mantém a disciplina financeira',
  'Acompanhar o progresso todo mês mostra onde economizar',
];

@Component({
  selector: 'app-objetivos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ResumoPoupancaComponent,
    CardObjetivoFinal,
    ListaOutrosObjetivos,
    FormularioObjetivo,
    ModalAdicionarValor,
    ModalConfirmacaoRemocao,
  ],
  templateUrl: './objetivos.html',
  styleUrl: './objetivos.scss',
})
export class Objetivos implements OnInit {
  private readonly objetivosService = inject(ObjetivosService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly dicasObjetivos = DICAS_SEGUIR_OBJETIVOS;

  protected readonly carregando = signal(true);
  protected readonly erroCarregamento = signal<string | null>(null);
  protected readonly salvandoNovo = signal(false);
  protected readonly salvandoAporte = signal(false);
  protected readonly removendo = signal(false);
  protected readonly definindoFinalId = signal<string | null>(null);
  protected readonly mensagemFeedback = signal<string | null>(null);
  protected readonly erroOperacao = signal<string | null>(null);
  protected readonly erroModalAporte = signal<string | null>(null);

  protected readonly objetivos = signal<readonly ObjetivoRegistro[]>([]);
  protected readonly resumosMensais = signal<readonly ResumoMensal[]>([]);
  protected readonly versaoResetFormulario = signal(0);

  protected readonly idObjetivoParaAporte = signal<string | null>(null);
  protected readonly idObjetivoParaRemover = signal<string | null>(null);

  protected readonly resumoPoupanca = computed(() =>
    calcularResumoPoupanca(this.resumosMensais(), this.objetivos())
  );

  protected readonly objetivosExibicao = computed<readonly ObjetivoExibicao[]>(() =>
    this.objetivos().map((objetivo) => calcularObjetivoExibicao(objetivo))
  );

  protected readonly objetivoFinalExibicao = computed<ObjetivoExibicao | null>(
    () => this.objetivosExibicao().find((item) => item.objetivo.objetivoFinal) ?? null
  );

  protected readonly outrosObjetivosExibicao = computed<readonly ObjetivoExibicao[]>(() =>
    this.objetivosExibicao().filter((item) => !item.objetivo.objetivoFinal)
  );

  protected readonly objetivoParaAporteExibicao = computed<ObjetivoExibicao | null>(() => {
    const alvoId = this.idObjetivoParaAporte();
    if (!alvoId) {
      return null;
    }

    return this.objetivosExibicao().find((item) => item.objetivo.idObjetivo === alvoId) ?? null;
  });

  protected readonly objetivoParaRemoverExibicao = computed<ObjetivoExibicao | null>(() => {
    const alvoId = this.idObjetivoParaRemover();
    if (!alvoId) {
      return null;
    }

    return this.objetivosExibicao().find((item) => item.objetivo.idObjetivo === alvoId) ?? null;
  });

  ngOnInit(): void {
    this.carregarDados();
  }

  protected carregarDados(): void {
    this.carregando.set(true);
    this.erroCarregamento.set(null);

    this.objetivosService
      .carregarContextoInicial()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (contexto) => {
          this.objetivos.set(garantirObjetivoFinalUnico(contexto.objetivos));
          this.resumosMensais.set(contexto.resumosMensais);
          this.carregando.set(false);
        },
        error: () => {
          this.erroCarregamento.set('Não foi possível carregar os objetivos. Tente novamente.');
          this.carregando.set(false);
        },
      });
  }

  protected aoCriarObjetivo(envio: EnvioNovoObjetivo): void {
    this.erroOperacao.set(null);
    this.mensagemFeedback.set(null);
    this.salvandoNovo.set(true);

    const payload: CriarObjetivoRequest = {
      categoriaObjetivo: envio.categoriaObjetivo,
      valorObjetivo: envio.valorObjetivo,
      dataLimite: converterPrazoParaDataLimite(envio.prazo),
      motivo: envio.motivo,
      objetivoFinal: this.objetivos().length === 0 ? true : envio.definirComoObjetivoFinal,
    };

    this.objetivosService
      .criarObjetivo(payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (criado) => {
          const deveSerFinal = criado.objetivoFinal || this.objetivos().length === 0;
          const atualizado: ObjetivoRegistro = { ...criado, objetivoFinal: deveSerFinal };

          this.objetivos.update((atuais) =>
            garantirObjetivoFinalUnico(
              [...atuais, atualizado],
              deveSerFinal ? atualizado.idObjetivo : null
            )
          );
          this.versaoResetFormulario.update((v) => v + 1);
          this.salvandoNovo.set(false);
          this.mensagemFeedback.set('Objetivo adicionado com sucesso.');
        },
        error: () => {
          this.erroOperacao.set('Não foi possível adicionar o objetivo. Tente novamente.');
          this.salvandoNovo.set(false);
        },
      });
  }

  protected abrirModalAdicionarValor(objetivo: ObjetivoRegistro): void {
    this.erroOperacao.set(null);
    this.mensagemFeedback.set(null);
    this.erroModalAporte.set(null);
    this.idObjetivoParaAporte.set(objetivo.idObjetivo);
  }

  protected fecharModalAdicionarValor(): void {
    this.idObjetivoParaAporte.set(null);
    this.erroModalAporte.set(null);
  }

  protected confirmarAporte(valor: number): void {
    const alvo = this.objetivoParaAporteExibicao();
    if (!alvo) {
      return;
    }

    const erroLocal = validarAporteObjetivo(valor, this.resumoPoupanca());
    if (erroLocal) {
      this.erroModalAporte.set(erroLocal);
      return;
    }

    this.salvandoAporte.set(true);
    this.erroModalAporte.set(null);

    this.objetivosService
      .adicionarValor(alvo.objetivo.idObjetivo, { valor })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (atualizado) => {
          this.objetivos.update((atuais) =>
            atuais.map((item) =>
              item.idObjetivo === atualizado.idObjetivo ? atualizado : item
            )
          );
          this.idObjetivoParaAporte.set(null);
          this.salvandoAporte.set(false);
          this.mensagemFeedback.set(
            `Valor de ${formatarMoedaBr(valor)} adicionado ao objetivo ${alvo.nomeCategoria}.`
          );
        },
        error: (erro: unknown) => {
          const mensagem =
            erro instanceof Error && erro.message
              ? erro.message
              : 'Não foi possível adicionar o valor ao objetivo. Tente novamente.';
          this.erroModalAporte.set(mensagem);
          this.salvandoAporte.set(false);
        },
      });
  }

  protected aoDefinirObjetivoFinal(objetivo: ObjetivoRegistro): void {
    this.erroOperacao.set(null);
    this.mensagemFeedback.set(null);
    this.definindoFinalId.set(objetivo.idObjetivo);

    this.objetivosService
      .definirObjetivoFinal(objetivo.idObjetivo)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (atualizado) => {
          this.objetivos.update((atuais) =>
            garantirObjetivoFinalUnico(
              atuais.map((item) =>
                item.idObjetivo === atualizado.idObjetivo ? atualizado : item
              ),
              atualizado.idObjetivo
            )
          );
          this.definindoFinalId.set(null);
          this.mensagemFeedback.set('Objetivo final atualizado com sucesso.');
        },
        error: () => {
          this.erroOperacao.set(
            'Não foi possível definir o objetivo final. Tente novamente.'
          );
          this.definindoFinalId.set(null);
        },
      });
  }

  protected solicitarRemocao(objetivo: ObjetivoRegistro): void {
    this.erroOperacao.set(null);
    this.mensagemFeedback.set(null);
    this.idObjetivoParaRemover.set(objetivo.idObjetivo);
  }

  protected cancelarRemocao(): void {
    this.idObjetivoParaRemover.set(null);
  }

  protected confirmarRemocao(): void {
    const alvo = this.objetivoParaRemoverExibicao();
    if (!alvo) {
      return;
    }

    this.removendo.set(true);
    this.erroOperacao.set(null);

    this.objetivosService
      .removerObjetivo(alvo.objetivo.idObjetivo)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.objetivos.update((atuais) =>
            atuais.filter((item) => item.idObjetivo !== alvo.objetivo.idObjetivo)
          );
          this.idObjetivoParaRemover.set(null);
          this.removendo.set(false);

          const valorDevolvido = alvo.objetivo.valorGuardado;
          this.mensagemFeedback.set(
            valorDevolvido > 0
              ? `Objetivo removido. ${formatarMoedaBr(valorDevolvido)} retornou para o poupado livre.`
              : 'Objetivo removido com sucesso.'
          );
        },
        error: () => {
          this.erroOperacao.set('Não foi possível remover o objetivo. Tente novamente.');
          this.removendo.set(false);
        },
      });
  }
}
