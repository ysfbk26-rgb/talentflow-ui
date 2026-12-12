import { APP_FEATURES, NAV_SECTIONS } from './navigation';

describe('navigation constants', () => {
  it('defines features with paths and role access', () => {
    expect(APP_FEATURES.dashboard.path).toBe('dashboard');
    expect(APP_FEATURES.imports.roles).toEqual(['TRAINING']);
    expect(NAV_SECTIONS.map((s) => s.id)).toContain('governance');
  });
});