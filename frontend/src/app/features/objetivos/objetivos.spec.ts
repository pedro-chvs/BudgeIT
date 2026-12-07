import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Objetivo } from '../../core/models';
import { ContextoObjetivos, CriarObjetivoRequest } from './models/objetivos-feature.model';
import { Objetivos } from './objetivos';
import { ObjetivosService } from './services/objetivos.service';

const CONTEXTO_PADRAO: ContextoObjetivos = {
  objetivos: [
    {
      idObjetivo: 'obj-1',
      categoriaObjetivo: 'SEGURANCA_E_DIVIDAS',
      valorObjetivo: 10000,
      valorGuardado: 5200,
      dataLimite: '2028-07-07',
      motivo: 'Ter uma reserva de emergência para seis meses de despesas.',
      objetivoFinal: true,
    },
    {
      idObjetivo: 'obj-2',
      categoriaObjetivo: 'EDUCACAO_E_CARREIRA',
      valorObjetivo: 3000,
      valorGuardado: 800,
      dataLimite: '2027-12-07',
      motivo: 'Concluir especialização sem parcelar no cartão.',
      objetivoFinal: false,
    },
  ],
  resumosMensais: [
    {
      idResumo: 'res-1',
      mesReferencia: '2026-10',
      rendaTotal: 6000,
      totalDespesas: 2000,
      totalGastosFixos: 1500,
      valorPoupado: 4000,
      totalEssenciais: 1400,
      totalNaoEssenciais: 600,
    },
    {
      idResumo: 'res-2',
      mesReferencia: '2026-11',
      rendaTotal: 6000,
      totalDespesas: 2000,
      totalGastosFixos: 1500,
      valorPoupado: 4000,
      totalEssenciais: 1400,
      totalNaoEssenciais: 600,
    },
  ],
};

describe('Objetivos', () => {
  let objetivosServiceMock: {
    carregarContextoInicial: ReturnType<typeof vi.fn>;
    criarObjetivo: ReturnType<typeof vi.fn>;
    adicionarValor: ReturnType<typeof vi.fn>;
    definirObjetivoFinal: ReturnType<typeof vi.fn>;
    removerObjetivo: ReturnType<typeof vi.fn>;
  };

  async function criarComponente(contexto: ContextoObjetivos = CONTEXTO_PADRAO) {
    objetivosServiceMock = {
      carregarContextoInicial: vi.fn().mockReturnValue(of(contexto)),
      criarObjetivo: vi.fn().mockImplementation((payload: CriarObjetivoRequest) =>
        of({
          idObjetivo: 'obj-novo',
          ...payload,
          valorGuardado: 0,
        } as Objetivo)
      ),
      adicionarValor: vi.fn().mockImplementation((id: string, body: { valor: number }) => {
        const alvo = contexto.objetivos.find((item) => item.idObjetivo === id)!;
        return of({
          ...alvo,
          valorGuardado: alvo.valorGuardado + body.valor,
        });
      }),
      definirObjetivoFinal: vi.fn().mockImplementation((id: string) => {
        const alvo = contexto.objetivos.find((item) => item.idObjetivo === id)!;
        return of({
          ...alvo,
          objetivoFinal: true,
        });
      }),
      removerObjetivo: vi.fn().mockReturnValue(of(void 0)),
    };

    await TestBed.configureTestingModule({
      imports: [Objetivos],
      providers: [{ provide: ObjetivosService, useValue: objetivosServiceMock }],
    }).compileComponents();

    const fixture = TestBed.createComponent(Objetivos);
    fixture.detectChanges();
    return fixture;
  }

  it('deve renderizar indicadores de poupança, objetivo final, outros objetivos e dicas (PRJ3/RF20/RF21)', async () => {
    const fixture = await criarComponente();
    const el = fixture.nativeElement as HTMLElement;
    const texto = (el.textContent ?? '').replaceAll('\u00a0', ' ');

    expect(texto).toContain('Objetivos');
    expect(texto).toContain('Por que você está poupando e quanto falta');
    expect(texto).toContain('R$ 8.000,00'); // total poupado
    expect(texto).toContain('R$ 6.000,00'); // total distribuído
    expect(texto).toContain('R$ 2.000,00'); // poupado livre
    expect(texto).toContain('Segurança e Dívidas');
    expect(texto).toContain('R$ 5.200,00 de R$ 10.000,00');
    expect(texto).toContain('Faltam R$ 4.800,00');
    expect(texto).toContain('Educação e Carreira');
    expect(texto).toContain('Dá direção aos seus gastos e ajuda a priorizar o essencial');
    expect(texto).toContain('Um prazo claro mantém a disciplina financeira');
    expect(texto).toContain('Acompanhar o progresso todo mês mostra onde economizar');
  });

  it('deve exigir categoria, valor positivo, prazo fechado e motivo obrigatório ao criar objetivo (RF20/RNF04)', async () => {
    const fixture = await criarComponente();
    const el = fixture.nativeElement as HTMLElement;

    const form = el.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(objetivosServiceMock.criarObjetivo).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Selecione uma categoria de objetivo.');
    expect(el.textContent).toContain('Informe o valor objetivado.');
    expect(el.textContent).toContain('Selecione o prazo para alcançar.');
    expect(el.textContent).toContain('Informe o motivo deste objetivo.');

    const selectCategoria = el.querySelector('#objetivo-categoria') as HTMLSelectElement;
    selectCategoria.value = 'LAZER_E_VIAGENS';
    selectCategoria.dispatchEvent(new Event('change'));

    const inputValor = el.querySelector('#objetivo-valor') as HTMLInputElement;
    inputValor.value = '450000';
    inputValor.dispatchEvent(new Event('input'));

    const selectPrazo = el.querySelector('#objetivo-prazo') as HTMLSelectElement;
    selectPrazo.value = 'CURTO_PRAZO';
    selectPrazo.dispatchEvent(new Event('change'));

    const inputMotivo = el.querySelector('#objetivo-motivo') as HTMLInputElement;
    inputMotivo.value = 'Viagem de férias com a família';
    inputMotivo.dispatchEvent(new Event('input'));

    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(objetivosServiceMock.criarObjetivo).toHaveBeenCalledWith(
      expect.objectContaining({
        categoriaObjetivo: 'LAZER_E_VIAGENS',
        valorObjetivo: 4500,
        motivo: 'Viagem de férias com a família',
        objetivoFinal: false,
      })
    );
    expect(el.textContent).toContain('Objetivo adicionado com sucesso.');
  });

  it('deve validar aporte contra poupado livre e atualizar totais ao confirmar (RF21/RD07)', async () => {
    const fixture = await criarComponente();
    const el = fixture.nativeElement as HTMLElement;

    const btnAdicionar = Array.from(el.querySelectorAll('button')).find(
      (btn) => btn.textContent?.trim() === 'Adicionar valor'
    ) as HTMLButtonElement;
    btnAdicionar.click();
    fixture.detectChanges();

    expect(el.textContent).toContain('Adicionar valor ao objetivo');

    const inputAporte = el.querySelector('#aporte-valor-input') as HTMLInputElement;
    // Tenta informar R$ 2.500,00 (acima do poupado livre de R$ 2.000,00)
    inputAporte.value = '250000';
    inputAporte.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(el.textContent).toContain('não pode ultrapassar o poupado livre');

    const btnConfirmar = Array.from(el.querySelectorAll('button')).find((btn) =>
      btn.textContent?.includes('Confirmar valor')
    ) as HTMLButtonElement;
    expect(btnConfirmar.disabled).toBe(true);

    // Informa valor válido R$ 1.000,00
    inputAporte.value = '100000';
    inputAporte.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(btnConfirmar.disabled).toBe(false);
    const formModal = el.querySelector('.form-aporte') as HTMLFormElement;
    formModal.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(objetivosServiceMock.adicionarValor).toHaveBeenCalledWith('obj-1', { valor: 1000 });
    const texto = (el.textContent ?? '').replaceAll('\u00a0', ' ');
    expect(texto).toContain('R$ 6.200,00 de R$ 10.000,00');
    expect(texto).toContain('R$ 1.000,00'); // novo poupado livre
  });

  it('deve sinalizar total poupado negativo e impedir aporte sem poupado livre (RD05/RD07)', async () => {
    const fixture = await criarComponente({
      ...CONTEXTO_PADRAO,
      resumosMensais: [
        {
          ...CONTEXTO_PADRAO.resumosMensais[0],
          valorPoupado: -450,
        },
      ],
    });
    const el = fixture.nativeElement as HTMLElement;
    const texto = (el.textContent ?? '').replaceAll('\u00a0', ' ');

    expect(texto).toContain('-R$ 450,00');
    expect(el.querySelector('.kpi-valor--negativo')).not.toBeNull();
    expect(texto).toContain('Não há poupado livre disponível');

    const btnAdicionar = Array.from(el.querySelectorAll('button')).find(
      (btn) => btn.textContent?.trim() === 'Adicionar valor'
    ) as HTMLButtonElement;
    btnAdicionar.click();
    fixture.detectChanges();

    expect(el.textContent).toContain('Não há poupado livre disponível.');
    expect(el.querySelector('#aporte-valor-input')).toBeNull();
  });

  it('deve alternar objetivo final mantendo apenas um principal por vez (RD08)', async () => {
    const fixture = await criarComponente();
    const el = fixture.nativeElement as HTMLElement;

    const btnDefinirFinal = Array.from(el.querySelectorAll('button')).find((btn) =>
      btn.textContent?.includes('Definir como objetivo final')
    ) as HTMLButtonElement;
    btnDefinirFinal.click();
    fixture.detectChanges();

    expect(objetivosServiceMock.definirObjetivoFinal).toHaveBeenCalledWith('obj-2');
    const tituloFinal = el.querySelector('.objetivo-nome')?.textContent?.trim();
    expect(tituloFinal).toBe('Educação e Carreira');
  });

  it('deve exigir confirmação de remoção informando retorno do valor guardado ao poupado livre (RF20/RF21)', async () => {
    const fixture = await criarComponente();
    const el = fixture.nativeElement as HTMLElement;

    const btnRemover = Array.from(el.querySelectorAll('button')).find(
      (btn) => btn.textContent?.trim() === 'Remover'
    ) as HTMLButtonElement;
    btnRemover.click();
    fixture.detectChanges();

    const textoModal = (el.textContent ?? '').replaceAll('\u00a0', ' ');
    expect(textoModal).toContain('Remover objetivo');
    expect(textoModal).toContain('R$ 5.200,00');
    expect(textoModal).toContain('retornará integralmente para o seu poupado livre');
    expect(objetivosServiceMock.removerObjetivo).not.toHaveBeenCalled();

    const btnConfirmar = Array.from(el.querySelectorAll('button')).find((btn) =>
      btn.textContent?.includes('Confirmar remoção')
    ) as HTMLButtonElement;
    btnConfirmar.click();
    fixture.detectChanges();

    expect(objetivosServiceMock.removerObjetivo).toHaveBeenCalledWith('obj-1');
    const textoAtualizado = (el.textContent ?? '').replaceAll('\u00a0', ' ');
    expect(textoAtualizado).toContain('R$ 7.200,00'); // poupado livre após devolver R$ 5.200,00
    expect(textoAtualizado).toContain('Nenhum objetivo está definido como objetivo final');
  });

  it('deve tratar estado vazio e marcar o primeiro objetivo automaticamente como objetivo final', async () => {
    const fixture = await criarComponente({
      objetivos: [],
      resumosMensais: CONTEXTO_PADRAO.resumosMensais,
    });
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Você ainda não cadastrou nenhum objetivo financeiro');
    expect(el.textContent).toContain(
      'Seu primeiro objetivo será definido automaticamente como objetivo final.'
    );

    const selectCategoria = el.querySelector('#objetivo-categoria') as HTMLSelectElement;
    selectCategoria.value = 'MORADIA_E_BENS';
    selectCategoria.dispatchEvent(new Event('change'));

    const inputValor = el.querySelector('#objetivo-valor') as HTMLInputElement;
    inputValor.value = '5000000';
    inputValor.dispatchEvent(new Event('input'));

    const selectPrazo = el.querySelector('#objetivo-prazo') as HTMLSelectElement;
    selectPrazo.value = 'MEDIO_PRAZO';
    selectPrazo.dispatchEvent(new Event('change'));

    const inputMotivo = el.querySelector('#objetivo-motivo') as HTMLInputElement;
    inputMotivo.value = 'Dar entrada no apartamento';
    inputMotivo.dispatchEvent(new Event('input'));

    const form = el.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(objetivosServiceMock.criarObjetivo).toHaveBeenCalledWith(
      expect.objectContaining({
        categoriaObjetivo: 'MORADIA_E_BENS',
        objetivoFinal: true,
      })
    );
  });
});
