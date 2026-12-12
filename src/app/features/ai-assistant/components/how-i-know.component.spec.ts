import { TestBed } from '@angular/core/testing';
import type { AiAnswerDto } from '../models/ai.models';
import { VoiceChatService } from '../services/voice-chat.service';
import { HowIKnowComponent } from './how-i-know.component';

function stubSpeech(): void {
  vi.stubGlobal('speechSynthesis', {
    getVoices: vi.fn(() => [{ name: 'Test', lang: 'en-GB' }]),
    speak: vi.fn(),
    cancel: vi.fn(),
    addEventListener: vi.fn(),
  });
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
    },
  );
}

const MODEL_ANSWER: AiAnswerDto = {
  interactionId: 'i1',
  question: 'Q',
  answer: 'You have 3 obligations.',
  refused: false,
  refusalReason: null,
  intent: 'X',
  scope: 'SELF',
  referenceDate: '2026-12-01',
  missingDataNoted: false,
  citations: [],
  askedAt: '2026-12-01T00:00:00Z',
  grounding: {
    engine: 'CLAUDE',
    model: 'claude',
    facts: [
      { id: 'F1', type: 'OBLIGATION', recordId: 'o1', label: 'GDPR', value: '3' },
      { id: 'F2', type: 'SUMMARY', recordId: null, label: 'Status', value: null },
    ],
    citedFactIds: ['F1'],
    unverifiedNumbers: ['99'],
    fallbackReason: null,
  },
};

const RULES_ANSWER: AiAnswerDto = {
  ...MODEL_ANSWER,
  grounding: {
    engine: 'RULES',
    model: null,
    facts: [],
    citedFactIds: [],
    unverifiedNumbers: [],
    fallbackReason: 'Claude call failed: timeout',
  },
};

type Wide = Record<string, unknown>;

describe('HowIKnowComponent', () => {
  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    stubSpeech();
    TestBed.configureTestingModule({ imports: [HowIKnowComponent] });
  });

  it('shows model grounding, sorted facts, and read aloud', async () => {
    const fixture = TestBed.createComponent(HowIKnowComponent);
    const cmp = fixture.componentInstance as unknown as Wide;
    fixture.componentRef.setInput('answer', MODEL_ANSWER);
    fixture.detectChanges();
    expect(cmp['isModel']()).toBe(true);
    expect(cmp['sortedFacts']()[0].id).toBe('F1');
    cmp['open'].set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('cited');

    const voice = TestBed.inject(VoiceChatService);
    cmp['toggleRead']();
    await Promise.resolve();
    expect(voice.speaking()).toBe(true);
    cmp['toggleRead']();
    expect(cmp['typeLabel']({ type: 'LEARNING_PATH' } as never)).toBe('learning path');
  });

  it('explains rule-based fallback reasons', () => {
    const fixture = TestBed.createComponent(HowIKnowComponent);
    const cmp = fixture.componentInstance as unknown as Wide;
    fixture.componentRef.setInput('answer', RULES_ANSWER);
    fixture.detectChanges();
    expect(cmp['isModel']()).toBe(false);
    expect(cmp['reason']('no ANTHROPIC_API_KEY configured')).toContain('API key');
    expect(cmp['reason']('provider off')).toBe('provider off');
    cmp['open'].set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('rule-based');
  });
});