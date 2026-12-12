import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { PageResponse, Uuid } from '../../../core/api/api.models';
import { SKIP_ERROR_TOAST } from '../../../core/api/http-context';
import { toHttpParams } from '../../../core/api/http-params';
import { API_BASE_URL } from '../../../core/config/api.config';
import type { AssignmentDto } from '../../compliance/models/assignment.models';
import type { EmployeeComplianceSummaryDto } from '../../compliance/models/compliance.models';
import type { CertificationDto } from '../../certifications/models/certifications.models';
import type { RequestDto } from '../../requests/models/requests.models';
import type {
  ActivityQuery,
  BusinessUnitRef,
  EmployeeActivity,
  EmployeeDetail,
  EmployeeQuery,
  EmployeeSummary,
} from '../models/employee.models';

/** The employee detail page shows each section on its own, so failures are handled in the page, not as toasts. */
const QUIET = new HttpContext().set(SKIP_ERROR_TOAST, true);

/** organization.web.EmployeeController (role-scoped on the server) plus the read calls behind the employee profile. */
@Injectable({ providedIn: 'root' })
export class EmployeesApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  list(query: EmployeeQuery = {}): Observable<PageResponse<EmployeeSummary>> {
    return this.http.get<PageResponse<EmployeeSummary>>(this.baseUrl + '/employees', {
      params: toHttpParams(query),
    });
  }

  get(id: Uuid): Observable<EmployeeDetail> {
    return this.http.get<EmployeeDetail>(this.baseUrl + '/employees/' + encodeURIComponent(id));
  }

  /** GET /api/v1/employees/{id}; the profile page renders 403/404 itself, so no error toast. */
  getById(id: Uuid): Observable<EmployeeDetail> {
    return this.http.get<EmployeeDetail>(this.employeeUrl(id), { context: QUIET });
  }

  /** GET /api/v1/employees/{id}/activities - normalized learning history, newest completion first. */
  getActivities(id: Uuid, query: ActivityQuery = {}): Observable<PageResponse<EmployeeActivity>> {
    return this.http.get<PageResponse<EmployeeActivity>>(this.employeeUrl(id) + '/activities', {
      params: toHttpParams(query),
      context: QUIET,
    });
  }

  /** GET /api/v1/compliance/employees/{id}/summary - KPIs, obligations and learning paths in one call. */
  complianceSummary(id: Uuid): Observable<EmployeeComplianceSummaryDto> {
    return this.http.get<EmployeeComplianceSummaryDto>(
      this.baseUrl + '/compliance/employees/' + encodeURIComponent(id) + '/summary',
      { context: QUIET },
    );
  }

  /** GET /api/v1/assignments?employeeId={id} */
  assignments(id: Uuid, size = 100): Observable<PageResponse<AssignmentDto>> {
    return this.http.get<PageResponse<AssignmentDto>>(this.baseUrl + '/assignments', {
      params: toHttpParams({ employeeId: id, size }),
      context: QUIET,
    });
  }

  /** GET /api/v1/certifications?employeeId={id} */
  certifications(id: Uuid, size = 100): Observable<PageResponse<CertificationDto>> {
    return this.http.get<PageResponse<CertificationDto>>(this.baseUrl + '/certifications', {
      params: toHttpParams({ employeeId: id, size }),
      context: QUIET,
    });
  }

  /** GET /api/v1/requests?employeeId={id} (still limited to the requests the session role may see). */
  requests(id: Uuid, size = 50): Observable<PageResponse<RequestDto>> {
    return this.http.get<PageResponse<RequestDto>>(this.baseUrl + '/requests', {
      params: toHttpParams({ employeeId: id, size }),
      context: QUIET,
    });
  }

  businessUnits(): Observable<BusinessUnitRef[]> {
    return this.http.get<BusinessUnitRef[]>(this.baseUrl + '/business-units');
  }

  private employeeUrl(id: Uuid): string {
    return this.baseUrl + '/employees/' + encodeURIComponent(id);
  }
}
