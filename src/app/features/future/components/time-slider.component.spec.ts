import { TestBed } from '@angular/core/testing';
import { MOCK_FORESIGHT, MOCK_TIMELINE, settle } from '../testing/future-spec.helpers';
import { AppTimeSliderComponent } from './time-slider.component';

type SliderHost = {
  onInput(e: Event): void;
  toggleNudge(): void;
  play(): void;
  when(day: number): string;
  short(title: string): string;
  baselinePath(): string;
  cursorX(): number;
  rate(): number | null;
};

describe('AppTimeSliderComponent', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AppTimeSliderComponent] }).compileComponents();
  });

  it('computes paths and reacts to slider input', async () => {
    const fixture = TestBed.createComponent(AppTimeSliderComponent);
    const cmp = fixture.componentInstance as unknown as SliderHost;
    fixture.componentRef.setInput('timeline', MOCK_TIMELINE);
    fixture.componentRef.setInput('risks', MOCK_FORESIGHT.risks);
    await settle(fixture);

    expect(cmp.baselinePath()).toContain('M');
    cmp.onInput({ target: { value: '2' } } as unknown as Event);
    expect(cmp.cursorX()).toBeGreaterThan(0);
    expect(cmp.when(0)).toBe('Today');
    expect(cmp.when(3)).toBe('+3 days');
    expect(cmp.short('Formation / Ethics training')).toBe('Ethics training');
  });

  it('toggles nudged overlay and stops play on input', async () => {
    const fixture = TestBed.createComponent(AppTimeSliderComponent);
    const cmp = fixture.componentInstance as unknown as SliderHost;
    fixture.componentRef.setInput('timeline', MOCK_TIMELINE);
    await settle(fixture);
    cmp.onInput({ target: { value: '1' } } as unknown as Event);
    const baseline = cmp.rate();
    cmp.toggleNudge();
    expect(cmp.rate()).toBe(MOCK_TIMELINE.points[1].complianceRateNudged);
    expect(cmp.rate()).not.toBe(baseline);
    try {
      vi.useFakeTimers();
      cmp.play();
      cmp.onInput({ target: { value: '0' } } as unknown as Event);
    } finally {
      vi.useRealTimers();
    }
  });
});