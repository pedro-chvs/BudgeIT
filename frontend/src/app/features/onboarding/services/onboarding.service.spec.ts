import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ConcluirOnboardingRequest } from '../models/onboarding.model';
import { OnboardingService } from './onboarding.service';

const PAYLOAD_BASE: ConcluirOnboardingRequest = {
  dadosPrincipais: {
    estadoCivil: 'Solteiro(a)',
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
      tipoAnimal: 'Cachorro',
      genero: null,
      generoPet: 'Macho',
      gastosFixosMensais: 250,
    },
  ],
  objetivos: [
    {
      categoriaObjetivo: 'Segurança e Dívidas',
      valorObjetivo: 10000,
      dataLimite: '2027-12-05',
      motivo: '',
      objetivoFinal: true,
    },
    {
      categoriaObjetivo: 'Lazer e Viagens',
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
});
