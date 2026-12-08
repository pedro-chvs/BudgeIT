import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PontoEvolucaoMensal } from '../../models/despesas-feature.model';
import { formatarMoedaBr } from '../../utils/despesas-calculos.util';

const MARGEM_ESCALA_GRAFICO = 1.15;

@Component({
  selector: 'app-evolucao-seis-meses',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './evolucao-seis-meses.html',
  styleUrl: './evolucao-seis-meses.scss',
})
export class EvolucaoSeisMeses {
  readonly pontos = input.required<readonly PontoEvolucaoMensal[]>();
  readonly tetoGastosGlobal = input<number>(0);
  readonly mesSelecionado = input<string>('');

  protected readonly valorMaximoEscala = computed(() => {
    const maiorDespesa = this.pontos().reduce(
      (maximo, ponto) => Math.max(maximo, ponto.totalDespesas),
      0
    );
    const maiorReferencia = Math.max(maiorDespesa, this.tetoGastosGlobal(), 100);
    return maiorReferencia * MARGEM_ESCALA_GRAFICO;
  });

  protected readonly posicaoLinhaTetoPercentual = computed(() => {
    const teto = this.tetoGastosGlobal();
    if (teto <= 0) {
      return null;
    }
    return Math.min(100, Math.max(0, (teto / this.valorMaximoEscala()) * 100));
  });

  protected readonly formatarMoeda = formatarMoedaBr;

  protected calcularAlturaPercentual(valor: number): number {
    if (valor <= 0) {
      return 0;
    }
    return Math.min(100, (valor / this.valorMaximoEscala()) * 100);
  }
}
