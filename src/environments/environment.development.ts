import type { AppEnvironment } from '../app/core/config/app-environment';

/** Development build (ng serve / ng build -c development). */
export const environment: AppEnvironment = {
  production: false,
  apiBaseUrl: 'http://localhost:8080/api/v1',
  showDemoAccounts: true,
};
