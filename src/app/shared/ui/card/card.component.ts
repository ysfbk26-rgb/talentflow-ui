import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';

/**
 * <app-card title="Team" subtitle="Direct reports">
 *   <button card-actions appButton variant="ghost" size="sm">...</button>
 *   ...body...
 *   <div card-footer>...</div>
 * </app-card>
 * Use [padded]="false" to put a borderless table flush in the body.
 */
@Component({
  selector: 'app-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './card.component.html',
  styleUrl: './card.component.scss',
})
export class AppCardComponent {
  readonly title = input<string>('');
  readonly subtitle = input<string>('');
  readonly padded = input(true, { transform: booleanAttribute });
}
