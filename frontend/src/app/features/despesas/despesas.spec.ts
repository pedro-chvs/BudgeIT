import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Despesa } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { Despesas } from './despesas';
import {
  ContextoDespesas,
  CriarDespesaRequest,
  ValidarTetoDespesaRequest,
} from './models/despesas-feature.model';
import { DespesasService } from './services/despesas.service';
import {
  calcularImpactoTetoDespesa,
  obterMesAtualReferencia,
} from './utils/despesas-calculos.util';

const MES_ATUAL = obterMesAtualReferencia();

const CONTEXTO_TESTE: ContextoDespesas = {
  categorias: [
    { idCategoria: 'cat-alim', nomeCategoria: 'Alimentação', limiteMensal: 500, personalizada: false },
    { idCategoria: 'cat-lazer', nomeCategoria: 'Lazer', limiteMensal: 300, personalizada: false },
  ],
  dependentes: [
    {
      idDependente: 'dep-thor',
      nomeDependente: 'Thor',
      tipoDependente: 'PET',
      tipoAnimal: 'CACHORRO',
      gastosFixosMensais: 400,
    },
  ],
  perfilFinanceiro: {
    idPerfil: 'p1',
    tipoRenda: 'FIXA',
    rendaMensal: 4000,
    gastosFixosMensais: 1800,
    metaEconomiaMensal: 1000,
    tetoGastosGlobal: 1000,
  },
  resumosMensais: [
    {
      idResumo: 'res-atual',
      mesReferencia: MES_ATUAL,
      rendaTotal: 4000,
      totalDespesas: 450,
      totalGastosFixos: 2200,
      valorPoupado: 3550,
      totalEssenciais: 300,
      totalNaoEssenciais: 150,
    },
  ],
  despesas: [
    {
      idDespesa: 'd1',
      valorDespesa: 300,
      dataDespesa: `${MES_ATUAL}-10`,
      essencial: true,
      observacao: 'Mercado do mês',
      tags: ['casa'],
      idCategoria: 'cat-alim',
      idDependente: null,
    },
    {
      idDespesa: 'd2',
      valorDespesa: 150,
      dataDespesa: `${MES_ATUAL}-08`,
      essencial: false,
      observacao: 'Brinquedo do Thor',
      tags: ['pet'],
      idCategoria: 'cat-lazer',
      idDependente: 'dep-thor',
    },
  ],
};

describe('Despesas', () => {
  let despesasServiceMock: {
    carregarContextoInicial: ReturnType<typeof vi.fn>;
    validarTeto: ReturnType<typeof vi.fn>;
    criarDespesa: ReturnType<typeof vi.fn>;
    atualizarDespesa: ReturnType<typeof vi.fn>;
    excluirDespesa: ReturnType<typeof vi.fn>;
    listarResumosMensais: ReturnType<typeof vi.fn>;
  };

  async function criarComponente() {
    despesasServiceMock = {
      carregarContextoInicial: vi.fn().mockReturnValue(of(CONTEXTO_TESTE)),
      validarTeto: vi.fn().mockImplementation((req: ValidarTetoDespesaRequest) =>
        of(
          calcularImpactoTetoDespesa({
            valorDespesa: req.valorDespesa,
            dataDespesa: req.dataDespesa,
            idCategoria: req.idCategoria,
            idDespesaEmEdicao: req.idDespesaIgnorada,
            despesas: CONTEXTO_TESTE.despesas,
            categorias: CONTEXTO_TESTE.categorias,
            tetoGastosGlobal: CONTEXTO_TESTE.perfilFinanceiro!.tetoGastosGlobal,
          })
        )
      ),
      criarDespesa: vi.fn().mockImplementation((payload: CriarDespesaRequest) =>
        of({
          idDespesa: 'd-nova',
          ...payload,
          tags: [...payload.tags],
        } as Despesa)
      ),
      atualizarDespesa: vi.fn().mockImplementation((id: string, payload: CriarDespesaRequest) =>
        of({
          idDespesa: id,
          ...payload,
          tags: [...payload.tags],
        } as Despesa)
      ),
      excluirDespesa: vi.fn().mockReturnValue(of(void 0)),
      listarResumosMensais: vi.fn().mockReturnValue(of(CONTEXTO_TESTE.resumosMensais)),
    };

    await TestBed.configureTestingModule({
      imports: [Despesas],
      providers: [
        { provide: DespesasService, useValue: despesasServiceMock },
        {
          provide: AuthService,
          useValue: {
            usuarioAtual: signal({
              idUsuario: 'u1',
              nomeUsuario: 'Ana',
              sobrenomeUsuario: 'Souza',
              emailUsuario: 'ana@budgeit.com',
              emailVerificado: true,
              dataCriacao: '2026-01-01T00:00:00.000Z',
            }).asReadonly(),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(Despesas);
    fixture.detectChanges();
    return fixture;
  }

  it('deve renderizar indicadores, balanço, evolução e extrato sem incluir gastos fixos (RD06)', async () => {
    const fixture = await criarComponente();
    const el = fixture.nativeElement as HTMLElement;
    const textoNormalizado = (el.textContent ?? '').replaceAll('\u00a0', ' ');

    expect(textoNormalizado).toContain('Despesas');
    expect(textoNormalizado).toContain('R$ 450,00');
    expect(textoNormalizado).toContain('Balanço do mês: essenciais x não essenciais');
    expect(textoNormalizado).toContain('Evolução dos últimos 6 meses');
    expect(textoNormalizado).toContain('Mercado do mês');
    expect(textoNormalizado).toContain('Brinquedo do Thor');
  });

  it('deve exigir classificação fechada e nota obrigatória antes de salvar (RF07/RNF04)', async () => {
    const fixture = await criarComponente();
    const el = fixture.nativeElement as HTMLElement;

    const form = el.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(despesasServiceMock.validarTeto).not.toHaveBeenCalled();
    expect(despesasServiceMock.criarDespesa).not.toHaveBeenCalled();
    expect(el.textContent).toContain('A nota ou observação é obrigatória.');
    expect(el.textContent).toContain('Selecione Essencial ou Não essencial.');
  });

  it('deve abrir modal de confirmação de teto com projeção RF24 quando ultrapassar teto global (RF09)', async () => {
    const fixture = await criarComponente();
    const el = fixture.nativeElement as HTMLElement;

    const inputValor = el.querySelector('#despesa-valor') as HTMLInputElement;
    inputValor.value = '700,00';
    inputValor.dispatchEvent(new Event('input'));

    const selectCategoria = el.querySelector('#despesa-categoria') as HTMLSelectElement;
    selectCategoria.value = 'cat-alim';
    selectCategoria.dispatchEvent(new Event('change'));

    const radioEssencial = el.querySelector('input[type="radio"]') as HTMLInputElement;
    radioEssencial.click();

    const textareaObs = el.querySelector('#despesa-observacao') as HTMLTextAreaElement;
    textareaObs.value = 'Compra grande do mês';
    textareaObs.dispatchEvent(new Event('input'));

    fixture.detectChanges();

    expect(el.textContent).toContain('Ao salvar, será solicitada sua confirmação explícita.');

    const form = el.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(despesasServiceMock.validarTeto).toHaveBeenCalledWith({
      valorDespesa: 700,
      dataDespesa: expect.any(String),
      idCategoria: 'cat-alim',
      idDespesaIgnorada: null,
    });
    expect(despesasServiceMock.criarDespesa).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Confirmar salvamento da despesa');
    expect(el.textContent).toContain('Projeção de regularização');

    const btnConfirmar = Array.from(el.querySelectorAll('button')).find((btn) =>
      btn.textContent?.includes('Confirmar e salvar')
    ) as HTMLButtonElement;
    btnConfirmar.click();
    fixture.detectChanges();

    expect(despesasServiceMock.criarDespesa).toHaveBeenCalledTimes(1);
    expect(el.textContent).toContain('Despesa registrada com sucesso.');
  });

  it('deve filtrar o extrato por tag única e limpar filtros (RF11)', async () => {
    const fixture = await criarComponente();
    const el = fixture.nativeElement as HTMLElement;

    const selectTag = el.querySelector('#filtro-tag') as HTMLSelectElement;
    selectTag.value = 'pet';
    selectTag.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(el.textContent).toContain('Brinquedo do Thor');
    expect(el.textContent).not.toContain('Mercado do mês');

    const btnLimpar = Array.from(el.querySelectorAll('button')).find((btn) =>
      btn.textContent?.includes('Limpar filtros')
    ) as HTMLButtonElement;
    btnLimpar.click();
    fixture.detectChanges();

    expect(el.textContent).toContain('Mercado do mês');
    expect(el.textContent).toContain('Brinquedo do Thor');
  });

  it('deve solicitar confirmação antes de excluir uma despesa (RF19)', async () => {
    const fixture = await criarComponente();
    const el = fixture.nativeElement as HTMLElement;

    const btnExcluir = Array.from(el.querySelectorAll('button')).find(
      (btn) => btn.textContent?.trim() === 'Excluir'
    ) as HTMLButtonElement;
    btnExcluir.click();
    fixture.detectChanges();

    expect(el.textContent).toContain('Excluir despesa');
    expect(despesasServiceMock.excluirDespesa).not.toHaveBeenCalled();

    const btnConfirmar = Array.from(el.querySelectorAll('button')).find((btn) =>
      btn.textContent?.includes('Confirmar exclusão')
    ) as HTMLButtonElement;
    btnConfirmar.click();
    fixture.detectChanges();

    expect(despesasServiceMock.excluirDespesa).toHaveBeenCalledWith('d1');
    expect(el.textContent).toContain('Despesa excluída com sucesso.');
  });

  it('deve disparar confirmação de teto também na edição quando atingir exatamente o teto (RF09/RF19)', async () => {
    const fixture = await criarComponente();
    const el = fixture.nativeElement as HTMLElement;

    const btnEditar = Array.from(el.querySelectorAll('button')).find(
      (btn) => btn.textContent?.trim() === 'Editar'
    ) as HTMLButtonElement;
    btnEditar.click();
    fixture.detectChanges();

    expect(el.textContent).toContain('Editar despesa');

    const inputValor = el.querySelector('#despesa-valor') as HTMLInputElement;
    inputValor.value = '500,00';
    inputValor.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const form = el.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(despesasServiceMock.validarTeto).toHaveBeenCalledWith({
      valorDespesa: 500,
      dataDespesa: `${MES_ATUAL}-10`,
      idCategoria: 'cat-alim',
      idDespesaIgnorada: 'd1',
    });
    expect(despesasServiceMock.atualizarDespesa).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Confirmar salvamento da despesa');
    expect(el.textContent).toContain('teto atingido');

    const btnConfirmar = Array.from(el.querySelectorAll('button')).find((btn) =>
      btn.textContent?.includes('Confirmar e salvar')
    ) as HTMLButtonElement;
    btnConfirmar.click();
    fixture.detectChanges();

    expect(despesasServiceMock.atualizarDespesa).toHaveBeenCalledTimes(1);
    expect(el.textContent).toContain('Despesa atualizada com sucesso.');
  });
});
