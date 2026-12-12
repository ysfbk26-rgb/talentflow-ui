import type { AppEnvironment } from '../app/core/config/app-environment';

/** Production build (ng build). Change apiBaseUrl here when the API is deployed behind a gateway. */
export const environment: AppEnvironment = {
  production: true,
  apiBaseUrl: 'http://localhost:8080/api/v1',
  showDemoAccounts: false,
};
