import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, of, tap, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Uf, Usuario } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { LocalidadesService } from '../../onboarding/services/localidades.service';
import { AtualizarPerfilRequest } from '../models/perfil.model';

@Injectable({
  providedIn: 'root',
})
export class PerfilService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly localidadesService = inject(LocalidadesService);
  private readonly apiUrl = `${environment.apiUrl}/api/usuarios/me`;

  readonly usuarioAtual = this.authService.usuarioAtual;

  atualizarPerfil(payload: AtualizarPerfilRequest): Observable<Usuario> {
    const payloadNormalizado = this.normalizarPayload(payload);

    if (environment.useMocks) {
      return this.executarMockAtualizarPerfil(payloadNormalizado);
    }

    return this.http
      .put<Usuario>(this.apiUrl, payloadNormalizado)
      .pipe(tap((usuarioAtualizado) => this.authService.atualizarUsuarioAtual(usuarioAtualizado)));
  }

  listarCidadesPorUf(uf: Uf): Observable<readonly string[]> {
    return this.localidadesService.listarCidadesPorUf(uf);
  }

  private normalizarPayload(payload: AtualizarPerfilRequest): AtualizarPerfilRequest {
    const ufNormalizada = payload.uf ?? null;
    const cidadeNormalizada = ufNormalizada ? payload.cidade?.trim() || null : null;

    return {
      nomeUsuario: payload.nomeUsuario.trim(),
      sobrenomeUsuario: payload.sobrenomeUsuario.trim(),
      dataNascimento: payload.dataNascimento.trim(),
      genero: payload.genero,
      estadoCivil: payload.estadoCivil ?? null,
      celular: payload.celular?.trim() || null,
      uf: ufNormalizada,
      cidade: cidadeNormalizada,
    };
  }

  private executarMockAtualizarPerfil(payload: AtualizarPerfilRequest): Observable<Usuario> {
    const atual = this.authService.usuarioAtual();
    if (!atual) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            statusText: 'Unauthorized',
            error: {
              mensagem: 'Sessão expirada. Faça login novamente para atualizar seu perfil.',
            },
          })
      );
    }

    const usuarioAtualizado: Usuario = {
      ...atual,
      nomeUsuario: payload.nomeUsuario,
      sobrenomeUsuario: payload.sobrenomeUsuario,
      dataNascimento: payload.dataNascimento,
      genero: payload.genero,
      estadoCivil: payload.estadoCivil,
      celular: payload.celular,
      uf: payload.uf,
      cidade: payload.cidade,
    };

    this.authService.atualizarUsuarioAtual(usuarioAtualizado);
    return of(usuarioAtualizado);
  }
}
