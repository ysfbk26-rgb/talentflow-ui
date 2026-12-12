import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { PageResponse } from '../../../core/api/api.models';
import { toHttpParams } from '../../../core/api/http-params';
import { API_BASE_URL } from '../../../core/config/api.config';
import type { AiAnswerDto } from '../models/ai.models';

/** ai.web.AiController. */
@Injectable({ providedIn: 'root' })
export class AiApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  ask(question: string): Observable<AiAnswerDto> {
    return this.http.post<AiAnswerDto>(this.baseUrl + '/ai/ask', { question });
  }

  history(page = 0, size = 20): Observable<PageResponse<AiAnswerDto>> {
    return this.http.get<PageResponse<AiAnswerDto>>(this.baseUrl + '/ai/history', {
      params: toHttpParams({ page, size }),
    });
  }
}
