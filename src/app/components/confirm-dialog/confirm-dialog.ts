import { Component, inject } from '@angular/core';
import { ConfirmService } from '../../services/confirm.service';

// The "are you sure?" popup. It is placed once in the root of the app and shows itself
// whenever a screen calls ConfirmService.ask().
@Component({
  selector: 'app-confirm-dialog',
  templateUrl: './confirm-dialog.html',
  host: { '(document:keydown.escape)': 'onEscape()' },
})
export class ConfirmDialog {
  protected readonly confirmService = inject(ConfirmService);

  protected readonly dangerClasses = 'bg-danger text-white';
  protected readonly normalClasses = 'bg-brand-orange text-ink';

  // Escape cancels, but only while the popup is open.
  protected onEscape(): void {
    if (this.confirmService.request()) {
      this.confirmService.answer(false);
    }
  }
}
