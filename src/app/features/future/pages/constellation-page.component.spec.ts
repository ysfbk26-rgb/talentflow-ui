import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { FutureModeService } from '../../../core/future/future-mode.service';
import type { GapDto, StarDto } from '../models/future.models';
import {
  MOCK_CONSTELLATION,
  authServiceStub,
  settle,
  stubCanvasAndRaf,
  stubMatchMedia,
} from '../testing/future-spec.helpers';
import { ConstellationPageComponent } from './constellation-page.component';

type ConstellationHost = {
  select(star: StarDto, fly: boolean): void;
  resetView(): void;
  toggleSkill(id: string): void;
  onQuery(e: Event): void;
  chartPath(star: StarDto): void;
  closeGap(gap: GapDto): void;
  back(): void;
  firstName(name: string | undefined): string;
  pct(v: number): number;
  hueOf(skill: string | undefined): number;
  familyLabel(id: string): string;
  onPointerDown(e: PointerEvent): void;
  onPointerMove(e: PointerEvent): void;
  onPointerUp(e: PointerEvent): void;
  onWheel(e: WheelEvent): void;
};

describe('ConstellationPageComponent', () => {
  let http: HttpTestingController;
  let cancelRaf: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    stubMatchMedia(true);
    cancelRaf = stubCanvasAndRaf().cancelRaf;
    TestBed.configureTestingModule({
      imports: [ConstellationPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceStub() },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    cancelRaf.mockClear();
  });

  async function createLoaded(): Promise<{
    fixture: ReturnType<typeof TestBed.createComponent<ConstellationPageComponent>>;
    cmp: ConstellationHost;
  }> {
    const fixture = TestBed.createComponent(ConstellationPageComponent);
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/ai/constellation')).flush(MOCK_CONSTELLATION);
    await settle(fixture);
    const canvas = fixture.nativeElement.querySelector('canvas') as HTMLCanvasElement;
    Object.defineProperty(canvas, 'clientWidth', { configurable: true, value: 1200 });
    Object.defineProperty(canvas, 'clientHeight', { configurable: true, value: 800 });
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      width: 1200,
      height: 800,
      top: 0,
      left: 0,
      right: 1200,
      bottom: 800,
      toJSON: () => ({}),
    });
    return { fixture, cmp: fixture.componentInstance as unknown as ConstellationHost };
  }

  it('loads constellation data and labels helpers', async () => {
    const { fixture, cmp } = await createLoaded();
    const data = (fixture.componentInstance as unknown as { data: () => unknown }).data();
    expect(data).toBeTruthy();
    expect(cmp.firstName('Ada Lovelace')).toBe('Ada');
    expect(cmp.pct(0.456)).toBe(46);
    expect(cmp.hueOf('sk1')).toBe(200);
    expect(cmp.familyLabel('fam-a')).toBe('Engineering');
  });

  it('selects a star, toggles skills and resets the camera', async () => {
    const { fixture, cmp } = await createLoaded();
    const star = MOCK_CONSTELLATION.stars[0];
    cmp.select(star, false);
    expect((fixture.componentInstance as unknown as { selected: () => StarDto | null }).selected()).toBe(star);
    cmp.toggleSkill('sk1');
    cmp.toggleSkill('sk1');
    cmp.resetView();
    expect((fixture.componentInstance as unknown as { selected: () => StarDto | null }).selected()).toBeNull();
  });

  it('searches and routes to career paths', async () => {
    const { cmp } = await createLoaded();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    cmp.onQuery({ target: { value: 'Ada' } } as unknown as Event);
    const star = MOCK_CONSTELLATION.stars[0];
    cmp.chartPath(star);
    expect(navigate).toHaveBeenCalledWith(['/future/path'], { queryParams: {} });
    const gap = MOCK_CONSTELLATION.families[0].gaps[0];
    cmp.closeGap(gap);
    expect(navigate).toHaveBeenCalledWith(
      ['/future/path'],
      expect.objectContaining({ queryParams: expect.objectContaining({ goal: expect.stringContaining('leadership') }) }),
    );
  });

  it('handles pointer and wheel events without throwing', async () => {
    const { cmp } = await createLoaded();
    const target = document.createElement('canvas');
    target.setPointerCapture = vi.fn();
    const base = {
      pointerId: 1,
      clientX: 400,
      clientY: 300,
      target,
      preventDefault: vi.fn(),
    };
    expect(() => cmp.onPointerDown(base as unknown as PointerEvent)).not.toThrow();
    expect(() => cmp.onPointerMove(base as unknown as PointerEvent)).not.toThrow();
    expect(() => cmp.onPointerUp(base as unknown as PointerEvent)).not.toThrow();
    const wheelTarget = document.createElement('canvas');
    vi.spyOn(wheelTarget, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      width: 1200,
      height: 800,
      top: 0,
      left: 0,
      right: 1200,
      bottom: 800,
      toJSON: () => ({}),
    });
    expect(
      () =>
        cmp.onWheel({
          clientX: 400,
          clientY: 300,
          deltaY: -50,
          target: wheelTarget,
          preventDefault: vi.fn(),
        } as unknown as WheelEvent),
    ).not.toThrow();
  });

  it('returns to the present', async () => {
    const { cmp } = await createLoaded();
    const future = TestBed.inject(FutureModeService);
    const travel = vi.spyOn(future, 'travel').mockResolvedValue();
    cmp.back();
    expect(travel).toHaveBeenCalledWith('present');
  });
});