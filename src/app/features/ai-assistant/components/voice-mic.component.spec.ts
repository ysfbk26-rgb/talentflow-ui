import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { AiAnswerDto } from '../models/ai.models';
import { VoiceChatService } from '../services/voice-chat.service';
import { VoiceMicComponent } from './voice-mic.component';

const ANSWER: AiAnswerDto = {
  interactionId: 'i1',
  question: 'Hi',
  answer: 'Hello back.',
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

function call(cmp: unknown, method: string, ...args: unknown[]): unknown {
  return (cmp as Record<string, (...a: unknown[]) => unknown>)[method](...args);
}

describe('VoiceMicComponent (extended)', () => {
  const utterance = vi.fn();
  const voiceStub = {
    canListen: true,
    listening: signal(false),
    speaking: signal(false),
    conversation: signal(false),
    transcript: signal(''),
    error: signal<string | null>(null),
    listen: vi.fn(() => Promise.resolve('Hello assistant')),
    stopListening: vi.fn(),
    abort: vi.fn(),
    speak: vi.fn(() => Promise.resolve()),
    stopSpeaking: vi.fn(),
    setConversation: vi.fn(),
  };

  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    utterance.mockReset();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [VoiceMicComponent],
      providers: [{ provide: VoiceChatService, useValue: voiceStub }],
    });
  });

  it('emits utterances and reads answers via the voice service', async () => {
    const fixture = TestBed.createComponent(VoiceMicComponent);
    const cmp = fixture.componentInstance;
    fixture.componentRef.setInput('busy', false);
    fixture.componentInstance.utterance.subscribe((t: string) => utterance(t));
    fixture.detectChanges();

    call(cmp, 'send', 'Hello assistant');
    await (
      cmp as unknown as { onAnswer: (a: AiAnswerDto | null) => Promise<void> }
    ).onAnswer(ANSWER);
    expect(voiceStub.speak).toHaveBeenCalledWith('Hello back.');

    voiceStub.listen.mockResolvedValueOnce('Follow up');
    call(cmp, 'cancel');
    expect(voiceStub.abort).toHaveBeenCalled();
  });
});