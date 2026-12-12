import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import type { BusinessParameterDto } from '../models/compliance.models';
import { stubHtmlDialog } from '../../catalogue/testing/dialog-polyfills';
import { KPI_OVERVIEW_FIXTURE } from '../utils/kpi-overview.fixture';
import { CompliancePageComponent } from './compliance-page.component';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

const PARAM: BusinessParameterDto = {
  key: 'threshold',
  value: '10',
  defaultValue: '5',
  valueType: 'INTEGER',
  description: 'Threshold',
  category: 'compliance',
  minValue: null,
  maxValue: null,
  editable: true,
  modified: false,
  updatedAt: null,
  updatedBy: null,
};

const AUTH_STUB = {
  hasRole: (...roles: string[]) => roles.length === 0 || roles.includes('TRAINING'),
  user: () => ({ employee: { id: 'e1', fullName: 'Ada' }, email: 'a@b.c' }),
  isAuthenticated: () => true,
  activeRole: () => 'TRAINING',
};

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 4; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
  }
}

describe('CompliancePageComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    localStorage.setItem('talentflow.locale', 'en');
    stubHtmlDialog();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: AUTH_STUB },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function createAndFlushInitial() {
    const fixture = TestBed.createComponent(CompliancePageComponent);
    await settle(fixture);
    drainHttp(http);
    await settle(fixture);
    return { fixture, cmp: fixture.componentInstance };
  }

  function drainHttp(ctrl: HttpTestingController): void {
    for (const req of ctrl.match(() => true)) {
      if (req.cancelled) continue;
      const url = req.request.url;
      if (url.includes('/kpis/overview')) {
        req.flush(KPI_OVERVIEW_FIXTURE);
      } else if (url.includes('/learning-paths')) {
        req.flush([]);
      } else if (url.includes('/pifor-rules') || url.includes('/parameters') || url.includes('/business-units')) {
        req.flush([]);
      } else if (url.includes('/export.csv')) {
        req.flush(new Blob(['id']));
      } else {
        req.flush(PAGE);
      }
    }
  }

  it('loads overview, obligations and business units', async () => {
    const { cmp } = await createAndFlushInitial();
    expect(cmp).toBeInstanceOf(CompliancePageComponent);
    expect(() => http.verify()).not.toThrow();
  }, 20_000);

  it('switches tabs and mutates parameters', async () => {
    const { fixture, cmp } = await createAndFlushInitial();
    const call = (method: string, ...args: unknown[]) =>
      (cmp as unknown as Record<string, (...a: unknown[]) => unknown>)[method](...args);

    call('setTab', 'paths');
    await settle(fixture);
    http
      .expectOne((r) => r.url.includes('/compliance/learning-paths/progress'))
      .flush([]);

    call('setTab', 'rules');
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/pifor-rules')).flush([]);
    http.expectOne((r) => r.url.includes('/parameters')).flush([PARAM]);

    call('onQueryChange', { pageIndex: 2, pageSize: 5, search: 'ada' });
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/compliance/obligations')).flush(PAGE);

    call('onFilter', 'complianceState', { target: { value: 'AT_RISK' } } as unknown as Event);
    call('onFilter', 'source', { target: { value: 'PIFOR' } } as unknown as Event);
    call('onFilter', 'businessUnitId', { target: { value: 'bu1' } } as unknown as Event);
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/compliance/obligations')).flush(PAGE);

    expect(call('sourceLabel', 'PIFOR')).toBe('PIFOR');
    expect(call('draftValue', PARAM)).toBe('10');
    call('onDraft', PARAM, { target: { value: '12' } } as unknown as Event);
    expect(call('inputType', PARAM)).toBe('number');
    expect(call('inputType', { ...PARAM, valueType: 'DATE' })).toBe('date');

    call('save', PARAM);
    http
      .expectOne((r) => r.method === 'PUT' && r.url.includes('/parameters/threshold'))
      .flush(PARAM);
    await settle(fixture);
    drainHttp(http);

    call('reset', PARAM);
    http
      .expectOne((r) => r.method === 'POST' && r.url.includes('/parameters/threshold/reset'))
      .flush(PARAM);
    await settle(fixture);
    drainHttp(http);

    call('save', PARAM);
    http
      .expectOne((r) => r.method === 'PUT' && r.url.includes('/parameters/threshold'))
      .flush('err', { status: 400, statusText: 'Bad' });
    await settle(fixture);

    call('recompute');
    http
      .expectOne((r) => r.method === 'POST' && r.url.includes('/compliance/recompute'))
      .flush({ obligations: 1, activeEmployees: 2, referenceDate: '2026-01-01' });
    await settle(fixture);
    drainHttp(http);

    call('recompute');
    http
      .expectOne((r) => r.method === 'POST' && r.url.includes('/compliance/recompute'))
      .flush('err', { status: 500, statusText: 'Server Error' });
    await settle(fixture);

    call('exportCsv');
    http
      .expectOne((r) => r.url.includes('/export.csv'))
      .flush(new Blob(['id']));
    await settle(fixture);

    call('exportCsv');
    const errExport = http.expectOne((r) => r.url.includes('/export.csv'));
    errExport.error(new ProgressEvent('error'), { status: 500, statusText: 'Server Error' });
    await settle(fixture);
    drainHttp(http);
  }, 30_000);
});