import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { VoiceBriefService } from '../services/voice-brief.service';

/** Who wrote the brief that is playing: Claude from the foresight facts, or the rule-based templates. */
export interface BriefAuthor {
  readonly label: string;
  readonly model: boolean;
  /** Tooltip: the model, or why the rule-based brief was used. */
  readonly title: string;
}

/** Floating captioned player for the spoken brief, with the one-tap (or one-word) action. */
@Component({
  selector: 'app-brief-player',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.open]': "voice.phase() !== 'idle'" },
  template: `
    @if (voice.phase() !== 'idle') {
      <div class="player" role="dialog" aria-label="Your brief" aria-live="polite">
        <div class="player__top">
          <span class="bars" [class.bars--live]="voice.phase() === 'speaking'" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i>
          </span>
          <span class="player__label">{{ voice.phase() === 'speaking' ? 'Your brief' : 'That was your brief' }}</span>
          @if (writtenBy(); as by) {
            <span class="by" [class.by--model]="by.model" [title]="by.title">
              @if (by.model) {
                <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M12 3l1.8 4.9L19 9.7l-4.2 3.2 1.5 5.1L12 15l-4.3 3 1.5-5.1L5 9.7l5.2-1.8z" fill="currentColor" /></svg>
              }
              {{ by.label }}
            </span>
          }
          <span class="player__steps" aria-hidden="true">
            @for (s of voice.sentences(); track $index) {
              <i [class.on]="$index <= voice.index()"></i>
            }
          </span>
          <button type="button" class="x" (click)="close()" aria-label="Close the brief">
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
          </button>
        </div>
        @for (c of [caption()]; track c) {
          <p class="caption">{{ c }}</p>
        }
        <div class="player__actions">
          @if (actionLabel() && !done()) {
            <button type="button" class="act" (click)="doIt()">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3l1.8 4.9L19 9.7l-4.2 3.2 1.5 5.1L12 15l-4.3 3 1.5-5.1L5 9.7l5.2-1.8z" fill="currentColor" /></svg>
              Do it <span>{{ actionLabel() }}</span>
            </button>
            @if (voice.canListen) {
              <button type="button" class="mic" [class.mic--on]="voice.listening()" (click)="listen()">
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" /><path d="M5 11a7 7 0 0014 0M12 18v3" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" /></svg>
                {{ voice.listening() ? 'Listening…' : 'Or say “do it”' }}
              </button>
            }
          }
          @if (done()) {
            <span class="ok">{{ done() }}</span>
          }
          @if (voice.heard() && !done()) {
            <span class="heard">Heard: “{{ voice.heard() }}”</span>
          }
          <button type="button" class="replay" (click)="replay.emit()">Replay</button>
        </div>
      </div>
    }
  `,
  styleUrl: './brief-player.component.scss',
})
export class AppBriefPlayerComponent {
  protected readonly voice = inject(VoiceBriefService);

  readonly actionLabel = input<string | null>(null);
  readonly writtenBy = input<BriefAuthor | null>(null);
  /** Result of the action once done (shown instead of the button). */
  readonly done = input<string | null>(null);
  readonly act = output<void>();
  readonly replay = output<void>();

  protected readonly caption = computed(() =>
    this.voice.phase() === 'done' && this.actionLabel() ? 'Want me to do it?' : this.voice.current(),
  );

  protected doIt(): void {
    this.act.emit();
  }

  protected async listen(): Promise<void> {
    const said = await this.voice.listen();
    if (said && /\b(do it|yes|go ahead|send( them)?|okay|ok)\b/.test(said)) {
      this.act.emit();
    }
  }

  protected close(): void {
    this.voice.stop();
  }
}
