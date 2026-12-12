import { Injectable, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { I18nService } from '../i18n/i18n.service';

/** Route titles (English, as declared in the route tables) -> translation keys. */
const ROUTE_TITLE_KEYS: Readonly<Record<string, string>> = {
  'Sign in': 'titles.signIn',
  'Access denied': 'titles.accessDenied',
  'Page not found': 'titles.pageNotFound',
  'Import batch': 'titles.importBatch',
  Dashboard: 'nav.dashboard',
  'AI assistant': 'nav.aiAssistant',
  Employees: 'nav.employees',
  Catalogue: 'nav.catalogue',
  Compliance: 'nav.compliance',
  Certifications: 'nav.certifications',
  'Training requests': 'nav.requests',
  'Data imports': 'nav.imports',
  'IFCAM sync': 'nav.ifcam',
  'Audit trail': 'nav.audit',
};

/** Browser tab title: "<route title> · TalentFlow", translated into the active language. */
@Injectable({ providedIn: 'root' })
export class AppTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly i18n = inject(I18nService);
  private lastSnapshot: RouterStateSnapshot | null = null;

  constructor() {
    super();
    // Re-apply the title when the user switches language.
    effect(() => {
      this.i18n.locale();
      if (this.lastSnapshot) {
        this.apply(this.lastSnapshot);
      }
    });
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.lastSnapshot = snapshot;
    this.apply(snapshot);
  }

  private apply(snapshot: RouterStateSnapshot): void {
    const routeTitle = this.buildTitle(snapshot);
    const key = routeTitle ? ROUTE_TITLE_KEYS[routeTitle] : undefined;
    const translated = key ? this.i18n.t(key) : routeTitle;
    this.title.setTitle(
      translated ? translated + ' · TalentFlow' : 'TalentFlow · KLX Learning Hub',
    );
  }
}
