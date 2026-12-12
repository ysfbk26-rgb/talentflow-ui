import { PROVIDER_LABELS, PROVIDER_TONES } from './catalogue.models';

describe('catalogue.models', () => {
  it('maps provider labels and badge tones', () => {
    expect(PROVIDER_LABELS.IFCAM).toBe('IFCAM');
    expect(PROVIDER_LABELS.LINKEDIN).toContain('LinkedIn');
    expect(PROVIDER_TONES.PLURALSIGHT).toBe('warning');
  });
});