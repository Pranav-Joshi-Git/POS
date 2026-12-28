import { Component } from '@angular/core';

// Brand mark shown in the top bar: the Shree Ram image followed by the CrunchX name.
// To use the real CrunchX logo later, replace the name part of the template with <img src="logo.svg" alt="CrunchX" />.
@Component({
  selector: 'app-logo',
  template: `
    <span class="flex items-center gap-2">
      <img
        src="ShreeRam.jpg"
        alt=""
        class="size-9 shrink-0 rounded-lg dark:mix-blend-screen dark:hue-rotate-180 dark:invert"
      />
      <span class="text-2xl font-black tracking-tight text-brand-red">
        Crunch<span class="text-brand-orange">X</span>
      </span>
    </span>
  `,
})
export class Logo {}
