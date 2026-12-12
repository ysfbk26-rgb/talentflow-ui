import { isPlatformBrowser } from '@angular/common';
import {
  DOCUMENT,
  DestroyRef,
  Injectable,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { BrowserStorage } from '../storage/browser-storage.service';
import { STORAGE_KEYS } from '../storage/storage-keys';

export type ThemeMode = 'light' | 'dark';

const DARK_QUERY = '(prefers-color-scheme: dark)';

/**
 * Light/dark mode as a signal.
 *
 * - Defaults to the OS preference and follows it live until the user picks a theme.
 * - An explicit choice is persisted in localStorage.
 * - Applies data-theme="light|dark" on <html>; every colour comes from CSS variables
 *   in src/styles/_themes.scss, so no component needs to know about the theme.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly storage = inject(BrowserStorage);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly hasExplicitChoice = signal(this.readStoredTheme() !== null);
  private readonly current = signal<ThemeMode>(this.readStoredTheme() ?? this.systemTheme());

  readonly theme = this.current.asReadonly();
  readonly isDark = computed(() => this.current() === 'dark');

  constructor() {
    effect(() => this.apply(this.current()));
    this.followSystemPreference();
  }

  toggle(): void {
    this.setTheme(this.isDark() ? 'light' : 'dark');
  }

  setTheme(theme: ThemeMode): void {
    this.hasExplicitChoice.set(true);
    this.storage.set(STORAGE_KEYS.theme, theme);
    this.current.set(theme);
  }

  /** Forget the explicit choice and follow the operating system again. */
  useSystemTheme(): void {
    this.hasExplicitChoice.set(false);
    this.storage.remove(STORAGE_KEYS.theme);
    this.current.set(this.systemTheme());
  }

  private apply(theme: ThemeMode): void {
    if (!this.isBrowser) {
      return;
    }
    const root = this.document.documentElement;
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
  }

  private readStoredTheme(): ThemeMode | null {
    const stored = this.storage.get(STORAGE_KEYS.theme);
    return stored === 'light' || stored === 'dark' ? stored : null;
  }

  private systemTheme(): ThemeMode {
    if (!this.isBrowser || typeof window.matchMedia !== 'function') {
      return 'light';
    }
    return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
  }

  private followSystemPreference(): void {
    if (!this.isBrowser || typeof window.matchMedia !== 'function') {
      return;
    }
    const query = window.matchMedia(DARK_QUERY);
    const listener = (event: MediaQueryListEvent): void => {
      if (!this.hasExplicitChoice()) {
        this.current.set(event.matches ? 'dark' : 'light');
      }
    };
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', listener);
      this.destroyRef.onDestroy(() => query.removeEventListener('change', listener));
      return;
    }
    // jsdom's matchMedia, and older browsers, only expose the legacy listener pair.
    const legacy = query as MediaQueryList & {
      addListener?: (listener: (event: MediaQueryListEvent) => void) => void;
      removeListener?: (listener: (event: MediaQueryListEvent) => void) => void;
    };
    legacy.addListener?.(listener);
    this.destroyRef.onDestroy(() => legacy.removeListener?.(listener));
  }
}
