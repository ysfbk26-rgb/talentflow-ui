import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { PageResponse, Uuid } from '../../../core/api/api.models';
import { toHttpParams } from '../../../core/api/http-params';
import { API_BASE_URL } from '../../../core/config/api.config';
import type {
  BusinessParameterDto,
  BusinessUnitKpiReportDto,
  EmployeeComplianceSummaryDto,
  KpiOverviewDto,
  LearningPathProgressDto,
  ObligationDto,
  ObligationQuery,
  PiforRuleDto,
  RecomputeResult,
} from '../models/compliance.models';

/** compliance.web.ComplianceController, compliance.web.KpiController and config.web.BusinessParameterController. */
@Injectable({ providedIn: 'root' })
export class ComplianceApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  obligations(query: ObligationQuery = {}): Observable<PageResponse<ObligationDto>> {
    return this.http.get<PageResponse<ObligationDto>>(this.baseUrl + '/compliance/obligations', {
      params: toHttpParams(query),
    });
  }

  employeeSummary(employeeId: Uuid): Observable<EmployeeComplianceSummaryDto> {
    return this.http.get<EmployeeComplianceSummaryDto>(
      this.baseUrl + '/compliance/employees/' + encodeURIComponent(employeeId) + '/summary',
    );
  }

  learningPathProgress(employeeId?: Uuid): Observable<LearningPathProgressDto[]> {
    return this.http.get<LearningPathProgressDto[]>(
      this.baseUrl + '/compliance/learning-paths/progress',
      { params: toHttpParams({ employeeId }) },
    );
  }

  piforRules(): Observable<PiforRuleDto[]> {
    return this.http.get<PiforRuleDto[]>(this.baseUrl + '/compliance/pifor-rules');
  }

  recompute(): Observable<RecomputeResult> {
    return this.http.post<RecomputeResult>(this.baseUrl + '/compliance/recompute', null);
  }

  kpiOverview(businessUnitId?: Uuid): Observable<KpiOverviewDto> {
    return this.http.get<KpiOverviewDto>(this.baseUrl + '/kpis/overview', {
      params: toHttpParams({ businessUnitId }),
    });
  }

  kpiByBusinessUnit(): Observable<BusinessUnitKpiReportDto> {
    return this.http.get<BusinessUnitKpiReportDto>(this.baseUrl + '/kpis/by-business-unit');
  }

  parameters(): Observable<BusinessParameterDto[]> {
    return this.http.get<BusinessParameterDto[]>(this.baseUrl + '/parameters');
  }

  updateParameter(key: string, value: string): Observable<BusinessParameterDto> {
    return this.http.put<BusinessParameterDto>(
      this.baseUrl + '/parameters/' + encodeURIComponent(key),
      { value },
    );
  }

  resetParameter(key: string): Observable<BusinessParameterDto> {
    return this.http.post<BusinessParameterDto>(
      this.baseUrl + '/parameters/' + encodeURIComponent(key) + '/reset',
      null,
    );
  }
}
