import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of, tap } from 'rxjs';
import { Uf } from '../../../core/models';
import { CIDADES_POR_UF_FALLBACK } from '../data/cidades-por-uf.data';

interface MunicipioIbgeResponse {
  readonly nome: string;
}

const IBGE_MUNICIPIOS_BASE_URL = 'https://servicodados.ibge.gov.br/api/v1/localidades/estados';

@Injectable({
  providedIn: 'root',
})
export class LocalidadesService {
  private readonly http = inject(HttpClient);
  private readonly cachePorUf = new Map<Uf, readonly string[]>();

  listarCidadesPorUf(uf: Uf): Observable<readonly string[]> {
    const emCache = this.cachePorUf.get(uf);
    if (emCache) {
      return of(emCache);
    }

    const url = `${IBGE_MUNICIPIOS_BASE_URL}/${uf}/municipios?orderBy=nome`;
    return this.http.get<readonly MunicipioIbgeResponse[]>(url).pipe(
      map((municipios) => this.extrairNomesCidades(municipios, uf)),
      tap((cidades) => {
        if (cidades.length > 0) {
          this.cachePorUf.set(uf, cidades);
        }
      }),
      catchError(() => of(CIDADES_POR_UF_FALLBACK[uf]))
    );
  }

  limparCache(): void {
    this.cachePorUf.clear();
  }

  private extrairNomesCidades(
    municipios: readonly MunicipioIbgeResponse[] | null | undefined,
    uf: Uf
  ): readonly string[] {
    if (!Array.isArray(municipios) || municipios.length === 0) {
      return CIDADES_POR_UF_FALLBACK[uf];
    }

    const nomesUnicos = Array.from(
      new Set(
        municipios
          .map((item) => item?.nome?.trim() ?? '')
          .filter((nome) => nome.length > 0)
      )
    );

    if (nomesUnicos.length === 0) {
      return CIDADES_POR_UF_FALLBACK[uf];
    }

    return nomesUnicos.sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }
}
