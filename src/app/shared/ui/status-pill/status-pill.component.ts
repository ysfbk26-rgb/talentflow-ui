import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { resolveStatus } from './status-pill.config';

/** <app-status-pill status="AT_RISK" /> - colours come from --status-* tokens. */
@Component({
  selector: 'app-status-pill',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"pill--" + preset().tone', role: 'status' },
  template: '<span class="dot" aria-hidden="true"></span>{{ label() ?? preset().label }}',
  styleUrl: './status-pill.component.scss',
})
export class AppStatusPillComponent {
  readonly status = input<string | null | undefined>(null);
  /** Optional label override. */
  readonly label = input<string | undefined>(undefined);
  protected readonly preset = computed(() => resolveStatus(this.status()));
}
