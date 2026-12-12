import type { RateDto } from '../models/compliance.models';

/** Section 3.4: calculate at full precision, display rates to 2 decimals; zero denominator is N/A. */
export function formatRate(rate: RateDto | number | null | undefined): string {
  const value = typeof rate === 'object' && rate !== null ? rate.value : rate;
  return value === null || value === undefined ? 'N/A' : value.toFixed(2);
}

/** Hours are displayed to 4 decimals (section 3.4). */
export function formatHours(value: number | null | undefined): string {
  return value === null || value === undefined ? 'N/A' : value.toFixed(4);
}
