import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot } from '@angular/router';
import { vi } from 'vitest';
import { AppTitleStrategy } from './app-title.strategy';

describe('AppTitleStrategy', () => {
  it('sets a translated browser title for known routes', () => {
    const strategy = TestBed.inject(AppTitleStrategy);
    const title = TestBed.inject(Title);
    const spy = vi.spyOn(title, 'setTitle');
    vi.spyOn(strategy, 'buildTitle').mockReturnValue('Dashboard');

    strategy.updateTitle({} as RouterStateSnapshot);
    const translated = spy.mock.calls.at(-1)?.[0] ?? '';
    expect(translated).toContain('TalentFlow');
    expect(translated).not.toBe('Dashboard');

    vi.spyOn(strategy, 'buildTitle').mockReturnValue(undefined);
    strategy.updateTitle({} as RouterStateSnapshot);
    expect(spy.mock.calls.at(-1)?.[0]).toContain('TalentFlow · KLX Learning Hub');
  });
});