import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { I18nService, SupportedLocale } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

/**
 * Compact glassmorphism language picker (EN / PT / FR / IT / ES).
 * Used in the app-shell topbar and on the login page.
 */
@Component({
  selector: 'app-language-switcher',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="trigger"
      [attr.aria-label]="('language.choose' | t) + ': ' + current().nativeName"
      [attr.aria-expanded]="open()"
      aria-haspopup="listbox"
      (click)="open.set(!open())"
      (keydown.arrowdown)="openMenu($event)"
    >
      <svg class="globe" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
      <span class="code">{{ current().shortCode }}</span>
      <svg class="chevron" [class.chevron--open]="open()" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
    @if (open()) {
      <ul class="menu" role="listbox" [attr.aria-label]="'language.label' | t">
        @for (locale of i18n.locales; track locale.code) {
          <li role="presentation">
            <button
              type="button"
              class="option"
              role="option"
              [class.option--active]="locale.code === i18n.locale()"
              [attr.aria-selected]="locale.code === i18n.locale()"
              [attr.lang]="locale.code"
              (click)="select(locale.code)"
            >
              <span class="option__code">{{ locale.shortCode }}</span>
              <span class="option__name">{{ locale.nativeName }}</span>
              @if (locale.code === i18n.locale()) {
                <svg class="check" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              }
            </button>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: inline-flex;
    }
    .trigger {
      display: inline-flex;
      align-items: center;
      gap: 0.375rem;
      height: 2rem;
      padding: 0 0.5rem 0 0.625rem;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-full, 999px);
      background: color-mix(in srgb, var(--bg-elevated) 72%, transparent);
      backdrop-filter: blur(12px) saturate(140%);
      -webkit-backdrop-filter: blur(12px) saturate(140%);
      color: var(--text-secondary);
      font: inherit;
      font-size: var(--text-xs);
      font-weight: var(--font-weight-semibold);
      letter-spacing: 0.04em;
      cursor: pointer;
      transition: var(--transition-colors);
    }
    .trigger:hover,
    .trigger[aria-expanded='true'] {
      background: var(--bg-hover);
      color: var(--text-primary);
    }
    .trigger:focus-visible,
    .option:focus-visible {
      outline: 2px solid var(--border-focus, currentColor);
      outline-offset: 2px;
    }
    .globe {
      width: 1rem;
      height: 1rem;
    }
    .chevron {
      width: 0.875rem;
      height: 0.875rem;
      transition: transform var(--duration-base, 200ms) var(--ease-standard, ease);
    }
    .chevron--open {
      transform: rotate(180deg);
    }
    .menu {
      position: absolute;
      top: calc(100% + var(--space-2));
      right: 0;
      z-index: 60;
      min-width: 11rem;
      margin: 0;
      padding: var(--space-1);
      list-style: none;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      background: color-mix(in srgb, var(--bg-elevated) 82%, transparent);
      backdrop-filter: blur(18px) saturate(160%);
      -webkit-backdrop-filter: blur(18px) saturate(160%);
      box-shadow: var(--shadow-lg);
    }
    .option {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      width: 100%;
      padding: 0.4375rem 0.625rem;
      border: 0;
      border-radius: var(--radius-md);
      background: transparent;
      color: var(--text-secondary);
      font: inherit;
      font-size: var(--text-sm);
      text-align: left;
      cursor: pointer;
      transition: var(--transition-colors);
    }
    .option:hover {
      background: var(--bg-hover);
      color: var(--text-primary);
    }
    .option--active {
      color: var(--text-primary);
      font-weight: var(--font-weight-semibold);
      background: color-mix(in srgb, var(--color-primary, currentColor) 12%, transparent);
    }
    .option__code {
      min-width: 1.5rem;
      font-size: var(--text-2xs);
      font-weight: var(--font-weight-semibold);
      letter-spacing: 0.06em;
      color: var(--text-muted);
    }
    .option__name {
      flex: 1;
    }
    .check {
      width: 0.875rem;
      height: 0.875rem;
    }
  `,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'close(false)',
  },
})
export class LanguageSwitcherComponent {
  protected readonly i18n = inject(I18nService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Reserved for future placement variants (topbar / login share the same look). */
  readonly compact = input(false);

  protected readonly open = signal(false);

  protected current() {
    return this.i18n.locales.find((l) => l.code === this.i18n.locale()) ?? this.i18n.locales[0];
  }

  protected select(code: SupportedLocale): void {
    this.i18n.setLocale(code);
    this.close(true);
  }

  protected openMenu(event: Event): void {
    event.preventDefault();
    this.open.set(true);
    queueMicrotask(() => this.options()[0]?.focus());
  }

  protected close(focusTrigger: boolean): void {
    if (!this.open()) return;
    this.open.set(false);
    if (focusTrigger) {
      this.host.nativeElement.querySelector<HTMLButtonElement>('.trigger')?.focus();
    }
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }

  private options(): HTMLButtonElement[] {
    return Array.from(this.host.nativeElement.querySelectorAll<HTMLButtonElement>('.option'));
  }
}
