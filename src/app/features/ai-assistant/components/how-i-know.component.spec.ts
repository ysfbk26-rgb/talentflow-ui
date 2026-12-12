import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { AiAnswerDto } from '../models/ai.models';
import { VoiceChatService } from '../services/voice-chat.service';
import { HowIKnowComponent } from './how-i-know.component';

function call(cmp: unknown, method: string, ...args: unknown[]): unknown {
  return (cmp as Record<string, (...a: unknown[]) => unknown>)[method](...args);
}

function sigSet(cmp: unknown, name: string, value: unknown): void {
  (cmp as Record<string, { set: (v: unknown) => void }>)[name].set(value);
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

describe('HowIKnowComponent', () => {
  const voiceStub = {
    canSpeak: true,
    speaking: signal(false),
    speakingText: signal<string | null>(null),
    speak: vi.fn(() => Promise.resolve()),
    stopSpeaking: vi.fn(),
  };

  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [HowIKnowComponent],
      providers: [{ provide: VoiceChatService, useValue: voiceStub }],
    });
  });

  it('shows model grounding, sorted facts, and read aloud', () => {
    const fixture = TestBed.createComponent(HowIKnowComponent);
    const cmp = fixture.componentInstance;
    fixture.componentRef.setInput('answer', MODEL_ANSWER);
    fixture.detectChanges();
    expect(call(cmp, 'isModel')).toBe(true);
    expect((call(cmp, 'sortedFacts') as { id: string }[])[0].id).toBe('F1');
    sigSet(cmp, 'open', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('cited');

    call(cmp, 'toggleRead');
    expect(voiceStub.speak).toHaveBeenCalledWith(MODEL_ANSWER.answer);
    voiceStub.speakingText.set(MODEL_ANSWER.answer);
    voiceStub.speaking.set(true);
    call(cmp, 'toggleRead');
    expect(voiceStub.stopSpeaking).toHaveBeenCalled();
    expect(call(cmp, 'typeLabel', { type: 'LEARNING_PATH' })).toBe('learning path');
  });

  it('explains rule-based fallback reasons', () => {
    const fixture = TestBed.createComponent(HowIKnowComponent);
    const cmp = fixture.componentInstance;
    fixture.componentRef.setInput('answer', RULES_ANSWER);
    fixture.detectChanges();
    expect(call(cmp, 'isModel')).toBe(false);
    expect(call(cmp, 'reason', 'no ANTHROPIC_API_KEY configured')).toContain('API key');
    expect(call(cmp, 'reason', 'provider off')).toBe('the AI provider is switched off');
    expect(call(cmp, 'reason', 'unknown detail')).toBe('unknown detail');
    sigSet(cmp, 'open', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('rule-based');
  });
});