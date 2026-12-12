import { OBLIGATION_SOURCE_LABELS } from './compliance.models';

describe('compliance.models', () => {
  it('labels PIFOR obligation sources', () => {
    expect(OBLIGATION_SOURCE_LABELS.PIFOR).toBe('PIFOR');
    expect(OBLIGATION_SOURCE_LABELS.CERTIFICATION).toBe('Certification');
  });
});