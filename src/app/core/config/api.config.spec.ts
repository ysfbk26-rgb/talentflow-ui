import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from './api.config';

describe('API_BASE_URL', () => {
  it('is provided without a trailing slash', () => {
    const base = TestBed.inject(API_BASE_URL);
    expect(base.length).toBeGreaterThan(0);
    expect(base.endsWith('/')).toBe(false);
    expect(base).toContain('/api/v1');
  });
});