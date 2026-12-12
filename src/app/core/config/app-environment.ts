/** Shape shared by every src/environments/environment*.ts file. */
export interface AppEnvironment {
  readonly production: boolean;
  /** Base URL of talentflow-api, without trailing slash, e.g. http://localhost:8080/api/v1 */
  readonly apiBaseUrl: string;
  /** Shows the dev demo-account shortcuts on the login screen. */
  readonly showDemoAccounts: boolean;
}
