import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../../core/config/api.config';
import type { ActResultDto, ForesightDto } from '../models/future.models';

/** ai.web.ForesightController. */
@Injectable({ providedIn: 'root' })
export class ForesightApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  foresight(): Observable<ForesightDto> {
    return this.http.get<ForesightDto>(this.baseUrl + '/ai/foresight');
  }

  nudge(): Observable<ActResultDto> {
    return this.http.post<ActResultDto>(this.baseUrl + '/ai/foresight/nudge', {});
  }
}
