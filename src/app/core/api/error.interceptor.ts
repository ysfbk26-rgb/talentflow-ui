import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ToastService } from '../../shared/ui/toast/toast.service';
import { AuthService } from '../auth/auth.service';
import { toApiError } from './api-error';
import { SKIP_AUTH, SKIP_ERROR_TOAST } from './http-context';

/**
 * Turns every HttpErrorResponse into an ApiError (parsed from the Spring RFC 7807 ProblemDetail),
 * shows a toast, and ends the session on 401. Callers receive the ApiError.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toasts = inject(ToastService);
  const auth = inject(AuthService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => error);
      }
      const apiError = toApiError(error);
      if (error.status === 401 && !req.context.get(SKIP_AUTH)) {
        auth.handleUnauthorized();
      }
      if (!req.context.get(SKIP_ERROR_TOAST)) {
        toasts.error(apiError.title, apiError.message);
      }
      return throwError(() => apiError);
    }),
  );
};
