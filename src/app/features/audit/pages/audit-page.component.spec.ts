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

type Wide = Record<string, unknown>;

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 3; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r, 0));
  }
}

describe('AuditPageComponent', () => {
  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('loads facets and events, then event detail', async () => {
    const fixture = TestBed.createComponent(AuditPageComponent);
    const http = TestBed.inject(HttpTestingController);
    const cmp = fixture.componentInstance as unknown as Wide;
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/audit/facets')).flush({
      eventTypes: ['EMPLOYEE_UPDATED'],
      entityTypes: ['Employee'],
      actorRoles: ['TRAINING'],
    });
    http.expectOne((r) => r.url.endsWith('/audit/events')).flush({ ...PAGE, content: [EVENT] });
    await settle(fixture);

    cmp['filter']('eventType', { target: { value: 'EMPLOYEE_UPDATED' } } as Event);
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/audit/events')).flush(PAGE);

    cmp['selectedId'].set('ev1');
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/audit/events/ev1')).flush({
      event: EVENT,
      beforeJson: null,
      afterJson: '{"name":"Ada"}',
    });
    expect(cmp['pretty'](null)).toBe('—');
    http.verify();
  });
});