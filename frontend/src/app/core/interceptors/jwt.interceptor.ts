import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

const AUTH_PUBLIC_ROUTE_SEGMENT = '/api/auth/';

function isApiUrl(url: string, apiUrl: string): boolean {
  const normalizedBase = apiUrl.replace(/\/+$/, '');
  return url === normalizedBase || url.startsWith(`${normalizedBase}/`);
}

function isPublicAuthRoute(url: string): boolean {
  return url.includes(AUTH_PUBLIC_ROUTE_SEGMENT);
}

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.getToken();

  const isApiRequest = isApiUrl(req.url, environment.apiUrl);
  const isPublicAuth = isPublicAuthRoute(req.url);
  const authReq =
    token && isApiRequest && !isPublicAuth
      ? req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`,
          },
        })
      : req;

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        isApiRequest &&
        !isPublicAuth
      ) {
        authService.clearSession();
        void router.navigate(['/login']);
      }
      return throwError(() => error);
    })
  );
};
