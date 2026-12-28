import { Injectable } from '@angular/core';

// Remembers which outlet the signed-in person works at, so the storage classes know where to
// read and write. AuthService fills it in after login; storages wait here until it is known.
@Injectable({ providedIn: 'root' })
export class OutletSession {
  private resolveOutletId: (outletId: string) => void = () => {};
  private readonly outletIdKnown = new Promise<string>((resolve) => {
    this.resolveOutletId = resolve;
  });

  // Called once somebody has signed in.
  setOutletId(outletId: string): void {
    this.resolveOutletId(outletId);
  }

  // Waits until somebody has signed in, then gives the outlet id (e.g. "main").
  whenKnown(): Promise<string> {
    return this.outletIdKnown;
  }
}
