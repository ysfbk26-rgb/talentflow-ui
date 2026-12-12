import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { PageResponse, Uuid } from '../../../core/api/api.models';
import { toHttpParams } from '../../../core/api/http-params';
import { API_BASE_URL } from '../../../core/config/api.config';
import type {
  CourseDto,
  CourseImpactDto,
  CourseQuery,
  LearningPathDto,
  ProviderCode,
} from '../models/catalogue.models';

/** CatalogueAdminService.CreateCourseRequest / UpdateCourseRequest (code + provider ignored on update). */
export interface CourseWriteRequest {
  courseCode: string;
  title: string;
  description: string | null;
  category: string;
  provider: ProviderCode;
  durationHours: number | null;
  paid: boolean;
  costEur: number;
  externalUrl: string;
}

/** catalogue.web.CatalogueController */
@Injectable({ providedIn: 'root' })
export class CatalogueApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  courses(query: CourseQuery = {}): Observable<PageResponse<CourseDto>> {
    return this.http.get<PageResponse<CourseDto>>(this.baseUrl + '/catalogue/courses', {
      params: toHttpParams(query),
    });
  }

  course(id: Uuid): Observable<CourseDto> {
    return this.http.get<CourseDto>(this.baseUrl + '/catalogue/courses/' + encodeURIComponent(id));
  }

  learningPaths(): Observable<LearningPathDto[]> {
    return this.http.get<LearningPathDto[]>(this.baseUrl + '/catalogue/learning-paths');
  }

  createCourse(body: CourseWriteRequest): Observable<CourseDto> {
    return this.http.post<CourseDto>(this.baseUrl + '/catalogue/courses', body);
  }

  updateCourse(id: Uuid, body: CourseWriteRequest): Observable<CourseDto> {
    return this.http.put<CourseDto>(
      this.baseUrl + '/catalogue/courses/' + encodeURIComponent(id),
      body,
    );
  }

  /** Counts shown in the "Retire course" confirmation (Training only). */
  impact(id: Uuid): Observable<CourseImpactDto> {
    return this.http.get<CourseImpactDto>(
      this.baseUrl + '/catalogue/courses/' + encodeURIComponent(id) + '/impact',
    );
  }

  setActive(id: Uuid, active: boolean): Observable<CourseDto> {
    return this.http.post<CourseDto>(
      this.baseUrl +
        '/catalogue/courses/' +
        encodeURIComponent(id) +
        (active ? '/activate' : '/deactivate'),
      {},
    );
  }

  /** Voluntary self-enrolment in an active, free course (no approval, no compliance impact). */
  enrol(id: Uuid): Observable<unknown> {
    return this.http.post(
      this.baseUrl + '/catalogue/courses/' + encodeURIComponent(id) + '/enrol',
      {},
    );
  }
}
