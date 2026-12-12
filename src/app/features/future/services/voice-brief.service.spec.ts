import { TestBed } from '@angular/core/testing';
import { pickEnglishVoice, VoiceBriefService } from './voice-brief.service';

describe('pickEnglishVoice', () => {
  const voice = (name: string, lang: string): SpeechSynthesisVoice =>
    ({ name, lang }) as SpeechSynthesisVoice;

  beforeEach(() => {
    vi.stubGlobal('speechSynthesis', {
      getVoices: vi.fn(),
      speak: vi.fn(),
      cancel: vi.fn(),
      addEventListener: vi.fn(),
    });
  });

  it('prefers named high-quality English voices', () => {
    const voices = [voice('Microsoft Zira', 'en-US'), voice('Microsoft Libby Online', 'en-GB')];
    (window.speechSynthesis.getVoices as ReturnType<typeof vi.fn>).mockReturnValue(voices);
    expect(pickEnglishVoice()?.name).toContain('Libby');
  });

  it('falls back to any English voice', () => {
    const voices = [voice('Pierre', 'fr-FR'), voice('Generic English', 'en-AU')];
    (window.speechSynthesis.getVoices as ReturnType<typeof vi.fn>).mockReturnValue(voices);
    expect(pickEnglishVoice()?.lang).toMatch(/^en/);
  });

  it('returns null when no English voice exists', () => {
    (window.speechSynthesis.getVoices as ReturnType<typeof vi.fn>).mockReturnValue([
      voice('Pierre', 'fr-FR'),
    ]);
    expect(pickEnglishVoice()).toBeNull();
  });
});

describe('VoiceBriefService', () => {
  let speakMock: ReturnType<typeof vi.fn>;
  let cancelMock: ReturnType<typeof vi.fn>;

  afterEach(() => {
    vi.useRealTimers();
  });

  class MockUtterance {
    onstart: (() => void) | null = null;
    onend: (() => void) | null = null;
    lang = '';
    rate = 1;
    pitch = 1;
    voice: SpeechSynthesisVoice | null = null;
    constructor(public text: string) {}
  }

  beforeEach(() => {
    speakMock = vi.fn((u: MockUtterance) => {
      u.onstart?.();
      if (u.onend) u.onend();
    });
    cancelMock = vi.fn();
    vi.stubGlobal('speechSynthesis', {
      getVoices: vi.fn(() => [{ name: 'Microsoft Libby', lang: 'en-GB' }]),
      speak: speakMock,
      cancel: cancelMock,
      addEventListener: vi.fn(),
    });
    vi.stubGlobal('SpeechSynthesisUtterance', MockUtterance);
    TestBed.configureTestingModule({});
  });

  it('speak queues utterances and marks done on the last sentence', () => {
    const service = TestBed.inject(VoiceBriefService);
    service.play(['One.', 'Two.']);
    expect(service.phase()).toBe('done');
    expect(speakMock).toHaveBeenCalledTimes(2);
    expect(service.index()).toBe(1);
  });

  it('stop cancels synthesis and resets state', () => {
    const service = TestBed.inject(VoiceBriefService);
    service.play(['Hello.']);
    service.stop();
    expect(cancelMock).toHaveBeenCalled();
    expect(service.phase()).toBe('idle');
    expect(service.index()).toBe(-1);
  });

  it('caption fallback when synthesis never starts', () => {
    vi.useFakeTimers();
    speakMock.mockImplementation(() => undefined);
    const service = TestBed.inject(VoiceBriefService);
    service.play(['Slow lane.']);
    vi.advanceTimersByTime(1500);
    expect(cancelMock).toHaveBeenCalled();
    vi.useRealTimers();
  });
});