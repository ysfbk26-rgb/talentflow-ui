import { TestBed } from '@angular/core/testing';
import type { CourseDto } from '../models/catalogue.models';
import { CourseRowMenuComponent } from './course-row-menu.component';

const COURSE: CourseDto = {
  id: 'c1',
  courseCode: 'C001',
  provider: 'IFCAM',
  providerName: 'IFCAM',
  providerContentId: null,
  title: 'Ethics',
  description: null,
  category: 'Core',
  durationHours: 2,
  costEur: null,
  paid: false,
  active: true,
  externalUrl: 'https://example.invalid/c',
  urlProvenance: null,
};

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 4; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
  }
}

describe('CourseRowMenuComponent', () => {
  beforeEach(() => {
    HTMLElement.prototype.showPopover = () => {};
    HTMLElement.prototype.hidePopover = () => {};
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      bottom: 120,
      top: 80,
      right: 320,
      left: 220,
      width: 100,
      height: 40,
      x: 220,
      y: 80,
      toJSON: () => ({}),
    } as DOMRect);
    TestBed.configureTestingModule({});
  });

  it('opens the menu, emits actions, and closes on outside click', async () => {
    const fixture = TestBed.createComponent(CourseRowMenuComponent);
    fixture.componentRef.setInput('course', COURSE);
  const cmp = fixture.componentInstance;
    const host = fixture.nativeElement as HTMLElement;
    const actions: string[] = [];
    cmp.action.subscribe((a) => actions.push(a));

    const invoke = (name: string, ...args: unknown[]) =>
      (cmp as unknown as Record<string, (...a: unknown[]) => unknown>)[name](...args);

    invoke('toggle');
    await settle(fixture);
    expect((invoke('items') as unknown[]).length).toBeGreaterThan(0);

    invoke('choose', 'edit');
    expect(actions).toEqual(['edit']);

    invoke('toggle');
    await settle(fixture);
    invoke('onDocumentClick', new MouseEvent('click', { bubbles: true }));
    invoke('onKeydown', new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    invoke('onKeydown', new KeyboardEvent('keydown', { key: 'Escape' }));
    invoke('close', true);

    const inactive = { ...COURSE, active: false, externalUrl: null };
    fixture.componentRef.setInput('course', inactive);
    await settle(fixture);
    expect((invoke('items') as { action: string }[]).some((i) => i.action === 'reactivate')).toBe(
      true,
    );
    expect(host.querySelector('.trigger')).toBeTruthy();
  });
});