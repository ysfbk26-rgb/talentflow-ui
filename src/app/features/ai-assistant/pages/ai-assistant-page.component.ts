import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { FutureModeService } from '../../../core/future/future-mode.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import {
  AppBadgeComponent,
  AppButtonComponent,
  AppCardComponent,
  AppIconComponent,
  ToastService,
} from '../../../shared/ui';
import { HowIKnowComponent } from '../components/how-i-know.component';
import { VoiceMicComponent } from '../components/voice-mic.component';
import type { AiAnswerDto, AiCitation } from '../models/ai.models';
import { AiApiService } from '../services/ai-api.service';
import { SUGGESTED_PROMPTS, SUGGESTED_PROMPT_KEYS } from './suggested-prompts';

@Component({
  selector: 'app-ai-assistant-page',
  imports: [
    DatePipe,
    TranslatePipe,
    AppBadgeComponent,
    AppButtonComponent,
    AppCardComponent,
    AppIconComponent,
    HowIKnowComponent,
    VoiceMicComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ai-assistant-page.component.html',
  styleUrl: './ai-assistant-page.component.scss',
})
export class AiAssistantPageComponent {
  private readonly api = inject(AiApiService);
  private readonly toasts = inject(ToastService);
  private readonly auth = inject(AuthService);
  protected readonly i18n = inject(I18nService);
  private readonly future = inject(FutureModeService);

  protected readonly draft = signal('');
  protected readonly asking = signal(false);
  protected readonly messages = signal<readonly AiAnswerDto[]>([]);
  protected readonly lastAnswer = computed(() => this.messages().at(-1) ?? null);
  protected readonly selectedCitation = signal<AiCitation | null>(null);
  protected readonly prompts = computed(() => {
    const role = this.auth.activeRole();
    this.i18n.locale();
    return role
      ? SUGGESTED_PROMPTS[role].map((prompt) => this.i18n.t(SUGGESTED_PROMPT_KEYS[prompt] ?? prompt))
      : [];
  });

  constructor() {
    this.api.history(0, 20).subscribe({
      next: (page) => this.messages.set([...page.content].reverse()),
    });
  }

  protected onInput(event: Event): void {
    this.draft.set((event.target as HTMLTextAreaElement).value);
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.ask();
    }
  }

  protected ask(question = this.draft()): void {
    const q = question.trim();
    if (!q || this.asking()) {
      return;
    }
    if (this.future.handlePhrase(q)) {
      this.draft.set('');
      return;
    }
    this.asking.set(true);
    this.api.ask(q).subscribe({
      next: (answer) => {
        this.asking.set(false);
        this.draft.set('');
        this.messages.update((list) => [...list, answer]);
      },
      error: () => {
        this.asking.set(false);
        this.toasts.error(this.i18n.t('ai.errorTitle'), this.i18n.t('ai.errorDetail'));
      },
    });
  }

  protected toggleCitation(c: AiCitation): void {
    this.selectedCitation.update((cur) => (cur === c ? null : c));
  }

  /** Source chip text: summaries read as "Summary · My compliance", records as "Obligation · GDPR basics". */
  protected chipLabel(c: AiCitation): string {
    const key = 'ai.citationTypes.' + c.type;
    const type = this.i18n.has(key)
      ? this.i18n.t(key)
      : c.type.charAt(0) + c.type.slice(1).toLowerCase().replaceAll('_', ' ');
    return type + ' · ' + (c.label ?? c.id ?? '');
  }

  protected reasonLabel(reason: string | null): string {
    const code = (reason ?? 'REFUSED').toLowerCase();
    const key = 'ai.reasons.' + code;
    return this.i18n.has(key) ? this.i18n.t(key) : code.replaceAll('_', ' ');
  }
}
