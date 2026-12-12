import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../../core/config/api.config';
import type { AiAnswerDto } from '../../ai-assistant/models/ai.models';
import type {
  ActResultDto,
  BriefDto,
  CareerPathDto,
  CareerPathRequest,
  CareerStartDto,
  ConstellationDto,
  ForesightDto,
  SendResultDto,
  TimelineDto,
} from '../models/future.models';

/** ai.web.ForesightController and ai.web.FutureSkillsController. */
@Injectable({ providedIn: 'root' })
export class ForesightApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  foresight(): Observable<ForesightDto> {
    return this.http.get<ForesightDto>(this.baseUrl + '/ai/foresight');
  }

  timeline(): Observable<TimelineDto> {
    return this.http.get<TimelineDto>(this.baseUrl + '/ai/foresight/timeline');
  }

  /** Spoken brief written by Claude from the foresight facts (rule-based sentences as fallback). */
  brief(): Observable<BriefDto> {
    return this.http.get<BriefDto>(this.baseUrl + '/ai/foresight/brief');
  }

  /** "Why?" on a likely-to-miss row: the score explained in plain words, with its grounding. */
  why(employeeId: string): Observable<AiAnswerDto> {
    return this.http.get<AiAnswerDto>(this.baseUrl + '/ai/foresight/why/' + encodeURIComponent(employeeId));
  }

  /** Three-line executive summary (compliance, risks, actions) for Managers, Training and Finance. */
  executiveSummary(): Observable<AiAnswerDto> {
    return this.http.get<AiAnswerDto>(this.baseUrl + '/ai/foresight/executive-summary');
  }

  nudge(): Observable<ActResultDto> {
    return this.http.post<ActResultDto>(this.baseUrl + '/ai/foresight/nudge', {});
  }

  constellation(): Observable<ConstellationDto> {
    return this.http.get<ConstellationDto>(this.baseUrl + '/ai/constellation');
  }

  careerStart(employeeId?: string | null): Observable<CareerStartDto> {
    const params = employeeId ? new HttpParams().set('employeeId', employeeId) : undefined;
    return this.http.get<CareerStartDto>(this.baseUrl + '/ai/career-path/start', { params });
  }

  careerPath(request: CareerPathRequest): Observable<CareerPathDto> {
    return this.http.post<CareerPathDto>(this.baseUrl + '/ai/career-path', request);
  }

  sendCareerPath(request: CareerPathRequest): Observable<SendResultDto> {
    return this.http.post<SendResultDto>(this.baseUrl + '/ai/career-path/send', request);
  }
}
