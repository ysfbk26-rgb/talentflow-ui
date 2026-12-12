import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  viewChild,
} from '@angular/core';
import { FutureModeService } from './future-mode.service';

interface Star {
  x: number;
  y: number;
  z: number;
  pz: number;
  hue: number;
}

const STARS = 520;

/**
 * Full-screen warp played while travelling between the present and the future: stars stretch into light streaks,
 * the screen flashes, then the new world fades in. Pure canvas, no dependencies; skipped on the server.
 */
@Component({
  selector: 'app-warp-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'warp',
    '[class.warp--active]': "phase() !== 'idle'",
    '[class.warp--out]': "phase() === 'out'",
    '[class.warp--in]': "phase() === 'in'",
    '[class.warp--back]': "heading() === 'present'",
    '[attr.aria-hidden]': "phase() === 'idle'",
    role: 'status',
  },
  template: `
    <canvas #canvas class="warp__canvas"></canvas>
    <div class="warp__flash"></div>
    @if (phase() !== 'idle') {
      <p class="warp__caption">
        <span class="warp__eyebrow">{{ heading() === 'future' ? 'Warp engaged' : 'Returning' }}</span>
        <span class="warp__title">{{ caption() }}</span>
      </p>
    }
  `,
  styleUrl: './warp-overlay.component.scss',
})
export class AppWarpOverlayComponent {
  private readonly future = inject(FutureModeService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  protected readonly phase = this.future.phase;
  protected readonly heading = this.future.heading;
  protected readonly caption = computed(() =>
    this.heading() === 'future' ? 'Travelling to the future' : 'Back to the present',
  );

  private frame = 0;
  private stars: Star[] = [];
  private started = 0;

  constructor() {
    effect(() => {
      const phase = this.phase();
      if (!this.isBrowser) return;
      if (phase === 'out' && !this.frame) {
        this.start();
      }
      if (phase === 'idle' && this.frame) {
        cancelAnimationFrame(this.frame);
        this.frame = 0;
      }
    });
    inject(DestroyRef).onDestroy(() => this.frame && cancelAnimationFrame(this.frame));
  }

  private start(): void {
    const el = this.canvas().nativeElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.width = window.innerWidth * dpr;
    el.height = window.innerHeight * dpr;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    const w = window.innerWidth;
    const h = window.innerHeight;
    const back = this.heading() === 'present';
    this.stars = Array.from({ length: STARS }, () => {
      const z = Math.random() * w;
      return {
        x: (Math.random() - 0.5) * w * 2,
        y: (Math.random() - 0.5) * h * 2,
        z,
        pz: z,
        hue: back ? 30 + Math.random() * 30 : 190 + Math.random() * 90,
      };
    });
    this.started = performance.now();
    const loop = (now: number) => {
      const t = (now - this.started) / 1500; // 0..1 over the whole trip
      // Accelerate to hyperspeed until the jump (t = 0.5), then decelerate into the new world.
      const speed = t < 0.5 ? 2 + Math.pow(t / 0.5, 3) * 90 : 2 + Math.pow(Math.max(0, 1 - t) / 0.5, 2) * 90;
      ctx.fillStyle = back ? 'rgba(14, 10, 24, 0.32)' : 'rgba(4, 6, 20, 0.30)';
      ctx.fillRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      for (const s of this.stars) {
        s.pz = s.z;
        s.z -= back ? -speed * 0.9 : speed;
        if (s.z < 1 || s.z > w) {
          s.z = back ? 1 + Math.random() * 20 : w;
          s.pz = s.z;
          s.x = (Math.random() - 0.5) * w * 2;
          s.y = (Math.random() - 0.5) * h * 2;
        }
        const sx = cx + (s.x / s.z) * cx * 0.6;
        const sy = cy + (s.y / s.z) * cy * 0.6;
        const px = cx + (s.x / s.pz) * cx * 0.6;
        const py = cy + (s.y / s.pz) * cy * 0.6;
        const size = Math.max(0.4, (1 - s.z / w) * 2.6);
        ctx.strokeStyle = `hsla(${s.hue}, 95%, ${70 + (1 - s.z / w) * 25}%, ${0.35 + (1 - s.z / w) * 0.65})`;
        ctx.lineWidth = size;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }
      this.frame = requestAnimationFrame(loop);
    };
    ctx.fillStyle = '#04060f';
    ctx.fillRect(0, 0, w, h);
    this.frame = requestAnimationFrame(loop);
  }
}
