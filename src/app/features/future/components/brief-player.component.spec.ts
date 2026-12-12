import { TestBed } from '@angular/core/testing';
import { VoiceBriefService } from '../services/voice-brief.service';
import { settle } from '../testing/future-spec.helpers';
import { AppBriefPlayerComponent } from './brief-player.component';

type PlayerHost = AppBriefPlayerComponent & {
  doIt(): void;
  listen(): Promise<void>;
  close(): void;
};

describe('AppBriefPlayerComponent', () => {
  beforeEach(() => {
    vi.stubGlobal('speechSynthesis', {
      getVoices: vi.fn(() => []),
      speak: vi.fn(),
      cancel: vi.fn(),
      addEventListener: vi.fn(),
    });
    vi.stubGlobal('SpeechSynthesisUtterance', class {
      constructor(public text: string) {}
    });
    TestBed.configureTestingModule({ imports: [AppBriefPlayerComponent] });
  });

  it('shows captions while the voice service is active', async () => {
    const voice = TestBed.inject(VoiceBriefService);
    const fixture = TestBed.createComponent(AppBriefPlayerComponent);
    fixture.componentRef.setInput('actionLabel', 'Send reminders');
    voice.play(['Morning brief.']);
    await settle(fixture);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Your brief');
    expect(text).toContain('Morning brief.');
  });

  it('emits act on button and closes player', async () => {
    const voice = TestBed.inject(VoiceBriefService);
    const fixture = TestBed.createComponent(AppBriefPlayerComponent);
    const cmp = fixture.componentInstance as PlayerHost;
    const acts: unknown[] = [];
    fixture.componentInstance.act.subscribe(() => acts.push(true));
    voice.play(['Line.']);
    await settle(fixture);
    cmp.doIt();
    expect(acts.length).toBe(1);
    cmp.close();
    expect(voice.phase()).toBe('idle');
  });
});