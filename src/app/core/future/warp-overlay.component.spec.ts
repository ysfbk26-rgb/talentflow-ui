import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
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

  it('starts and stops the animation with phase changes', () => {
    const fixture = TestBed.createComponent(AppWarpOverlayComponent);
    fixture.detectChanges();
    const canvas = fixture.nativeElement.querySelector('canvas') as HTMLCanvasElement;
    const ctx = {
      scale: vi.fn(),
      fillRect: vi.fn(),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 0,
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
    };
    vi.spyOn(canvas, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
    const raf = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((cb) => (cb(0), 42));
    const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);

    const future = TestBed.inject(FutureModeService);
    future.phase.set('out');
    fixture.detectChanges();
    expect(raf).toHaveBeenCalled();

    future.phase.set('idle');
    fixture.detectChanges();
    expect(cancel).toHaveBeenCalled();

    raf.mockRestore();
    cancel.mockRestore();
  });
});