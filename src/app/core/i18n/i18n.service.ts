import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import localeFr from '@angular/common/locales/fr';
import localeIt from '@angular/common/locales/it';
import localePt from '@angular/common/locales/pt';
import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';
import { BrowserStorage } from '../storage/browser-storage.service';
import { STORAGE_KEYS } from '../storage/storage-keys';
import en from './locales/en.json';
import es from './locales/es.json';
import fr from './locales/fr.json';
import it from './locales/it.json';
import pt from './locales/pt.json';

export type SupportedLocale = 'en' | 'pt' | 'fr' | 'it' | 'es';

export interface LocaleInfo {
  readonly code: SupportedLocale;
  /** English name. */
  readonly label: string;
  /** Name in the language itself. */
  readonly nativeName: string;
  readonly shortCode: string;
}

export const SUPPORTED_LOCALES: readonly LocaleInfo[] = [
  { code: 'en', label: 'English', nativeName: 'English', shortCode: 'EN' },
  { code: 'pt', label: 'Portuguese', nativeName: 'Português', shortCode: 'PT' },
  { code: 'fr', label: 'French', nativeName: 'Français', shortCode: 'FR' },
  { code: 'it', label: 'Italian', nativeName: 'Italiano', shortCode: 'IT' },
  { code: 'es', label: 'Spanish', nativeName: 'Español', shortCode: 'ES' },
];

export type TranslationParams = Readonly<Record<string, string | number>>;

interface Dictionary {
  readonly [key: string]: string | Dictionary;
}

const DICTIONARIES: Readonly<Record<SupportedLocale, Dictionary>> = { en, pt, fr, it, es };
const DEFAULT_LOCALE: SupportedLocale = 'en';

// Locale data for Angular pipes (date / number / currency) when a locale is passed explicitly.
registerLocaleData(localePt, 'pt');
registerLocaleData(localeFr, 'fr');
registerLocaleData(localeIt, 'it');
registerLocaleData(localeEs, 'es');

export function isSupportedLocale(value: unknown): value is SupportedLocale {
  return typeof value === 'string' && SUPPORTED_LOCALES.some((l) => l.code === value);
}

function lookup(dictionary: Dictionary, key: string): string | undefined {
  let node: string | Dictionary | undefined = dictionary;
  for (const part of key.split('.')) {
    if (node === undefined || typeof node === 'string') {
      return undefined;
    }
    node = node[part];
  }
  return typeof node === 'string' ? node : undefined;
}

function interpolate(template: string, params?: TranslationParams): string {
  if (!params) {
    return template;
  }
  return template.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined || value === null ? match : String(value);
  });
}

/**
 * Runtime i18n built on signals.
 *
 * Dictionaries are bundled statically (no HTTP, SSR-safe, no flash of untranslated keys).
 * t() reads the locale signal, so any template, computed or pipe that calls it re-renders
 * as soon as the language changes, including OnPush + zoneless components.
 */
@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly storage = inject(BrowserStorage);
  private readonly document = inject(DOCUMENT);

  private readonly current = signal<SupportedLocale>(this.detectInitialLocale());

  /** Currently active locale. */
  readonly locale = this.current.asReadonly();
  readonly locales = SUPPORTED_LOCALES;

  constructor() {
    effect(() => {
      this.document.documentElement.lang = this.current();
    });
  }

  setLocale(code: SupportedLocale): void {
    if (!isSupportedLocale(code)) {
      return;
    }
    this.storage.set(STORAGE_KEYS.locale, code);
    this.current.set(code);
  }

  /** Translates a dot-notation key, falling back to English and finally to the key itself. */
  t(key: string, params?: TranslationParams): string {
    const locale = this.current();
    const value =
      lookup(DICTIONARIES[locale], key) ?? lookup(DICTIONARIES[DEFAULT_LOCALE], key) ?? key;
    return interpolate(value, params);
  }

  /** True when the key exists in English (used for dynamic enum keys). */
  has(key: string): boolean {
    return lookup(DICTIONARIES[DEFAULT_LOCALE], key) !== undefined;
  }

  /** Translates `prefix.value` when such a key exists, otherwise returns the raw value. */
  tEnum(prefix: string, value: string | null | undefined): string {
    if (!value) {
      return '-';
    }
    const key = prefix + '.' + value;
    return this.has(key) ? this.t(key) : value;
  }

  private detectInitialLocale(): SupportedLocale {
    const stored = this.storage.get(STORAGE_KEYS.locale);
    if (isSupportedLocale(stored)) {
      return stored;
    }
    // BrowserStorage.get returns null on the server, so SSR always renders English.
    const language = this.document.defaultView?.navigator?.language;
    const prefix = language?.toLowerCase().split(/[-_]/)[0];
    return isSupportedLocale(prefix) ? prefix : DEFAULT_LOCALE;
  }
}
