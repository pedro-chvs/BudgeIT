import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Dependente } from '../../core/models';
import { Dependentes } from './dependentes';
import {
  ContextoDependentes,
  CriarDependenteRequest,
} from './models/dependentes-feature.model';
import { DependentesService } from './services/dependentes.service';
import { obterMesAtualReferencia } from './utils/dependentes-calculos.util';

const MES_ATUAL = obterMesAtualReferencia();

const CONTEXTO_TESTE: ContextoDependentes = {
  dependentes: [
    {
      idDependente: 'dep-maria',
      nomeDependente: 'Maria',
      tipoDependente: 'PESSOA',
      grauParentesco: 'FILHO',
      tipoAnimal: null,
      genero: 'FEMININO',
      generoPet: null,
      gastosFixosMensais: 800,
    },
    {
      idDependente: 'dep-thor',
      nomeDependente: 'Thor',
      tipoDependente: 'PET',
      grauParentesco: null,
      tipoAnimal: 'CACHORRO',
      genero: null,
      generoPet: 'MACHO',
      gastosFixosMensais: 250,
    },
  ],
  categorias: [
    { idCategoria: 'cat-alim', nomeCategoria: 'Alimentação', limiteMensal: 1000, personalizada: false },
    { idCategoria: 'cat-educ', nomeCategoria: 'Educação', limiteMensal: 600, personalizada: false },
  ],
  perfilFinanceiro: {
    idPerfil: 'p1',
    tipoRenda: 'FIXA',
    rendaMensal: 5000,
    gastosFixosMensais: 1800,
    metaEconomiaMensal: 1000,
    tetoGastosGlobal: 4000,
  },
  resumosMensais: [],
  resumoPerfil: {
    nomeCompleto: 'Ana Souza',
    primeiroNome: 'Ana',
    rendaMensal: 5000,
    tipoRenda: 'FIXA',
    estadoCivil: 'Solteiro(a)',
    cidadeUf: 'Fortaleza, CE',
    celular: '(85) 90000-0000',
  },
  despesas: [
    {
      idDespesa: 'd1',
      valorDespesa: 600,
      dataDespesa: `${MES_ATUAL}-12`,
      essencial: true,
      observacao: 'Mercado da casa',
      tags: [],
      idCategoria: 'cat-alim',
      idDependente: null,
    },
    {
      idDespesa: 'd2',
      valorDespesa: 200,
      dataDespesa: `${MES_ATUAL}-10`,
      essencial: true,
      observacao: 'Mensalidade escolar',
      tags: [],
      idCategoria: 'cat-educ',
      idDependente: 'dep-maria',
    },
    {
      idDespesa: 'd3',
      valorDespesa: 200,
      dataDespesa: `${MES_ATUAL}-08`,
      essencial: true,
      observacao: 'Ração premium',
      tags: [],
      idCategoria: 'cat-alim',
      idDependente: 'dep-thor',
    },
  ],
};

describe('Dependentes', () => {
  let dependentesServiceMock: {
    carregarContextoInicial: ReturnType<typeof vi.fn>;
    criarDependente: ReturnType<typeof vi.fn>;
    atualizarDependente: ReturnType<typeof vi.fn>;
    removerDependente: ReturnType<typeof vi.fn>;
  };

  async function criarComponente() {
    dependentesServiceMock = {
      carregarContextoInicial: vi.fn().mockReturnValue(of(CONTEXTO_TESTE)),
      criarDependente: vi.fn().mockImplementation((payload: CriarDependenteRequest) =>
        of({
          idDependente: 'dep-novo',
          ...payload,
        } as Dependente)
      ),
      atualizarDependente: vi
        .fn()
        .mockImplementation((id: string, payload: CriarDependenteRequest) =>
          of({
            idDependente: id,
            ...payload,
          } as Dependente)
        ),
      removerDependente: vi.fn().mockReturnValue(of(void 0)),
    };

    await TestBed.configureTestingModule({
      imports: [Dependentes],
      providers: [
        provideRouter([]),
        { provide: DependentesService, useValue: dependentesServiceMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(Dependentes);
    fixture.detectChanges();
    return fixture;
  }

  it('deve renderizar perfil com link para /app/configuracoes, KPIs respeitando RD06 e link Ver no extrato', async () => {
    const fixture = await criarComponente();
    const el = fixture.nativeElement as HTMLElement;
    const textoNormalizado = (el.textContent ?? '').replaceAll('\u00a0', ' ');

    expect(textoNormalizado).toContain('Ana Souza');
    expect(textoNormalizado).toContain('R$ 400,00');
    expect(textoNormalizado).toContain('40% do total');
    expect(textoNormalizado).toContain('R$ 1.050,00');
    expect(textoNormalizado).toContain('Mensalidade escolar');
    expect(textoNormalizado).toContain('Ração premium');

    const linkEditarPerfil = el.querySelector('a.link-editar-perfil') as HTMLAnchorElement;
    expect(linkEditarPerfil.getAttribute('href')).toBe('/app/configuracoes');

    const linkExtrato = el.querySelector('a.link-extrato') as HTMLAnchorElement;
    expect(linkExtrato.getAttribute('href')).toBe('/app/despesas');
  });

  it('deve alternar o formulário entre Pessoa e Animal doméstico e cadastrar novo pet (RF02)', async () => {
    const fixture = await criarComponente();
    const el = fixture.nativeElement as HTMLElement;

    const radioPet = el.querySelector('input[type="radio"][value="PET"]') as HTMLInputElement;
    radioPet.click();
    fixture.detectChanges();

    expect(el.querySelector('#dependente-tipo-animal')).toBeTruthy();
    expect(el.querySelector('#dependente-parentesco')).toBeNull();

    const inputNome = el.querySelector('#dependente-nome') as HTMLInputElement;
    inputNome.value = 'Luna';
    inputNome.dispatchEvent(new Event('input'));

    const selectAnimal = el.querySelector('#dependente-tipo-animal') as HTMLSelectElement;
    selectAnimal.value = 'GATO';
    selectAnimal.dispatchEvent(new Event('change'));

    const selectGeneroPet = el.querySelector('#dependente-genero-pet') as HTMLSelectElement;
    selectGeneroPet.value = 'FEMEA';
    selectGeneroPet.dispatchEvent(new Event('change'));

    const inputGastos = el.querySelector('#dependente-gastos-fixos') as HTMLInputElement;
    inputGastos.value = '15000';
    inputGastos.dispatchEvent(new Event('input'));

    const form = el.querySelector('form.dependente-form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(dependentesServiceMock.criarDependente).toHaveBeenCalledWith({
      nomeDependente: 'Luna',
      tipoDependente: 'PET',
      grauParentesco: null,
      tipoAnimal: 'GATO',
      genero: null,
      generoPet: 'FEMEA',
      gastosFixosMensais: 150,
    });
    expect(el.textContent).toContain('Dependente "Luna" cadastrado com sucesso.');
  });

  it('deve solicitar confirmação em modal antes de remover um dependente (RF02)', async () => {
    const fixture = await criarComponente();
    const el = fixture.nativeElement as HTMLElement;

    const btnRemover = Array.from(el.querySelectorAll('button')).find(
      (btn) => btn.textContent?.trim() === 'Remover'
    ) as HTMLButtonElement;
    btnRemover.click();
    fixture.detectChanges();

    expect(el.textContent).toContain('Remover dependente');
    expect(dependentesServiceMock.removerDependente).not.toHaveBeenCalled();

    const btnConfirmar = Array.from(el.querySelectorAll('button')).find((btn) =>
      btn.textContent?.includes('Confirmar remoção')
    ) as HTMLButtonElement;
    btnConfirmar.click();
    fixture.detectChanges();

    expect(dependentesServiceMock.removerDependente).toHaveBeenCalledWith('dep-maria');
    expect(el.textContent).toContain('Dependente "Maria" removido com sucesso.');
  });
});
