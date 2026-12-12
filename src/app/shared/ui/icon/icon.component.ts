import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ICONS, IconName } from './icons';

/** <app-icon name="users" [size]="18" /> - decorative SVG icon that inherits currentColor. */
@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', style: 'display:inline-flex;flex-shrink:0' },
  template:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" focusable="false" [attr.width]="size()" [attr.height]="size()" [attr.stroke-width]="strokeWidth()">@for (d of paths(); track $index) {<svg:path [attr.d]="d" />}</svg>',
})
export class AppIconComponent {
  readonly name = input.required<IconName>();
  readonly size = input<number>(18);
  readonly strokeWidth = input<number>(1.8);
  protected readonly paths = computed<readonly string[]>(() => ICONS[this.name()]);
}
