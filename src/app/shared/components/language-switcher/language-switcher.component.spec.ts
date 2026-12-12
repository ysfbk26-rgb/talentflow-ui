import { TestBed } from '@angular/core/testing';
import { LanguageSwitcherComponent } from './language-switcher.component';
import { I18nService } from '../../../core/i18n/i18n.service';

describe('LanguageSwitcherComponent', () => {
  beforeEach(() => localStorage.clear());

  it('opens the menu and switches locale', () => {
    const fixture = TestBed.createComponent(LanguageSwitcherComponent);
    fixture.detectChanges();
    const i18n = TestBed.inject(I18nService);
    const start = i18n.locale();

    (
      fixture.componentInstance as unknown as { select(code: string): void }
    ).select(start === 'en' ? 'pt' : 'en');

    expect(i18n.locale()).not.toBe(start);
    expect((fixture.componentInstance as unknown as { open(): boolean }).open()).toBe(false);
  });

  it('closes when clicking outside', () => {
    const fixture = TestBed.createComponent(LanguageSwitcherComponent);
    fixture.detectChanges();
    (fixture.componentInstance as unknown as { open: { set(v: boolean): void } }).open.set(true);
    fixture.detectChanges();
    (fixture.componentInstance as unknown as { onDocumentClick(e: MouseEvent): void }).onDocumentClick(
      { target: document.body } as unknown as MouseEvent,
    );
    expect((fixture.componentInstance as unknown as { open(): boolean }).open()).toBe(false);
  });
});