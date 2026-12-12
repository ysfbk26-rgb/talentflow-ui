import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { PageResponse, Uuid } from '../../../core/api/api.models';
import { toHttpParams } from '../../../core/api/http-params';
import { API_BASE_URL } from '../../../core/config/api.config';
import type {
  AcceptAllResult,
  AssignmentDto,
  AssignmentQuery,
  BulkAssignRequest,
  BulkAssignResult,
  CreateAssignmentRequest,
} from '../models/assignment.models';
import type { ObligationQuery } from '../models/compliance.models';

/** assignments.web.AssignmentController + compliance CSV export (Step 4). */
@Injectable({ providedIn: 'root' })
export class AssignmentsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  list(query: AssignmentQuery = {}): Observable<PageResponse<AssignmentDto>> {
    return this.http.get<PageResponse<AssignmentDto>>(this.baseUrl + '/assignments', {
      params: toHttpParams(query),
    });
  }

  bulk(body: BulkAssignRequest): Observable<BulkAssignResult> {
    return this.http.post<BulkAssignResult>(this.baseUrl + '/assignments/bulk', body);
  }

  create(body: CreateAssignmentRequest): Observable<AssignmentDto> {
    return this.http.post<AssignmentDto>(this.baseUrl + '/assignments', body);
  }

  accept(id: Uuid): Observable<AssignmentDto> {
    return this.http.post<AssignmentDto>(
      this.baseUrl + '/assignments/' + encodeURIComponent(id) + '/accept',
      {},
    );
  }

  acceptAll(): Observable<AcceptAllResult> {
    return this.http.post<AcceptAllResult>(this.baseUrl + '/assignments/accept-all', {});
  }

  /** GET /api/v1/compliance/obligations/export.csv (role-scoped, same filters as the list). */
  exportObligations(query: ObligationQuery = {}): Observable<Blob> {
    const { page: _page, size: _size, ...filters } = query;
    return this.http.get(this.baseUrl + '/compliance/obligations/export.csv', {
      params: toHttpParams(filters),
      responseType: 'blob',
    });
  }
}
