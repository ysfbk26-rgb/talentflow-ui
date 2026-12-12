import { formatDate } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import type { Uuid } from '../../../core/api/api.models';
import { I18nService, TranslationParams } from '../../../core/i18n/i18n.service';
import { AppIconComponent, ToastService } from '../../../shared/ui';
import {
  SKILL_LEVELS,
  type EmployeeSkillsResponse,
  type SkillDto,
  type SkillLevel,
} from '../models/skills.models';
import { SkillsApiService } from '../services/skills-api.service';
import { skillsText, type SkillsTextKey } from '../skills.i18n';

/** skillId -> level for every skill on the board. */
export type SkillBoard = Readonly<Record<Uuid, SkillLevel>>;

interface BoardSkill extends SkillDto {
  readonly categoryName: string;
}

const DRAG_TYPE = 'text/plain';

function boardOf(response: EmployeeSkillsResponse | undefined): SkillBoard {
  const board: Record<Uuid, SkillLevel> = {};
  for (const skill of response?.skills ?? []) {
    board[skill.skillId] = skill.proficiencyLevel;
  }
  return board;
}

function sameBoard(a: SkillBoard, b: SkillBoard): boolean {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
}

/**
 * MySkills: a drag-and-drop board where every employee places catalog skills in Training, Practical, Master or
 * Expert. Native HTML5 drag and drop (SSR-safe, no extra package) plus a tap fallback that opens a level picker.
 * Edits stay local until Submit saves the whole board in one PUT; Reset returns to the last saved board.
 */
@Component({
  selector: 'app-my-skills-page',
  imports: [AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-skills-page.component.html',
  styleUrl: './my-skills-page.component.scss',
})
export class MySkillsPageComponent {
  private readonly api = inject(SkillsApiService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  protected readonly levels = SKILL_LEVELS;

  protected readonly catalog = rxResource({ stream: () => this.api.catalog() });
  protected readonly mine = rxResource({ stream: () => this.api.mySkills() });

  /** Last board confirmed by the server. */
  protected readonly saved = linkedSignal<SkillBoard>(() =>
    this.mine.hasValue() ? boardOf(this.mine.value()) : {},
  );
  /** Board being edited; follows the saved board until the user moves a skill. */
  protected readonly board = linkedSignal<SkillBoard>(() => this.saved());
  protected readonly reviewedAt = linkedSignal<string | null>(() =>
    this.mine.hasValue() ? this.mine.value().skillsReviewedAt : null,
  );

  /** Custom skills created on this page before the catalog is reloaded. */
  private readonly addedSkills = signal<readonly SkillDto[]>([]);
  protected readonly activeCategoryId = linkedSignal<Uuid | null>(() =>
    this.catalog.hasValue() ? (this.catalog.value().categories[0]?.id ?? null) : null,
  );
  protected readonly filter = signal('');
  protected readonly newSkillName = signal('');
  protected readonly pickerFor = signal<Uuid | null>(null);
  protected readonly dragging = signal<Uuid | null>(null);
  protected readonly dragOver = signal<SkillLevel | 'STAGING' | null>(null);
  protected readonly saving = signal(false);
  protected readonly reviewing = signal(false);
  protected readonly adding = signal(false);

  protected readonly categories = computed(() =>
    this.catalog.hasValue() ? this.catalog.value().categories : [],
  );

  /** Every known skill by id, catalog plus the custom skills added here. */
  private readonly skillIndex = computed(() => {
    const index = new Map<Uuid, BoardSkill>();
    const names = new Map<Uuid, string>();
    for (const category of this.categories()) {
      names.set(category.id, category.name);
      for (const skill of category.skills) {
        index.set(skill.id, { ...skill, categoryName: category.name });
      }
    }
    for (const skill of this.addedSkills()) {
      if (!index.has(skill.id)) {
        index.set(skill.id, { ...skill, categoryName: names.get(skill.categoryId) ?? '' });
      }
    }
    if (this.mine.hasValue()) {
      for (const s of this.mine.value().skills) {
        if (!index.has(s.skillId)) {
          index.set(s.skillId, {
            id: s.skillId,
            name: s.skillName,
            categoryId: s.categoryId,
            categoryName: s.categoryName,
            custom: false,
          });
        }
      }
    }
    return index;
  });

  protected readonly assignedPerCategory = computed(() => {
    const counts = new Map<Uuid, number>();
    const index = this.skillIndex();
    for (const id of Object.keys(this.board())) {
      const categoryId = index.get(id)?.categoryId;
      if (categoryId) counts.set(categoryId, (counts.get(categoryId) ?? 0) + 1);
    }
    return counts;
  });

  /** Unassigned skills of the active category, narrowed by the filter. */
  protected readonly staged = computed(() => {
    const categoryId = this.activeCategoryId();
    const needle = this.filter().trim().toLowerCase();
    const board = this.board();
    return [...this.skillIndex().values()]
      .filter((s) => s.categoryId === categoryId && board[s.id] === undefined)
      .filter((s) => needle === '' || s.name.toLowerCase().includes(needle))
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  protected readonly activeCategoryEmpty = computed(() => {
    const categoryId = this.activeCategoryId();
    const board = this.board();
    return ![...this.skillIndex().values()].some(
      (s) => s.categoryId === categoryId && board[s.id] === undefined,
    );
  });

  /** Skills of each column, all categories together, alphabetically. */
  protected readonly columns = computed(() => {
    const index = this.skillIndex();
    const result: Record<SkillLevel, BoardSkill[]> = {
      TRAINING: [],
      PRACTICAL: [],
      MASTER: [],
      EXPERT: [],
    };
    for (const [id, level] of Object.entries(this.board())) {
      const skill = index.get(id);
      if (skill) result[level].push(skill);
    }
    for (const level of SKILL_LEVELS) {
      result[level].sort((a, b) => a.name.localeCompare(b.name));
    }
    return result;
  });

  protected readonly dirty = computed(() => !sameBoard(this.board(), this.saved()));
  protected readonly notLinked = computed(() => this.statusOf(this.mine.error()) === 409);
  protected readonly loadFailed = computed(
    () => !!this.catalog.error() || (!!this.mine.error() && !this.notLinked()),
  );
  protected readonly loading = computed(
    () =>
      (this.catalog.isLoading() && !this.catalog.hasValue()) ||
      (this.mine.isLoading() && !this.mine.hasValue()),
  );
  protected readonly pickerSkill = computed(() => {
    const id = this.pickerFor();
    return id ? (this.skillIndex().get(id) ?? null) : null;
  });

  protected t(key: SkillsTextKey, params?: TranslationParams): string {
    return skillsText(this.i18n.locale(), key, params);
  }

  protected reviewedLabel(): string {
    const at = this.reviewedAt();
    return at
      ? this.t('reviewedOn', { date: formatDate(at, 'mediumDate', this.i18n.locale()) })
      : this.t('notReviewed');
  }

  protected selectCategory(id: Uuid): void {
    this.activeCategoryId.set(id);
    this.pickerFor.set(null);
  }

  /** Puts a skill in a column, or moves it there from another column. */
  protected assign(skillId: Uuid, level: SkillLevel): void {
    this.board.update((board) =>
      board[skillId] === level ? board : { ...board, [skillId]: level },
    );
    this.pickerFor.set(null);
  }

  protected remove(skillId: Uuid): void {
    this.board.update((board) => {
      if (board[skillId] === undefined) return board;
      const next = { ...board };
      delete next[skillId];
      return next;
    });
  }

  protected togglePicker(skillId: Uuid): void {
    this.pickerFor.update((current) => (current === skillId ? null : skillId));
  }

  protected onDragStart(event: DragEvent, skillId: Uuid): void {
    event.dataTransfer?.setData(DRAG_TYPE, skillId);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
    this.dragging.set(skillId);
    this.pickerFor.set(null);
  }

  protected onDragEnd(): void {
    this.dragging.set(null);
    this.dragOver.set(null);
  }

  protected onDragOver(event: DragEvent, target: SkillLevel | 'STAGING'): void {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    if (this.dragOver() !== target) this.dragOver.set(target);
  }

  protected onDragLeave(event: DragEvent, target: SkillLevel | 'STAGING'): void {
    const related = event.relatedTarget as Node | null;
    const zone = event.currentTarget as HTMLElement | null;
    if (zone && related && zone.contains(related)) return;
    if (this.dragOver() === target) this.dragOver.set(null);
  }

  protected onDrop(event: DragEvent, target: SkillLevel | 'STAGING'): void {
    event.preventDefault();
    const skillId = event.dataTransfer?.getData(DRAG_TYPE) || this.dragging();
    this.onDragEnd();
    if (!skillId || !this.skillIndex().has(skillId)) return;
    if (target === 'STAGING') {
      this.remove(skillId);
    } else {
      this.assign(skillId, target);
    }
  }

  protected onFilter(event: Event): void {
    this.filter.set((event.target as HTMLInputElement).value);
  }

  protected onNewSkillName(event: Event): void {
    this.newSkillName.set((event.target as HTMLInputElement).value);
  }

  protected addCustomSkill(): void {
    const name = this.newSkillName().trim();
    const categoryId = this.activeCategoryId();
    if (!name || !categoryId || this.adding()) return;
    this.adding.set(true);
    this.api.createCustom({ categoryId, name }).subscribe({
      next: (skill) => {
        this.addedSkills.update((list) => [...list, skill]);
        this.newSkillName.set('');
        this.adding.set(false);
        if (skill.categoryId !== categoryId) this.activeCategoryId.set(skill.categoryId);
        this.toast.success(this.t('addedSkill'), skill.name);
      },
      error: () => this.adding.set(false),
    });
  }

  protected reset(): void {
    this.board.set(this.saved());
    this.pickerFor.set(null);
  }

  protected submit(): void {
    if (!this.dirty() || this.saving()) return;
    this.saving.set(true);
    const skills = Object.entries(this.board()).map(([skillId, proficiencyLevel]) => ({
      skillId,
      proficiencyLevel,
    }));
    this.api.saveMySkills({ skills }).subscribe({
      next: (response) => {
        this.saved.set(boardOf(response));
        this.reviewedAt.set(response.skillsReviewedAt);
        this.saving.set(false);
        this.toast.success(this.t('saved'), this.t('savedMessage'));
      },
      error: () => this.saving.set(false),
    });
  }

  protected markReviewed(): void {
    if (this.reviewing()) return;
    this.reviewing.set(true);
    this.api.markReviewed().subscribe({
      next: (response) => {
        this.reviewedAt.set(response.skillsReviewedAt);
        this.reviewing.set(false);
        this.toast.success(this.t('reviewed'), this.reviewedLabel());
      },
      error: () => this.reviewing.set(false),
    });
  }

  protected reload(): void {
    this.catalog.reload();
    this.mine.reload();
  }

  private statusOf(error: unknown): number | undefined {
    const e = error as { status?: number; cause?: { status?: number } } | undefined;
    return e?.status ?? e?.cause?.status;
  }
}
