import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { STORAGE_KEYS } from '../../../core/storage/storage-keys';
import { pickEnglishVoice, VoiceBriefService } from '../../future/services/voice-brief.service';

/** Minimal shape of the (prefixed) Web Speech recognition API, which TypeScript's DOM lib does not ship. */
interface RecognitionResult {
  readonly isFinal: boolean;
  readonly 0: { readonly transcript: string };
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<RecognitionResult> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

/**
 * Talk to the assistant with the browser's own speech recognition and speech synthesis (Chrome / Edge; nothing is
 * sent anywhere but the question itself, to our API). Listening shows a live transcript; answers can be read aloud.
 */
@Injectable({ providedIn: 'root' })
export class VoiceChatService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly brief = inject(VoiceBriefService);
  private recognition: Recognition | null = null;
  private finish: ((text: string | null) => void) | null = null;
  private finalText = '';
  private speakRun = 0;

  readonly canListen =
    this.isBrowser && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
  readonly canSpeak = this.isBrowser && 'speechSynthesis' in window;

  readonly listening = signal(false);
  /** What has been heard so far, interim words included. */
  readonly transcript = signal('');
  readonly speaking = signal(false);
  /** The answer being read aloud, so its own Listen button can show Stop. */
  readonly speakingText = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  /** Keep listening for a follow-up after each spoken answer. */
  readonly conversation = signal(this.readConversation());

  /**
   * Starts listening. With untilSilence the browser ends by itself after a pause (tap and conversation mode);
   * otherwise it listens until {@link stopListening} (hold to talk). Resolves with the final text, or null.
   */
  listen(untilSilence: boolean): Promise<string | null> {
    if (!this.canListen) return Promise.resolve(null);
    this.abort();
    this.stopSpeaking();
    const w = window as unknown as Record<string, unknown>;
    const Ctor = (w['SpeechRecognition'] ?? w['webkitSpeechRecognition']) as new () => Recognition;
    const rec = new Ctor();
    this.recognition = rec;
    this.finalText = '';
    this.transcript.set('');
    this.error.set(null);
    rec.lang = 'en-GB';
    rec.continuous = !untilSilence;
    rec.interimResults = true;
    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) this.finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      this.transcript.set((this.finalText + interim).replace(/\s+/g, ' ').trim());
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        this.error.set('Microphone access is blocked. Allow it in the address bar to talk.');
      } else if (e.error === 'no-speech') {
        this.error.set("I didn't hear anything.");
      } else if (e.error !== 'aborted') {
        this.error.set('Voice input stopped (' + e.error + ').');
      }
    };
    rec.onend = () => {
      this.listening.set(false);
      this.recognition = null;
      const text = this.transcript().trim();
      const done = this.finish;
      this.finish = null;
      done?.(text || null);
    };
    return new Promise((resolve) => {
      this.finish = resolve;
      this.listening.set(true);
      try {
        rec.start();
      } catch {
        this.listening.set(false);
        this.finish = null;
        resolve(null);
      }
    });
  }

  /** Ends hold-to-talk; the promise from {@link listen} then resolves with what was said. */
  stopListening(): void {
    this.recognition?.stop();
  }

  /** Cancels listening without sending anything. */
  abort(): void {
    this.finish = null;
    this.recognition?.abort();
    this.recognition = null;
    this.listening.set(false);
  }

  /** Reads an answer aloud, sentence by sentence; resolves when it finishes or is stopped. */
  speak(text: string): Promise<void> {
    if (!this.canSpeak || !text.trim()) return Promise.resolve();
    this.brief.stop();
    window.speechSynthesis.cancel();
    const run = ++this.speakRun;
    const parts = forSpeech(text);
    const voice = pickEnglishVoice();
    this.speaking.set(true);
    this.speakingText.set(text);
    return new Promise((resolve) => {
      const end = () => {
        if (run === this.speakRun) this.speaking.set(false);
        resolve();
      };
      // Machines without an installed voice never start: don't leave the UI "speaking".
      let started = false;
      setTimeout(
        () => !started && run === this.speakRun && (window.speechSynthesis.cancel(), end()),
        2000,
      );
      parts.forEach((p, i) => {
        const u = new SpeechSynthesisUtterance(p);
        u.lang = 'en-GB';
        u.rate = 1.03;
        if (voice) u.voice = voice;
        u.onstart = () => (started = true);
        if (i === parts.length - 1) {
          u.onend = end;
          u.onerror = end;
        }
        window.speechSynthesis.speak(u);
      });
    });
  }

  stopSpeaking(): void {
    if (!this.speaking()) return;
    this.speakRun++;
    window.speechSynthesis.cancel();
    this.speaking.set(false);
  }

  setConversation(on: boolean): void {
    this.conversation.set(on);
    if (this.isBrowser) localStorage.setItem(STORAGE_KEYS.voiceConversation, on ? '1' : '0');
    if (!on) this.abort();
  }

  private readConversation(): boolean {
    return this.isBrowser && localStorage.getItem(STORAGE_KEYS.voiceConversation) === '1';
  }
}

/**
 * Splits an answer into speakable sentences: list dashes and codes in brackets read badly aloud.
 * The `(?<!\s)` lookbehind makes the code-removal regex start only at the beginning of a whitespace run, so it stays linear.
 */
export function forSpeech(text: string): string[] {
  return text
    .split(/\n+/)
    .map((line) =>
      line
        .replace(/^\s*[-•*]\s*/, '')
        .replace(/(?<!\s)\s*\([A-Z]{1,4}\d{3,}\)/g, '')
        .trim(),
    )
    .flatMap((line) => line.split(/(?<=[.!?])\s+/))
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}
