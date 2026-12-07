import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AuthService, MOCK_DEMO_EMAIL, MOCK_DEMO_SENHA } from '../../../core/services/auth.service';
import { ConcluirOnboardingRequest } from '../models/onboarding.model';
import { OnboardingService } from './onboarding.service';

const PAYLOAD_BASE: ConcluirOnboardingRequest = {
  dadosPrincipais: {
    estadoCivil: 'SOLTEIRO',
    celular: '(85) 99988-7766',
    uf: 'CE',
    cidade: 'Maracanaú',
  },
  perfilFinanceiro: {
    tipoRenda: 'FIXA',
    rendaMensal: 4500,
    gastosFixosMensais: 1800,
  },
  dependentes: [
    {
      nomeDependente: 'Thor',
      tipoDependente: 'PET',
      grauParentesco: null,
      tipoAnimal: 'CACHORRO',
      genero: null,
      generoPet: 'MACHO',
      gastosFixosMensais: 250,
    },
  ],
  objetivos: [
    {
      categoriaObjetivo: 'SEGURANCA_E_DIVIDAS',
      valorObjetivo: 10000,
      dataLimite: '2027-12-05',
      motivo: '',
      objetivoFinal: true,
    },
    {
      categoriaObjetivo: 'LAZER_E_VIAGENS',
      valorObjetivo: 5000,
      dataLimite: '2028-12-05',
      motivo: '',
      objetivoFinal: true,
    },
  ],
};

describe('OnboardingService', () => {
  let service: OnboardingService;
  let httpMock: HttpTestingController;
  const originalUseMocks = environment.useMocks;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    environment.useMocks = false;

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(OnboardingService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
    environment.useMocks = originalUseMocks;
  });

  it('deve enviar PUT /api/onboarding garantindo apenas um objetivoFinal (RD08) e motivo compatível com PRJ4', async () => {
    const requisicao = firstValueFrom(service.concluirOnboarding(PAYLOAD_BASE));

    const req = httpMock.expectOne(`${environment.apiUrl}/api/onboarding`);
    expect(req.request.method).toBe('PUT');

    const body = req.request.body as ConcluirOnboardingRequest;
    expect(body.objetivos.filter((item) => item.objetivoFinal)).toHaveLength(1);
    expect(body.objetivos[0].objetivoFinal).toBe(true);
    expect(body.objetivos[1].objetivoFinal).toBe(false);
    expect(body.objetivos[0].motivo).toBe('');

    req.flush({ mensagem: 'Perfil inicial configurado com sucesso.', concluido: true });
    const resposta = await requisicao;
    expect(resposta.concluido).toBe(true);
  });

  it('deve persistir mock isoladamente no localStorage quando environment.useMocks for true', async () => {
    environment.useMocks = true;

    const resposta = await firstValueFrom(service.concluirOnboarding(PAYLOAD_BASE));
    expect(resposta.concluido).toBe(true);
    expect(localStorage.getItem('budgeit_mock_onboarding_anonimo')).not.toBeNull();
  });

  it('deve arredondar valores monetários, higienizar dependentes e sincronizar AuthService após PUT /api/onboarding', async () => {
    const authService = TestBed.inject(AuthService);
    environment.useMocks = true;
    await firstValueFrom(
      authService.login({ email: MOCK_DEMO_EMAIL, senha: MOCK_DEMO_SENHA }, true)
    );
    environment.useMocks = false;

    const payloadSujo: ConcluirOnboardingRequest = {
      ...PAYLOAD_BASE,
      perfilFinanceiro: {
        tipoRenda: 'FIXA',
        rendaMensal: 4500.556,
        gastosFixosMensais: 1800.123,
      },
      dependentes: [
        {
          nomeDependente: '  Thor  ',
          tipoDependente: 'PET',
          grauParentesco: 'FILHO',
          tipoAnimal: 'CACHORRO',
          genero: 'MASCULINO',
          generoPet: 'MACHO',
          gastosFixosMensais: 250.999,
        },
      ],
      objetivos: [
        {
          categoriaObjetivo: 'SEGURANCA_E_DIVIDAS',
          valorObjetivo: 10000.456,
          dataLimite: ' 2027-12-05 ',
          motivo: '  Reserva  ',
          objetivoFinal: true,
        },
      ],
    };

    const requisicao = firstValueFrom(service.concluirOnboarding(payloadSujo));
    const req = httpMock.expectOne(`${environment.apiUrl}/api/onboarding`);
    const body = req.request.body as ConcluirOnboardingRequest;

    expect(body.perfilFinanceiro.rendaMensal).toBe(4500.56);
    expect(body.perfilFinanceiro.gastosFixosMensais).toBe(1800.12);
    expect(body.dependentes[0]).toEqual({
      nomeDependente: 'Thor',
      tipoDependente: 'PET',
      grauParentesco: null,
      tipoAnimal: 'CACHORRO',
      genero: null,
      generoPet: 'MACHO',
      gastosFixosMensais: 251,
    });
    expect(body.objetivos[0].valorObjetivo).toBe(10000.46);
    expect(body.objetivos[0].dataLimite).toBe('2027-12-05');
    expect(body.objetivos[0].motivo).toBe('Reserva');

    req.flush({ mensagem: 'Perfil inicial configurado com sucesso.', concluido: true });
    await requisicao;

    expect(authService.usuarioAtual()?.estadoCivil).toBe('SOLTEIRO');
    expect(authService.usuarioAtual()?.celular).toBe('(85) 99988-7766');
    expect(authService.usuarioAtual()?.uf).toBe('CE');
    expect(authService.usuarioAtual()?.cidade).toBe('Maracanaú');
  });
});
