import { Injectable, signal } from '@angular/core';

// What a confirm popup should say.
export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string; // text on the confirm button, e.g. "Delete"
  isDanger?: boolean; // true = confirm button is shown in the warning colour
}

// Lets any screen ask "are you sure?" with the app's own popup instead of the browser's.
// Usage:  const confirmed = await confirmService.ask({ ... });
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly request = signal<ConfirmRequest | null>(null); // the popup is visible while this is set

  private resolveAnswer: ((confirmed: boolean) => void) | null = null;

  // Shows the popup and waits for the answer. Resolves to true if confirmed, false if cancelled.
  ask(request: ConfirmRequest): Promise<boolean> {
    // If a popup is somehow already open, treat it as cancelled.
    this.resolveAnswer?.(false);

    this.request.set(request);
    return new Promise<boolean>((resolve) => {
      this.resolveAnswer = resolve;
    });
  }

  // Called by the popup when the user taps Confirm (true) or Cancel / outside / Escape (false).
  answer(confirmed: boolean): void {
    this.request.set(null);
    this.resolveAnswer?.(confirmed);
    this.resolveAnswer = null;
  }
}
