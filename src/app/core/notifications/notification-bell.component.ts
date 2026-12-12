import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { AppButtonComponent, AppIconComponent } from '../../shared/ui';
import { I18nService } from '../i18n/i18n.service';
import { TranslatePipe } from '../i18n/translate.pipe';
import { NotificationDto, NotificationsApiService } from './notifications-api.service';

/** Topbar bell: unread badge plus a popover with the latest notifications. */
@Component({
  selector: 'app-notification-bell',
  imports: [DatePipe, AppButtonComponent, AppIconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './notification-bell.component.html',
  styleUrl: './notification-bell.component.scss',
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'open.set(false)',
  },
})
export class AppNotificationBellComponent {
  private readonly api = inject(NotificationsApiService);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);
  protected readonly i18n = inject(I18nService);

  protected readonly open = signal(false);
  private readonly refresh = signal(0);

  protected readonly count = rxResource({
    params: () => ({ r: this.refresh() }),
    stream: () => this.api.unreadCount(),
  });
  protected readonly unread = computed(() =>
    this.count.hasValue() ? this.count.value().unreadCount : 0,
  );

  protected readonly list = rxResource({
    params: () => (this.open() ? { r: this.refresh() } : undefined),
    stream: ({ params }) => (params ? this.api.list({ size: 10 }) : of(null)),
  });
  protected readonly items = computed(() => {
    const page = this.list.hasValue() ? this.list.value() : null;
    return page ? page.content : [];
  });

  protected toggle(): void {
    this.open.update((v) => !v);
    this.refresh.update((v) => v + 1);
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }

  protected markRead(n: NotificationDto): void {
    this.api.markRead(n.id).subscribe(() => this.refresh.update((v) => v + 1));
  }

  protected markAll(): void {
    this.api.markAllRead().subscribe(() => this.refresh.update((v) => v + 1));
  }

  protected follow(n: NotificationDto): void {
    if (!n.readAt) {
      this.markRead(n);
    }
    const target =
      n.relatedEntityType === 'TrainingRequest'
        ? '/requests'
        : n.relatedEntityType === 'Certification'
          ? '/certifications'
          : null;
    if (target) {
      this.open.set(false);
      void this.router.navigateByUrl(target);
    }
  }
}
