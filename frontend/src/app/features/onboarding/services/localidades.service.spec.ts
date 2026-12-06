import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { CIDADES_POR_UF_FALLBACK } from '../data/cidades-por-uf.data';
import { LocalidadesService } from './localidades.service';

describe('LocalidadesService', () => {
  let service: LocalidadesService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(LocalidadesService);
    service.limparCache();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deve consultar a API do IBGE e armazenar cidades em cache por UF', async () => {
    const primeiraChamada = firstValueFrom(service.listarCidadesPorUf('CE'));

    const req = httpMock.expectOne(
      'https://servicodados.ibge.gov.br/api/v1/localidades/estados/CE/municipios?orderBy=nome'
    );
    expect(req.request.method).toBe('GET');
    req.flush([{ nome: 'Maracanaú' }, { nome: 'Fortaleza' }, { nome: 'Caucaia' }]);

    const cidades = await primeiraChamada;
    expect(cidades).toEqual(['Caucaia', 'Fortaleza', 'Maracanaú']);

    const segundaChamada = await firstValueFrom(service.listarCidadesPorUf('CE'));
    expect(segundaChamada).toEqual(['Caucaia', 'Fortaleza', 'Maracanaú']);
    httpMock.expectNone(
      'https://servicodados.ibge.gov.br/api/v1/localidades/estados/CE/municipios?orderBy=nome'
    );
  });

  it('deve retornar fallback local quando a API do IBGE falhar', async () => {
    const chamada = firstValueFrom(service.listarCidadesPorUf('SP'));

    const req = httpMock.expectOne(
      'https://servicodados.ibge.gov.br/api/v1/localidades/estados/SP/municipios?orderBy=nome'
    );
    req.error(new ProgressEvent('network-error'));

    const cidades = await chamada;
    expect(cidades).toEqual(CIDADES_POR_UF_FALLBACK.SP);
  });
});
