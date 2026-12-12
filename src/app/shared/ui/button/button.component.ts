import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

/**
 * Attribute component so the native <button>/<a> semantics are kept:
 *   <button appButton variant="secondary" size="sm" [loading]="saving()">Save</button>
 *   <a appButton variant="ghost" routerLink="/catalogue">Catalogue</a>
 * Styles: .btn* classes in src/styles/_primitives.scss.
 */
@Component({
  selector: 'button[appButton], a[appButton]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'hostClass()',
    '[attr.disabled]': 'isButton && isDisabled() ? "" : null',
    '[attr.aria-disabled]': 'isDisabled() ? "true" : null',
    '[attr.aria-busy]': 'loading() ? "true" : null',
  },
  template:
    '@if (loading()) {<span class="btn__spinner" aria-hidden="true"></span>}<span class="btn__label"><ng-content /></span>',
})
export class AppButtonComponent {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('md');
  readonly loading = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly fullWidth = input(false, { transform: booleanAttribute });
  /** Square button for a lone icon - always pair it with aria-label. */
  readonly iconOnly = input(false, { transform: booleanAttribute });

  protected readonly isButton =
    (inject(ElementRef).nativeElement as HTMLElement).tagName === 'BUTTON';
  protected readonly isDisabled = computed(() => this.disabled() || this.loading());
  protected readonly hostClass = computed(() =>
    [
      'btn',
      'btn--' + this.variant(),
      'btn--' + this.size(),
      this.fullWidth() ? 'btn--full' : '',
      this.iconOnly() ? 'btn--icon' : '',
      this.loading() ? 'btn--loading' : '',
    ]
      .filter(Boolean)
      .join(' '),
  );
}
