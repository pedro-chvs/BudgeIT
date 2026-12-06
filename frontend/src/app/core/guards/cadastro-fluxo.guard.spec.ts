import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { CadastroFluxoService } from '../services/cadastro-fluxo.service';
import { cadastroConfirmacaoGuard, cadastroEtapa2Guard } from './cadastro-fluxo.guard';

describe('cadastro-fluxo.guard', () => {
  let fluxoService: CadastroFluxoService;
  let router: Router;
  const route = {} as ActivatedRouteSnapshot;
  const state = {} as RouterStateSnapshot;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });
    fluxoService = TestBed.inject(CadastroFluxoService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('deve redirecionar acesso direto a /cadastro/confirmar-email sem fluxo ativo para /cadastro', () => {
    const result = TestBed.runInInjectionContext(() => cadastroConfirmacaoGuard(route, state));
    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/cadastro');
  });

  it('deve permitir /cadastro/confirmar-email quando houver e-mail pendente não confirmado', () => {
    fluxoService.iniciarFluxo('teste@budgeit.com');
    const result = TestBed.runInInjectionContext(() => cadastroConfirmacaoGuard(route, state));
    expect(result).toBe(true);
  });

  it('deve redirecionar /cadastro/confirmar-email para /cadastro/etapa-2 quando já confirmado', () => {
    fluxoService.iniciarFluxo('teste@budgeit.com');
    fluxoService.marcarEmailConfirmado('tok');

    const result = TestBed.runInInjectionContext(() => cadastroConfirmacaoGuard(route, state));
    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/cadastro/etapa-2');
  });

  it('deve bloquear /cadastro/etapa-2 sem e-mail confirmado e redirecionar para confirmação', () => {
    fluxoService.iniciarFluxo('teste@budgeit.com');

    const result = TestBed.runInInjectionContext(() => cadastroEtapa2Guard(route, state));
    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/cadastro/confirmar-email');
  });

  it('deve permitir /cadastro/etapa-2 apenas após confirmação do e-mail', () => {
    fluxoService.iniciarFluxo('teste@budgeit.com');
    fluxoService.marcarEmailConfirmado('tok');

    const result = TestBed.runInInjectionContext(() => cadastroEtapa2Guard(route, state));
    expect(result).toBe(true);
  });
});
