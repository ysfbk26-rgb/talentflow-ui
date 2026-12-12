import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { API_BASE_URL } from '../config/api.config';
import { AppNotificationBellComponent } from './notification-bell.component';
import { NotificationsApiService } from './notifications-api.service';

const EMPTY_PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

async function settle(fixture: ReturnType<typeof TestBed.createComponent<AppNotificationBellComponent>>) {
  for (let i = 0; i < 3; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
  }
}

describe('AppNotificationBellComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('loads unread count and lists notifications when opened', async () => {
    const fixture = TestBed.createComponent(AppNotificationBellComponent);
    const http = TestBed.inject(HttpTestingController);

    await settle(fixture);
    http.expectOne((r) => r.url.includes('/notifications/unread-count')).flush({ unreadCount: 2 });

    (fixture.componentInstance as unknown as { toggle(): void }).toggle();
    await settle(fixture);

    http.expectOne((r) => r.url.includes('/notifications')).flush(EMPTY_PAGE);
    await settle(fixture);

    expect((fixture.componentInstance as unknown as { unread(): number }).unread()).toBe(2);
    expect((fixture.componentInstance as unknown as { items(): unknown[] }).items()).toEqual([]);
    http.verify();
  });

  it('navigates when following a training request notification', () => {
    const markRead = vi.fn(() => of(void 0));
    TestBed.overrideProvider(NotificationsApiService, {
      useValue: {
        unreadCount: () => of({ unreadCount: 0 }),
        list: () => of(EMPTY_PAGE),
        markRead,
        markAllRead: () => of({ unreadCount: 0 }),
      },
    });
    const fixture = TestBed.createComponent(AppNotificationBellComponent);
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();

    (
      fixture.componentInstance as unknown as {
        follow(n: { id: string; readAt: string | null; relatedEntityType: string }): void;
      }
    ).follow({ id: 'n1', readAt: null, relatedEntityType: 'TrainingRequest' });

    expect(markRead).toHaveBeenCalledWith('n1');
    expect(router.navigateByUrl).toHaveBeenCalledWith('/requests');
  });
});