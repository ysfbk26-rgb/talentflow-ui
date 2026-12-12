import { TestBed } from '@angular/core/testing';
import { AppBadgeComponent } from './badge.component';

describe('AppBadgeComponent', () => {
  it('applies the tone class on the host', () => {
    const fixture = TestBed.createComponent(AppBadgeComponent);
    fixture.componentRef.setInput('tone', 'success');
    fixture.detectChanges();
    expect(fixture.nativeElement.classList.contains('badge--success')).toBe(true);
  });
});