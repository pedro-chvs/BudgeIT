import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ConcluirOnboardingRequest } from './models/onboarding.model';
import { Onboarding } from './onboarding';
import { LocalidadesService } from './services/localidades.service';
import { OnboardingService } from './services/onboarding.service';

describe('Onboarding', () => {
  let localidadesServiceMock: {
    listarCidadesPorUf: ReturnType<typeof vi.fn>;
  };
  let onboardingServiceMock: {
    concluirOnboarding: ReturnType<typeof vi.fn>;
  };

  async function configurarModulo() {
    localidadesServiceMock = {
      listarCidadesPorUf: vi.fn().mockReturnValue(of(['Fortaleza', 'Maracanaú'])),
    };
    onboardingServiceMock = {
      concluirOnboarding: vi
        .fn()
        .mockReturnValue(of({ mensagem: 'Perfil inicial configurado com sucesso.', concluido: true })),
    };

    await TestBed.configureTestingModule({
      imports: [Onboarding],
      providers: [
        provideRouter([]),
        { provide: LocalidadesService, useValue: localidadesServiceMock },
        { provide: OnboardingService, useValue: onboardingServiceMock },
      ],
    }).compileComponents();
  }

  function preencherPasso1(element: HTMLElement): void {
    const estadoCivil = element.querySelector('#onboarding-estado-civil') as HTMLSelectElement;
    const celular = element.querySelector('#onboarding-celular') as HTMLInputElement;
    const uf = element.querySelector('#onboarding-uf') as HTMLSelectElement;

    estadoCivil.value = 'SOLTEIRO';
    estadoCivil.dispatchEvent(new Event('change'));

    celular.value = '85999887766';
    celular.dispatchEvent(new Event('input'));

    uf.value = 'CE';
    uf.dispatchEvent(new Event('change'));
  }

  function selecionarCidadeEAvancarPasso1(element: HTMLElement): void {
    const cidade = element.querySelector('#onboarding-cidade') as HTMLSelectElement;
    cidade.value = 'Maracanaú';
    cidade.dispatchEvent(new Event('change'));

    const form = element.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
  }

  function preencherEAvancarPasso2(element: HTMLElement): void {
    const rendaInput = element.querySelector('#onboarding-renda-mensal') as HTMLInputElement;
    rendaInput.value = '450000';
    rendaInput.dispatchEvent(new Event('input'));

    const form = element.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
  }

  it('deve renderizar barra superior BudgeIT e permitir pular o onboarding pelo botão X (RF16)', async () => {
    await configurarModulo();
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(Onboarding);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.onboarding-brand')?.textContent?.trim()).toBe('BudgeIT');
    expect(element.querySelectorAll('.stepper-item')).toHaveLength(4);

    const cidadeSelect = element.querySelector('#onboarding-cidade') as HTMLSelectElement;
    expect(cidadeSelect.disabled).toBe(true);

    const closeButton = element.querySelector('.btn-close-onboarding') as HTMLButtonElement;
    closeButton.click();

    expect(navigateSpy).toHaveBeenCalledWith(['/app/inicio']);
  });

  it('deve concluir fluxo de 4 passos sem dependentes, sem meta/teto no Passo 2 e com motivo vazio quando não preenchido no Passo 4', async () => {
    await configurarModulo();
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(Onboarding);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    preencherPasso1(element);
    fixture.detectChanges();
    expect(localidadesServiceMock.listarCidadesPorUf).toHaveBeenCalledWith('CE');

    selecionarCidadeEAvancarPasso1(element);
    fixture.detectChanges();

    expect(element.querySelector('h1')?.textContent?.trim()).toBe('Sua renda');
    expect(element.textContent).not.toContain('Meta de economia');
    expect(element.textContent).not.toContain('Teto de gastos');

    preencherEAvancarPasso2(element);
    fixture.detectChanges();

    expect(element.querySelector('h1')?.textContent?.trim()).toBe('Seus gastos');
    const gastosInput = element.querySelector('#onboarding-gastos-fixos') as HTMLInputElement;
    gastosInput.value = '150000';
    gastosInput.dispatchEvent(new Event('input'));

    const formGastos = element.querySelector('form') as HTMLFormElement;
    formGastos.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(element.querySelector('h1')?.textContent?.trim()).toBe('Seu objetivo');
    expect(element.querySelector('label[for="objetivo-categoria-0"]')?.textContent?.trim()).toBe(
      'Categoria do objetivo'
    );
    expect(element.querySelector('label[for="objetivo-motivo-0"]')?.textContent?.trim()).toBe(
      'Nome ou motivo do objetivo (opcional)'
    );
    const motivoInput = element.querySelector('#objetivo-motivo-0') as HTMLInputElement;
    expect(motivoInput.placeholder).toBe('Ex.: Reserva de emergência, comprar um carro...');

    const categoria = element.querySelector('#objetivo-categoria-0') as HTMLSelectElement;
    const valor = element.querySelector('#objetivo-valor-0') as HTMLInputElement;
    const prazo = element.querySelector('#objetivo-prazo-0') as HTMLSelectElement;

    categoria.value = 'SEGURANCA_E_DIVIDAS';
    categoria.dispatchEvent(new Event('change'));

    valor.value = '1200000';
    valor.dispatchEvent(new Event('input'));

    prazo.value = 'CURTO_PRAZO';
    prazo.dispatchEvent(new Event('change'));

    const formObjetivo = element.querySelector('form') as HTMLFormElement;
    formObjetivo.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(onboardingServiceMock.concluirOnboarding).toHaveBeenCalledTimes(1);
    const payload = onboardingServiceMock.concluirOnboarding.mock
      .calls[0][0] as ConcluirOnboardingRequest;

    expect(payload.dadosPrincipais).toEqual({
      estadoCivil: 'SOLTEIRO',
      celular: '(85) 99988-7766',
      uf: 'CE',
      cidade: 'Maracanaú',
    });
    expect(payload.perfilFinanceiro).toEqual({
      tipoRenda: 'FIXA',
      rendaMensal: 4500,
      gastosFixosMensais: 1500,
    });
    expect(payload.dependentes).toEqual([]);
    expect(payload.objetivos).toHaveLength(1);
    expect(payload.objetivos[0]).toMatchObject({
      categoriaObjetivo: 'SEGURANCA_E_DIVIDAS',
      valorObjetivo: 12000,
      motivo: '',
      objetivoFinal: true,
    });
    expect(payload.objetivos[0].dataLimite).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(navigateSpy).toHaveBeenCalledWith(['/app/inicio']);
  });

  it('deve cadastrar dependentes PESSOA e PET e múltiplos objetivos garantindo único objetivoFinal (RD08)', async () => {
    await configurarModulo();
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(Onboarding);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    preencherPasso1(element);
    fixture.detectChanges();
    selecionarCidadeEAvancarPasso1(element);
    fixture.detectChanges();
    preencherEAvancarPasso2(element);
    fixture.detectChanges();

    const radiosDependentes = element.querySelectorAll(
      'input[name="possuiDependentes"]'
    ) as NodeListOf<HTMLInputElement>;
    radiosDependentes[0].click();
    fixture.detectChanges();

    (element.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(element.querySelector('h1')?.textContent?.trim()).toBe('Seus dependentes');
    expect(element.textContent).toContain('Nenhum dependente cadastrado ainda.');

    const nomeDep = element.querySelector('#dependente-nome') as HTMLInputElement;
    const parentesco = element.querySelector('#dependente-parentesco') as HTMLSelectElement;
    const genero = element.querySelector('#dependente-genero') as HTMLSelectElement;
    const gastosDep = element.querySelector('#dependente-gastos-fixos') as HTMLInputElement;

    nomeDep.value = 'Lucas';
    nomeDep.dispatchEvent(new Event('input'));
    parentesco.value = 'FILHO';
    parentesco.dispatchEvent(new Event('change'));
    genero.value = 'MASCULINO';
    genero.dispatchEvent(new Event('change'));
    gastosDep.value = '60000';
    gastosDep.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    (element.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(element.textContent).toContain('Lucas');
    expect(element.textContent).toContain('Filho(a) • Masculino');
    expect(element.textContent).not.toContain('Nenhum dependente cadastrado ainda.');

    const radiosTipo = element.querySelectorAll(
      'input[name="tipoDependente"]'
    ) as NodeListOf<HTMLInputElement>;
    radiosTipo[1].click();
    radiosTipo[1].dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const nomePet = element.querySelector('#dependente-nome') as HTMLInputElement;
    const tipoAnimal = element.querySelector('#dependente-tipo-animal') as HTMLSelectElement;
    const generoPet = element.querySelector('#dependente-genero-pet') as HTMLSelectElement;

    nomePet.value = 'Mel';
    nomePet.dispatchEvent(new Event('input'));
    tipoAnimal.value = 'GATO';
    tipoAnimal.dispatchEvent(new Event('change'));
    generoPet.value = 'FEMEA';
    generoPet.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    (element.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(element.textContent).toContain('Mel');
    expect(element.textContent).toContain('Gato • Fêmea');

    const btnAvancarDeps = element.querySelector('.btn-primary-pill') as HTMLButtonElement;
    btnAvancarDeps.click();
    fixture.detectChanges();

    const btnAddObjetivo = element.querySelector('.btn-add-objetivo') as HTMLButtonElement;
    btnAddObjetivo.click();
    fixture.detectChanges();

    (element.querySelector('#objetivo-categoria-0') as HTMLSelectElement).value =
      'EDUCACAO_E_CARREIRA';
    (element.querySelector('#objetivo-categoria-0') as HTMLSelectElement).dispatchEvent(
      new Event('change')
    );
    const motivo0 = element.querySelector('#objetivo-motivo-0') as HTMLInputElement;
    motivo0.value = '  Pós-graduação em engenharia  ';
    motivo0.dispatchEvent(new Event('input'));
    (element.querySelector('#objetivo-valor-0') as HTMLInputElement).value = '500000';
    (element.querySelector('#objetivo-valor-0') as HTMLInputElement).dispatchEvent(
      new Event('input')
    );
    (element.querySelector('#objetivo-prazo-0') as HTMLSelectElement).value = 'CURTO_PRAZO';
    (element.querySelector('#objetivo-prazo-0') as HTMLSelectElement).dispatchEvent(
      new Event('change')
    );

    (element.querySelector('#objetivo-categoria-1') as HTMLSelectElement).value =
      'MORADIA_E_BENS';
    (element.querySelector('#objetivo-categoria-1') as HTMLSelectElement).dispatchEvent(
      new Event('change')
    );
    (element.querySelector('#objetivo-valor-1') as HTMLInputElement).value = '8000000';
    (element.querySelector('#objetivo-valor-1') as HTMLInputElement).dispatchEvent(
      new Event('input')
    );
    (element.querySelector('#objetivo-prazo-1') as HTMLSelectElement).value = 'MEDIO_PRAZO';
    (element.querySelector('#objetivo-prazo-1') as HTMLSelectElement).dispatchEvent(
      new Event('change')
    );

    const radiosObjetivoFinal = element.querySelectorAll(
      'input[name="objetivoFinalOnboarding"]'
    ) as NodeListOf<HTMLInputElement>;
    radiosObjetivoFinal[1].click();
    radiosObjetivoFinal[1].dispatchEvent(new Event('change'));
    fixture.detectChanges();

    (element.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    const payload = onboardingServiceMock.concluirOnboarding.mock
      .calls[0][0] as ConcluirOnboardingRequest;

    expect(payload.dependentes).toEqual([
      {
        nomeDependente: 'Lucas',
        tipoDependente: 'PESSOA',
        grauParentesco: 'FILHO',
        tipoAnimal: null,
        genero: 'MASCULINO',
        generoPet: null,
        gastosFixosMensais: 600,
      },
      {
        nomeDependente: 'Mel',
        tipoDependente: 'PET',
        grauParentesco: null,
        tipoAnimal: 'GATO',
        genero: null,
        generoPet: 'FEMEA',
        gastosFixosMensais: 0,
      },
    ]);
    expect(payload.objetivos).toHaveLength(2);
    expect(payload.objetivos[0]).toMatchObject({
      categoriaObjetivo: 'EDUCACAO_E_CARREIRA',
      motivo: 'Pós-graduação em engenharia',
      objetivoFinal: false,
    });
    expect(payload.objetivos[1]).toMatchObject({
      categoriaObjetivo: 'MORADIA_E_BENS',
      motivo: '',
      objetivoFinal: true,
    });
    expect(navigateSpy).toHaveBeenCalledWith(['/app/inicio']);
  });

  it('deve exibir mensagem de erro se o backend falhar ao concluir o onboarding', async () => {
    await configurarModulo();
    onboardingServiceMock.concluirOnboarding.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 422,
            error: { mensagem: 'Não foi possível salvar o perfil.' },
          })
      )
    );

    const fixture = TestBed.createComponent(Onboarding);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    preencherPasso1(element);
    fixture.detectChanges();
    selecionarCidadeEAvancarPasso1(element);
    fixture.detectChanges();
    preencherEAvancarPasso2(element);
    fixture.detectChanges();
    (element.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    (element.querySelector('#objetivo-categoria-0') as HTMLSelectElement).value = 'MOBILIDADE';
    (element.querySelector('#objetivo-categoria-0') as HTMLSelectElement).dispatchEvent(
      new Event('change')
    );
    (element.querySelector('#objetivo-valor-0') as HTMLInputElement).value = '2000000';
    (element.querySelector('#objetivo-valor-0') as HTMLInputElement).dispatchEvent(
      new Event('input')
    );
    (element.querySelector('#objetivo-prazo-0') as HTMLSelectElement).value = 'MEDIO_CURTO_PRAZO';
    (element.querySelector('#objetivo-prazo-0') as HTMLSelectElement).dispatchEvent(
      new Event('change')
    );

    (element.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(element.querySelector('.onboarding-error-banner')?.textContent?.trim()).toBe(
      'Não foi possível salvar o perfil.'
    );
  });
});
