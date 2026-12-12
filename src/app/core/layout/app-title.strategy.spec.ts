import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot } from '@angular/router';
import { AppTitleStrategy } from './app-title.strategy';

function snapshotWithTitle(title: string): RouterStateSnapshot {
  const root: { title: string; firstChild: null } = { title, firstChild: null };
  return { root } as RouterStateSnapshot;
}

describe('AppTitleStrategy', () => {
  it('sets a translated browser title for known routes', () => {
    const strategy = TestBed.inject(AppTitleStrategy);
    const title = TestBed.inject(Title);
    const spy = vi.spyOn(title, 'setTitle');

    strategy.updateTitle(snapshotWithTitle('Dashboard'));
    expect(spy).toHaveBeenCalled();
    const last = spy.mock.calls.at(-1)?.[0] ?? '';
    expect(last).toContain('TalentFlow');
    expect(last.length).toBeGreaterThan('TalentFlow'.length);

    strategy.updateTitle(snapshotWithTitle(''));
    const fallback = spy.mock.calls.at(-1)?.[0];
    expect(fallback).toContain('TalentFlow');
  });
});