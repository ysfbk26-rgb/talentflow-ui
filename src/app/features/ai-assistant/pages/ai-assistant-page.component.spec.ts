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

type Wide = Record<string, unknown>;

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 3; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r, 0));
  }
}

describe('AiAssistantPageComponent', () => {
  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            hasRole: (...roles: readonly string[]) =>
              roles.length === 0 || roles.includes('TRAINING'),
            user: () => ({ employee: { id: 'e1', fullName: 'Ada Lovelace' }, email: 'ada@example.invalid' }),
            isAuthenticated: () => true,
            activeRole: () => 'TRAINING',
          },
        },
      ],
    });
  });

  it('loads history and asks questions', async () => {
    const fixture = TestBed.createComponent(AiAssistantPageComponent);
    const http = TestBed.inject(HttpTestingController);
    const cmp = fixture.componentInstance as unknown as Wide;
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/ai/history')).flush({
      ...PAGE,
      content: [ANSWER],
    });
    await settle(fixture);
    expect((cmp['messages'] as AiAnswerDto[]).length).toBe(1);

    cmp['draft'].set('What changed?');
    cmp['ask']();
    http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/ai/ask')).flush(ANSWER);
    await settle(fixture);

    const citation = ANSWER.citations[0] as AiCitation;
    cmp['toggleCitation'](citation);
    expect(cmp['chipLabel'](citation)).toContain('My compliance');
    cmp['toggleCitation'](citation);
    expect(cmp['reasonLabel']('REFUSED')).toBeTruthy();

    cmp['onKey']({ key: 'Enter', shiftKey: false, preventDefault: vi.fn() } as unknown as KeyboardEvent);
    http.verify();
  });

  it('handles ask errors and future phrases', async () => {
    const fixture = TestBed.createComponent(AiAssistantPageComponent);
    const http = TestBed.inject(HttpTestingController);
    const future = TestBed.inject(FutureModeService);
    const travel = vi.spyOn(future, 'handlePhrase').mockReturnValue(false);
    const cmp = fixture.componentInstance as unknown as Wide;
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/ai/history')).flush(PAGE);
    await settle(fixture);

    cmp['draft'].set('Hello');
    cmp['ask']();
    http
      .expectOne((r) => r.url.endsWith('/ai/ask'))
      .flush({ title: 'Fail', detail: 'Down', status: 400 }, { status: 400, statusText: 'Bad Request' });
    await settle(fixture);

    travel.mockReturnValue(true);
    cmp['draft'].set('take me to the future');
    cmp['ask']();
    expect(cmp['draft']()).toBe('');
    http.verify();
  });
});