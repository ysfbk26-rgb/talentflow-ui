import { TestBed } from '@angular/core/testing';
import { AppDataTableComponent } from './data-table.component';
import { TableColumn } from './table.models';

interface Row {
  id: number;
  name: string;
}

describe('AppDataTableComponent', () => {
  beforeEach(() => {
    // Pin English so the pager text does not depend on the runner's language or another spec.
    localStorage.setItem('talentflow.locale', 'en');
    TestBed.resetTestingModule();
  });

  it('paginates client-side rows', async () => {
    const fixture = TestBed.createComponent(AppDataTableComponent<Row>);
    const rows: Row[] = Array.from({ length: 25 }, (_, i) => ({ id: i, name: 'Row ' + i }));
    const columns: TableColumn<Row>[] = [{ key: 'name', header: 'Name', sortable: true }];
    fixture.componentRef.setInput('rows', rows);
    fixture.componentRef.setInput('columns', columns);
    fixture.componentRef.setInput('pageSize', 10);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelectorAll('tbody tr').length).toBe(10);
    expect(element.textContent).toContain('of 25');
  });
});
