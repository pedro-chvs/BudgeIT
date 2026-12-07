import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { vi } from 'vitest';
import { environment } from '../../../../environments/environment';
import { Usuario } from '../../../core/models';
import { AuthService, MOCK_DEMO_EMAIL, MOCK_DEMO_SENHA } from '../../../core/services/auth.service';
import { LocalidadesService } from '../../onboarding/services/localidades.service';
import { AtualizarPerfilRequest } from '../models/perfil.model';
import { PerfilService } from './perfil.service';

const PAYLOAD_ATUALIZACAO: AtualizarPerfilRequest = {
  nomeUsuario: '  Ana  ',
  sobrenomeUsuario: '  Souza  ',
  dataNascimento: '1996-03-15',
  genero: 'FEMININO',
  estadoCivil: 'CASADO',
  celular: '(85) 99988-7766',
  uf: 'CE',
  cidade: '  Fortaleza  ',
};

describe('PerfilService', () => {
  let service: PerfilService;
  let authService: AuthService;
  let httpMock: HttpTestingController;
  let localidadesSpy: { listarCidadesPorUf: ReturnType<typeof vi.fn> };
  const originalUseMocks = environment.useMocks;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    environment.useMocks = true;

    localidadesSpy = {
      listarCidadesPorUf: vi.fn().mockReturnValue(of(['Fortaleza', 'Maracanaú'])),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LocalidadesService, useValue: localidadesSpy },
      ],
    });

    authService = TestBed.inject(AuthService);
    service = TestBed.inject(PerfilService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
    environment.useMocks = originalUseMocks;
  });

  it('deve atualizar usuarioAtual, localStorage e mockContas em modo mock', async () => {
    await firstValueFrom(
      authService.login({ email: MOCK_DEMO_EMAIL, senha: MOCK_DEMO_SENHA }, true)
    );

    const atualizado = await firstValueFrom(service.atualizarPerfil(PAYLOAD_ATUALIZACAO));

    expect(atualizado.nomeUsuario).toBe('Ana');
    expect(atualizado.sobrenomeUsuario).toBe('Souza');
    expect(atualizado.emailUsuario).toBe(MOCK_DEMO_EMAIL);
    expect(atualizado.cidade).toBe('Fortaleza');
    expect(authService.usuarioAtual()?.nomeUsuario).toBe('Ana');

    const salvoStorage = JSON.parse(localStorage.getItem('budgeit_auth_user') ?? 'null') as Usuario;
    expect(salvoStorage.nomeUsuario).toBe('Ana');
    expect(salvoStorage.uf).toBe('CE');

    const contasSalvas = JSON.parse(localStorage.getItem('budgeit_mock_contas') ?? '[]') as {
      email: string;
      usuario: Usuario;
    }[];
    const contaDemo = contasSalvas.find((conta) => conta.email === MOCK_DEMO_EMAIL);
    expect(contaDemo?.usuario.nomeUsuario).toBe('Ana');
    expect(contaDemo?.usuario.celular).toBe('(85) 99988-7766');
  });

  it('deve preservar persistência no sessionStorage quando login não manteve conectado', async () => {
    await firstValueFrom(
      authService.login({ email: MOCK_DEMO_EMAIL, senha: MOCK_DEMO_SENHA }, false)
    );

    await firstValueFrom(service.atualizarPerfil(PAYLOAD_ATUALIZACAO));

    expect(localStorage.getItem('budgeit_auth_user')).toBeNull();
    const salvoSession = JSON.parse(
      sessionStorage.getItem('budgeit_auth_user') ?? 'null'
    ) as Usuario;
    expect(salvoSession.nomeUsuario).toBe('Ana');
  });

  it('deve retornar erro 401 em modo mock quando não houver usuário autenticado', async () => {
    await expect(firstValueFrom(service.atualizarPerfil(PAYLOAD_ATUALIZACAO))).rejects.toBeInstanceOf(
      HttpErrorResponse
    );
  });

  it('deve enviar PUT /api/usuarios/me e sincronizar AuthService quando useMocks for false', async () => {
    await firstValueFrom(
      authService.login({ email: MOCK_DEMO_EMAIL, senha: MOCK_DEMO_SENHA }, true)
    );

    environment.useMocks = false;

    const respostaEsperada: Usuario = {
      idUsuario: '00000000-0000-0000-0000-000000000001',
      nomeUsuario: 'Ana',
      sobrenomeUsuario: 'Souza',
      emailUsuario: MOCK_DEMO_EMAIL,
      emailVerificado: true,
      dataCriacao: '2026-01-01T00:00:00.000Z',
      dataNascimento: '1996-03-15',
      genero: 'FEMININO',
      estadoCivil: 'CASADO',
      celular: '(85) 99988-7766',
      uf: 'CE',
      cidade: 'Fortaleza',
    };

    const promise = firstValueFrom(service.atualizarPerfil(PAYLOAD_ATUALIZACAO));
    const req = httpMock.expectOne(`${environment.apiUrl}/api/usuarios/me`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({
      nomeUsuario: 'Ana',
      sobrenomeUsuario: 'Souza',
      dataNascimento: '1996-03-15',
      genero: 'FEMININO',
      estadoCivil: 'CASADO',
      celular: '(85) 99988-7766',
      uf: 'CE',
      cidade: 'Fortaleza',
    });

    req.flush(respostaEsperada);
    await promise;

    expect(authService.usuarioAtual()?.nomeUsuario).toBe('Ana');
    expect(authService.usuarioAtual()?.cidade).toBe('Fortaleza');
  });

  it('deve delegar listagem de cidades por UF ao LocalidadesService', async () => {
    const cidades = await firstValueFrom(service.listarCidadesPorUf('CE'));
    expect(localidadesSpy.listarCidadesPorUf).toHaveBeenCalledWith('CE');
    expect(cidades).toEqual(['Fortaleza', 'Maracanaú']);
  });
});
