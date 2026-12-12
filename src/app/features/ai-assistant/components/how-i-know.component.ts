import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { AppIconComponent } from '../../../shared/ui';
import type { AiAnswerDto, AiFact } from '../models/ai.models';
import { VoiceChatService } from '../services/voice-chat.service';

/**
 * Engine badge + "How I know" panel for an assistant answer: which facts the answer was written from, which ones it
 * cites, and the checks the API ran (citations were in the facts, numbers appear in the facts). Works on the classic
 * page and in future mode: colors come from the surrounding text color and --hik-accent.
 */
@Component({
  selector: 'app-how-i-know',
  imports: [AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let g = answer().grounding;
    <div class="hik">
      <div class="hik__bar">
        @if (isModel()) {
          <span class="hik__engine hik__engine--model" [title]="g?.model ?? ''">
            <app-icon name="sparkles" [size]="13" /> Claude · grounded
          </span>
        } @else {
          <span class="hik__engine"> <app-icon name="shield-check" [size]="13" /> Rule-based </span>
        }
        @if (voice.canSpeak && !answer().refused) {
          <button
            type="button"
            class="hik__toggle"
            [attr.aria-pressed]="readingThis()"
            (click)="toggleRead()"
          >
            <app-icon [name]="readingThis() ? 'square' : 'volume'" [size]="13" />
            {{ readingThis() ? 'Stop' : 'Listen' }}
          </button>
        }
        @if (g && (g.facts.length || g.fallbackReason)) {
          <button
            type="button"
            class="hik__toggle"
            [attr.aria-expanded]="open()"
            (click)="open.set(!open())"
          >
            How I know
            <app-icon [name]="open() ? 'chevron-up' : 'chevron-down'" [size]="14" />
          </button>
        }
      </div>

      @if (open() && g) {
        <div class="hik__panel">
          @if (isModel()) {
            <p class="hik__lead">
              I read <strong>{{ g.facts.length }}</strong> fact{{
                g.facts.length === 1 ? '' : 's'
              }}
              from data your role may see and used <strong>{{ g.citedFactIds.length }}</strong>. I
              never query the database myself.
            </p>
            <ul class="hik__checks">
              <li class="ok">
                <app-icon name="check-circle" [size]="14" /> Every source I cite was in those facts
                (checked by the API)
              </li>
              @if (g.unverifiedNumbers.length === 0) {
                <li class="ok">
                  <app-icon name="check-circle" [size]="14" /> Every number I give appears in the
                  facts
                </li>
              } @else {
                <li class="warn">
                  <app-icon name="alert-triangle" [size]="14" /> Worked out, not found as-is in the
                  facts:
                  {{ g.unverifiedNumbers.join(', ') }}
                </li>
              }
            </ul>
            <ol class="hik__facts">
              @for (f of sortedFacts(); track f.id) {
                <li [class.used]="cited().has(f.id)">
                  <span class="hik__id">{{ f.id }}</span>
                  <span class="hik__type">{{ typeLabel(f) }}</span>
                  <span class="hik__text">
                    {{ f.label ?? f.recordId ?? '' }}
                    @if (f.value) {
                      <em> · {{ f.value }}</em>
                    }
                  </span>
                  @if (cited().has(f.id)) {
                    <span class="hik__used">cited</span>
                  }
                </li>
              }
            </ol>
          } @else {
            <p class="hik__lead">
              Answered by the rule-based assistant from the same role-scoped data.
              @if (g.fallbackReason) {
                <span class="hik__why">Why not Claude: {{ reason(g.fallbackReason) }}.</span>
              }
            </p>
          }
        </div>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      --hik-line: color-mix(in srgb, currentColor 16%, transparent);
      --hik-soft: color-mix(in srgb, currentColor 6%, transparent);
      --hik-muted: color-mix(in srgb, currentColor 62%, transparent);
      --hik-a: var(--hik-accent, var(--color-primary, #6366f1));
    }
    .hik__bar {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      flex-wrap: wrap;
    }
    .hik__engine {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      padding: 0.12rem 0.55rem;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.02em;
      border: 1px solid var(--hik-line);
      color: var(--hik-muted);
    }
    .hik__engine--model {
      color: var(--hik-a);
      border-color: color-mix(in srgb, var(--hik-a) 45%, transparent);
      background: color-mix(in srgb, var(--hik-a) 10%, transparent);
    }
    .hik__toggle {
      display: inline-flex;
      align-items: center;
      gap: 0.2rem;
      border: 0;
      background: none;
      padding: 0.1rem 0.2rem;
      font: inherit;
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--hik-a);
      cursor: pointer;
      border-radius: 0.35rem;
    }
    .hik__toggle:focus-visible {
      outline: 2px solid var(--hik-a);
      outline-offset: 2px;
    }
    .hik__panel {
      margin-top: 0.6rem;
      padding: 0.75rem 0.9rem;
      border-radius: 0.75rem;
      border: 1px solid var(--hik-line);
      background: var(--hik-soft);
      font-size: 0.82rem;
    }
    .hik__lead {
      margin: 0 0 0.5rem;
      line-height: 1.5;
    }
    .hik__why {
      display: block;
      color: var(--hik-muted);
      margin-top: 0.2rem;
    }
    .hik__checks {
      list-style: none;
      margin: 0 0 0.6rem;
      padding: 0;
      display: grid;
      gap: 0.25rem;
    }
    .hik__checks li {
      display: flex;
      align-items: center;
      gap: 0.35rem;
    }
    .hik__checks .ok {
      color: var(--color-success, #34d399);
    }
    .hik__checks .warn {
      color: var(--color-warning, #fbbf24);
    }
    .hik__facts {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 0.2rem;
      max-height: 15rem;
      overflow-y: auto;
    }
    .hik__facts li {
      display: grid;
      grid-template-columns: 2.4rem 6.5rem 1fr auto;
      gap: 0.5rem;
      align-items: baseline;
      padding: 0.2rem 0.35rem;
      border-radius: 0.4rem;
      color: var(--hik-muted);
    }
    .hik__facts li.used {
      color: inherit;
      background: color-mix(in srgb, var(--hik-a) 10%, transparent);
    }
    .hik__id {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.75rem;
    }
    .hik__type {
      font-size: 0.68rem;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .hik__text {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .hik__text em {
      font-style: normal;
      opacity: 0.8;
    }
    .hik__used {
      font-size: 0.68rem;
      font-weight: 700;
      color: var(--hik-a);
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
  `,
})
export class HowIKnowComponent {
  readonly answer = input.required<AiAnswerDto>();

  protected readonly voice = inject(VoiceChatService);
  protected readonly readingThis = computed(
    () => this.voice.speaking() && this.voice.speakingText() === this.answer().answer,
  );

  protected toggleRead(): void {
    if (this.readingThis()) {
      this.voice.stopSpeaking();
      return;
    }
    void this.voice.speak(this.answer().answer);
  }

  protected readonly open = signal(false);
  protected readonly isModel = computed(() => {
    const e = this.answer().grounding?.engine;
    return !!e && e !== 'RULES';
  });
  protected readonly cited = computed(() => new Set(this.answer().grounding?.citedFactIds ?? []));
  /** Cited facts first, in citation order, then the rest. */
  protected readonly sortedFacts = computed<AiFact[]>(() => {
    const g = this.answer().grounding;
    if (!g) return [];
    const order = new Map(g.citedFactIds.map((id, i) => [id, i]));
    return [...g.facts].sort((a, b) => (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999));
  });

  protected typeLabel(f: AiFact): string {
    return f.type.toLowerCase().replaceAll('_', ' ');
  }

  protected reason(r: string): string {
    if (r.startsWith('no ANTHROPIC_API_KEY')) return 'no API key is set on the server';
    if (r.startsWith('provider')) return 'the AI provider is switched off';
    if (r.startsWith('Cited a fact'))
      return 'its answer cited a source it was not given, so it was discarded';
    if (r.startsWith('Answer cites no facts'))
      return 'its answer cited no sources, so it was discarded';
    if (r.startsWith('Claude call failed')) return 'the model could not be reached';
    if (r.startsWith('Claude stopped')) return 'the model declined or stopped early';
    if (r.startsWith('The model found')) return 'the model said the facts were not enough';
    return r;
  }
}
