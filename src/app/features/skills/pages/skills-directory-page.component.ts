import { formatDate } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import type { Uuid } from '../../../core/api/api.models';
import { I18nService, TranslationParams } from '../../../core/i18n/i18n.service';
import { AppCardComponent, AppIconComponent } from '../../../shared/ui';
import { SKILL_LEVELS, type SkillDirectoryQuery, type SkillLevel } from '../models/skills.models';
import { SkillsApiService } from '../services/skills-api.service';
import { skillsText, type SkillsTextKey } from '../skills.i18n';

/** Skills directory: MANAGER sees the team, TRAINING sees everyone; filter by category, skill, level and name. */
@Component({
  selector: 'app-skills-directory-page',
  imports: [AppCardComponent, AppIconComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './skills-directory-page.component.html',
  styleUrl: './skills-directory-page.component.scss',
})
export class SkillsDirectoryPageComponent {
  private readonly api = inject(SkillsApiService);
  private readonly i18n = inject(I18nService);

  protected readonly levels = SKILL_LEVELS;
  protected readonly categoryId = signal<Uuid | ''>('');
  protected readonly skillId = signal<Uuid | ''>('');
  protected readonly level = signal<SkillLevel | ''>('');
  protected readonly search = signal('');
  private searchTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly debouncedSearch = signal('');

  protected readonly catalog = rxResource({ stream: () => this.api.catalog() });
  protected readonly categories = computed(() =>
    this.catalog.hasValue() ? this.catalog.value().categories : [],
  );
  protected readonly skillOptions = computed(() => {
    const categoryId = this.categoryId();
    return this.categories()
      .filter((c) => !categoryId || c.id === categoryId)
      .flatMap((c) => c.skills)
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  private readonly query = computed<SkillDirectoryQuery>(() => ({
    categoryId: this.categoryId() || undefined,
    skillId: this.skillId() || undefined,
    level: this.level() || undefined,
    q: this.debouncedSearch().trim() || undefined,
  }));
  protected readonly directory = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.api.directory(params),
  });
  protected readonly entries = computed(() =>
    this.directory.hasValue() ? this.directory.value().employees : [],
  );
  protected readonly subtitle = computed(() =>
    this.directory.hasValue() && this.directory.value().scope === 'TEAM'
      ? this.t('directorySubtitleTeam')
      : this.t('directorySubtitleAll'),
  );

  protected t(key: SkillsTextKey, params?: TranslationParams): string {
    return skillsText(this.i18n.locale(), key, params);
  }

  protected levelLabel(level: string): string {
    return this.t(('level.' + level) as SkillsTextKey);
  }

  protected date(value: string | null): string {
    return value ? formatDate(value, 'mediumDate', this.i18n.locale()) : this.t('notReviewed');
  }

  protected onCategory(event: Event): void {
    this.categoryId.set((event.target as HTMLSelectElement).value);
    this.skillId.set('');
  }

  protected onSkill(event: Event): void {
    this.skillId.set((event.target as HTMLSelectElement).value);
  }

  protected onLevel(event: Event): void {
    this.level.set((event.target as HTMLSelectElement).value as SkillLevel | '');
  }

  protected onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.search.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.debouncedSearch.set(value), 300);
  }
}
