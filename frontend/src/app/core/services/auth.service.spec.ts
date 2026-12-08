import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CadastroEtapa2Response, LoginResponse } from '../models';
import {
  AuthService,
  MAX_TENTATIVAS_CODIGO,
  MOCK_DEMO_EMAIL,
  MOCK_DEMO_SENHA,
} from './auth.service';

const MOCK_RESPONSE: LoginResponse = {
  token: 'jwt-real-token',
  usuario: {
    idUsuario: '00000000-0000-0000-0000-000000000010',
    nomeUsuario: 'Mariana',
    sobrenomeUsuario: 'Silva',
    emailUsuario: 'mariana@budgeit.com',
    emailVerificado: true,
    dataNascimento: '1999-04-12',
    genero: 'FEMININO',
    dataCriacao: '2026-01-01T00:00:00.000Z',
  },
};

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  const originalUseMocks = environment.useMocks;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    environment.useMocks = false;

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
    environment.useMocks = originalUseMocks;
  });

  it('deve persistir sessão no localStorage quando manterConectado for true', async () => {
    const loginPromise = firstValueFrom(
      service.login({ email: 'mariana@budgeit.com', senha: 'senha123' }, true)
    );

    const req = httpMock.expectOne(`${environment.apiUrl}/api/auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush(MOCK_RESPONSE);

    await loginPromise;

    expect(service.isLoggedIn()).toBe(true);
    expect(localStorage.getItem('budgeit_auth_token')).toBe('jwt-real-token');
    expect(sessionStorage.getItem('budgeit_auth_token')).toBeNull();
  });

  it('deve persistir sessão no sessionStorage quando manterConectado for false', async () => {
    const loginPromise = firstValueFrom(
      service.login({ email: 'mariana@budgeit.com', senha: 'senha123' }, false)
    );

    const req = httpMock.expectOne(`${environment.apiUrl}/api/auth/login`);
    req.flush(MOCK_RESPONSE);

    await loginPromise;

    expect(service.isLoggedIn()).toBe(true);
    expect(sessionStorage.getItem('budgeit_auth_token')).toBe('jwt-real-token');
    expect(localStorage.getItem('budgeit_auth_token')).toBeNull();
  });

  it('deve bloquear login com erro 403 quando e-mail não estiver confirmado (RF13)', async () => {
    const loginPromise = firstValueFrom(
      service.login({ email: 'pendente@budgeit.com', senha: 'senha123' }, true)
    );

    const req = httpMock.expectOne(`${environment.apiUrl}/api/auth/login`);
    req.flush({
      token: 'jwt-nao-verificado',
      usuario: {
        ...MOCK_RESPONSE.usuario,
        emailVerificado: false,
      },
    });

    await expect(loginPromise).rejects.toBeInstanceOf(HttpErrorResponse);
    expect(service.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('budgeit_auth_token')).toBeNull();
  });

  it('deve bloquear login com erro 403 quando dados pessoais da Etapa 2 estiverem incompletos (RF13)', async () => {
    const loginPromise = firstValueFrom(
      service.login({ email: 'incompleto@budgeit.com', senha: 'senha123' }, true)
    );

    const req = httpMock.expectOne(`${environment.apiUrl}/api/auth/login`);
    req.flush({
      token: 'jwt-incompleto',
      usuario: {
        ...MOCK_RESPONSE.usuario,
        dataNascimento: null,
        genero: null,
      },
    });

    await expect(loginPromise).rejects.toBeInstanceOf(HttpErrorResponse);
    expect(service.isLoggedIn()).toBe(false);
  });

  it('deve limpar localStorage e sessionStorage ao encerrar sessão', async () => {
    const loginPromise = firstValueFrom(
      service.login({ email: 'mariana@budgeit.com', senha: 'senha123' }, false)
    );

    const req = httpMock.expectOne(`${environment.apiUrl}/api/auth/login`);
    req.flush(MOCK_RESPONSE);
    await loginPromise;

    service.logout();

    expect(service.isLoggedIn()).toBe(false);
    expect(service.getToken()).toBeNull();
    expect(localStorage.getItem('budgeit_auth_token')).toBeNull();
    expect(sessionStorage.getItem('budgeit_auth_token')).toBeNull();
  });

  it('deve chamar POST /api/auth/cadastro/etapa-1 com e-mail normalizado', async () => {
    const etapa1Promise = firstValueFrom(
      service.cadastrarEtapa1({ email: '  Nova@BudgeIT.com  ', senha: 'segura123' })
    );

    const req = httpMock.expectOne(`${environment.apiUrl}/api/auth/cadastro/etapa-1`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      email: 'nova@budgeit.com',
      senha: 'segura123',
    });
    req.flush({ email: 'nova@budgeit.com' });

    const resposta = await etapa1Promise;
    expect(resposta.email).toBe('nova@budgeit.com');
  });

  it('deve chamar POST /api/auth/cadastro/confirmar-email e /reenviar-codigo', async () => {
    const confirmarPromise = firstValueFrom(
      service.confirmarEmail({ email: 'nova@budgeit.com', codigo: '123456' })
    );

    const confirmarReq = httpMock.expectOne(
      `${environment.apiUrl}/api/auth/cadastro/confirmar-email`
    );
    expect(confirmarReq.request.method).toBe('POST');
    expect(confirmarReq.request.body).toEqual({ email: 'nova@budgeit.com', codigo: '123456' });
    confirmarReq.flush({
      email: 'nova@budgeit.com',
      emailVerificado: true,
      tokenCadastro: 'tok-1',
    });

    const confirmacao = await confirmarPromise;
    expect(confirmacao.emailVerificado).toBe(true);

    const reenviarPromise = firstValueFrom(
      service.reenviarCodigoAtivacao({ email: 'nova@budgeit.com' })
    );
    const reenviarReq = httpMock.expectOne(
      `${environment.apiUrl}/api/auth/cadastro/reenviar-codigo`
    );
    expect(reenviarReq.request.method).toBe('POST');
    reenviarReq.flush({ mensagem: 'Novo código enviado.' });

    const reenvio = await reenviarPromise;
    expect(reenvio.mensagem).toBe('Novo código enviado.');
  });

  it('deve autenticar sessão ao concluir Etapa 2 quando o backend retornar token', async () => {
    const etapa2Promise = firstValueFrom(
      service.concluirCadastroEtapa2({
        email: 'mariana@budgeit.com',
        nome: 'Mariana',
        sobrenome: 'Silva',
        dataNascimento: '1999-04-12',
        genero: 'FEMININO',
        tokenCadastro: 'tok-1',
      })
    );

    const req = httpMock.expectOne(`${environment.apiUrl}/api/auth/cadastro/etapa-2`);
    expect(req.request.method).toBe('POST');
    req.flush(MOCK_RESPONSE satisfies CadastroEtapa2Response);

    await etapa2Promise;

    expect(service.isLoggedIn()).toBe(true);
    expect(service.usuarioAtual()?.genero).toBe('FEMININO');
  });

  it('não deve autenticar sessão ao concluir Etapa 2 quando backend não retornar token (fallback)', async () => {
    const etapa2Promise = firstValueFrom(
      service.concluirCadastroEtapa2({
        email: 'mariana@budgeit.com',
        nome: 'Mariana',
        sobrenome: 'Silva',
        dataNascimento: '1999-04-12',
        genero: 'FEMININO',
      })
    );

    const req = httpMock.expectOne(`${environment.apiUrl}/api/auth/cadastro/etapa-2`);
    req.flush({ usuario: MOCK_RESPONSE.usuario } satisfies CadastroEtapa2Response);

    await etapa2Promise;

    expect(service.isLoggedIn()).toBe(false);
  });

  it('deve invalidar código após 5 tentativas erradas e invalidar código anterior ao reenviar no modo mock (RF13)', async () => {
    environment.useMocks = true;

    await firstValueFrom(
      service.cadastrarEtapa1({ email: 'fluxo@budgeit.com', senha: 'senha123' })
    );

    for (let tentativa = 1; tentativa <= MAX_TENTATIVAS_CODIGO; tentativa += 1) {
      await expect(
        firstValueFrom(service.confirmarEmail({ email: 'fluxo@budgeit.com', codigo: '000000' }))
      ).rejects.toBeInstanceOf(HttpErrorResponse);
    }

    await expect(
      firstValueFrom(service.confirmarEmail({ email: 'fluxo@budgeit.com', codigo: '123456' }))
    ).rejects.toBeInstanceOf(HttpErrorResponse);

    await firstValueFrom(service.reenviarCodigoAtivacao({ email: 'fluxo@budgeit.com' }));

    await expect(
      firstValueFrom(service.confirmarEmail({ email: 'fluxo@budgeit.com', codigo: '123456' }))
    ).rejects.toBeInstanceOf(HttpErrorResponse);

    const confirmacao = await firstValueFrom(
      service.confirmarEmail({ email: 'fluxo@budgeit.com', codigo: '654321' })
    );
    expect(confirmacao.emailVerificado).toBe(true);
  });

  it('deve rejeitar com 401 no modo mock e-mail não cadastrado ou senha errada e aceitar a conta demo', async () => {
    environment.useMocks = true;

    await expect(
      firstValueFrom(service.login({ email: 'naoexiste@budgeit.com', senha: 'qualquer123' }))
    ).rejects.toMatchObject({ status: 401 });

    await expect(
      firstValueFrom(service.login({ email: MOCK_DEMO_EMAIL, senha: 'senha-errada' }))
    ).rejects.toMatchObject({ status: 401 });

    await firstValueFrom(service.login({ email: MOCK_DEMO_EMAIL, senha: MOCK_DEMO_SENHA }));
    expect(service.isLoggedIn()).toBe(true);
    expect(service.usuarioAtual()?.emailUsuario).toBe(MOCK_DEMO_EMAIL);
  });

  it('deve bloquear no modo mock login de conta não confirmada ou incompleta e liberar após Etapa 2 (RF13)', async () => {
    environment.useMocks = true;

    await firstValueFrom(
      service.cadastrarEtapa1({ email: 'nova.conta@budgeit.com', senha: 'segura123' })
    );

    await expect(
      firstValueFrom(service.login({ email: 'nova.conta@budgeit.com', senha: 'segura123' }))
    ).rejects.toMatchObject({ status: 403 });

    await firstValueFrom(
      service.confirmarEmail({ email: 'nova.conta@budgeit.com', codigo: '123456' })
    );

    await expect(
      firstValueFrom(service.login({ email: 'nova.conta@budgeit.com', senha: 'segura123' }))
    ).rejects.toMatchObject({ status: 403 });

    await firstValueFrom(
      service.concluirCadastroEtapa2({
        email: 'nova.conta@budgeit.com',
        nome: 'Ana',
        sobrenome: 'Costa',
        dataNascimento: '1997-08-20',
        genero: 'FEMININO',
      })
    );
    service.logout();

    await expect(
      firstValueFrom(service.login({ email: 'nova.conta@budgeit.com', senha: 'errada123' }))
    ).rejects.toMatchObject({ status: 401 });

    await firstValueFrom(service.login({ email: 'nova.conta@budgeit.com', senha: 'segura123' }));
    expect(service.isLoggedIn()).toBe(true);
    expect(service.usuarioAtual()?.nomeUsuario).toBe('Ana');
  });

  it('deve normalizar sessão legada salva no localStorage com campos antigos de Usuario', () => {
    localStorage.setItem('budgeit_auth_token', 'jwt-legado');
    localStorage.setItem(
      'budgeit_auth_user',
      JSON.stringify({
        id: 'u-legado',
        nome: 'Carlos',
        sobrenome: 'Mendes',
        email: 'carlos@budgeit.com',
        emailVerificado: true,
        dataNascimento: '1995-03-10',
        genero: 'Masculino',
        estadoCivil: 'Casado(a)',
        uf: 'ce',
        dataCadastro: '2026-01-01T00:00:00.000Z',
      })
    );

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const instanciaNova = TestBed.inject(AuthService);

    expect(instanciaNova.isLoggedIn()).toBe(true);
    expect(instanciaNova.usuarioAtual()).toMatchObject({
      idUsuario: 'u-legado',
      nomeUsuario: 'Carlos',
      sobrenomeUsuario: 'Mendes',
      emailUsuario: 'carlos@budgeit.com',
      genero: 'MASCULINO',
      estadoCivil: 'CASADO',
      uf: 'CE',
      dataCriacao: '2026-01-01T00:00:00.000Z',
    });
  });

  it('deve normalizar e-mail no login e enums da resposta HTTP quando useMocks for false', async () => {
    const loginPromise = firstValueFrom(
      service.login({ email: '  Mariana@BudgeIT.com  ', senha: 'senha123' }, true)
    );

    const req = httpMock.expectOne(`${environment.apiUrl}/api/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      email: 'mariana@budgeit.com',
      senha: 'senha123',
    });
    req.flush({
      token: 'jwt-normalizado',
      usuario: {
        ...MOCK_RESPONSE.usuario,
        genero: 'Feminino',
        estadoCivil: 'Casado(a)',
        uf: 'ce',
      },
    });

    const response = await loginPromise;
    expect(response.usuario.genero).toBe('FEMININO');
    expect(response.usuario.estadoCivil).toBe('CASADO');
    expect(response.usuario.uf).toBe('CE');
  });

  it('deve chamar POST /api/auth/esqueci-senha e POST /api/auth/redefinir-senha quando useMocks for false', async () => {
    const solicitarPromise = firstValueFrom(
      service.solicitarRedefinicaoSenha({ email: '  Mariana@BudgeIT.com  ' })
    );

    const reqSolicitar = httpMock.expectOne(`${environment.apiUrl}/api/auth/esqueci-senha`);
    expect(reqSolicitar.request.method).toBe('POST');
    expect(reqSolicitar.request.body).toEqual({ email: 'mariana@budgeit.com' });
    reqSolicitar.flush({
      mensagem: 'Se o e-mail existir, enviamos o link para redefinir sua senha.',
    });

    const respostaSolicitar = await solicitarPromise;
    expect(respostaSolicitar.mensagem).toContain('link');

    const redefinirPromise = firstValueFrom(
      service.redefinirSenha({
        token: '  tok-reset-123  ',
        novaSenha: 'NovaSenha123!',
        confirmacaoSenha: 'NovaSenha123!',
      })
    );

    const reqRedefinir = httpMock.expectOne(`${environment.apiUrl}/api/auth/redefinir-senha`);
    expect(reqRedefinir.request.method).toBe('POST');
    expect(reqRedefinir.request.body).toEqual({
      token: 'tok-reset-123',
      novaSenha: 'NovaSenha123!',
      confirmacaoSenha: 'NovaSenha123!',
    });
    reqRedefinir.flush({ mensagem: 'Sua senha foi redefinida com sucesso.' });

    const respostaRedefinir = await redefinirPromise;
    expect(respostaRedefinir.mensagem).toContain('redefinida');
  });
});
