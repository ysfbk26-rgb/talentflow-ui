import { TestBed } from '@angular/core/testing';
import { AppIconComponent } from './icon.component';

describe('AppIconComponent', () => {
  it('renders paths for a known icon', () => {
    const fixture = TestBed.createComponent(AppIconComponent);
    fixture.componentRef.setInput('name', 'users');
    fixture.componentRef.setInput('size', 24);
    fixture.detectChanges();
    const paths = fixture.nativeElement.querySelectorAll('path');
    expect(paths.length).toBeGreaterThan(0);
    const svg = fixture.nativeElement.querySelector('svg');
    expect(svg.getAttribute('width')).toBe('24');
  });
});