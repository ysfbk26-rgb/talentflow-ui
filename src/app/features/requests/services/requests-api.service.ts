import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { PageResponse, Uuid } from '../../../core/api/api.models';
import { toHttpParams } from '../../../core/api/http-params';
import { API_BASE_URL } from '../../../core/config/api.config';
import type {
  ApprovalRole,
  ApproverDto,
  ApproverRoleDto,
  ApproverUpdateBody,
  DecisionBody,
  RequestDto,
  RequestQuery,
  SubmitRequestBody,
} from '../models/requests.models';

/** requests.web.TrainingRequestController and requests.web.ApproverController. */
@Injectable({ providedIn: 'root' })
export class RequestsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  list(query: RequestQuery = {}): Observable<PageResponse<RequestDto>> {
    return this.http.get<PageResponse<RequestDto>>(this.baseUrl + '/requests', {
      params: toHttpParams(query),
    });
  }

  get(id: Uuid): Observable<RequestDto> {
    return this.http.get<RequestDto>(this.baseUrl + '/requests/' + encodeURIComponent(id));
  }

  submit(body: SubmitRequestBody): Observable<RequestDto> {
    return this.http.post<RequestDto>(this.baseUrl + '/requests', body);
  }

  decide(id: Uuid, body: DecisionBody): Observable<RequestDto> {
    return this.http.post<RequestDto>(
      this.baseUrl + '/requests/' + encodeURIComponent(id) + '/decisions',
      body,
    );
  }

  approvers(): Observable<ApproverRoleDto[]> {
    return this.http.get<ApproverRoleDto[]>(this.baseUrl + '/approvers');
  }

  approverCandidates(role: ApprovalRole): Observable<ApproverDto[]> {
    return this.http.get<ApproverDto[]>(this.baseUrl + '/approvers/candidates', {
      params: toHttpParams({ role }),
    });
  }

  updateApprover(role: ApprovalRole, body: ApproverUpdateBody): Observable<ApproverRoleDto[]> {
    return this.http.put<ApproverRoleDto[]>(
      this.baseUrl + '/approvers/' + encodeURIComponent(role),
      body,
    );
  }
}
