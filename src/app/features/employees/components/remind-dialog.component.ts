import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import type { Uuid } from '../../../core/api/api.models';
import { API_BASE_URL } from '../../../core/config/api.config';
import { AppButtonComponent, AppModalComponent, ToastService } from '../../../shared/ui';

export interface RemindTarget {
  readonly id: Uuid;
  readonly fullName: string;
}

/** AT07: "Send reminder" modal (MANAGER for direct reports, TRAINING for anyone). */
@Component({
  selector: 'app-remind-dialog',
  imports: [AppButtonComponent, AppModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      [open]="target() !== null"
      [title]="'Send reminder to ' + (target()?.fullName ?? '')"
      description="Creates an in-app notification for the employee and records an audit event."
      (closed)="close()"
    >
      <form class="stack" (submit)="$event.preventDefault(); send()">
        <div class="field">
          <label class="field__label" for="remind-message">Message (optional)</label>
          <textarea
            id="remind-message"
            class="input"
            rows="4"
            maxlength="2000"
            placeholder="Leave empty to send the default reminder about overdue and at-risk obligations."
            [value]="message()"
            (input)="message.set($any($event.target).value)"
          ></textarea>
        </div>
      </form>
      <div modal-footer class="cluster">
        <button appButton variant="ghost" type="button" (click)="close()">Cancel</button>
        <button appButton type="button" [loading]="sending()" (click)="send()">
          Send reminder
        </button>
      </div>
    </app-modal>
  `,
})
export class RemindDialogComponent {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly toasts = inject(ToastService);

  readonly target = input<RemindTarget | null>(null);
  readonly closed = output<void>();

  protected readonly message = signal('');
  protected readonly sending = signal(false);

  protected close(): void {
    this.message.set('');
    this.closed.emit();
  }

  protected send(): void {
    const t = this.target();
    if (!t || this.sending()) return;
    this.sending.set(true);
    const text = this.message().trim();
    this.http
      .post<{ message: string }>(
        this.baseUrl + '/employees/' + encodeURIComponent(t.id) + '/remind',
        {
          message: text || null,
        },
      )
      .subscribe({
        next: () => {
          this.sending.set(false);
          this.toasts.success('Reminder sent', t.fullName + ' will see it in their notifications.');
          this.close();
        },
        error: () => this.sending.set(false),
      });
  }
}
