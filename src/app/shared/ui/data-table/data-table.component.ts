import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  TemplateRef,
  booleanAttribute,
  computed,
  contentChildren,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { AppButtonComponent } from '../button/button.component';
import { AppIconComponent } from '../icon/icon.component';
import { AppCellDirective } from './table-cell.directive';
import { CellContext, TableColumn, TableMode, TableQuery, TableSort } from './table.models';

/**
 * The one table of the app.
 *
 * client mode: pass all rows; search, sort and pagination happen in the browser.
 * server mode: pass the current page + [totalItems]; react to (queryChange) and refetch.
 */
@Component({
  selector: 'app-data-table',
  imports: [NgTemplateOutlet, DecimalPipe, AppButtonComponent, AppIconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.scss',
})
export class AppDataTableComponent<T> {
  readonly rows = input<readonly T[] | null | undefined>([]);
  readonly columns = input.required<readonly TableColumn<T>[]>();
  readonly mode = input<TableMode>('client');
  readonly loading = input(false, { transform: booleanAttribute });
  /** Server mode: total rows across all pages. */
  readonly totalItems = input<number | null | undefined>(null);
  readonly pageIndex = input(0);
  readonly pageSize = input(10);
  readonly pageSizeOptions = input<readonly number[]>([10, 20, 50]);
  readonly paginated = input(true, { transform: booleanAttribute });
  readonly searchable = input(true, { transform: booleanAttribute });
  /** Defaults to the translated 'Search' when omitted. */
  readonly searchPlaceholder = input<string | undefined>(undefined);
  readonly searchDebounceMs = input(300);
  readonly initialSort = input<TableSort | null>(null);
  readonly rowClickable = input(false, { transform: booleanAttribute });
  readonly bordered = input(true, { transform: booleanAttribute });
  readonly dense = input(false, { transform: booleanAttribute });
  /** Rows for which this returns true are shown faded (for example inactive records). */
  readonly rowMuted = input<((row: T) => boolean) | null>(null);
  /** Defaults to the translated 'Nothing to show' when omitted. */
  readonly emptyTitle = input<string | undefined>(undefined);
  /** Defaults to the translated 'There are no records yet.' when omitted. */
  readonly emptyMessage = input<string | undefined>(undefined);
  /** Accessible table name. */
  readonly caption = input('');
  readonly trackBy = input<(row: T, index: number) => unknown>(
    (row, index) => (row as { id?: unknown } | null)?.id ?? index,
  );

  readonly rowClick = output<T>();
  readonly queryChange = output<TableQuery>();

  protected readonly i18n = inject(I18nService);

  private readonly cellDirectives = contentChildren<AppCellDirective<T>>(AppCellDirective);
  protected readonly templates = computed(() => {
    const map = new Map<string, TemplateRef<CellContext<T>>>();
    for (const cell of this.cellDirectives()) map.set(cell.column(), cell.template);
    return map;
  });

  protected readonly page = linkedSignal(() => this.pageIndex());
  protected readonly size = linkedSignal(() => this.pageSize());
  protected readonly sort = linkedSignal(() => this.initialSort());
  protected readonly searchInput = signal('');
  protected readonly searchTerm = signal('');
  private searchTimer: ReturnType<typeof setTimeout> | undefined;

  private readonly isServer = computed(() => this.mode() === 'server');

  private readonly processedRows = computed<readonly T[]>(() => {
    const rows = this.rows() ?? [];
    if (this.isServer()) return rows;
    const term = this.searchTerm().trim().toLowerCase();
    const columns = this.columns();
    let result = term
      ? rows.filter((row) =>
          columns.some(
            (col) =>
              col.searchable !== false &&
              this.display(this.cellValue(row, col)).toLowerCase().includes(term),
          ),
        )
      : [...rows];
    const sort = this.sort();
    const sortColumn = sort ? columns.find((c) => (c.sortKey ?? c.key) === sort.key) : undefined;
    if (sort && sortColumn) {
      const factor = sort.direction === 'asc' ? 1 : -1;
      result = result.sort(
        (a, b) =>
          factor * compareValues(this.cellValue(a, sortColumn), this.cellValue(b, sortColumn)),
      );
    }
    return result;
  });

  protected readonly total = computed(() =>
    this.isServer()
      ? (this.totalItems() ?? (this.rows() ?? []).length)
      : this.processedRows().length,
  );
  protected readonly pageCount = computed(() => Math.max(1, Math.ceil(this.total() / this.size())));
  protected readonly safePage = computed(() => Math.min(this.page(), this.pageCount() - 1));
  protected readonly visibleRows = computed<readonly T[]>(() => {
    const rows = this.processedRows();
    if (this.isServer() || !this.paginated()) return rows;
    const start = this.safePage() * this.size();
    return rows.slice(start, start + this.size());
  });
  protected readonly rangeStart = computed(() =>
    this.total() === 0 ? 0 : this.safePage() * this.size() + 1,
  );
  protected readonly rangeEnd = computed(() =>
    Math.min(this.total(), (this.safePage() + 1) * this.size()),
  );
  protected readonly skeletonRows = computed(() =>
    Array.from({ length: Math.min(this.size(), 6) }, (_, i) => i),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.searchTimer));
  }

  protected cellValue(row: T, column: TableColumn<T>): unknown {
    return column.value ? column.value(row) : (row as Record<string, unknown>)[column.key];
  }

  protected display(value: unknown): string {
    if (value === null || value === undefined || value === '') return '-';
    if (typeof value === 'boolean') return this.i18n.t(value ? 'common.yes' : 'common.no');
    return String(value);
  }

  protected cellClass(column: TableColumn<T>): string {
    return [
      column.align === 'end' ? 'is-end' : column.align === 'center' ? 'is-center' : '',
      column.hideBelow ? 'hide-below-' + column.hideBelow : '',
    ]
      .filter(Boolean)
      .join(' ');
  }

  protected ariaSort(column: TableColumn<T>): string | null {
    if (!column.sortable) return null;
    const sort = this.sort();
    if (!sort || sort.key !== (column.sortKey ?? column.key)) return 'none';
    return sort.direction === 'asc' ? 'ascending' : 'descending';
  }

  protected sortIcon(column: TableColumn<T>): 'arrow-up' | 'arrow-down' | 'arrow-up-down' {
    const state = this.ariaSort(column);
    return state === 'ascending'
      ? 'arrow-up'
      : state === 'descending'
        ? 'arrow-down'
        : 'arrow-up-down';
  }

  protected onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchInput.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.searchTerm.set(value);
      this.page.set(0);
      this.emitQuery();
    }, this.searchDebounceMs());
  }

  protected toggleSort(column: TableColumn<T>): void {
    if (!column.sortable) return;
    const key = column.sortKey ?? column.key;
    const current = this.sort();
    const next: TableSort | null =
      current?.key !== key
        ? { key, direction: 'asc' }
        : current.direction === 'asc'
          ? { key, direction: 'desc' }
          : null;
    this.sort.set(next);
    this.page.set(0);
    this.emitQuery();
  }

  protected goToPage(index: number): void {
    this.page.set(Math.max(0, Math.min(index, this.pageCount() - 1)));
    this.emitQuery();
  }

  protected onPageSizeChange(event: Event): void {
    this.size.set(Number((event.target as HTMLSelectElement).value));
    this.page.set(0);
    this.emitQuery();
  }

  protected onRowClick(row: T): void {
    if (this.rowClickable()) this.rowClick.emit(row);
  }

  protected onRowKeydown(event: KeyboardEvent, row: T): void {
    if (this.rowClickable() && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      this.rowClick.emit(row);
    }
  }

  private emitQuery(): void {
    this.queryChange.emit({
      pageIndex: this.page(),
      pageSize: this.size(),
      search: this.searchTerm().trim(),
      sort: this.sort(),
    });
  }
}

function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}
