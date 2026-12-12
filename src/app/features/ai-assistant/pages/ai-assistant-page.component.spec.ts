import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { FutureModeService } from '../../../core/future/future-mode.service';
import type { AiAnswerDto, AiCitation } from '../models/ai.models';
import { AiAssistantPageComponent } from './ai-assistant-page.component';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

const ANSWER: AiAnswerDto = {
  interactionId: 'i1',
  question: 'Status?',
  answer: 'You are compliant.',
  refused: false,
  refusalReason: null,
  intent: 'COMPLIANCE',
  scope: 'SELF',
  referenceDate: '2026-12-01',
  missingDataNoted: false,
  citations: [{ type: 'SUMMARY', id: 's1', label: 'My compliance', value: null }],
  askedAt: '2026-12-01T00:00:00Z',
  grounding: null,
};

const AUTH_STUB = {
  hasRole: (...roles: string[]) => roles.length === 0 || roles.includes('TRAINING'),
  user: () => ({ employee: { id: 'e1', fullName: 'Ada Lovelace' }, email: 'ada@example.invalid' }),
  isAuthenticated: () => true,
  activeRole: () => 'TRAINING',
};

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 4; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
  }
}

function call(cmp: unknown, method: string, ...args: unknown[]): unknown {
  return (cmp as Record<string, (...a: unknown[]) => unknown>)[method](...args);
}

function sigSet(cmp: unknown, name: string, value: unknown): void {
  (cmp as Record<string, { set: (v: unknown) => void }>)[name].set(value);
}

function sigGet<T>(cmp: unknown, name: string): T {
  return (cmp as Record<string, () => T>)[name]();
}

const isHistoryGet = (r: { method: string; url: string }) =>
  r.method === 'GET' && r.url.includes('/ai/history');

describe('AiAssistantPageComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: AUTH_STUB },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('loads history and asks questions', async () => {
    const fixture = TestBed.createComponent(AiAssistantPageComponent);
    const cmp = fixture.componentInstance;
    fixture.detectChanges();
    http.expectOne((r) => isHistoryGet(r)).flush({
      ...PAGE,
      content: [ANSWER],
    });
    await settle(fixture);
    expect(sigGet<AiAnswerDto[]>(cmp, 'messages').length).toBe(1);

    sigSet(cmp, 'draft', 'What changed?');
    call(cmp, 'ask');
    http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/ai/ask')).flush(ANSWER);
    await settle(fixture);

    const citation = ANSWER.citations[0] as AiCitation;
    call(cmp, 'toggleCitation', citation);
    expect(call(cmp, 'chipLabel', citation)).toContain('My compliance');
    call(cmp, 'toggleCitation', citation);
    expect(call(cmp, 'reasonLabel', 'REFUSED')).toBeTruthy();

    call(cmp, 'onKey', { key: 'Enter', shiftKey: false, preventDefault: vi.fn() } as unknown as KeyboardEvent);
    http.verify();
  });

  it('handles ask errors and future phrases', async () => {
    const fixture = TestBed.createComponent(AiAssistantPageComponent);
    const cmp = fixture.componentInstance;
    const future = TestBed.inject(FutureModeService);
    const travel = vi.spyOn(future, 'handlePhrase').mockReturnValue(false);
    fixture.detectChanges();
    http.expectOne((r) => isHistoryGet(r)).flush(PAGE);
    await settle(fixture);

    sigSet(cmp, 'draft', 'Hello');
    call(cmp, 'ask');
    http
      .expectOne((r) => r.url.endsWith('/ai/ask'))
      .flush({ title: 'Fail', detail: 'Down', status: 400 }, { status: 400, statusText: 'Bad Request' });
    await settle(fixture);

    travel.mockReturnValue(true);
    sigSet(cmp, 'draft', 'take me to the future');
    call(cmp, 'ask');
    expect(sigGet<string>(cmp, 'draft')).toBe('');
    http.verify();
  });
});