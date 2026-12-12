import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';

type Phase = 'idle' | 'speaking' | 'done';

/** Minimal shape of the (prefixed) Web Speech recognition API, which TypeScript's DOM lib does not ship. */
interface Recognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
}

/**
 * Spoken morning brief with the browser's own speech synthesis (no external service, nothing leaves the browser).
 * Sentences are spoken one by one so the player can show captions; an optional voice reply ("do it") uses speech
 * recognition where the browser offers it.
 */
@Injectable({ providedIn: 'root' })
export class VoiceBriefService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private recognition: Recognition | null = null;
  private runId = 0;

  readonly phase = signal<Phase>('idle');
  readonly sentences = signal<readonly string[]>([]);
  readonly index = signal(-1);
  readonly listening = signal(false);
  readonly heard = signal<string | null>(null);
  readonly current = computed(() => this.sentences()[this.index()] ?? '');

  readonly canSpeak = this.isBrowser && 'speechSynthesis' in window;
  readonly canListen =
    this.isBrowser && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  play(sentences: readonly string[]): void {
    this.stop();
    const run = ++this.runId;
    this.sentences.set(sentences);
    this.heard.set(null);
    this.phase.set('speaking');
    if (!this.canSpeak) {
      // No voice: still show the captions, paced like speech.
      this.caption(run, 0);
      return;
    }
    const voice = this.pickVoice();
    this.index.set(0);
    let started = false;
    // Some browsers (or machines without an installed voice) never start speaking: fall back to captions only.
    setTimeout(() => {
      if (!started && run === this.runId) {
        window.speechSynthesis.cancel();
        this.caption(run, 0);
      }
    }, 1500);
    sentences.forEach((text, i) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-GB';
      u.rate = 1.02;
      u.pitch = 1;
      if (voice) u.voice = voice;
      u.onstart = () => {
        started = true;
        if (run === this.runId) this.index.set(i);
      };
      if (i === sentences.length - 1) {
        u.onend = () => run === this.runId && this.phase.set('done');
      }
      window.speechSynthesis.speak(u);
    });
  }

  stop(): void {
    this.runId++;
    if (this.canSpeak) window.speechSynthesis.cancel();
    this.stopListening();
    this.phase.set('idle');
    this.index.set(-1);
  }

  /** Listens once for a short voice reply; resolves with what was heard (lower case) or null. */
  listen(): Promise<string | null> {
    if (!this.canListen) return Promise.resolve(null);
    const Ctor = ((window as unknown as Record<string, unknown>)['SpeechRecognition'] ??
      (window as unknown as Record<string, unknown>)[
        'webkitSpeechRecognition'
      ]) as new () => Recognition;
    return new Promise((resolve) => {
      const rec = new Ctor();
      this.recognition = rec;
      rec.lang = 'en-GB';
      rec.interimResults = false;
      rec.maxAlternatives = 3;
      let said: string | null = null;
      rec.onresult = (e) => {
        said = Array.from(e.results[0] ?? [])
          .map((a) => a.transcript)
          .join(' | ')
          .toLowerCase();
        this.heard.set(said);
      };
      rec.onerror = () => undefined;
      rec.onend = () => {
        this.listening.set(false);
        this.recognition = null;
        resolve(said);
      };
      this.listening.set(true);
      rec.start();
    });
  }

  private stopListening(): void {
    this.recognition?.stop();
    this.recognition = null;
    this.listening.set(false);
  }

  private caption(run: number, i: number): void {
    if (run !== this.runId) return;
    if (i >= this.sentences().length) {
      this.phase.set('done');
      return;
    }
    this.index.set(i);
    const ms = Math.max(1800, this.sentences()[i].split(/\s+/).length * 330);
    setTimeout(() => this.caption(run, i + 1), ms);
  }

  private pickVoice(): SpeechSynthesisVoice | null {
    return pickEnglishVoice();
  }
}

/** The nicest installed English voice, shared by the brief and the assistant's read-aloud. */
export function pickEnglishVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  const prefer = [
    'Google UK English Female',
    'Microsoft Libby',
    'Microsoft Sonia',
    'Samantha',
    'Google US English',
  ];
  for (const name of prefer) {
    const v = voices.find((x) => x.name.includes(name));
    if (v) return v;
  }
  return voices.find((v) => v.lang.startsWith('en')) ?? null;
}
