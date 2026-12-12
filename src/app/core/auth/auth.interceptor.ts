import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { SKIP_AUTH } from '../api/http-context';
import { API_BASE_URL } from '../config/api.config';
import { AuthService } from './auth.service';

/** Adds "Authorization: Bearer <token>" to requests sent to talentflow-api. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.context.get(SKIP_AUTH) || !req.url.startsWith(inject(API_BASE_URL))) {
    return next(req);
  }
  const token = inject(AuthService).accessToken();
  return next(token ? req.clone({ setHeaders: { Authorization: 'Bearer ' + token } }) : req);
};
