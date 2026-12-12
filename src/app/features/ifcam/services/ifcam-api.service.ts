import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { PageResponse, Uuid } from '../../../core/api/api.models';
import { toHttpParams } from '../../../core/api/http-params';
import { API_BASE_URL } from '../../../core/config/api.config';
import type {
  ApplyMovementsResult,
  ChangeLineDto,
  ChangeQuery,
  MovementDto,
  SyncRunDetailDto,
  SyncRunDto,
} from '../models/ifcam.models';

/** ifcam.web.IfcamController + organization.web.MovementController. */
@Injectable({ providedIn: 'root' })
export class IfcamApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  runSync(): Observable<SyncRunDto> {
    return this.http.post<SyncRunDto>(this.baseUrl + '/ifcam/sync-runs', null);
  }

  listRuns(page = 0, size = 50): Observable<PageResponse<SyncRunDto>> {
    return this.http.get<PageResponse<SyncRunDto>>(this.baseUrl + '/ifcam/sync-runs', {
      params: toHttpParams({ page, size }),
    });
  }

  run(id: Uuid): Observable<SyncRunDetailDto> {
    return this.http.get<SyncRunDetailDto>(
      this.baseUrl + '/ifcam/sync-runs/' + encodeURIComponent(id),
    );
  }

  changes(id: Uuid, query: ChangeQuery): Observable<PageResponse<ChangeLineDto>> {
    return this.http.get<PageResponse<ChangeLineDto>>(
      this.baseUrl + '/ifcam/sync-runs/' + encodeURIComponent(id) + '/changes',
      { params: toHttpParams(query) },
    );
  }

  download(id: Uuid, kind: 'directory' | 'change-report'): Observable<Blob> {
    return this.http.get(
      this.baseUrl + '/ifcam/sync-runs/' + encodeURIComponent(id) + '/' + kind + '.csv',
      { responseType: 'blob' },
    );
  }

  movements(): Observable<MovementDto[]> {
    return this.http.get<MovementDto[]>(this.baseUrl + '/movements');
  }

  applyMovements(): Observable<ApplyMovementsResult> {
    return this.http.post<ApplyMovementsResult>(this.baseUrl + '/movements/apply', null);
  }
}
