import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { PreferenciasNotificacao } from '../../models/configuracoes-feature.model';
import { PREFERENCIAS_NOTIFICACAO_PADRAO } from '../../utils/configuracoes-calculos.util';

type ChavePreferencia = keyof PreferenciasNotificacao;

interface OpcaoPreferenciaSwitch {
  readonly chave: ChavePreferencia;
  readonly titulo: string;
  readonly descricao: string;
  readonly categoria: 'teto-global' | 'excessos';
}

const OPCOES_PREFERENCIAS: readonly OpcaoPreferenciaSwitch[] = [
  {
    chave: 'alertaTeto80',
    titulo: 'Alerta aos 80% do teto global',
    descricao: 'Exibe aviso preventivo quando suas despesas do mês atingirem 80% do teto global.',
    categoria: 'teto-global',
  },
  {
    chave: 'alertaTeto90',
    titulo: 'Alerta aos 90% do teto global',
    descricao: 'Sinaliza proximidade crítica do limite mensal quando atingir 90% do teto global.',
    categoria: 'teto-global',
  },
  {
    chave: 'alertaTeto100',
    titulo: 'Alerta aos 100% do teto global',
    descricao: 'Notifica imediatamente ao atingir o teto global definido no perfil financeiro.',
    categoria: 'teto-global',
  },
  {
    chave: 'notificacaoExcessoTeto',
    titulo: 'Notificações visuais de excesso de teto e regularização (RF24)',
    descricao:
      'Destaca excessos em vermelho e oferece projeção de corte mensal para regularizar o orçamento.',
    categoria: 'excessos',
  },
  {
    chave: 'alertaLimiteCategoria',
    titulo: 'Alertas de teto por categoria (RF09)',
    descricao:
      'Exibe confirmação explícita antes de salvar despesas que atinjam ou ultrapassem o limite da categoria.',
    categoria: 'excessos',
  },
];

@Component({
  selector: 'app-aba-preferencias',
  templateUrl: './aba-preferencias.html',
  styleUrl: './aba-preferencias.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AbaPreferencias {
  readonly preferencias = input.required<PreferenciasNotificacao>();
  readonly salvando = input(false);
  readonly salvar = output<PreferenciasNotificacao>();

  protected readonly opcoesTetoGlobal = OPCOES_PREFERENCIAS.filter(
    (opcao) => opcao.categoria === 'teto-global'
  );
  protected readonly opcoesExcessos = OPCOES_PREFERENCIAS.filter(
    (opcao) => opcao.categoria === 'excessos'
  );

  protected readonly rascunho = signal<PreferenciasNotificacao>({
    ...PREFERENCIAS_NOTIFICACAO_PADRAO,
  });

  protected readonly houveAlteracoes = computed(() => {
    const salvo = this.preferencias();
    const atual = this.rascunho();
    return (
      atual.alertaTeto80 !== salvo.alertaTeto80 ||
      atual.alertaTeto90 !== salvo.alertaTeto90 ||
      atual.alertaTeto100 !== salvo.alertaTeto100 ||
      atual.notificacaoExcessoTeto !== salvo.notificacaoExcessoTeto ||
      atual.alertaLimiteCategoria !== salvo.alertaLimiteCategoria
    );
  });

  protected readonly usandoPadrao = computed(() => {
    const atual = this.rascunho();
    return (
      atual.alertaTeto80 === PREFERENCIAS_NOTIFICACAO_PADRAO.alertaTeto80 &&
      atual.alertaTeto90 === PREFERENCIAS_NOTIFICACAO_PADRAO.alertaTeto90 &&
      atual.alertaTeto100 === PREFERENCIAS_NOTIFICACAO_PADRAO.alertaTeto100 &&
      atual.notificacaoExcessoTeto === PREFERENCIAS_NOTIFICACAO_PADRAO.notificacaoExcessoTeto &&
      atual.alertaLimiteCategoria === PREFERENCIAS_NOTIFICACAO_PADRAO.alertaLimiteCategoria
    );
  });

  constructor() {
    effect(() => {
      this.rascunho.set({ ...this.preferencias() });
    });
  }

  protected alternarPreferencia(chave: ChavePreferencia): void {
    this.rascunho.update((atual) => ({
      ...atual,
      [chave]: !atual[chave],
    }));
  }

  protected restaurarPadrao(): void {
    this.rascunho.set({ ...PREFERENCIAS_NOTIFICACAO_PADRAO });
  }

  protected descartarAlteracoes(): void {
    this.rascunho.set({ ...this.preferencias() });
  }

  protected confirmarSalvamento(): void {
    this.salvar.emit({ ...this.rascunho() });
  }
}
