import type { AppRole } from '../../core/auth/auth.models';

export interface DemoAccount {
  readonly name: string;
  readonly email: string;
  readonly roles: readonly AppRole[];
}

/** Mirrors talentflow-api DevDemoUserSeeder (dev profile only). */
export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  { name: 'Adriana Esteves', email: 'adriana.esteves.00279@example.invalid', roles: ['EMPLOYEE'] },
  { name: 'Adriana Ramos', email: 'adriana.ramos.01875@example.invalid', roles: ['MANAGER'] },
  { name: 'Diana Ferreira', email: 'diana.ferreira.02301@example.invalid', roles: ['EMPLOYEE'] },
  {
    name: 'Pedro Almeida',
    email: 'pedro.almeida.luar.00030@example.invalid',
    roles: ['TRAINING', 'FINANCE'],
  },
];
