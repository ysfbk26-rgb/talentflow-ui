import { formatHours, formatRate } from './kpi-format';

describe('kpi-format', () => {
  it('shows N/A for a zero denominator', () => {
    expect(formatRate({ numerator: 0, denominator: 0, value: null })).toBe('N/A');
  });
  it('rounds rates to 2 decimals for display only', () => {
    expect(formatRate({ numerator: 1, denominator: 3, value: 33.3333333333 })).toBe('33.33');
    expect(formatRate(100)).toBe('100.00');
  });
  it('shows hours with 4 decimals', () => {
    expect(formatHours(1.5)).toBe('1.5000');
    expect(formatHours(null)).toBe('N/A');
  });
});
