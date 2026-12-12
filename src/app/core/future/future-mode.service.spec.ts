import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { STORAGE_KEYS } from '../storage/storage-keys';
import { FUTURE_PATH, FutureModeService } from './future-mode.service';

describe('FutureModeService', () => {
  beforeEach(() => localStorage.clear());

  it('restores time mode from storage and toggles destination', () => {
    localStorage.setItem(STORAGE_KEYS.timeMode, 'future');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const service = TestBed.inject(FutureModeService);
    expect(service.mode()).toBe('future');
    expect(service.prefersFuture()).toBe(true);

    const router = TestBed.inject(Router);
    vi.spyOn(router, 'url', 'get').mockReturnValue('/dashboard');
    const travel = vi.spyOn(service, 'travel').mockResolvedValue(undefined);
    service.toggle();
    expect(travel).toHaveBeenCalledWith('future');
  });

  it('recognises travel phrases and shortcuts', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const service = TestBed.inject(FutureModeService);
    vi.spyOn(service, 'travel').mockResolvedValue(undefined);

    expect(service.handlePhrase('take me to the future')).toBe(true);
    expect(service.travel).toHaveBeenCalledWith('future');

    const router = TestBed.inject(Router);
    vi.spyOn(router, 'url', 'get').mockReturnValue(FUTURE_PATH);
    expect(service.handlePhrase('go back to the present')).toBe(true);
    expect(service.travel).toHaveBeenCalledWith('present');
    expect(service.isShortcut({ altKey: true, shiftKey: true, ctrlKey: false, metaKey: false, code: 'KeyF' } as KeyboardEvent)).toBe(true);
  });

  it('plays the warp phases with fake timers', async () => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const service = TestBed.inject(FutureModeService);
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const travelPromise = service.travel('future');
    expect(service.phase()).toBe('out');
    await vi.advanceTimersByTimeAsync(800);
    expect(navigate).toHaveBeenCalledWith(FUTURE_PATH);
    expect(service.phase()).toBe('in');
    await vi.advanceTimersByTimeAsync(800);
    await travelPromise;
    expect(service.phase()).toBe('idle');
    vi.useRealTimers();
  });
});