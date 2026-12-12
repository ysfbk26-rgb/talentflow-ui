import { resolveStatus } from './status-pill.config';

describe('resolveStatus', () => {
  it('maps known KLX statuses to semantic tones', () => {
    expect(resolveStatus('AT_RISK')).toEqual({ tone: 'at-risk', label: 'At risk' });
    expect(resolveStatus('non_compliant').tone).toBe('non-compliant');
  });

  it('falls back for unknown values', () => {
    expect(resolveStatus('PENDING_HR')).toEqual({ tone: 'info', label: 'Pending hr' });
    expect(resolveStatus('SOMETHING_ELSE').tone).toBe('neutral');
    expect(resolveStatus(null).label).toBe('-');
  });
});
