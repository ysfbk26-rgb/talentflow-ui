import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { AiAnswerDto } from '../models/ai.models';
import { AiApiService } from './ai-api.service';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

const ANSWER: AiAnswerDto = {
  interactionId: 'i1',
  question: 'Hello?',
  answer: 'Hi.',
  refused: false,
  refusalReason: null,
  intent: 'GENERAL',
  scope: 'SELF',
  referenceDate: '2026-12-01',
  missingDataNoted: false,
  citations: [],
  askedAt: '2026-12-01T00:00:00Z',
  grounding: null,
};

describe('AiApiService', () => {
  let service: AiApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AiApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('asks a question', () => {
    service.ask('Hello?').subscribe((a) => expect(a.answer).toBe('Hi.'));
    const req = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/ai/ask'));
    expect(req.request.body).toEqual({ question: 'Hello?' });
    req.flush(ANSWER);
  });

  it('loads history', () => {
    service.history(0, 20).subscribe();
    const req = http.expectOne((r) => r.url.endsWith('/ai/history'));
    expect(req.request.params.get('page')).toBe('0');
    expect(req.request.params.get('size')).toBe('20');
    req.flush(PAGE);
  });
});