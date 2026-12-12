import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18nService, TranslationParams } from './i18n.service';

/**
 * {{ 'nav.dashboard' | t }} or {{ 'dashboard.greeting' | t: { name: firstName } }}
 *
 * transform() reads the locale signal through I18nService.t(), which registers a reactive
 * dependency on the view, so OnPush / zoneless templates update immediately on language change.
 */
@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(I18nService);

  transform(key: string | null | undefined, params?: TranslationParams): string {
    return key ? this.i18n.t(key, params) : '';
  }
}
