import { HttpContextToken } from '@angular/common/http';

/** Set on a request to stop errorInterceptor from showing a toast (the caller handles the error). */
export const SKIP_ERROR_TOAST = new HttpContextToken<boolean>(() => false);

/** Set on a request that must not carry the bearer token or trigger logout on 401 (e.g. login). */
export const SKIP_AUTH = new HttpContextToken<boolean>(() => false);
