import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  input,
  output,
  viewChild,
} from '@angular/core';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { AppButtonComponent } from '../button/button.component';
import { AppIconComponent } from '../icon/icon.component';

export type ModalSize = 'sm' | 'md' | 'lg';

let nextModalId = 0;

/**
 * Accessible modal built on the native <dialog> (focus trap, Escape, top layer).
 *   <app-modal [open]="isOpen()" title="Upload file" (closed)="isOpen.set(false)">
 *     ...body...
 *     <button modal-footer appButton>Save</button>
 *   </app-modal>
 */
@Component({
  selector: 'app-modal',
  imports: [AppButtonComponent, AppIconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './modal.component.html',
  styleUrl: './modal.component.scss',
})
export class AppModalComponent {
  readonly open = input(false, { transform: booleanAttribute });
  readonly title = input.required<string>();
  readonly description = input<string>('');
  readonly size = input<ModalSize>('md');
  readonly dismissible = input(true, { transform: booleanAttribute });
  readonly closeOnBackdrop = input(true, { transform: booleanAttribute });
  /** Emitted when the user asks to close (Escape, X button, backdrop). The parent sets open=false. */
  readonly closed = output<void>();

  protected readonly titleId = 'app-modal-title-' + nextModalId++;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterRenderEffect(() => {
      const el = this.dialog().nativeElement;
      const open = this.open();
      if (open && !el.open) el.showModal();
      if (!open && el.open) el.close();
    });
  }

  protected requestClose(): void {
    if (this.dismissible()) this.closed.emit();
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.requestClose();
  }

  protected onDialogClick(event: MouseEvent): void {
    if (this.closeOnBackdrop() && event.target === this.dialog().nativeElement) this.requestClose();
  }
}
