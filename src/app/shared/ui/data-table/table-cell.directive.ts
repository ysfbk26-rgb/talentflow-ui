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
  readonly column = input.required<string>({ alias: 'appCell' });
  readonly rowsType = input<readonly T[] | null | undefined>(undefined, { alias: 'appCellOf' });
  readonly template = inject<TemplateRef<CellContext<T>>>(TemplateRef);

  static ngTemplateContextGuard<T>(_dir: AppCellDirective<T>, ctx: unknown): ctx is CellContext<T> {
    return true;
  }
}
