import { TestBed } from '@angular/core/testing';
import { CadastroFluxoService } from './cadastro-fluxo.service';

describe('CadastroFluxoService', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('deve iniciar fluxo, persistir em sessionStorage e restaurar após recarregamento', () => {
    const service = TestBed.inject(CadastroFluxoService);

    service.iniciarFluxo('  Usuario@BudgeIT.com ');

    expect(service.emailPendente()).toBe('usuario@budgeit.com');
    expect(service.isEmailConfirmado()).toBe(false);
    expect(service.possuiFluxoAtivo()).toBe(true);

    TestBed.resetTestingModule();
    const serviceRestaurado = TestBed.inject(CadastroFluxoService);
    expect(serviceRestaurado.emailPendente()).toBe('usuario@budgeit.com');
    expect(serviceRestaurado.isEmailConfirmado()).toBe(false);
  });

  it('deve marcar e-mail como confirmado com token e limpar fluxo ao concluir', () => {
    const service = TestBed.inject(CadastroFluxoService);

    service.iniciarFluxo('mariana@budgeit.com');
    service.marcarEmailConfirmado('token-etapa-2');

    expect(service.isEmailConfirmado()).toBe(true);
    expect(service.tokenCadastro()).toBe('token-etapa-2');

    service.limparFluxo();

    expect(service.possuiFluxoAtivo()).toBe(false);
    expect(service.emailPendente()).toBeNull();
    expect(sessionStorage.getItem('budgeit_cadastro_fluxo')).toBeNull();
  });
});
