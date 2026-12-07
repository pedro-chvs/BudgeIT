import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import {
  ConcluirOnboardingRequest,
  ConcluirOnboardingResponse,
  ObjetivoOnboardingRequest,
} from '../models/onboarding.model';

const MOCK_ONBOARDING_STORAGE_PREFIX = 'budgeit_mock_onboarding_';
const USUARIO_ANONIMO_STORAGE_KEY = 'anonimo';

@Injectable({
  providedIn: 'root',
})
export class OnboardingService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiUrl = `${environment.apiUrl}/api/onboarding`;

  concluirOnboarding(payload: ConcluirOnboardingRequest): Observable<ConcluirOnboardingResponse> {
    const payloadNormalizado = this.normalizarPayload(payload);

    if (environment.useMocks) {
      return this.executarMockConcluirOnboarding(payloadNormalizado);
    }

    return this.http.put<ConcluirOnboardingResponse>(this.apiUrl, payloadNormalizado);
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
        rendaMensal: payload.perfilFinanceiro.rendaMensal,
        gastosFixosMensais: payload.perfilFinanceiro.gastosFixosMensais,
      },
      dependentes: payload.dependentes.map((dependente) => ({
        ...dependente,
        nomeDependente: dependente.nomeDependente.trim(),
      })),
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
