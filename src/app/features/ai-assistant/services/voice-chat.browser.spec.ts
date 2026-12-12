import { TestBed } from '@angular/core/testing';
import { VoiceBriefService } from '../../future/services/voice-brief.service';
import { VoiceChatService, forSpeech } from './voice-chat.service';

class MockRecognition {
  lang = '';
  continuous = false;
  interimResults = false;
  onresult:
    | ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void)
    | null = null;
  onend: (() => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  start(): void {}
  stop(): void {
    this.onend?.();
  }
  abort(): void {
    this.onerror?.({ error: 'aborted' });
    this.onend?.();
  }
}

describe('forSpeech (extra branches)', () => {
  it('returns an empty array for blank input', () => {
    expect(forSpeech('   \n  ')).toEqual([]);
  });
});

describe('VoiceChatService (browser stubs)', () => {
  let rec: MockRecognition;

  beforeEach(() => {
    localStorage.clear();
    rec = new MockRecognition();
    const Ctor = vi.fn(() => rec);
    vi.stubGlobal('webkitSpeechRecognition', Ctor);
    vi.stubGlobal('speechSynthesis', {
      getVoices: vi.fn(() => []),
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
    TestBed.configureTestingModule({});
    vi.spyOn(TestBed.inject(VoiceBriefService), 'stop').mockImplementation(() => undefined);
  });

  it('listen resolves text and surfaces microphone errors', async () => {
    const voice = TestBed.inject(VoiceChatService);
    const p = voice.listen(false);
    rec.onresult?.({
      resultIndex: 0,
      results: [{ isFinal: true, 0: { transcript: 'Hi there' } }],
    });
    rec.onend?.();
    await expect(p).resolves.toBe('Hi there');

    void voice.listen(false);
    rec.onerror?.({ error: 'not-allowed' });
    expect(voice.error()).toContain('Microphone');

    void voice.listen(false);
    rec.onerror?.({ error: 'no-speech' });
    expect(voice.error()).toContain("didn't hear");

    voice.abort();
    expect(voice.listening()).toBe(false);
  });

  it('speaks and stops, and persists conversation mode', async () => {
    const voice = TestBed.inject(VoiceChatService);
    await voice.speak('One sentence. Two sentences.');
    voice.stopSpeaking();
    voice.setConversation(true);
    expect(localStorage.getItem('tf.voice-conversation')).toBe('1');
    voice.setConversation(false);
    expect(voice.conversation()).toBe(false);
  });
});