import { TestBed } from '@angular/core/testing';
import { VoiceMicComponent } from '../components/voice-mic.component';
import { forSpeech } from './voice-chat.service';

describe('forSpeech', () => {
  it('splits an answer into sentences and drops list dashes and course codes', () => {
    const text =
      'You have 2 items due. Start with GDPR.\nWhat needs your attention first:\n- Fight against fraud (C00004) (at risk)\n- Ethics & You (C00012)';
    expect(forSpeech(text)).toEqual([
      'You have 2 items due.',
      'Start with GDPR.',
      'What needs your attention first:',
      'Fight against fraud (at risk)',
      'Ethics & You',
    ]);
  });
});

describe('VoiceMicComponent', () => {
  it('renders nothing where the browser has no speech recognition', async () => {
    delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
    delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
    await TestBed.configureTestingModule({ imports: [VoiceMicComponent] }).compileComponents();
    const fixture = TestBed.createComponent(VoiceMicComponent);
    fixture.detectChanges();
    const supported = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
    expect(!!fixture.nativeElement.querySelector('.vm__mic')).toBe(supported);
  });
});
