import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { PageResponse, Uuid } from '../../../core/api/api.models';
import { toHttpParams } from '../../../core/api/http-params';
import { API_BASE_URL } from '../../../core/config/api.config';
import type {
  BusinessUnitRef,
  EmployeeDetail,
  EmployeeQuery,
  EmployeeSummary,
} from '../models/employee.models';

/** organization.web.EmployeeController (role-scoped on the server). */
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

  businessUnits(): Observable<BusinessUnitRef[]> {
    return this.http.get<BusinessUnitRef[]>(this.baseUrl + '/business-units');
  }
}
