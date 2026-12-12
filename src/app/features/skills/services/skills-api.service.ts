import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { Uuid } from '../../../core/api/api.models';
import { SKIP_ERROR_TOAST } from '../../../core/api/http-context';
import { toHttpParams } from '../../../core/api/http-params';
import { API_BASE_URL } from '../../../core/config/api.config';
import type {
  CreateCustomSkillRequest,
  EmployeeSkillsResponse,
  SkillCatalogResponse,
  SkillDirectoryQuery,
  SkillDirectoryResponse,
  SkillDto,
  UpdateMySkillsRequest,
} from '../models/skills.models';

/** The pages render load failures themselves, so reads do not raise error toasts. */
const QUIET = new HttpContext().set(SKIP_ERROR_TOAST, true);

/** skills.web.EmployeeSkillController */
@Injectable({ providedIn: 'root' })
export class SkillsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  /** GET /api/v1/skills/catalog - categories by display order with their skills. */
  catalog(q?: string): Observable<SkillCatalogResponse> {
    return this.http.get<SkillCatalogResponse>(this.baseUrl + '/skills/catalog', {
      params: toHttpParams({ q }),
      context: QUIET,
    });
  }

  /** POST /api/v1/skills/custom - returns the existing skill when the name is already in the catalog. */
  createCustom(body: CreateCustomSkillRequest): Observable<SkillDto> {
    return this.http.post<SkillDto>(this.baseUrl + '/skills/custom', body);
  }

  /** GET /api/v1/me/skills */
  mySkills(): Observable<EmployeeSkillsResponse> {
    return this.http.get<EmployeeSkillsResponse>(this.baseUrl + '/me/skills', { context: QUIET });
  }

  /** PUT /api/v1/me/skills - replaces the whole board in one call. */
  saveMySkills(body: UpdateMySkillsRequest): Observable<EmployeeSkillsResponse> {
    return this.http.put<EmployeeSkillsResponse>(this.baseUrl + '/me/skills', body);
  }

  /** POST /api/v1/me/skills/review - stamps skillsReviewedAt. */
  markReviewed(): Observable<EmployeeSkillsResponse> {
    return this.http.post<EmployeeSkillsResponse>(this.baseUrl + '/me/skills/review', {});
  }

  /** GET /api/v1/employees/{id}/skills (role-scoped; out-of-scope employees are 404). */
  employeeSkills(id: Uuid): Observable<EmployeeSkillsResponse> {
    return this.http.get<EmployeeSkillsResponse>(
      this.baseUrl + '/employees/' + encodeURIComponent(id) + '/skills',
      { context: QUIET },
    );
  }

  /** GET /api/v1/skills/directory - MANAGER sees the team, TRAINING sees everyone. */
  directory(query: SkillDirectoryQuery = {}): Observable<SkillDirectoryResponse> {
    return this.http.get<SkillDirectoryResponse>(this.baseUrl + '/skills/directory', {
      params: toHttpParams(query),
      context: QUIET,
    });
  }
}
