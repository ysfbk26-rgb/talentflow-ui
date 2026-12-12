import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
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
  const unreadCount = vi.fn(() => of({ unreadCount: 2 }));
  const list = vi.fn(() => of(EMPTY_PAGE));
  const markRead = vi.fn(() => of(void 0));

  beforeEach(() => {
    unreadCount.mockClear();
    list.mockClear();
    markRead.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: NotificationsApiService,
          useValue: {
            unreadCount,
            list,
            markRead,
            markAllRead: () => of({ unreadCount: 0 }),
          },
        },
      ],
    });
  });

  it('loads unread count and lists notifications when opened', async () => {
    const fixture = TestBed.createComponent(AppNotificationBellComponent);
    await settle(fixture);
    expect(unreadCount).toHaveBeenCalled();

    (fixture.componentInstance as unknown as { toggle(): void }).toggle();
    await settle(fixture);

    expect(list).toHaveBeenCalled();
    expect((fixture.componentInstance as unknown as { unread(): number }).unread()).toBe(2);
    expect((fixture.componentInstance as unknown as { items(): unknown[] }).items()).toEqual([]);
  });

  it('navigates when following a training request notification', () => {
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