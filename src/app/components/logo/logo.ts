import { Component, input } from '@angular/core';

// Brand mark: the Shree Ram figure followed by the CrunchX logo (transparent PNGs, so they sit on
// any background). The top bar uses the CrunchX name alone. The sign-in page passes
// withTagline to show the bigger logo with "By Ram Bhandaar" under the name.
@Component({
  selector: 'app-logo',
  template: `
    <span class="flex items-center gap-2">
      <img
        src="ShreeRam.png"
        alt=""
        [class]="withTagline() ? 'size-10 shrink-0 sm:size-12' : 'size-9 shrink-0'"
        class="dark:brightness-0 dark:invert"
      />
      @if (withTagline()) {
        <img
          src="crunchx-logo.png"
          alt="CrunchX by Ram Bhandaar"
          class="h-12 min-w-0 w-auto object-contain sm:h-14"
        />
      } @else {
        <img src="crunchx-wordmark.png" alt="CrunchX" class="h-6 w-auto" />
      }
    </span>
  `,
})
export class Logo {
  readonly withTagline = input<boolean>(false); // true = the full logo with the tagline (sign-in page)
}
