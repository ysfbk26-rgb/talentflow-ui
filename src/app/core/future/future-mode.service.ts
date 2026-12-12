import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BrowserStorage } from '../storage/browser-storage.service';
import { STORAGE_KEYS } from '../storage/storage-keys';

export type TimeMode = 'present' | 'future';

/** Where the warp overlay is: hidden, covering the screen on the way out, or revealing the new page. */
export type WarpPhase = 'idle' | 'out' | 'in';

/** Route of the future mode layout (outside the classic app shell). */
export const FUTURE_PATH = '/future';

const OUT_MS = 750;
const IN_MS = 750;
const REDUCED_MS = 180;

/** Phrases that send you to the future from the assistant or the ask-anything bar. */
const TO_FUTURE = /\b(take me to|travel to|go to|open|enter)\s+(the\s+)?future\b/i;
/** Phrases that bring you back. */
const TO_PRESENT = /\b(back to|return to|take me (back )?to|go back to)\s+(the\s+)?present\b|\bgo back\b/i;

/**
 * "Travel to the future": switches between the classic app (the present) and the AI-first future mode, plays the
 * warp transition both ways and remembers the choice for the next visit. The classic pages are never changed.
 */
@Injectable({ providedIn: 'root' })
export class FutureModeService {
  private readonly router = inject(Router);
  private readonly storage = inject(BrowserStorage);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly mode = signal<TimeMode>(
    this.storage.get(STORAGE_KEYS.timeMode) === 'future' ? 'future' : 'present',
  );
  readonly phase = signal<WarpPhase>('idle');
  /** Direction of the warp in progress (used by the overlay for its caption and colours). */
  readonly heading = signal<TimeMode>('future');
  readonly isFuture = computed(() => this.mode() === 'future');

  /** True when the last choice was the future mode (used to land there after sign-in). */
  prefersFuture(): boolean {
    return this.mode() === 'future';
  }

  toggle(): void {
    void this.travel(this.router.url.startsWith(FUTURE_PATH) ? 'present' : 'future');
  }

  /** Plays the warp, navigates, and remembers the choice. */
  async travel(to: TimeMode, presentUrl = '/dashboard'): Promise<void> {
    if (this.phase() !== 'idle') {
      return;
    }
    const target = to === 'future' ? FUTURE_PATH : presentUrl;
    this.heading.set(to);
    this.mode.set(to);
    this.storage.set(STORAGE_KEYS.timeMode, to);
    if (!this.isBrowser) {
      await this.router.navigateByUrl(target);
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.phase.set('out');
    await wait(reduced ? REDUCED_MS : OUT_MS);
    await this.router.navigateByUrl(target);
    this.phase.set('in');
    await wait(reduced ? REDUCED_MS : IN_MS);
    this.phase.set('idle');
  }

  /** Handles "take me to the future" / "back to the present". Returns true when the phrase was a travel command. */
  handlePhrase(text: string): boolean {
    if (TO_FUTURE.test(text)) {
      void this.travel('future');
      return true;
    }
    if (TO_PRESENT.test(text) && this.router.url.startsWith(FUTURE_PATH)) {
      void this.travel('present');
      return true;
    }
    return false;
  }

  /** Global shortcut: Alt+Shift+F toggles between the present and the future. */
  isShortcut(event: KeyboardEvent): boolean {
    return event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey && event.code === 'KeyF';
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
