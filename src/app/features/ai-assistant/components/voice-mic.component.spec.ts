import { TestBed } from '@angular/core/testing';
import type { AiAnswerDto } from '../models/ai.models';
import { VoiceMicComponent } from './voice-mic.component';

class MockRecognition {
  lang = '';
  continuous = false;
  interimResults = false;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null =
    null;
  onend: (() => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  start(): void {
    queueMicrotask(() => {
      this.onresult?.({
        resultIndex: 0,
        results: [{ isFinal: true, 0: { transcript: 'Hello assistant' } }],
      });
      this.onend?.();
    });
  }
  stop(): void {
    this.onend?.();
  }
  abort(): void {
    this.onend?.();
  }
}

function stubSpeech(): void {
  vi.stubGlobal('webkitSpeechRecognition', MockRecognition);
  vi.stubGlobal('speechSynthesis', {
    getVoices: vi.fn(() => [{ name: 'Test', lang: 'en-GB' }]),
    speak: vi.fn((u: { onend?: () => void }) => u.onend?.()),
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

type Wide = Record<string, unknown>;

describe('VoiceMicComponent (extended)', () => {
  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    stubSpeech();
    TestBed.configureTestingModule({ imports: [VoiceMicComponent] });
  });

  it('emits utterances from press/release and reads answers', async () => {
    const fixture = TestBed.createComponent(VoiceMicComponent);
    const cmp = fixture.componentInstance as unknown as Wide;
    const utterances: string[] = [];
    fixture.componentRef.setInput('busy', false);
    fixture.componentInstance.utterance.subscribe((t: string) => utterances.push(t));
    fixture.detectChanges();

    const btn = fixture.nativeElement.querySelector('.vm__mic') as HTMLButtonElement;
    expect(btn).toBeTruthy();
    cmp['press']({ button: 0, preventDefault: vi.fn(), pointerId: 1, currentTarget: btn } as unknown as PointerEvent);
    await new Promise((r) => setTimeout(r, 400));
    cmp['release']();
    await new Promise((r) => setTimeout(r, 50));
    expect(utterances).toContain('Hello assistant');

    fixture.componentRef.setInput('answer', ANSWER);
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 20));

    cmp['cancel']();
    cmp['keyPress']({ preventDefault: vi.fn(), repeat: false } as unknown as Event);
    await new Promise((r) => setTimeout(r, 400));
    cmp['release']();
    httpSafe(fixture);
  });
});

function httpSafe(fixture: { destroy: () => void }): void {
  fixture.destroy();
}