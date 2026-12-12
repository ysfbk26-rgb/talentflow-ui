import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';
import type { AppEnvironment } from './app-environment';

/** Active environment, injectable so tests can override it. */
export const APP_ENVIRONMENT = new InjectionToken<AppEnvironment>('APP_ENVIRONMENT', {
  providedIn: 'root',
  factory: () => environment,
});

/** Removes trailing slashes with a linear scan (a `/\/+$/` regex backtracks super-linearly). */
function stripTrailingSlashes(url: string): string {
  let end = url.length;
  while (end > 0 && url.charCodeAt(end - 1) === 47 /* '/' */) {
    end--;
  }
  return url.slice(0, end);
}

/** Base URL of the Spring Boot API (".../api/v1", no trailing slash). */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => stripTrailingSlashes(environment.apiBaseUrl),
});
