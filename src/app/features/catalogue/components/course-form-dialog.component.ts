import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { AppButtonComponent, AppModalComponent, ToastService } from '../../../shared/ui';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { CourseDto, PROVIDER_LABELS, ProviderCode } from '../models/catalogue.models';
import { CatalogueApiService, CourseWriteRequest } from '../services/catalogue-api.service';

interface CourseForm {
  courseCode: string;
  title: string;
  description: string;
  category: string;
  provider: ProviderCode;
  durationHours: string;
  paid: boolean;
  costEur: string;
  externalUrl: string;
}

const EMPTY: CourseForm = {
  courseCode: '',
  title: '',
  description: '',
  category: '',
  provider: 'IFCAM',
  durationHours: '',
  paid: false,
  costEur: '',
  externalUrl: '',
};

/** AT10: Training creates or edits a course. Code and provider are immutable after creation. */
@Component({
  selector: 'app-course-form-dialog',
  imports: [AppButtonComponent, AppModalComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      size="lg"
      [open]="open()"
      [title]="
        course()
          ? ('catalogue.form.editTitle' | t: { code: course()!.courseCode })
          : ('catalogue.form.newTitle' | t)
      "
      [description]="'catalogue.form.description' | t"
      (closed)="closed.emit()"
    >
      <form class="stack" (submit)="$event.preventDefault(); save()">
        <div class="form-row">
          <div class="field">
            <label class="field__label" for="cf-code">{{ 'catalogue.form.courseCode' | t }}</label>
            <input
              id="cf-code"
              class="input"
              maxlength="32"
              [disabled]="!!course()"
              [value]="form().courseCode"
              (input)="patch('courseCode', $event)"
            />
          </div>
          <div class="field">
            <label class="field__label" for="cf-provider">{{ 'common.provider' | t }}</label>
            <select
              id="cf-provider"
              class="select"
              [disabled]="!!course()"
              [value]="form().provider"
              (change)="patch('provider', $event)"
            >
              @for (p of providers; track p) {
                <option [value]="p">{{ providerLabels[p] }}</option>
              }
            </select>
          </div>
        </div>
        <div class="field">
          <label class="field__label" for="cf-title">{{ 'common.title' | t }}</label>
          <input
            id="cf-title"
            class="input"
            maxlength="500"
            [value]="form().title"
            (input)="patch('title', $event)"
          />
        </div>
        <div class="field">
          <label class="field__label" for="cf-desc">{{ 'common.description' | t }}</label>
          <textarea
            id="cf-desc"
            class="input"
            rows="3"
            maxlength="4000"
            [value]="form().description"
            (input)="patch('description', $event)"
          ></textarea>
        </div>
        <div class="form-row">
          <div class="field">
            <label class="field__label" for="cf-category">{{ 'common.category' | t }}</label>
            <input
              id="cf-category"
              class="input"
              maxlength="64"
              [value]="form().category"
              (input)="patch('category', $event)"
            />
          </div>
          <div class="field">
            <label class="field__label" for="cf-hours">{{ 'catalogue.form.estimatedHours' | t }}</label>
            <input
              id="cf-hours"
              class="input"
              type="number"
              min="0"
              step="0.5"
              [value]="form().durationHours"
              (input)="patch('durationHours', $event)"
            />
          </div>
        </div>
        <div class="form-row">
          <label class="field cluster" for="cf-paid">
            <input
              id="cf-paid"
              type="checkbox"
              [checked]="form().paid"
              (change)="togglePaid($event)"
            />
            <span class="field__label">{{ 'catalogue.form.paidCourse' | t }}</span>
          </label>
          @if (form().paid) {
            <div class="field">
              <label class="field__label" for="cf-cost">{{ 'common.costEur' | t }}</label>
              <input
                id="cf-cost"
                class="input"
                type="number"
                min="0"
                step="0.01"
                [value]="form().costEur"
                (input)="patch('costEur', $event)"
              />
            </div>
          }
        </div>
        <div class="field">
          <label class="field__label" for="cf-url">{{ 'catalogue.form.externalUrl' | t }}</label>
          <input
            id="cf-url"
            class="input"
            type="url"
            maxlength="2048"
            [value]="form().externalUrl"
            (input)="patch('externalUrl', $event)"
          />
        </div>
      </form>
      <div modal-footer class="cluster">
        <button appButton variant="ghost" type="button" (click)="closed.emit()">{{ 'common.cancel' | t }}</button>
        <button appButton type="button" [loading]="saving()" [disabled]="!valid()" (click)="save()">
          {{ (course() ? 'common.saveChanges' : 'catalogue.form.create') | t }}
        </button>
      </div>
    </app-modal>
  `,
})
export class CourseFormDialogComponent {
  private readonly api = inject(CatalogueApiService);
  private readonly toasts = inject(ToastService);
  private readonly i18n = inject(I18nService);

  readonly open = input(false);
  /** null = create. */
  readonly course = input<CourseDto | null>(null);
  readonly closed = output<void>();
  readonly saved = output<CourseDto>();

  protected readonly providers = Object.keys(PROVIDER_LABELS) as ProviderCode[];
  protected readonly providerLabels = PROVIDER_LABELS;
  protected readonly form = signal<CourseForm>({ ...EMPTY });
  protected readonly saving = signal(false);

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const c = this.course();
      this.form.set(
        c
          ? {
              courseCode: c.courseCode,
              title: c.title,
              description: c.description ?? '',
              category: c.category ?? '',
              provider: c.provider,
              durationHours: c.durationHours === null ? '' : String(c.durationHours),
              paid: c.paid,
              costEur: c.costEur === null ? '' : String(c.costEur),
              externalUrl: c.externalUrl ?? '',
            }
          : { ...EMPTY },
      );
    });
  }

  protected valid(): boolean {
    const f = this.form();
    return (
      f.courseCode.trim() !== '' &&
      f.title.trim() !== '' &&
      f.category.trim() !== '' &&
      f.externalUrl.trim() !== '' &&
      (!f.paid || Number(f.costEur) > 0)
    );
  }

  protected patch(key: keyof CourseForm, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.form.update((f) => ({ ...f, [key]: value }));
  }

  protected togglePaid(event: Event): void {
    const paid = (event.target as HTMLInputElement).checked;
    this.form.update((f) => ({ ...f, paid }));
  }

  protected save(): void {
    if (!this.valid() || this.saving()) return;
    const f = this.form();
    const body: CourseWriteRequest = {
      courseCode: f.courseCode.trim(),
      title: f.title.trim(),
      description: f.description.trim() || null,
      category: f.category.trim(),
      provider: f.provider,
      durationHours: f.durationHours === '' ? null : Number(f.durationHours),
      paid: f.paid,
      costEur: f.paid ? Number(f.costEur) : 0,
      externalUrl: f.externalUrl.trim(),
    };
    const c = this.course();
    this.saving.set(true);
    (c ? this.api.updateCourse(c.id, body) : this.api.createCourse(body)).subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.toasts.success(
          this.i18n.t(c ? 'catalogue.form.updated' : 'catalogue.form.created'),
          saved.courseCode + ' · ' + saved.title,
        );
        this.saved.emit(saved);
      },
      error: () => this.saving.set(false),
    });
  }
}
