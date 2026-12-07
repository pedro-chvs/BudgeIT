import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Categoria } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { Categorias } from './categorias';
import {
  AtualizarTetoCategoriaRequest,
  ContextoCategorias,
  CriarCategoriaRequest,
} from './models/categorias-feature.model';
import { CategoriasService } from './services/categorias.service';
import { obterMesAtualReferencia } from './utils/categorias-calculos.util';

const MES_ATUAL = obterMesAtualReferencia();

const CONTEXTO_TESTE: ContextoCategorias = {
  categorias: [
    { idCategoria: 'cat-moradia', nomeCategoria: 'Moradia', limiteMensal: 1800, personalizada: false },
    { idCategoria: 'cat-alimentacao', nomeCategoria: 'Alimentação', limiteMensal: 1000, personalizada: false },
    { idCategoria: 'cat-transporte', nomeCategoria: 'Transporte', limiteMensal: 500, personalizada: false },
    { idCategoria: 'cat-saude', nomeCategoria: 'Saúde', limiteMensal: 0, personalizada: false },
    { idCategoria: 'cat-educacao', nomeCategoria: 'Educação', limiteMensal: 400, personalizada: false },
    { idCategoria: 'cat-lazer', nomeCategoria: 'Lazer', limiteMensal: 400, personalizada: false },
  ],
  dependentes: [
    {
      idDependente: 'dep-maria',
      nomeDependente: 'Maria',
      tipoDependente: 'FILHO',
      naturezaDependente: 'PESSOA',
      grauParentesco: 'Filho(a)',
      gastosFixosMensais: 450,
    },
  ],
  resumosMensais: [],
  despesas: [
    {
      idDespesa: 'd1',
      valorDespesa: 180,
      dataDespesa: `${MES_ATUAL}-09`,
      essencial: false,
      observacao: 'Cinema e jantar',
      tags: [],
      idCategoria: 'cat-lazer',
      idDependente: null,
    },
    {
      idDespesa: 'd2',
      valorDespesa: 290,
      dataDespesa: `${MES_ATUAL}-05`,
      essencial: false,
      observacao: 'Passeio no parque',
      tags: [],
      idCategoria: 'cat-lazer',
      idDependente: 'dep-maria',
    },
    {
      idDespesa: 'd3',
      valorDespesa: 350,
      dataDespesa: `${MES_ATUAL}-04`,
      essencial: true,
      observacao: 'Consulta médica',
      tags: [],
      idCategoria: 'cat-saude',
      idDependente: null,
    },
  ],
};

describe('Categorias', () => {
  let categoriasServiceMock: {
    carregarContextoInicial: ReturnType<typeof vi.fn>;
    criarCategoria: ReturnType<typeof vi.fn>;
    atualizarTetoCategoria: ReturnType<typeof vi.fn>;
  };

  async function criarComponente() {
    categoriasServiceMock = {
      carregarContextoInicial: vi.fn().mockReturnValue(of(CONTEXTO_TESTE)),
      criarCategoria: vi.fn().mockImplementation((payload: CriarCategoriaRequest) =>
        of({
          idCategoria: 'cat-nova',
          nomeCategoria: payload.nomeCategoria,
          limiteMensal: payload.limiteMensal,
          personalizada: true,
        } as Categoria)
      ),
      atualizarTetoCategoria: vi
        .fn()
        .mockImplementation((id: string, payload: AtualizarTetoCategoriaRequest) => {
          const base = CONTEXTO_TESTE.categorias.find((item) => item.idCategoria === id)!;
          return of({ ...base, limiteMensal: payload.limiteMensal } as Categoria);
        }),
    };

    await TestBed.configureTestingModule({
      imports: [Categorias],
      providers: [
        { provide: CategoriasService, useValue: categoriasServiceMock },
        {
          provide: AuthService,
          useValue: {
            usuarioAtual: signal({
              id: 'u1',
              nome: 'Ana',
              sobrenome: 'Souza',
              email: 'ana@budgeit.com',
              emailVerificado: true,
              dataCadastro: '2026-01-01T00:00:00.000Z',
            }).asReadonly(),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(Categorias);
    fixture.detectChanges();
    return fixture;
  }

  it('deve listar as 6 categorias padrão (RF03) e exibir alerta vermelho + projeção RF24 ao selecionar categoria excedida (RF09)', async () => {
    const fixture = await criarComponente();
    const el = fixture.nativeElement as HTMLElement;

    for (const nome of ['Moradia', 'Alimentação', 'Transporte', 'Saúde', 'Educação', 'Lazer']) {
      expect(el.textContent).toContain(nome);
    }

    const btnLazer = Array.from(el.querySelectorAll('button.categoria-item')).find((btn) =>
      btn.textContent?.includes('Lazer')
    ) as HTMLButtonElement;
    btnLazer.click();
    fixture.detectChanges();

    const textoNormalizado = (el.textContent ?? '').replaceAll('\u00a0', ' ');
    expect(textoNormalizado).toContain('Gastos da categoria: Lazer');
    expect(textoNormalizado).toContain('Teto ultrapassado em R$ 70,00');
    expect(textoNormalizado).toContain('Projeção de regularização');
    expect(textoNormalizado).toContain('Cinema e jantar');
    expect(textoNormalizado).toContain('Maria');
  });

  it('não deve exibir alerta vermelho nem projeção RF24 quando a categoria estiver SEM_TETO (limiteMensal === 0)', async () => {
    const fixture = await criarComponente();
    const el = fixture.nativeElement as HTMLElement;

    const btnSaude = Array.from(el.querySelectorAll('button.categoria-item')).find((btn) =>
      btn.textContent?.includes('Saúde')
    ) as HTMLButtonElement;
    btnSaude.click();
    fixture.detectChanges();

    expect(el.textContent).toContain('Sem teto mensal definido para esta categoria.');
    expect(el.textContent).not.toContain('Projeção de regularização');
    expect(el.textContent).not.toContain('Teto ultrapassado');
  });

  it('deve criar nova categoria personalizada (RF04) e atualizar teto mensal (RF05)', async () => {
    const fixture = await criarComponente();
    const el = fixture.nativeElement as HTMLElement;

    const inputNome = el.querySelector('#nova-categoria-nome') as HTMLInputElement;
    inputNome.value = 'Assinaturas';
    inputNome.dispatchEvent(new Event('input'));

    const inputTeto = el.querySelector('#nova-categoria-teto') as HTMLInputElement;
    inputTeto.value = '120,00';
    inputTeto.dispatchEvent(new Event('input'));

    const formNova = el.querySelector('form.nova-categoria-form') as HTMLFormElement;
    formNova.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(categoriasServiceMock.criarCategoria).toHaveBeenCalledWith({
      nomeCategoria: 'Assinaturas',
      limiteMensal: 120,
    });
    expect(el.textContent).toContain('Personalizada');

    const inputTetoDetalhe = el.querySelector('#categoria-teto-mensal') as HTMLInputElement;
    inputTetoDetalhe.value = '250,00';
    inputTetoDetalhe.dispatchEvent(new Event('input'));

    const btnMoradia = Array.from(el.querySelectorAll('button.categoria-item')).find((btn) =>
      btn.textContent?.includes('Moradia')
    ) as HTMLButtonElement;
    btnMoradia.click();
    fixture.detectChanges();

    const inputTetoMoradia = el.querySelector('#categoria-teto-mensal') as HTMLInputElement;
    inputTetoMoradia.value = '2000,00';
    inputTetoMoradia.dispatchEvent(new Event('input'));

    const formTeto = el.querySelector('form.teto-form') as HTMLFormElement;
    formTeto.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(categoriasServiceMock.atualizarTetoCategoria).toHaveBeenCalledWith('cat-moradia', {
      limiteMensal: 2000,
    });
  });

  it('deve filtrar categorias pela busca por nome de gasto', async () => {
    const fixture = await criarComponente();
    const el = fixture.nativeElement as HTMLElement;

    const inputBusca = el.querySelector('#busca-categorias') as HTMLInputElement;
    inputBusca.value = 'Cinema';
    inputBusca.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const botoes = el.querySelectorAll('button.categoria-item');
    expect(botoes.length).toBe(1);
    expect(botoes[0].textContent).toContain('Lazer');
  });
});
