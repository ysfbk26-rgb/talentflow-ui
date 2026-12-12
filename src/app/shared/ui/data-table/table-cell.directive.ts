import { Directive, TemplateRef, inject, input } from '@angular/core';
import { CellContext } from './table.models';

/**
 * Custom cell template for one column of <app-data-table>:
 *   <ng-template appCell="status" [appCellOf]="rows()" let-row>
 *     <app-status-pill [status]="row.status" />
 *   </ng-template>
 * [appCellOf] is optional and only gives "row" its type in the template.
 */
@Directive({ selector: 'ng-template[appCell]' })
export class AppCellDirective<T = unknown> {
  /** Column key: bound by the `appCell` attribute. */
  readonly appCell = input.required<string>();
  /** Optional rows, only used to type the template context: bound by `[appCellOf]`. */
  readonly appCellOf = input<readonly T[] | null | undefined>(undefined);
  /** Stable names used by <app-data-table>. */
  readonly column = this.appCell;
  readonly rowsType = this.appCellOf;
  readonly template = inject<TemplateRef<CellContext<T>>>(TemplateRef);

  static ngTemplateContextGuard<T>(_dir: AppCellDirective<T>, ctx: unknown): ctx is CellContext<T> {
    return true;
  }
}
