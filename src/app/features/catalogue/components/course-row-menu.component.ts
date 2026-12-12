import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { AppIconComponent, IconName } from '../../../shared/ui';
import { CourseDto } from '../models/catalogue.models';

export type CourseMenuAction = 'edit' | 'assign' | 'open' | 'retire' | 'reactivate';

interface MenuItem {
  readonly action: CourseMenuAction;
  readonly label: string;
  readonly hint?: string;
  readonly icon: IconName;
  readonly tone?: 'danger';
  readonly separatorBefore?: boolean;
}

/** Keep in step with the .menu width in the styles below. */
const MENU_WIDTH = 248;

/**
 * "⋯" menu on a catalogue row (Training role). Keeps rare or risky actions such as retiring a
 * course out of the row. The panel uses the native Popover API so it renders in the top layer,
 * above the glass card and its backdrop filter.
 */
@Component({
  selector: 'app-course-row-menu',
  imports: [AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'close(true)',
    '(document:click)': 'onDocumentClick($event)',
  },
  template: `
    <button
      #trigger
      type="button"
      class="trigger"
      aria-haspopup="menu"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="menuId"
      [attr.aria-label]="'More actions for ' + course().courseCode"
      (click)="toggle()"
    >
      <span aria-hidden="true">⋯</span>
    </button>
    <div
      #panel
      popover="manual"
      class="menu"
      role="menu"
      [id]="menuId"
      [attr.aria-label]="course().courseCode + ' actions'"
      [style.top.px]="pos().top"
      [style.left.px]="pos().left"
      (keydown)="onKeydown($event)"
    >
      @for (item of items(); track item.action) {
        @if (item.separatorBefore) {
          <div class="sep" role="separator"></div>
        }
        <button
          type="button"
          role="menuitem"
          class="item"
          [class.item--danger]="item.tone === 'danger'"
          (click)="choose(item.action)"
        >
          <app-icon [name]="item.icon" [size]="16" />
          <span class="item__text">
            <span>{{ item.label }}</span>
            @if (item.hint) {
              <small>{{ item.hint }}</small>
            }
          </span>
        </button>
      }
    </div>
  `,
  styles: `
    @use 'styles/mixins' as *;
    :host {
      display: inline-flex;
    }
    .trigger {
      display: inline-grid;
      place-items: center;
      width: 2rem;
      height: 2rem;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-subtle);
      background: transparent;
      color: var(--text-secondary);
      font-size: 1.125rem;
      line-height: 1;
      cursor: pointer;
      transition: background var(--duration-base) var(--ease-standard);
    }
    .trigger:hover,
    .trigger[aria-expanded='true'] {
      background: var(--bg-surface-subtle);
      color: var(--text-primary);
    }
    .trigger:focus-visible {
      outline: 2px solid var(--color-primary);
      outline-offset: 2px;
    }
    .menu {
      position: fixed;
      inset: auto;
      margin: 0;
      width: 248px;
      padding: var(--space-1);
      border: 0;
      color: var(--text-primary);
      @include glass(strong);
      border-radius: var(--radius-lg);
      box-shadow: var(--glass-highlight), var(--shadow-lg);
    }
    .menu:popover-open {
      display: flex;
      flex-direction: column;
      animation: tf-menu-in var(--duration-base) var(--ease-standard);
    }
    .item {
      display: flex;
      align-items: flex-start;
      gap: var(--space-2);
      width: 100%;
      padding: var(--space-2) var(--space-3);
      border: 0;
      border-radius: var(--radius-md);
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: var(--text-sm);
      text-align: start;
      cursor: pointer;
    }
    .item app-icon {
      margin-top: 2px;
      color: var(--text-secondary);
    }
    .item:hover,
    .item:focus-visible {
      outline: none;
      background: color-mix(in srgb, var(--color-primary) 10%, transparent);
    }
    .item__text {
      display: flex;
      flex-direction: column;
    }
    .item__text small {
      font-size: var(--text-xs);
      color: var(--text-secondary);
    }
    .item--danger,
    .item--danger app-icon {
      color: var(--color-danger);
    }
    .item--danger:hover,
    .item--danger:focus-visible {
      background: color-mix(in srgb, var(--color-danger) 10%, transparent);
    }
    .sep {
      height: 1px;
      margin: var(--space-1) var(--space-2);
      background: var(--border-subtle);
    }
    @keyframes tf-menu-in {
      from {
        opacity: 0;
        transform: translateY(-4px);
      }
    }
  `,
})
export class CourseRowMenuComponent {
  private static nextId = 0;

  readonly course = input.required<CourseDto>();
  readonly action = output<CourseMenuAction>();

  protected readonly menuId = 'course-menu-' + CourseRowMenuComponent.nextId++;
  protected readonly open = signal(false);
  protected readonly pos = signal({ top: 0, left: 0 });

  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');

  protected readonly items = computed<readonly MenuItem[]>(() => {
    const c = this.course();
    const list: MenuItem[] = [{ action: 'edit', label: 'Edit details', icon: 'file-text' }];
    if (c.active) list.push({ action: 'assign', label: 'Assign to employees', icon: 'users' });
    if (c.externalUrl)
      list.push({ action: 'open', label: 'Open provider page', icon: 'external-link' });
    list.push(
      c.active
        ? {
            action: 'retire',
            label: 'Retire course…',
            hint: 'Close to new enrolment',
            icon: 'lock',
            tone: 'danger',
            separatorBefore: true,
          }
        : {
            action: 'reactivate',
            label: 'Reactivate course',
            hint: 'Open for enrolment again',
            icon: 'sync',
            separatorBefore: true,
          },
    );
    return list;
  });

  protected toggle(): void {
    if (this.open()) {
      this.close(true);
      return;
    }
    const rect = this.trigger().nativeElement.getBoundingClientRect();
    const left = Math.max(8, Math.min(rect.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - 8));
    const below = rect.bottom + 6;
    // Flip above the trigger when the menu would run off the bottom of the window.
    const top = below + 230 > window.innerHeight ? Math.max(8, rect.top - 6 - 230) : below;
    this.pos.set({ top, left });
    this.panel().nativeElement.showPopover();
    this.open.set(true);
    window.addEventListener('scroll', this.onScroll, { capture: true, once: true });
    window.addEventListener('resize', this.onScroll, { once: true });
    queueMicrotask(() => this.menuItems()[0]?.focus());
  }

  protected close(returnFocus: boolean): void {
    if (!this.open()) return;
    this.open.set(false);
    this.panel().nativeElement.hidePopover();
    window.removeEventListener('scroll', this.onScroll, { capture: true });
    window.removeEventListener('resize', this.onScroll);
    if (returnFocus) this.trigger().nativeElement.focus();
  }

  protected choose(action: CourseMenuAction): void {
    this.close(false);
    this.action.emit(action);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const items = this.menuItems();
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    const move = (to: number) => {
      event.preventDefault();
      items[(to + items.length) % items.length]?.focus();
    };
    if (event.key === 'ArrowDown') move(index + 1);
    else if (event.key === 'ArrowUp') move(index - 1);
    else if (event.key === 'Home') move(0);
    else if (event.key === 'End') move(items.length - 1);
    else if (event.key === 'Tab') this.close(false);
  }

  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node | null;
    if (!this.open() || !target) return;
    if (
      this.trigger().nativeElement.contains(target) ||
      this.panel().nativeElement.contains(target)
    ) {
      return;
    }
    this.close(false);
  }

  private readonly onScroll = () => this.close(false);

  private menuItems(): HTMLButtonElement[] {
    return Array.from(
      this.panel().nativeElement.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'),
    );
  }
}
