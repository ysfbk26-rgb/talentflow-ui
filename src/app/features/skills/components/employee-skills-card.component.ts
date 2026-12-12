import { formatDate } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { IsoInstant } from '../../../core/api/api.models';
import { I18nService, TranslationParams } from '../../../core/i18n/i18n.service';
import { AppCardComponent, AppIconComponent } from '../../../shared/ui';
import type { SkillLevel } from '../models/skills.models';
import { skillsText, type SkillsTextKey } from '../skills.i18n';

/** Shape shared by EmployeeDtos.SkillRef (Employee 360) and the skills endpoints. */
export interface SkillChip {
  readonly name: string;
  readonly categoryName: string | null;
  readonly proficiencyLevel: SkillLevel | string;
}

/** Strongest level first, as managers and the training team read it. */
const DISPLAY_ORDER: readonly SkillLevel[] = ['EXPERT', 'MASTER', 'PRACTICAL', 'TRAINING'];

/** Employee 360 "Skills" card: declared skills grouped by Expert, Master, Practical and Training. */
@Component({
  selector: 'app-employee-skills-card',
  imports: [AppCardComponent, AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-card [title]="t('cardTitle')" [subtitle]="t('cardSubtitle')">
      <span card-actions class="reviewed" [class.reviewed--done]="reviewedAt()">
        <app-icon [name]="reviewedAt() ? 'check-circle' : 'clock'" [size]="14" />
        {{ reviewedLabel() }}
      </span>
      @if (groups().length === 0) {
        <p class="text-muted">{{ t('noSkills') }}</p>
      } @else {
        <div class="groups">
          @for (group of groups(); track group.level) {
            <section class="group" [attr.data-level]="group.level">
              <h4 class="group__title">
                <span class="group__dot"></span>{{ t($any('level.' + group.level)) }}
                <span class="group__count">{{ group.skills.length }}</span>
              </h4>
              <ul class="chips">
                @for (skill of group.skills; track skill.name) {
                  <li class="chip" [attr.title]="skill.categoryName ?? ''">{{ skill.name }}</li>
                }
              </ul>
            </section>
          }
        </div>
      }
    </app-card>
  `,
  styles: `
    :host {
      display: block;
    }
    .reviewed {
      display: inline-flex;
      align-items: center;
      gap: var(--space-1);
      color: var(--text-muted);
      font-size: var(--text-xs);
    }
    .reviewed--done {
      color: var(--color-success);
    }
    .groups {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: var(--space-4);
    }
    [data-level='TRAINING'] {
      --level-color: var(--color-info);
    }
    [data-level='PRACTICAL'] {
      --level-color: var(--color-success);
    }
    [data-level='MASTER'] {
      --level-color: var(--color-primary);
    }
    [data-level='EXPERT'] {
      --level-color: var(--color-warning);
    }
    .group {
      padding: var(--space-3);
      border: 1px solid color-mix(in srgb, var(--level-color) 35%, var(--border-subtle));
      border-radius: var(--radius-lg);
      background: color-mix(in srgb, var(--level-color) 6%, transparent);
    }
    .group__title {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      margin-bottom: var(--space-2);
      font-size: var(--text-sm);
      font-weight: var(--font-weight-bold);
    }
    .group__dot {
      width: 8px;
      height: 8px;
      border-radius: var(--radius-full);
      background: var(--level-color);
    }
    .group__count {
      margin-left: auto;
      color: var(--text-muted);
      font-size: var(--text-xs);
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-1-5);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .chip {
      padding: var(--space-1) var(--space-2-5, var(--space-3));
      border: 1px solid var(--border-subtle);
      border-left: 3px solid var(--level-color);
      border-radius: var(--radius-full);
      background: var(--bg-elevated);
      font-size: var(--text-xs);
      font-weight: var(--font-weight-medium);
    }
  `,
})
export class EmployeeSkillsCardComponent {
  private readonly i18n = inject(I18nService);

  readonly skills = input<readonly SkillChip[]>([]);
  readonly reviewedAt = input<IsoInstant | null | undefined>(null);

  protected readonly groups = computed(() =>
    DISPLAY_ORDER.map((level) => ({
      level,
      skills: this.skills()
        .filter((s) => s.proficiencyLevel === level)
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name)),
    })).filter((group) => group.skills.length > 0),
  );

  protected t(key: SkillsTextKey, params?: TranslationParams): string {
    return skillsText(this.i18n.locale(), key, params);
  }

  protected reviewedLabel(): string {
    const at = this.reviewedAt();
    return at
      ? this.t('reviewedOn', { date: formatDate(at, 'mediumDate', this.i18n.locale()) })
      : this.t('notReviewed');
  }
}
