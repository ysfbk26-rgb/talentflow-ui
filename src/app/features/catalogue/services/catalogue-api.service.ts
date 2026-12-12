import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { PageResponse, Uuid } from '../../../core/api/api.models';
import { toHttpParams } from '../../../core/api/http-params';
import { API_BASE_URL } from '../../../core/config/api.config';
import type { CourseDto, CourseQuery, LearningPathDto } from '../models/catalogue.models';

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
}
