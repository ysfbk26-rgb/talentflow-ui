import { DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { FutureModeService } from '../../../core/future/future-mode.service';
import { AppIconComponent } from '../../../shared/ui';
import { AppFutureNavComponent } from '../components/future-nav.component';
import type { ConstellationDto, GapDto, SkillDto, StarDto } from '../models/future.models';
import { ForesightApiService } from '../services/foresight-api.service';

/** A star placed in the sky (world units). */
interface Body {
  star: StarDto;
  x: number;
  y: number;
  r: number;
  hue: number | null;
  phase: number;
  speed: number;
}

/** A dark gap drawn next to its family. */
interface Void {
  gap: GapDto;
  x: number;
  y: number;
  r: number;
  hue: number;
}

interface Cluster {
  id: string;
  label: string;
  people: number;
  x: number;
  y: number;
  radius: number;
  labelBelow: boolean;
}

interface Camera {
  x: number;
  y: number;
  zoom: number;
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const SPACING = 15;
const INTRO_MS = 1800;
const FLY_MS = 1100;

/**
 * Skill constellation: the organization as a night sky. Each person is a star that shines brighter with what they
 * learned and the certifications they hold; job families form constellations; skills a family needs but hardly
 * anyone trained show as dark gaps next to it. Click a star to fly to it and chart that person's path.
 */
@Component({
  selector: 'app-constellation-page',
  imports: [DecimalPipe, AppIconComponent, AppFutureNavComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './constellation-page.component.html',
  styleUrl: './constellation-page.component.scss',
})
export class ConstellationPageComponent {
  private readonly api = inject(ForesightApiService);
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);
  protected readonly auth = inject(AuthService);
  protected readonly future = inject(FutureModeService);
  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('sky');

  protected readonly data = signal<ConstellationDto | null>(null);
  protected readonly failed = signal(false);
  protected readonly selected = signal<StarDto | null>(null);
  protected readonly selectedGap = signal<GapDto | null>(null);
  protected readonly hover = signal<{ text: string; sub: string; x: number; y: number } | null>(null);
  protected readonly focusSkill = signal<string | null>(null);
  protected readonly query = signal('');

  protected readonly skillById = computed(() => {
    const map = new Map<string, SkillDto>();
    for (const s of this.data()?.skills ?? []) map.set(s.id, s);
    return map;
  });
  protected readonly namedCount = computed(() => this.data()?.stars.filter((s) => s.named).length ?? 0);
  protected readonly canSearch = computed(() => this.namedCount() > 1);
  protected readonly matches = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (q.length < 2) return [];
    return (this.data()?.stars ?? []).filter((s) => s.named && s.name?.toLowerCase().includes(q)).slice(0, 6);
  });
  protected readonly selectedLevels = computed(() => {
    const s = this.selected();
    if (!s?.levels) return [];
    return (this.data()?.skills ?? [])
      .map((k) => ({ skill: k, value: s.levels?.[k.id] ?? 0 }))
      .sort((a, b) => b.value - a.value);
  });

  private bodies: Body[] = [];
  private voids: Void[] = [];
  private clusters: Cluster[] = [];
  private links: [Body, Body][] = [];
  private cam: Camera = { x: 0, y: 0, zoom: 1 };
  private fit: Camera = { x: 0, y: 0, zoom: 1 };
  private flight: { from: Camera; to: Camera; start: number } | null = null;
  private introStart = 0;
  private raf = 0;
  private ctx: CanvasRenderingContext2D | null = null;
  private width = 0;
  private height = 0;
  private dpr = 1;
  private reduced = false;
  private drag: { x: number; y: number; cam: Camera; moved: boolean } | null = null;
  private selectedBody: Body | null = null;

  constructor() {
    this.api.constellation().subscribe({
      next: (d) => {
        this.data.set(d);
        this.layout(d);
        this.introStart = performance.now();
        this.cam = { ...this.fit };
        const me = this.bodies.find((b) => b.star.self);
        if (me && d.scope === 'SELF') {
          // An employee starts on the whole sky, then glides to their own star.
          setTimeout(() => this.select(me.star, false), INTRO_MS + 200);
        }
      },
      error: () => this.failed.set(true),
    });

    afterNextRender(() => {
      const canvas = this.canvasRef()?.nativeElement;
      if (!canvas) return;
      this.ctx = canvas.getContext('2d');
      this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.resize();
      const onResize = () => this.resize();
      window.addEventListener('resize', onResize);
      this.zone.runOutsideAngular(() => {
        const loop = (t: number) => {
          this.draw(t);
          this.raf = requestAnimationFrame(loop);
        };
        this.raf = requestAnimationFrame(loop);
      });
      this.destroyRef.onDestroy(() => {
        cancelAnimationFrame(this.raf);
        window.removeEventListener('resize', onResize);
      });
    });
  }

  private readonly destroyRef = inject(DestroyRef);

  // ---------------------------------------------------------------- layout

  private layout(d: ConstellationDto): void {
    const hue = new Map(d.skills.map((s) => [s.id, s.hue]));
    const families = d.families.filter((f) => f.people > 0);
    const byFamily = new Map<string, StarDto[]>();
    for (const s of d.stars) {
      const list = byFamily.get(s.family) ?? [];
      list.push(s);
      byFamily.set(s.family, list);
    }
    // Biggest family in the middle, the others on a ring around it.
    const order = [...families].sort((a, b) => b.people - a.people);
    const radii = order.map((f) => SPACING * Math.sqrt(f.people) + 20);
    const ring = (radii[0] ?? 100) + Math.max(...radii.slice(1), 60) + 230;
    this.clusters = order.map((f, i) => {
      if (i === 0) return { id: f.id, label: f.label, people: f.people, x: 0, y: 0, radius: radii[0], labelBelow: false };
      const a = -Math.PI / 2 + ((i - 1) / (order.length - 1)) * Math.PI * 2;
      return {
        id: f.id,
        label: f.label,
        people: f.people,
        x: Math.cos(a) * ring * 1.3,
        y: Math.sin(a) * ring * 0.78,
        radius: radii[i],
        labelBelow: false,
      };
    });

    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    this.bodies = [];
    for (const c of this.clusters) {
      const stars = [...(byFamily.get(c.id) ?? [])].sort((a, b) => b.brightness - a.brightness);
      stars.forEach((s, i) => {
        const r = SPACING * Math.sqrt(i + 0.5);
        const a = i * GOLDEN;
        const jitter = 4;
        this.bodies.push({
          star: s,
          x: c.x + Math.cos(a) * r + (rand() - 0.5) * jitter,
          y: c.y + Math.sin(a) * r + (rand() - 0.5) * jitter,
          r: 1.1 + s.brightness * 4.2,
          hue: s.topSkill ? (hue.get(s.topSkill) ?? null) : null,
          phase: rand() * Math.PI * 2,
          speed: 0.6 + rand() * 1.6,
        });
      });
    }

    // Faint constellation lines: each bright star to its nearest bright neighbour in the same family.
    this.links = [];
    const bright = this.bodies.filter((b) => b.star.brightness >= 0.35);
    for (const b of bright) {
      let best: Body | null = null;
      let dist = Infinity;
      for (const o of bright) {
        if (o === b || o.star.family !== b.star.family) continue;
        const dd = (o.x - b.x) ** 2 + (o.y - b.y) ** 2;
        if (dd < dist) {
          dist = dd;
          best = o;
        }
      }
      if (best && dist < 160 ** 2 && !this.links.some(([p, q]) => p === best && q === b)) this.links.push([b, best]);
    }

    // Dark gaps sit just outside their family, away from the centre of the sky.
    this.voids = [];
    for (const c of this.clusters) {
      const fam = d.families.find((f) => f.id === c.id);
      const gaps = (fam?.gaps ?? []).slice(0, 2);
      const out = c.x === 0 && c.y === 0 ? Math.PI / 2 : Math.atan2(c.y, c.x);
      gaps.forEach((g, i) => {
        const dist = c.radius + 62;
        // Family labels sit on top, so gaps of a family at the top of the sky go to its lower sides instead.
        const a = Math.sin(out) < -0.3
          ? (i === 0 ? Math.PI - 0.45 : 0.45)
          : out + (i - (gaps.length - 1) / 2) * Math.max(0.5, 330 / dist);
        this.voids.push({
          gap: g,
          x: c.x + Math.cos(a) * dist,
          y: c.y + Math.sin(a) * dist,
          r: 20 + (1 - g.coverage) * 12,
          hue: hue.get(g.skill) ?? 220,
        });
      });
    }

    // Fit everything.
    const xs = [...this.bodies.map((b) => b.x), ...this.voids.map((v) => v.x)];
    const ys = [...this.bodies.map((b) => b.y), ...this.voids.map((v) => v.y)];
    const minX = Math.min(...xs) - 80;
    const maxX = Math.max(...xs) + 80;
    const minY = Math.min(...ys) - 90;
    const maxY = Math.max(...ys) + 60;
    this.world = { minX, maxX, minY, maxY };
    this.refit();
  }

  private world = { minX: -500, maxX: 500, minY: -500, maxY: 500 };

  private refit(): void {
    const w = this.width || 1200;
    const h = this.height || 800;
    // Leave room for the story panel (left), the top bar and the skill legend (bottom).
    const wide = w > 1100;
    const padL = wide ? 400 : 16;
    const padR = 24;
    const padT = 84;
    const padB = wide ? 150 : 260;
    const zoom = Math.min(
      (w - padL - padR) / (this.world.maxX - this.world.minX),
      (h - padT - padB) / (this.world.maxY - this.world.minY),
    );
    this.fit = {
      x: (this.world.minX + this.world.maxX) / 2 - (padL - padR) / 2 / zoom,
      y: (this.world.minY + this.world.maxY) / 2 - (padT - padB) / 2 / zoom,
      zoom,
    };
  }

  private resize(): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = canvas.clientWidth;
    this.height = canvas.clientHeight;
    canvas.width = Math.round(this.width * this.dpr);
    canvas.height = Math.round(this.height * this.dpr);
    const wasFit = Math.abs(this.cam.zoom - this.fit.zoom) < 1e-6;
    this.refit();
    if (wasFit || !this.data()) this.cam = { ...this.fit };
  }

  // ---------------------------------------------------------------- drawing

  private toScreen(x: number, y: number): [number, number] {
    return [(x - this.cam.x) * this.cam.zoom + this.width / 2, (y - this.cam.y) * this.cam.zoom + this.height / 2];
  }

  private toWorld(sx: number, sy: number): [number, number] {
    return [(sx - this.width / 2) / this.cam.zoom + this.cam.x, (sy - this.height / 2) / this.cam.zoom + this.cam.y];
  }

  private draw(t: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    if (this.flight) {
      const k = Math.min(1, (t - this.flight.start) / (this.reduced ? 1 : FLY_MS));
      const e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
      const { from, to } = this.flight;
      // Zoom out a little mid-flight, like a camera pulling back before it dives in.
      const arc = Math.sin(Math.PI * e) * 0.35;
      this.cam = {
        x: from.x + (to.x - from.x) * e,
        y: from.y + (to.y - from.y) * e,
        zoom: Math.exp(Math.log(from.zoom) + (Math.log(to.zoom) - Math.log(from.zoom)) * e) * (1 - arc),
      };
      if (k >= 1) this.flight = null;
    }
    const intro = this.reduced ? 1 : Math.min(1, (t - this.introStart) / INTRO_MS);
    const ease = 1 - (1 - intro) ** 3;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    if (!this.bodies.length) return;

    const z = this.cam.zoom;
    const sizeScale = Math.max(0.55, Math.sqrt(z));
    const focus = this.focusSkill();

    // constellation lines
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(165, 180, 252, ${0.16 * ease})`;
    ctx.beginPath();
    for (const [a, b] of this.links) {
      const [ax, ay] = this.toScreen(a.x, a.y);
      const [bx, by] = this.toScreen(b.x, b.y);
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
    }
    ctx.stroke();

    // dark gaps
    for (const v of this.voids) {
      const [sx, sy] = this.toScreen(v.x, v.y);
      const r = v.r * sizeScale * 1.4 * ease;
      if (r < 1) continue;
      const on = this.selectedGap() === v.gap || focus === v.gap.skill;
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 1.6);
      g.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
      g.addColorStop(0.6, 'rgba(2, 3, 12, 0.85)');
      g.addColorStop(1, 'rgba(2, 3, 12, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, r * 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.setLineDash([3, 5]);
      ctx.lineDashOffset = -t / 80;
      ctx.strokeStyle = `hsla(${v.hue}, 90%, 72%, ${on ? 0.95 : 0.45})`;
      ctx.lineWidth = on ? 2 : 1.2;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      if (z > 0.32 || on) {
        ctx.fillStyle = `hsla(${v.hue}, 90%, 80%, ${on ? 1 : 0.75})`;
        ctx.font = '600 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(v.gap.skillLabel, sx, sy + r + 14);
        ctx.fillStyle = 'rgba(200, 210, 255, 0.55)';
        ctx.font = '10px Inter, system-ui, sans-serif';
        ctx.fillText(`${Math.round(v.gap.coverage * 100)}% trained`, sx, sy + 3);
      }
    }

    // stars
    for (const b of this.bodies) {
      const x = b.x * ease;
      const y = b.y * ease;
      const [sx, sy] = this.toScreen(x, y);
      if (sx < -30 || sy < -30 || sx > this.width + 30 || sy > this.height + 30) continue;
      const twinkle = this.reduced ? 1 : 0.78 + 0.22 * Math.sin(t / 1000 * b.speed + b.phase);
      let alpha = (0.28 + b.star.brightness * 0.72) * twinkle;
      if (focus) {
        const has = b.star.levels ? (b.star.levels[focus] ?? 0) > 0 : b.star.topSkill === focus;
        alpha = has ? Math.min(1, alpha + 0.35) : alpha * 0.18;
      }
      const r = b.r * sizeScale;
      const color = b.hue == null ? '220, 228, 255' : null;
      if (b.star.brightness >= 0.3) {
        const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 4.5);
        glow.addColorStop(0, b.hue == null ? `rgba(${color}, ${alpha * 0.55})` : `hsla(${b.hue}, 95%, 70%, ${alpha * 0.55})`);
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sx, sy, r * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = b.hue == null ? `rgba(${color}, ${alpha})` : `hsla(${b.hue}, 95%, ${78 + b.star.brightness * 14}%, ${alpha})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
      if (b.star.self) {
        ctx.strokeStyle = `rgba(103, 232, 249, ${0.55 + 0.45 * Math.sin(t / 400)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy, r + 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // selection ring
    if (this.selectedBody) {
      const [sx, sy] = this.toScreen(this.selectedBody.x, this.selectedBody.y);
      const r = this.selectedBody.r * sizeScale + 10 + Math.sin(t / 300) * 2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // family labels
    ctx.textAlign = 'center';
    for (const c of this.clusters) {
      // The label goes on the side away from the dark gaps (they sit on the outer side of each family).
      const below = c.labelBelow;
      const [sx, sy] = this.toScreen(c.x * ease, (below ? c.y + c.radius + 26 : c.y - c.radius - 22) * ease);
      ctx.fillStyle = `rgba(238, 242, 255, ${0.9 * ease})`;
      ctx.font = '600 13px Inter, system-ui, sans-serif';
      ctx.fillText(c.label, sx, sy);
      ctx.fillStyle = `rgba(200, 210, 255, ${0.55 * ease})`;
      ctx.font = '11px Inter, system-ui, sans-serif';
      ctx.fillText(`${c.people.toLocaleString('en')} people`, sx, sy + 15);
    }
  }

  // ---------------------------------------------------------------- interaction

  protected onPointerDown(e: PointerEvent): void {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    this.drag = { x: e.clientX, y: e.clientY, cam: { ...this.cam }, moved: false };
  }

  protected onPointerMove(e: PointerEvent): void {
    if (this.drag) {
      const dx = e.clientX - this.drag.x;
      const dy = e.clientY - this.drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) this.drag.moved = true;
      if (this.drag.moved) {
        this.flight = null;
        this.cam = { ...this.drag.cam, x: this.drag.cam.x - dx / this.cam.zoom, y: this.drag.cam.y - dy / this.cam.zoom };
        this.hover.set(null);
        return;
      }
    }
    const hit = this.hit(e);
    if (!hit) {
      if (this.hover()) this.hover.set(null);
      return;
    }
    const fam = this.data()?.families.find((f) => f.id === (hit.kind === 'star' ? hit.body.star.family : hit.void.gap.family));
    if (hit.kind === 'star') {
      const s = hit.body.star;
      this.hover.set({
        text: s.named ? (s.self ? `${s.name} (you)` : (s.name ?? '')) : `A colleague in ${fam?.label ?? 'the organization'}`,
        sub: s.named ? (s.jobTitle ?? 'No job title') + ' · ' + Math.round(s.brightness * 100) + '% bright' : 'Outside your view',
        x: e.clientX,
        y: e.clientY,
      });
    } else {
      this.hover.set({
        text: `Dark gap: ${hit.void.gap.skillLabel}`,
        sub: `${fam?.label}: ${Math.round(hit.void.gap.coverage * 100)}% trained`,
        x: e.clientX,
        y: e.clientY,
      });
    }
  }

  protected onPointerUp(e: PointerEvent): void {
    const moved = this.drag?.moved;
    this.drag = null;
    if (moved) return;
    const hit = this.hit(e);
    if (!hit) {
      return;
    }
    if (hit.kind === 'star') {
      if (hit.body.star.named) this.select(hit.body.star, true);
      return;
    }
    this.selected.set(null);
    this.selectedBody = null;
    this.selectedGap.set(hit.void.gap);
    this.flyTo(hit.void.x, hit.void.y, Math.max(this.fit.zoom * 2.6, 0.9));
  }

  protected onWheel(e: WheelEvent): void {
    e.preventDefault();
    this.flight = null;
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    const [wx, wy] = this.toWorld(e.clientX - rect.left, e.clientY - rect.top);
    const zoom = Math.min(6, Math.max(this.fit.zoom * 0.7, this.cam.zoom * Math.exp(-e.deltaY * 0.0015)));
    // keep the point under the cursor in place
    this.cam = {
      zoom,
      x: wx - (e.clientX - rect.left - this.width / 2) / zoom,
      y: wy - (e.clientY - rect.top - this.height / 2) / zoom,
    };
  }

  private hit(e: PointerEvent): { kind: 'star'; body: Body } | { kind: 'void'; void: Void } | null {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const sizeScale = Math.max(0.55, Math.sqrt(this.cam.zoom));
    let best: Body | null = null;
    let bestD = Infinity;
    for (const b of this.bodies) {
      const [bx, by] = this.toScreen(b.x, b.y);
      const d = (bx - sx) ** 2 + (by - sy) ** 2;
      const reach = Math.max(8, b.r * sizeScale + 4);
      if (d < reach * reach && d < bestD) {
        best = b;
        bestD = d;
      }
    }
    if (best) return { kind: 'star', body: best };
    for (const v of this.voids) {
      const [vx, vy] = this.toScreen(v.x, v.y);
      const r = v.r * sizeScale * 1.4;
      if ((vx - sx) ** 2 + (vy - sy) ** 2 < r * r) return { kind: 'void', void: v };
    }
    return null;
  }

  protected select(star: StarDto, fly: boolean): void {
    const body = this.bodies.find((b) => b.star === star) ?? null;
    this.selectedBody = body;
    this.selected.set(star);
    this.selectedGap.set(null);
    this.query.set('');
    if (body) this.flyTo(body.x, body.y, fly ? Math.max(this.fit.zoom * 4, 2.2) : Math.max(this.fit.zoom * 3.2, 1.6));
  }

  private flyTo(x: number, y: number, zoom: number): void {
    // Keep the target a little left of centre so the side panel does not cover it.
    const offset = this.width > 900 ? 170 / zoom : 0;
    this.flight = { from: { ...this.cam }, to: { x: x + offset, y, zoom }, start: performance.now() };
  }

  protected resetView(): void {
    this.selected.set(null);
    this.selectedGap.set(null);
    this.selectedBody = null;
    this.flight = { from: { ...this.cam }, to: { ...this.fit }, start: performance.now() };
  }

  protected toggleSkill(id: string): void {
    this.focusSkill.update((s) => (s === id ? null : id));
  }

  protected onQuery(e: Event): void {
    this.query.set((e.target as HTMLInputElement).value);
  }

  protected chartPath(star: StarDto): void {
    void this.router.navigate(['/future/path'], { queryParams: star.self ? {} : { employee: star.id } });
  }

  protected closeGap(gap: GapDto): void {
    void this.router.navigate(['/future/path'], {
      queryParams: { goal: `I want to get better at ${gap.skillLabel.toLowerCase().replace('devops', 'DevOps').replace('ai and genai', 'AI')}` },
    });
  }

  protected back(): void {
    void this.future.travel('present');
  }

  protected firstName(name: string | undefined): string {
    return (name ?? '').split(/\s+/)[0] ?? '';
  }

  protected pct(v: number): number {
    return Math.round(v * 100);
  }

  protected hueOf(skill: string | undefined): number {
    return (skill ? this.skillById().get(skill)?.hue : undefined) ?? 220;
  }

  protected familyLabel(id: string): string {
    return this.data()?.families.find((f) => f.id === id)?.label ?? id;
  }
}
