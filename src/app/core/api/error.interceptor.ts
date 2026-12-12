import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ToastService } from '../../shared/ui/toast/toast.service';
import { AuthService } from '../auth/auth.service';
import { I18nService } from '../i18n/i18n.service';
import { toApiError } from './api-error';
import { SKIP_AUTH, SKIP_ERROR_TOAST } from './http-context';

/**
 * Turns every HttpErrorResponse into an ApiError (parsed from the Spring RFC 7807 ProblemDetail),
 * shows a toast, and ends the session on 401. Callers receive the ApiError.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toasts = inject(ToastService);
  const auth = inject(AuthService);
  const i18n = inject(I18nService);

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
        toasts.error(translateApiTitle(i18n, apiError), translateApiMessage(i18n, apiError));
      }
      return throwError(() => apiError);
    }),
  );
};

const TITLE_KEYS: Readonly<Record<number, string>> = {
  0: 'errors.api.serverUnreachable',
  400: 'errors.api.invalidRequest',
  401: 'errors.api.sessionExpired',
  403: 'errors.api.accessDenied',
  404: 'errors.api.notFound',
  409: 'errors.api.conflict',
  413: 'errors.api.fileTooLarge',
  422: 'errors.api.validationFailed',
  429: 'errors.api.tooManyRequests',
};

function translateApiTitle(i18n: I18nService, error: { status: number; title: string }): string {
  const key = TITLE_KEYS[error.status] ?? (error.status >= 500 ? 'errors.api.serverError' : null);
  if (key && i18n.has(key)) {
    // Only replace our own friendly titles, never a server-provided problem title.
    const friendly = i18n.t(key);
    const englishFriendly = [
      'Server unreachable', 'Invalid request', 'Session expired', 'Access denied', 'Not found',
      'Conflict', 'File too large', 'Validation failed', 'Too many requests', 'Server error', 'Request failed',
    ];
    if (englishFriendly.includes(error.title)) {
      return friendly;
    }
  }
  if (error.title === 'Request failed') {
    return i18n.t('errors.api.requestFailed');
  }
  return error.title;
}

function translateApiMessage(
  i18n: I18nService,
  error: { status: number; message: string },
): string {
  if (error.status === 0) {
    return i18n.t('errors.api.serverUnreachableDetail');
  }
  if (error.message === 'Please try again later.') {
    return i18n.t('errors.api.tryLater');
  }
  return error.message;
}
