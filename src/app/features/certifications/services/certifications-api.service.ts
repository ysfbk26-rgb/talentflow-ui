import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { PageResponse, Uuid } from '../../../core/api/api.models';
import { toHttpParams } from '../../../core/api/http-params';
import { API_BASE_URL } from '../../../core/config/api.config';
import type {
  CertificationDto,
  CertificationQuery,
  RejectCertificationBody,
  SubmitCertificationBody,
} from '../models/certifications.models';

/** certifications.web.CertificationController. */
@Injectable({ providedIn: 'root' })
export class CertificationsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  list(query: CertificationQuery = {}): Observable<PageResponse<CertificationDto>> {
    return this.http.get<PageResponse<CertificationDto>>(this.baseUrl + '/certifications', {
      params: toHttpParams(query),
    });
  }

  get(id: Uuid): Observable<CertificationDto> {
    return this.http.get<CertificationDto>(
      this.baseUrl + '/certifications/' + encodeURIComponent(id),
    );
  }

  submit(body: SubmitCertificationBody): Observable<CertificationDto> {
    return this.http.post<CertificationDto>(this.baseUrl + '/certifications', body);
  }

  validate(id: Uuid): Observable<CertificationDto> {
    return this.http.post<CertificationDto>(
      this.baseUrl + '/certifications/' + encodeURIComponent(id) + '/validate',
      null,
    );
  }

  reject(id: Uuid, body: RejectCertificationBody): Observable<CertificationDto> {
    return this.http.post<CertificationDto>(
      this.baseUrl + '/certifications/' + encodeURIComponent(id) + '/reject',
      body,
    );
  }
}
