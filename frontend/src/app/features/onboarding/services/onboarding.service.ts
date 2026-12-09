import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, of, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import {
  ConcluirOnboardingRequest,
  ConcluirOnboardingResponse,
  DadosPrincipaisOnboarding,
  ObjetivoOnboardingRequest,
} from '../models/onboarding.model';

const MOCK_ONBOARDING_STORAGE_PREFIX = 'budgeit_mock_onboarding_';
const USUARIO_ANONIMO_STORAGE_KEY = 'anonimo';

function arredondarMoedaNaoNegativa(valor: number): number {
  const numero = Number(valor);
  if (!Number.isFinite(numero) || numero < 0) {
    return 0;
  }
  return Number(numero.toFixed(2));
}

@Injectable({
  providedIn: 'root',
})
export class OnboardingService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiUrl = `${environment.apiUrl}/api/onboarding`;

  concluirOnboarding(payload: ConcluirOnboardingRequest): Observable<ConcluirOnboardingResponse> {
    const payloadNormalizado = this.normalizarPayload(payload);

    const request$ = environment.useMocks
      ? this.executarMockConcluirOnboarding(payloadNormalizado)
      : this.http.put<ConcluirOnboardingResponse>(this.apiUrl, payloadNormalizado);

    return request$.pipe(
      tap(() => this.sincronizarUsuarioAtual(payloadNormalizado.dadosPrincipais))
    );
  }

  private sincronizarUsuarioAtual(dadosPrincipais: DadosPrincipaisOnboarding): void {
    const atual = this.authService.usuarioAtual();
    if (!atual) {
      return;
    }

    this.authService.atualizarUsuarioAtual({
      ...atual,
      estadoCivil: dadosPrincipais.estadoCivil,
      celular: dadosPrincipais.celular,
      uf: dadosPrincipais.uf,
      cidade: dadosPrincipais.cidade,
      onboardingConcluido: true,
    });
  }

  private normalizarPayload(payload: ConcluirOnboardingRequest): ConcluirOnboardingRequest {
    return {
      dadosPrincipais: {
        estadoCivil: payload.dadosPrincipais.estadoCivil,
        celular: payload.dadosPrincipais.celular.trim(),
        uf: payload.dadosPrincipais.uf,
        cidade: payload.dadosPrincipais.cidade.trim(),
      },
      perfilFinanceiro: {
        tipoRenda: payload.perfilFinanceiro.tipoRenda,
        rendaMensal: arredondarMoedaNaoNegativa(payload.perfilFinanceiro.rendaMensal),
        gastosFixosMensais: arredondarMoedaNaoNegativa(payload.perfilFinanceiro.gastosFixosMensais),
      },
      dependentes: payload.dependentes.map((dependente) => {
        const isPessoa = dependente.tipoDependente === 'PESSOA';
        return {
          nomeDependente: dependente.nomeDependente.trim(),
          tipoDependente: dependente.tipoDependente,
          grauParentesco: isPessoa ? (dependente.grauParentesco ?? null) : null,
          tipoAnimal: !isPessoa ? (dependente.tipoAnimal ?? null) : null,
          genero: isPessoa ? (dependente.genero ?? null) : null,
          generoPet: !isPessoa ? (dependente.generoPet ?? null) : null,
          gastosFixosMensais: arredondarMoedaNaoNegativa(dependente.gastosFixosMensais),
        };
      }),
      objetivos: this.garantirObjetivoFinalUnico(payload.objetivos),
    };
  }

  private garantirObjetivoFinalUnico(
    objetivos: readonly ObjetivoOnboardingRequest[]
  ): readonly ObjetivoOnboardingRequest[] {
    if (objetivos.length === 0) {
      return [];
    }

    const indicePrincipal = objetivos.findIndex((objetivo) => objetivo.objetivoFinal);
    const indiceEfetivo = indicePrincipal >= 0 ? indicePrincipal : 0;

    return objetivos.map((objetivo, indice) => ({
      ...objetivo,
      valorObjetivo: arredondarMoedaNaoNegativa(objetivo.valorObjetivo),
      dataLimite: objetivo.dataLimite.trim(),
      motivo: objetivo.motivo.trim(),
      objetivoFinal: indice === indiceEfetivo,
    }));
  }

  private executarMockConcluirOnboarding(
    payload: ConcluirOnboardingRequest
  ): Observable<ConcluirOnboardingResponse> {
    const usuarioId = this.authService.usuarioAtual()?.idUsuario ?? USUARIO_ANONIMO_STORAGE_KEY;
    const chaveStorage = `${MOCK_ONBOARDING_STORAGE_PREFIX}${usuarioId}`;

    localStorage.setItem(
      chaveStorage,
      JSON.stringify({
        ...payload,
        concluidoEm: new Date().toISOString(),
      })
    );

    return of({
      mensagem: 'Perfil inicial configurado com sucesso.',
      concluido: true,
    });
  }
}
