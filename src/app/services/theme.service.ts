import { Injectable, signal } from '@angular/core';

type Theme = 'light' | 'dark';

const STORAGE_KEY = 'crunchx-theme';

// How long the colour fade lasts. Must be a little longer than the 700ms set in styles.css.
const THEME_FADE_MS = 800;

// Keeps the current theme (light or dark), applies it to the page and remembers it between visits.
@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = signal<Theme>(this.getStartingTheme());

  constructor() {
    this.applyTheme(this.theme());
  }

  // Switches between light and dark, with a smooth colour fade.
  toggle(): void {
    const newTheme: Theme = this.theme() === 'dark' ? 'light' : 'dark';
    this.startColourFade();
    this.theme.set(newTheme);
    this.applyTheme(newTheme);
  }

  // Picks the starting theme: the saved choice first, otherwise the device setting.
  private getStartingTheme(): Theme {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  // Adds or removes the `dark` class on the page and saves the choice.
  private applyTheme(theme: Theme): void {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(STORAGE_KEY, theme);
  }

  // Turns on the fade (see `.theme-transition` in styles.css) for a moment, then turns it off again,
  // so normal clicks and hovers are not slowed down the rest of the time.
  private startColourFade(): void {
    const page = document.documentElement;
    page.classList.add('theme-transition');
    setTimeout(() => page.classList.remove('theme-transition'), THEME_FADE_MS);
  }
}
