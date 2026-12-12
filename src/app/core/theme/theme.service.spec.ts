import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => localStorage.clear());

  it('toggles and persists the theme on <html>', () => {
    const service = TestBed.inject(ThemeService);
    const start = service.theme();
    service.toggle();
    TestBed.tick();
    const next = start === 'dark' ? 'light' : 'dark';
    expect(service.theme()).toBe(next);
    expect(document.documentElement.getAttribute('data-theme')).toBe(next);
    expect(localStorage.getItem('tf.theme')).toBe(next);
  });
});
