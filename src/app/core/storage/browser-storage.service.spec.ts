import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { BrowserStorage } from './browser-storage.service';

describe('BrowserStorage', () => {
  beforeEach(() => localStorage.clear());

  it('reads and writes strings and JSON', () => {
    const storage = TestBed.inject(BrowserStorage);
    expect(storage.get('missing')).toBeNull();
    storage.set('name', 'Ada');
    expect(storage.get('name')).toBe('Ada');
    storage.setJson('obj', { n: 1 });
    expect(storage.getJson<{ n: number }>('obj')).toEqual({ n: 1 });
    storage.remove('name');
    expect(storage.get('name')).toBeNull();
  });

  it('returns null for invalid JSON', () => {
    const storage = TestBed.inject(BrowserStorage);
    localStorage.setItem('bad', '{');
    expect(storage.getJson('bad')).toBeNull();
  });

  it('swallows storage errors from getItem', () => {
    const storage = TestBed.inject(BrowserStorage);
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(storage.get('x')).toBeNull();
    spy.mockRestore();
  });

  it('ignores setItem and removeItem failures', () => {
    const storage = TestBed.inject(BrowserStorage);
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    expect(() => storage.set('k', 'v')).not.toThrow();
    setSpy.mockRestore();

    const removeSpy = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => storage.remove('k')).not.toThrow();
    removeSpy.mockRestore();
  });
});