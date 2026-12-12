import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { PageResponse, Uuid } from '../../../core/api/api.models';
import { toHttpParams } from '../../../core/api/http-params';
import { API_BASE_URL } from '../../../core/config/api.config';
import type {
  AuditEventDetailDto,
  AuditEventDto,
  AuditFacetsDto,
  AuditQuery,
} from '../models/audit.models';

/** audit.web.AuditController. */
@Injectable({ providedIn: 'root' })
export class AuditApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  events(query: AuditQuery): Observable<PageResponse<AuditEventDto>> {
    return this.http.get<PageResponse<AuditEventDto>>(this.baseUrl + '/audit/events', {
      params: toHttpParams(query),
    });
  }

  event(id: Uuid): Observable<AuditEventDetailDto> {
    return this.http.get<AuditEventDetailDto>(
      this.baseUrl + '/audit/events/' + encodeURIComponent(id),
    );
  }

  facets(): Observable<AuditFacetsDto> {
    return this.http.get<AuditFacetsDto>(this.baseUrl + '/audit/facets');
  }
}
