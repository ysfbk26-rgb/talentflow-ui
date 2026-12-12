import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { PageResponse, Uuid } from '../../../core/api/api.models';
import { toHttpParams } from '../../../core/api/http-params';
import { API_BASE_URL } from '../../../core/config/api.config';
import type {
  BatchQuery,
  DiagnosticQuery,
  ImportBatchDetail,
  ImportBatchSummary,
  ImportDiagnostic,
  ImportSourceType,
} from '../models/import.models';

/** imports.web.ImportController (TRAINING role only). */
@Injectable({ providedIn: 'root' })
export class ImportsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  sourceTypes(): Observable<ImportSourceType[]> {
    return this.http.get<ImportSourceType[]>(this.baseUrl + '/imports/source-types');
  }

  upload(
    sourceType: ImportSourceType,
    file: File,
    periodLabel?: string,
  ): Observable<ImportBatchSummary> {
    const body = new FormData();
    body.append('file', file, file.name);
    return this.http.post<ImportBatchSummary>(this.baseUrl + '/imports/upload', body, {
      params: toHttpParams({ sourceType, periodLabel }),
    });
  }

  batches(query: BatchQuery = {}): Observable<PageResponse<ImportBatchSummary>> {
    return this.http.get<PageResponse<ImportBatchSummary>>(this.baseUrl + '/imports/batches', {
      params: toHttpParams(query),
    });
  }

  batch(id: Uuid): Observable<ImportBatchDetail> {
    return this.http.get<ImportBatchDetail>(
      this.baseUrl + '/imports/batches/' + encodeURIComponent(id),
    );
  }

  diagnostics(id: Uuid, query: DiagnosticQuery = {}): Observable<PageResponse<ImportDiagnostic>> {
    return this.http.get<PageResponse<ImportDiagnostic>>(
      this.baseUrl + '/imports/batches/' + encodeURIComponent(id) + '/diagnostics',
      { params: toHttpParams(query) },
    );
  }
}
