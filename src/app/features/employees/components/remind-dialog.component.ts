import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import type { Uuid } from '../../../core/api/api.models';
import { API_BASE_URL } from '../../../core/config/api.config';
import { AppButtonComponent, AppModalComponent, ToastService } from '../../../shared/ui';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

export interface RemindTarget {
  readonly id: Uuid;
  readonly fullName: string;
}

/** AT07: "Send reminder" modal (MANAGER for direct reports, TRAINING for anyone). */
@Component({
  selector: 'app-remind-dialog',
  imports: [AppButtonComponent, AppModalComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      [open]="target() !== null"
      [title]="'remind.title' | t: { name: target()?.fullName ?? '' }"
      [description]="'remind.description' | t"
      (closed)="close()"
    >
      <form class="stack" (submit)="$event.preventDefault(); send()">
        <div class="field">
          <label class="field__label" for="remind-message">{{ 'remind.messageOptional' | t }}</label>
          <textarea
            id="remind-message"
            class="input"
            rows="4"
            maxlength="2000"
            [placeholder]="'remind.placeholder' | t"
            [value]="message()"
            (input)="message.set($any($event.target).value)"
          ></textarea>
        </div>
      </form>
      <div modal-footer class="cluster">
        <button appButton variant="ghost" type="button" (click)="close()">{{ 'common.cancel' | t }}</button>
        <button appButton type="button" [loading]="sending()" (click)="send()">
          {{ 'common.sendReminder' | t }}
        </button>
      </div>
    </app-modal>
  `,
})
export class RemindDialogComponent {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly toasts = inject(ToastService);
  private readonly i18n = inject(I18nService);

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
          this.toasts.success(
            this.i18n.t('remind.sent'),
            this.i18n.t('remind.sentDetail', { name: t.fullName }),
          );
          this.close();
        },
        error: () => this.sending.set(false),
      });
  }
}
