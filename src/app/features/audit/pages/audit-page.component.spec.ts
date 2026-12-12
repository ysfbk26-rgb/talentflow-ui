import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { AuditEventDto } from '../models/audit.models';
import { AuditPageComponent } from './audit-page.component';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

const EVENT: AuditEventDto = {
  id: 'ev1',
  occurredAt: '2026-01-01T00:00:00Z',
  actorEmail: 'ada@example.invalid',
  actorRole: 'TRAINING',
  eventType: 'EMPLOYEE_UPDATED',
  entityType: 'Employee',
  entityId: 'e1',
  sourceFile: null,
  sourceRow: null,
  message: 'Updated',
  correlationId: null,
};

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 4; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
  }
}

function call(cmp: unknown, method: string, ...args: unknown[]): unknown {
  return (cmp as Record<string, (...a: unknown[]) => unknown>)[method](...args);
}

function sigSet(cmp: unknown, name: string, value: unknown): void {
  (cmp as Record<string, { set: (v: unknown) => void }>)[name].set(value);
}

const isGetEventList = (r: { method: string; url: string }) =>
  r.method === 'GET' && /\/audit\/events(\?|$)/.test(r.url);

describe('AuditPageComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('loads facets and events, then event detail', async () => {
    const fixture = TestBed.createComponent(AuditPageComponent);
    const cmp = fixture.componentInstance;
    fixture.detectChanges();
    http.expectOne((r) => r.url.endsWith('/audit/facets')).flush({
      eventTypes: ['EMPLOYEE_UPDATED'],
      entityTypes: ['Employee'],
      actorRoles: ['TRAINING'],
    });
    http.expectOne((r) => isGetEventList(r)).flush({ ...PAGE, content: [EVENT] });
    await settle(fixture);

    call(cmp, 'filter', 'eventType', { target: { value: 'EMPLOYEE_UPDATED' } } as unknown as Event);
    await settle(fixture);
    http.expectOne((r) => isGetEventList(r)).flush(PAGE);

    sigSet(cmp, 'selectedId', 'ev1');
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/audit/events/ev1')).flush({
      event: EVENT,
      beforeJson: null,
      afterJson: '{"name":"Ada"}',
    });
    expect(call(cmp, 'pretty', null)).toBe('—');
    http.verify();
  });
});