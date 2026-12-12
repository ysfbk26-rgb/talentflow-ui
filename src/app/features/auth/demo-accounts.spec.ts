import { DEMO_ACCOUNTS } from './demo-accounts';

describe('DEMO_ACCOUNTS', () => {
  it('lists dev personas with emails and roles', () => {
    expect(DEMO_ACCOUNTS.length).toBeGreaterThan(0);
    for (const account of DEMO_ACCOUNTS) {
      expect(account.name.length).toBeGreaterThan(0);
      expect(account.email).toContain('@example.invalid');
      expect(account.roles.length).toBeGreaterThan(0);
    }
    const training = DEMO_ACCOUNTS.find((a) => a.roles.includes('TRAINING'));
    expect(training?.email).toContain('pedro.almeida');
  });
});