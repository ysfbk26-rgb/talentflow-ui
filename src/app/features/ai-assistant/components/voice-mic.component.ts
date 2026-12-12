import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  untracked,
} from '@angular/core';
import { AppIconComponent } from '../../../shared/ui';
import type { AiAnswerDto } from '../models/ai.models';
import { VoiceChatService } from '../services/voice-chat.service';

/** A press shorter than this is a tap: listen until a pause instead of until release. */
const TAP_MS = 350;

/**
 * Mic for the assistant. Hold to talk (live transcript, sends on release), or tap and speak (sends after a pause).
 * An answer to a spoken question is read aloud; in conversation mode the mic opens again for a follow-up.
 * Hidden where the browser has no speech recognition (e.g. Firefox).
 */
@Component({
  selector: 'app-voice-mic',
  imports: [AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (voice.canListen) {
      <div class="vm">
        @if (voice.speaking()) {
          <button type="button" class="vm__pill vm__pill--stop" (click)="voice.stopSpeaking()">
            <app-icon name="square" [size]="12" /> Stop
          </button>
        }
        <button
          type="button"
          class="vm__pill"
          [class.vm__pill--on]="voice.conversation()"
          [attr.aria-pressed]="voice.conversation()"
          title="Conversation mode: keep listening for follow-up questions"
          (click)="voice.setConversation(!voice.conversation())"
        >
          <app-icon name="repeat" [size]="13" />
          <span class="vm__pill-text">Conversation</span>
        </button>
        <button
          type="button"
          class="vm__mic"
          [class.vm__mic--on]="voice.listening()"
          [disabled]="busy()"
          [attr.aria-pressed]="voice.listening()"
          [attr.aria-label]="voice.listening() ? 'Listening, release to send' : 'Hold to talk'"
          [title]="
            voice.listening() ? 'Listening… release to send' : 'Hold to talk, or tap and speak'
          "
          (pointerdown)="press($event)"
          (pointerup)="release()"
          (pointercancel)="cancel()"
          (keydown.space)="keyPress($event)"
          (keyup.space)="release()"
        >
          <span class="vm__ring" aria-hidden="true"></span>
          <app-icon name="mic" [size]="18" />
        </button>
      </div>
      @if (voice.error(); as e) {
        <span class="vm__error" role="status">{{ e }}</span>
      }
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 0.25rem;
      --vm-a: var(--hik-accent, var(--color-primary, #6366f1));
      --vm-line: color-mix(in srgb, currentColor 18%, transparent);
    }
    .vm {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
    }
    .vm__mic {
      position: relative;
      display: grid;
      place-items: center;
      width: 2.6rem;
      height: 2.6rem;
      border-radius: 50%;
      border: 1px solid color-mix(in srgb, var(--vm-a) 45%, transparent);
      background: color-mix(in srgb, var(--vm-a) 12%, transparent);
      color: var(--vm-a);
      cursor: pointer;
      touch-action: none;
      user-select: none;
      transition:
        transform 120ms ease,
        background 120ms ease;
    }
    .vm__mic:disabled {
      opacity: 0.5;
      cursor: default;
    }
    .vm__mic:focus-visible {
      outline: 2px solid var(--vm-a);
      outline-offset: 2px;
    }
    .vm__mic--on {
      background: var(--vm-a);
      color: #fff;
      transform: scale(1.08);
    }
    .vm__ring {
      position: absolute;
      inset: -4px;
      border-radius: 50%;
      border: 2px solid var(--vm-a);
      opacity: 0;
      pointer-events: none;
    }
    .vm__mic--on .vm__ring {
      animation: vm-pulse 1.2s ease-out infinite;
    }
    @keyframes vm-pulse {
      from {
        opacity: 0.7;
        transform: scale(1);
      }
      to {
        opacity: 0;
        transform: scale(1.45);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .vm__mic--on .vm__ring {
        animation: none;
        opacity: 0.6;
      }
    }
    .vm__pill {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      height: 2rem;
      padding: 0 0.7rem;
      border-radius: 999px;
      border: 1px solid var(--vm-line);
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 0.78rem;
      cursor: pointer;
      opacity: 0.8;
    }
    .vm__pill--on {
      opacity: 1;
      color: var(--vm-a);
      border-color: color-mix(in srgb, var(--vm-a) 45%, transparent);
      background: color-mix(in srgb, var(--vm-a) 10%, transparent);
    }
    .vm__pill--stop {
      opacity: 1;
      color: var(--color-danger, #f87171);
      border-color: color-mix(in srgb, var(--color-danger, #f87171) 45%, transparent);
    }
    .vm__pill:focus-visible {
      outline: 2px solid var(--vm-a);
      outline-offset: 2px;
    }
    .vm__error {
      font-size: 0.75rem;
      color: var(--color-warning, #fbbf24);
    }
    @media (max-width: 640px) {
      .vm__pill-text {
        display: none;
      }
    }
  `,
})
export class VoiceMicComponent {
  protected readonly voice = inject(VoiceChatService);

  /** The latest answer shown on the page; read aloud when it answers a spoken question. */
  readonly answer = input<AiAnswerDto | null>(null);
  /** True while a question is being answered. */
  readonly busy = input(false);
  /** Live words while listening, to show in the question box. */
  readonly transcript = output<string>();
  /** The finished spoken question, to send. */
  readonly utterance = output<string>();

  private pressedAt = 0;
  private holding = false;
  private awaitingAnswer = false;
  private lastAnswerId: string | null = null;

  constructor() {
    effect(() => {
      const t = this.voice.transcript();
      if (this.voice.listening()) untracked(() => this.transcript.emit(t));
    });
    effect(() => {
      const a = this.answer();
      untracked(() => {
        // Fire-and-forget: onAnswer handles its own flow and must not block the effect.
        void this.onAnswer(a);
      });
    });
    inject(DestroyRef).onDestroy(() => {
      this.voice.abort();
      this.voice.stopSpeaking();
    });
  }

  protected press(e: PointerEvent): void {
    if (e.button !== 0 || this.busy()) return;
    e.preventDefault();
    if (this.voice.listening()) {
      // A tap while listening ends it (and sends what was heard).
      this.voice.stopListening();
      return;
    }
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    this.start();
  }

  protected keyPress(e: Event): void {
    e.preventDefault();
    if ((e as KeyboardEvent).repeat || this.busy() || this.voice.listening()) return;
    this.start();
  }

  protected release(): void {
    if (!this.holding) return;
    this.holding = false;
    if (Date.now() - this.pressedAt < TAP_MS) {
      // A tap: keep listening until the speaker pauses.
      return;
    }
    this.voice.stopListening();
  }

  protected cancel(): void {
    this.holding = false;
    this.voice.abort();
  }

  private start(): void {
    this.pressedAt = Date.now();
    this.holding = true;
    // Hold-to-talk listens until release; a tap switches to "until a pause" when released early.
    void this.voice.listen(false).then((text) => this.send(text));
    setTimeout(() => {
      if (!this.holding && this.voice.listening()) {
        // Released quickly: end after the next pause instead of waiting for another tap.
        this.endAfterPause();
      }
    }, TAP_MS + 50);
  }

  /** Stops continuous listening once the transcript has been quiet for a moment. */
  private endAfterPause(): void {
    let last = this.voice.transcript();
    let quietSince = Date.now();
    const timer = setInterval(() => {
      if (!this.voice.listening()) return clearInterval(timer);
      const now = this.voice.transcript();
      if (now !== last) {
        last = now;
        quietSince = Date.now();
      } else if (now && Date.now() - quietSince > 1400) {
        clearInterval(timer);
        this.voice.stopListening();
      } else if (!now && Date.now() - quietSince > 6000) {
        clearInterval(timer);
        this.voice.stopListening();
      }
    }, 200);
  }

  private send(text: string | null): void {
    if (!text) return;
    this.awaitingAnswer = true;
    this.utterance.emit(text);
  }

  private async onAnswer(a: AiAnswerDto | null): Promise<void> {
    if (!a || a.interactionId === this.lastAnswerId) return;
    this.lastAnswerId = a.interactionId;
    if (!this.awaitingAnswer) return;
    this.awaitingAnswer = false;
    await this.voice.speak(a.answer);
    if (this.voice.conversation() && !this.voice.speaking() && !this.voice.listening()) {
      // Follow-up: listen until the next pause, then send.
      void this.voice.listen(true).then((text) => this.send(text));
    }
  }
}
