import { TestBed } from '@angular/core/testing';
import { FutureModeService } from './future-mode.service';
import { AppWarpOverlayComponent } from './warp-overlay.component';

describe('AppWarpOverlayComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({});
    const future = TestBed.inject(FutureModeService);
    future.phase.set('idle');
  });

  it('exposes captions from the heading', () => {
    const fixture = TestBed.createComponent(AppWarpOverlayComponent);
    const future = TestBed.inject(FutureModeService);
    future.heading.set('future');
    fixture.detectChanges();
    expect((fixture.componentInstance as unknown as { caption(): string }).caption()).toContain(
      'future',
    );
    future.heading.set('present');
    fixture.detectChanges();
    expect((fixture.componentInstance as unknown as { caption(): string }).caption()).toContain(
      'present',
    );
  });

  it('marks the host active while warping', async () => {
    const fixture = TestBed.createComponent(AppWarpOverlayComponent);
    const future = TestBed.inject(FutureModeService);
    future.phase.set('out');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.classList.contains('warp--active')).toBe(true);
    expect(fixture.nativeElement.getAttribute('aria-hidden')).toBe('false');
  });
});