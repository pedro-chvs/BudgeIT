import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { CadastroFluxoService } from '../services/cadastro-fluxo.service';

export const cadastroConfirmacaoGuard: CanActivateFn = () => {
  const fluxo = inject(CadastroFluxoService);
  const router = inject(Router);

  if (!fluxo.possuiFluxoAtivo()) {
    return router.createUrlTree(['/cadastro']);
  }

  if (fluxo.isEmailConfirmado()) {
    return router.createUrlTree(['/cadastro/etapa-2']);
  }

  return true;
};

export const cadastroEtapa2Guard: CanActivateFn = () => {
  const fluxo = inject(CadastroFluxoService);
  const router = inject(Router);

  if (!fluxo.possuiFluxoAtivo()) {
    return router.createUrlTree(['/cadastro']);
  }

  if (!fluxo.isEmailConfirmado()) {
    return router.createUrlTree(['/cadastro/confirmar-email']);
  }

  return true;
};
