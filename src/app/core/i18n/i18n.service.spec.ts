import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { I18nService, SUPPORTED_LOCALES, SupportedLocale } from './i18n.service';
import { TranslatePipe } from './translate.pipe';
import en from './locales/en.json';
import es from './locales/es.json';
import fr from './locales/fr.json';
import itLocale from './locales/it.json';
import pt from './locales/pt.json';

type Dict = { [key: string]: string | Dict };

function flatten(node: Dict, prefix = '', out: Record<string, string> = {}): Record<string, string> {
  for (const [key, value] of Object.entries(node)) {
    const path = prefix ? prefix + '.' + key : key;
    if (typeof value === 'string') {
      out[path] = value;
    } else {
      flatten(value, path, out);
    }
  }
  return out;
}

const DICTS: Record<SupportedLocale, Record<string, string>> = {
  en: flatten(en as Dict),
  pt: flatten(pt as Dict),
  fr: flatten(fr as Dict),
  it: flatten(itLocale as Dict),
  es: flatten(es as Dict),
};

@Component({
  selector: 'app-i18n-host',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p id="plain">{{ 'common.close' | t }}</p><p id="params">{{ 'dashboard.greetingNamed' | t: { greeting: greet, name: 'Ada' } }}</p>`,
})
class HostComponent {
  greet = 'Hello';
}

describe('i18n dictionaries', () => {
  it('exposes the five supported locales with native names', () => {
    expect(SUPPORTED_LOCALES.map((l) => l.code)).toEqual(['en', 'pt', 'fr', 'it', 'es']);
    expect(SUPPORTED_LOCALES.map((l) => l.nativeName)).toEqual([
      'English',
      'Português',
      'Français',
      'Italiano',
      'Español',
    ]);
  });

  it('keeps the exact same keys in en, pt, fr, it and es, with no empty strings', () => {
    const english = Object.keys(DICTS.en).sort();
    expect(english.length).toBeGreaterThan(500);
    for (const locale of ['pt', 'fr', 'it', 'es'] as const) {
      expect(Object.keys(DICTS[locale]).sort()).toEqual(english);
    }
    for (const locale of ['en', 'pt', 'fr', 'it', 'es'] as const) {
      for (const [key, value] of Object.entries(DICTS[locale])) {
        expect(value.trim(), locale + ':' + key).not.toBe('');
      }
    }
  });

  it('keeps the same interpolation placeholders in every locale', () => {
    const placeholders = (value: string) => (value.match(/\{\{\s*[\w.]+\s*\}\}/g) ?? []).sort();
    for (const locale of ['pt', 'fr', 'it', 'es'] as const) {
      for (const key of Object.keys(DICTS.en)) {
        expect(placeholders(DICTS[locale][key]), locale + ':' + key).toEqual(
          placeholders(DICTS.en[key]),
        );
      }
    }
  });
});

describe('I18nService', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = '';
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });

  it('restores a stored locale from localStorage', () => {
    localStorage.setItem('talentflow.locale', 'fr');
    const service = TestBed.inject(I18nService);
    expect(service.locale()).toBe('fr');
    expect(service.t('common.close')).toBe(DICTS.fr['common.close']);
  });

  it('ignores an unsupported stored locale', () => {
    localStorage.setItem('talentflow.locale', 'de');
    const service = TestBed.inject(I18nService);
    expect(['en', 'pt', 'fr', 'it', 'es']).toContain(service.locale());
  });

  it('detects the browser language prefix when nothing is stored', () => {
    const service = TestBed.inject(I18nService);
    const prefix = navigator.language.toLowerCase().split(/[-_]/)[0];
    const expected = ['en', 'pt', 'fr', 'it', 'es'].includes(prefix) ? prefix : 'en';
    expect(service.locale()).toBe(expected);
  });

  it('persists setLocale and updates document.documentElement.lang', () => {
    const service = TestBed.inject(I18nService);
    service.setLocale('pt');
    TestBed.tick();
    expect(service.locale()).toBe('pt');
    expect(localStorage.getItem('talentflow.locale')).toBe('pt');
    expect(document.documentElement.lang).toBe('pt');

    service.setLocale('it');
    TestBed.tick();
    expect(localStorage.getItem('talentflow.locale')).toBe('it');
    expect(document.documentElement.lang).toBe('it');
  });

  it('interpolates {{param}} placeholders', () => {
    const service = TestBed.inject(I18nService);
    service.setLocale('en');
    expect(service.t('common.table.showing', { start: 1, end: 20, total: 42 })).toBe(
      'Showing 1-20 of 42',
    );
    service.setLocale('es');
    const translated = service.t('common.table.showing', { start: 1, end: 20, total: 42 });
    expect(translated).toContain('1');
    expect(translated).toContain('42');
    expect(translated).not.toContain('{{');
  });

  it('falls back to the key itself when it is missing everywhere', () => {
    const service = TestBed.inject(I18nService);
    service.setLocale('fr');
    expect(service.t('does.not.exist')).toBe('does.not.exist');
    expect(service.has('common.close')).toBe(true);
    expect(service.has('does.not.exist')).toBe(false);
    expect(service.tEnum('status', 'ACTIVE')).toBe(DICTS.fr['status.ACTIVE']);
    expect(service.tEnum('status', 'NOT_A_STATUS')).toBe('NOT_A_STATUS');
  });
});

describe('TranslatePipe', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('talentflow.locale', 'en');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });

  it('re-renders a zoneless OnPush host as soon as the locale changes', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#plain')?.textContent).toBe(DICTS.en['common.close']);

    const i18n = TestBed.inject(I18nService);
    i18n.setLocale('fr');
    await fixture.whenStable();
    expect(el.querySelector('#plain')?.textContent).toBe(DICTS.fr['common.close']);
    expect(el.querySelector('#params')?.textContent).toBe(
      DICTS.fr['dashboard.greetingNamed']
        .replace('{{greeting}}', 'Hello')
        .replace('{{name}}', 'Ada'),
    );

    i18n.setLocale('pt');
    await fixture.whenStable();
    expect(el.querySelector('#plain')?.textContent).toBe(DICTS.pt['common.close']);
  });
});

// Specs share one browser storage: never leave a stored locale behind for other spec files.
afterEach(() => {
  localStorage.removeItem('talentflow.locale');
  document.documentElement.lang = '';
});
