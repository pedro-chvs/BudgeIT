import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { PRAZOS_OBJETIVO, PrazoObjetivo } from '../../core/models';
import { PassoDadosPrincipais } from './components/passo-dados-principais/passo-dados-principais';
import { PassoDependentes } from './components/passo-dependentes/passo-dependentes';
import { PassoGastos } from './components/passo-gastos/passo-gastos';
import { PassoObjetivo } from './components/passo-objetivo/passo-objetivo';
import { PassoRenda } from './components/passo-renda/passo-renda';
import {
  ConcluirOnboardingRequest,
  DadosPrincipaisOnboarding,
  DependenteOnboarding,
  DependenteOnboardingRequest,
  GastosOnboarding,
  ObjetivoOnboardingDraft,
  ObjetivoOnboardingRequest,
  PassoOnboarding,
  RendaOnboarding,
} from './models/onboarding.model';
import { OnboardingService } from './services/onboarding.service';
import {
  calcularDataLimitePorMeses,
  extrairMensagemErroOnboarding,
} from './utils/onboarding-formatters.util';

const ROTA_INICIO_APP = '/app/inicio';
const ETAPAS_INDICADOR: readonly number[] = [1, 2, 3, 4];
const MENSAGEM_ERRO_CONCLUIR_ONBOARDING =
  'Não foi possível salvar os dados do perfil inicial. Tente novamente.';

@Component({
  selector: 'app-onboarding',
  imports: [PassoDadosPrincipais, PassoRenda, PassoGastos, PassoDependentes, PassoObjetivo],
  templateUrl: './onboarding.html',
  styleUrl: './onboarding.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Onboarding {
  private readonly onboardingService = inject(OnboardingService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly etapasIndicador = ETAPAS_INDICADOR;
  protected readonly passoAtual = signal<PassoOnboarding>('dados-principais');
  protected readonly enviando = signal(false);
  protected readonly erroSubmissao = signal<string | null>(null);

  protected readonly dadosPrincipais = signal<DadosPrincipaisOnboarding | null>(null);
  protected readonly renda = signal<RendaOnboarding | null>(null);
  protected readonly gastos = signal<GastosOnboarding>({
    gastosFixosMensais: 0,
    possuiDependentes: false,
  });
  protected readonly dependentes = signal<readonly DependenteOnboarding[]>([]);
  protected readonly objetivos = signal<readonly ObjetivoOnboardingDraft[]>([]);

  protected readonly etapaIndicadorAtual = computed<number>(() => {
    switch (this.passoAtual()) {
      case 'dados-principais':
        return 1;
      case 'renda':
        return 2;
      case 'gastos':
      case 'dependentes':
        return 3;
      case 'objetivo':
        return 4;
    }
  });

  protected sairOnboarding(): void {
    void this.router.navigate([ROTA_INICIO_APP]);
  }

  protected onAvancarDadosPrincipais(dados: DadosPrincipaisOnboarding): void {
    this.dadosPrincipais.set(dados);
    this.erroSubmissao.set(null);
    this.passoAtual.set('renda');
  }

  protected onVoltarDeRenda(rascunho: RendaOnboarding | null): void {
    if (rascunho) {
      this.renda.set(rascunho);
    }
    this.passoAtual.set('dados-principais');
  }

  protected onAvancarRenda(dados: RendaOnboarding): void {
    this.renda.set(dados);
    this.erroSubmissao.set(null);
    this.passoAtual.set('gastos');
  }

  protected onVoltarDeGastos(rascunho: GastosOnboarding): void {
    this.gastos.set(rascunho);
    this.passoAtual.set('renda');
  }

  protected onAvancarGastos(dados: GastosOnboarding): void {
    this.gastos.set(dados);
    this.erroSubmissao.set(null);

    if (dados.possuiDependentes) {
      this.passoAtual.set('dependentes');
      return;
    }

    this.passoAtual.set('objetivo');
  }

  protected onVoltarDeDependentes(listaAtual: readonly DependenteOnboarding[]): void {
    this.dependentes.set(listaAtual);
    this.passoAtual.set('gastos');
  }

  protected onAvancarDependentes(listaAtual: readonly DependenteOnboarding[]): void {
    this.dependentes.set(listaAtual);
    this.erroSubmissao.set(null);
    this.passoAtual.set('objetivo');
  }

  protected onVoltarDeObjetivo(rascunhos: readonly ObjetivoOnboardingDraft[]): void {
    this.objetivos.set(rascunhos);
    this.erroSubmissao.set(null);

    if (this.gastos().possuiDependentes) {
      this.passoAtual.set('dependentes');
      return;
    }

    this.passoAtual.set('gastos');
  }

  protected onConcluirOnboarding(objetivosInformados: readonly ObjetivoOnboardingDraft[]): void {
    if (this.enviando()) {
      return;
    }

    const dadosPrincipaisAtuais = this.dadosPrincipais();
    const rendaAtual = this.renda();
    if (!dadosPrincipaisAtuais || !rendaAtual) {
      this.passoAtual.set('dados-principais');
      return;
    }

    this.objetivos.set(objetivosInformados);
    this.erroSubmissao.set(null);
    this.enviando.set(true);

    const payload = this.montarPayloadOnboarding(
      dadosPrincipaisAtuais,
      rendaAtual,
      objetivosInformados
    );

    this.onboardingService
      .concluirOnboarding(payload)
      .pipe(
        finalize(() => this.enviando.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          void this.router.navigate([ROTA_INICIO_APP]);
        },
        error: (erro: unknown) => {
          this.erroSubmissao.set(
            extrairMensagemErroOnboarding(erro, MENSAGEM_ERRO_CONCLUIR_ONBOARDING)
          );
        },
      });
  }

  private montarPayloadOnboarding(
    dadosPrincipais: DadosPrincipaisOnboarding,
    renda: RendaOnboarding,
    objetivosInformados: readonly ObjetivoOnboardingDraft[]
  ): ConcluirOnboardingRequest {
    const gastosAtuais = this.gastos();
    const dependentesPayload: DependenteOnboardingRequest[] = gastosAtuais.possuiDependentes
      ? this.dependentes().map(({ idTemporario: _ignorado, ...dadosDependente }) => dadosDependente)
      : [];

    const objetivosPayload: ObjetivoOnboardingRequest[] = objetivosInformados.map((objetivo) => ({
      categoriaObjetivo: objetivo.categoriaObjetivo,
      valorObjetivo: objetivo.valorObjetivo,
      dataLimite: calcularDataLimitePorMeses(this.obterMesesDoPrazo(objetivo.prazo)),
      motivo: objetivo.motivo.trim(),
      objetivoFinal: objetivo.objetivoFinal,
    }));

    return {
      dadosPrincipais,
      perfilFinanceiro: {
        tipoRenda: renda.tipoRenda,
        rendaMensal: renda.rendaMensal,
        gastosFixosMensais: gastosAtuais.gastosFixosMensais,
      },
      dependentes: dependentesPayload,
      objetivos: objetivosPayload,
    };
  }

  private obterMesesDoPrazo(prazo: PrazoObjetivo): number {
    return PRAZOS_OBJETIVO.find((opcao) => opcao.codigo === prazo)?.meses ?? 12;
  }
}
