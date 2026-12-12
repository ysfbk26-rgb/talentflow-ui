import type { AppEnvironment } from '../app/core/config/app-environment';

/**
 * Production build (ng build).
 * Relative URL: in Docker/VPS the UI is served by Nginx, which reverse-proxies /api/ to talentflow-api.
 * Same origin => no CORS and no hardcoded host. Local `ng serve` keeps using environment.development.ts.
 */
export const environment: AppEnvironment = {
  production: true,
  apiBaseUrl: '/api/v1',
  showDemoAccounts: false,
};
