import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type BadgeTone = 'neutral' | 'primary' | 'info' | 'success' | 'warning' | 'danger';

/** <app-badge tone="success">Paid</app-badge> */
@Component({
  selector: 'app-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"badge--" + tone()' },
  template: '<ng-content />',
  styleUrl: './badge.component.scss',
})
export class AppBadgeComponent {
  readonly tone = input<BadgeTone>('neutral');
}
