import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { StatusBanner } from '../status-banner/status-banner';
import { TestEnvironmentBanner } from '../test-environment-banner/test-environment-banner';
import { Logo } from '../logo/logo';
import { ThemeToggle } from '../theme-toggle/theme-toggle';
import { AuthService } from '../../services/auth.service';
import { NAV_ITEMS } from '../../navigation';

// Page frame shared by all screens: top bar with navigation, and the current page below it.
@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    Logo,
    ThemeToggle,
    StatusBanner,
    TestEnvironmentBanner,
  ],
  templateUrl: './app-shell.html',
})
export class AppShell {
  protected readonly authService = inject(AuthService);

  // Only the links this person's role may open.
  protected readonly navItems = computed(() =>
    NAV_ITEMS.filter((item) => this.authService.hasRole(item.roles)),
  );

  // Signs out and goes to the login screen.
  protected async signOut(): Promise<void> {
    await this.authService.signOut();
    // Reload the page so nothing from this person's session (menu, orders) stays in memory.
    window.location.assign('/login');
  }

  // Look of a nav link for the page we are on, and for all other pages.
  protected readonly activeLinkClasses = 'bg-brand-orange/15 text-brand-red dark:text-brand-orange';
  protected readonly normalLinkClasses =
    'text-ink/60 hover:bg-ink/5 hover:text-ink dark:text-ink-dark/60 dark:hover:bg-white/10 dark:hover:text-ink-dark';

  // Look of a link in the bottom bar on phones.
  protected readonly activeBottomClasses =
    'bg-brand-orange/15 text-brand-red dark:text-brand-orange';
  protected readonly normalBottomClasses = 'text-ink/60 dark:text-ink-dark/60';
}
