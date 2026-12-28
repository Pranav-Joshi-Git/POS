import { Component, computed, inject } from '@angular/core';
import { ThemeService } from '../../services/theme.service';

// Switch in the top bar for light / dark theme. The round knob slides across and shows a sun or a moon.
@Component({
  selector: 'app-theme-toggle',
  template: `
    <button
      type="button"
      role="switch"
      [attr.aria-checked]="isDark()"
      (click)="themeService.toggle()"
      aria-label="Dark mode"
      class="h-9 w-18 rounded-full bg-brand-yellow/40 p-1 dark:bg-white/15"
    >
      <span
        [class.translate-x-9]="isDark()"
        class="flex size-7 items-center justify-center rounded-full bg-white shadow transition-transform duration-700 ease-in-out"
      >
        @if (isDark()) {
          <!-- Moon -->
          <svg
            viewBox="0 0 24 24"
            class="size-4 text-ink"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
        } @else {
          <!-- Sun -->
          <svg
            viewBox="0 0 24 24"
            class="size-4 text-brand-orange"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="12" cy="12" r="4" />
            <path
              d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
            />
          </svg>
        }
      </span>
    </button>
  `,
})
export class ThemeToggle {
  protected readonly themeService = inject(ThemeService);

  protected readonly isDark = computed(() => this.themeService.theme() === 'dark');
}
