import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { environment } from '../../../environments/environment';
import { RegimeRenda } from '../../core/models/perfil-financeiro.model';
import { Renda, TIPOS_RENDA, TipoRenda } from '../../core/models/renda.model';
import { RendaService, RendasMesResumo } from '../../core/services/renda.service';

export const LABELS_TIPO_RENDA: Record<TipoRenda, string> = {
  SALARIO: 'Salário',
  INVESTIMENTO: 'Investimento',
  FREELANCE: 'Freelance',
};

function obterMesAtualISO(): string {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  return `${ano}-${mes}`;
}

function obterDataPadraoParaMes(mesReferencia: string): string {
  const hoje = new Date();
  const mesAtual = obterMesAtualISO();
  if (mesReferencia === mesAtual) {
    const dia = String(hoje.getDate()).padStart(2, '0');
    return `${mesReferencia}-${dia}`;
  }

  return `${mesReferencia}-01`;
}

@Component({
  selector: 'app-rendas',
  imports: [ReactiveFormsModule, CurrencyPipe, DatePipe],
  templateUrl: './rendas.html',
  styleUrl: './rendas.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Rendas {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly rendaService = inject(RendaService);

  protected readonly modoMock = environment.useMocks;
  protected readonly tiposRenda = TIPOS_RENDA;
  protected readonly labelsTipoRenda = LABELS_TIPO_RENDA;

  protected readonly mesSelecionado = signal(obterMesAtualISO());
  protected readonly regimeMock = signal<RegimeRenda>('FIXA');
  protected readonly filtroTipo = signal<'TODOS' | TipoRenda>('TODOS');

  protected readonly carregando = signal(true);
  protected readonly salvando = signal(false);
  protected readonly excluindoId = signal<string | null>(null);
  protected readonly erroMensagem = signal<string | null>(null);
  protected readonly feedbackSucesso = signal<string | null>(null);

  protected readonly resumo = signal<RendasMesResumo | null>(null);
  protected readonly rendaEmEdicao = signal<Renda | null>(null);
  protected readonly rendaParaExcluir = signal<Renda | null>(null);

  protected readonly rendaForm = this.formBuilder.group({
    descricaoRenda: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    valorRenda: [0, [Validators.required, Validators.min(0.01)]],
    dataRenda: [obterDataPadraoParaMes(obterMesAtualISO()), [Validators.required]],
    tipoRenda: ['SALARIO' as TipoRenda, [Validators.required]],
  });

  protected readonly rendasFiltradas = computed<Renda[]>(() => {
    const lista = this.resumo()?.rendas ?? [];
    const filtro = this.filtroTipo();
    if (filtro === 'TODOS') {
      return lista;
    }

    return lista.filter((item) => item.tipoRenda === filtro);
  });

  protected readonly regimeAtual = computed<RegimeRenda>(
    () => this.resumo()?.perfil.tipoRenda ?? this.regimeMock()
  );

  constructor() {
    this.carregarRendas();
  }

  protected carregarRendas(): void {
    this.carregando.set(true);
    this.erroMensagem.set(null);

    this.rendaService
      .listarPorMes(this.mesSelecionado(), this.regimeMock())
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (dados) => {
          this.resumo.set(dados);
        },
        error: () => {
          this.erroMensagem.set('Não foi possível carregar as rendas deste mês.');
        },
      });
  }

  protected alterarMes(novoMes: string): void {
    if (!novoMes) {
      return;
    }

    this.mesSelecionado.set(novoMes);
    this.cancelarEdicao();
    this.carregarRendas();
  }

  protected alternarRegimeMock(regime: RegimeRenda): void {
    this.regimeMock.set(regime);
    this.carregarRendas();
  }

  protected alterarFiltroTipo(filtro: 'TODOS' | TipoRenda): void {
    this.filtroTipo.set(filtro);
  }

  protected campoInvalido(campo: 'descricaoRenda' | 'valorRenda' | 'dataRenda'): boolean {
    const control = this.rendaForm.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  protected iniciarEdicao(renda: Renda): void {
    this.feedbackSucesso.set(null);
    this.erroMensagem.set(null);
    this.rendaParaExcluir.set(null);
    this.rendaEmEdicao.set(renda);

    this.rendaForm.setValue({
      descricaoRenda: renda.descricaoRenda,
      valorRenda: renda.valorRenda,
      dataRenda: renda.dataRenda,
      tipoRenda: renda.tipoRenda,
    });
  }

  protected cancelarEdicao(): void {
    this.rendaEmEdicao.set(null);
    this.rendaForm.reset({
      descricaoRenda: '',
      valorRenda: 0,
      dataRenda: obterDataPadraoParaMes(this.mesSelecionado()),
      tipoRenda: 'SALARIO',
    });
  }

  protected onSalvarRenda(): void {
    if (this.rendaForm.invalid) {
      this.rendaForm.markAllAsTouched();
      return;
    }

    const payload = this.rendaForm.getRawValue();
    const emEdicao = this.rendaEmEdicao();

    this.salvando.set(true);
    this.erroMensagem.set(null);
    this.feedbackSucesso.set(null);

    const operacao$ = emEdicao
      ? this.rendaService.atualizar(emEdicao.idRenda, payload)
      : this.rendaService.criar(payload);

    operacao$.pipe(finalize(() => this.salvando.set(false))).subscribe({
      next: () => {
        const mesDoLancamento = payload.dataRenda.slice(0, 7);
        if (mesDoLancamento && mesDoLancamento !== this.mesSelecionado()) {
          this.mesSelecionado.set(mesDoLancamento);
        }

        this.cancelarEdicao();
        this.feedbackSucesso.set(
          emEdicao ? 'Renda atualizada com sucesso.' : 'Renda cadastrada com sucesso.'
        );
        this.carregarRendas();
      },
      error: () => {
        this.erroMensagem.set('Não foi possível salvar a renda. Tente novamente.');
      },
    });
  }

  protected confirmarExclusao(renda: Renda): void {
    this.rendaParaExcluir.set(renda);
    this.feedbackSucesso.set(null);
  }

  protected cancelarExclusao(): void {
    this.rendaParaExcluir.set(null);
  }

  protected executarExclusao(renda: Renda): void {
    this.excluindoId.set(renda.idRenda);
    this.erroMensagem.set(null);

    this.rendaService
      .excluir(renda.idRenda)
      .pipe(finalize(() => this.excluindoId.set(null)))
      .subscribe({
        next: () => {
          if (this.rendaEmEdicao()?.idRenda === renda.idRenda) {
            this.cancelarEdicao();
          }
          this.rendaParaExcluir.set(null);
          this.feedbackSucesso.set('Renda excluída com sucesso.');
          this.carregarRendas();
        },
        error: () => {
          this.erroMensagem.set('Não foi possível excluir a renda selecionada.');
        },
      });
  }
}