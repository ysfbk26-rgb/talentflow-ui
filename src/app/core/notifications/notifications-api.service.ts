import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { IsoInstant, PageResponse, Uuid } from '../api/api.models';
import { toHttpParams } from '../api/http-params';
import { API_BASE_URL } from '../config/api.config';

/** Mirrors notifications.service.NotificationService.NotificationDto. */
export interface NotificationDto {
  readonly id: Uuid;
  readonly notificationType: string;
  readonly recipientRole: string | null;
  readonly title: string;
  readonly body: string | null;
  readonly relatedEntityType: string | null;
  readonly relatedEntityId: string | null;
  readonly createdAt: IsoInstant;
  readonly readAt: IsoInstant | null;
}

export interface UnreadCountDto {
  readonly unreadCount: number;
}

@Injectable({ providedIn: 'root' })
export class NotificationsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  list(
    query: { unreadOnly?: boolean; page?: number; size?: number } = {},
  ): Observable<PageResponse<NotificationDto>> {
    return this.http.get<PageResponse<NotificationDto>>(this.baseUrl + '/notifications', {
      params: toHttpParams(query),
    });
  }

  unreadCount(): Observable<UnreadCountDto> {
    return this.http.get<UnreadCountDto>(this.baseUrl + '/notifications/unread-count');
  }

  markRead(id: Uuid): Observable<void> {
    return this.http.post<void>(
      this.baseUrl + '/notifications/' + encodeURIComponent(id) + '/read',
      null,
    );
  }

  markAllRead(): Observable<UnreadCountDto> {
    return this.http.post<UnreadCountDto>(this.baseUrl + '/notifications/read-all', null);
  }
}
