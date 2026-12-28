import { Component, computed, inject, signal } from '@angular/core';
import { ADMIN_GUIDE, COUNTER_GUIDE, HelpSection } from '../../data/help-content';
import { AuthService } from '../../services/auth.service';

// One guide the person can read, shown as a tab.
interface Guide {
  id: string;
  label: string;
  sections: HelpSection[];
}

// Help screen. The Counter login sees the Counter guide; the Admin sees both guides.
// The text itself lives in data/help-content.ts.
@Component({
  selector: 'app-help-page',
  templateUrl: './help-page.html',
  host: { class: 'block h-full overflow-y-auto' },
})
export class HelpPage {
  private readonly authService = inject(AuthService);

  protected readonly guides = computed<Guide[]>(() => {
    const counterGuide: Guide = { id: 'counter', label: 'Counter guide', sections: COUNTER_GUIDE };
    if (this.authService.isAdmin()) {
      return [{ id: 'admin', label: 'Owner guide', sections: ADMIN_GUIDE }, counterGuide];
    }
    return [counterGuide];
  });

  private readonly chosenGuideId = signal('');
  protected readonly openSectionId = signal('');

  // The guide being read: the one tapped, or the first one.
  protected readonly selectedGuide = computed(
    () => this.guides().find((guide) => guide.id === this.chosenGuideId()) ?? this.guides()[0],
  );

  protected readonly selectedTabClasses =
    'border-brand-orange text-brand-red dark:text-brand-orange';
  protected readonly normalTabClasses =
    'border-transparent text-ink/60 hover:text-ink dark:text-ink-dark/60 dark:hover:text-ink-dark';

  protected chooseGuide(guideId: string): void {
    this.chosenGuideId.set(guideId);
    this.openSectionId.set('');
  }

  // Opens a topic, or closes it if it was already open.
  protected toggleSection(sectionId: string): void {
    this.openSectionId.update((openId) => (openId === sectionId ? '' : sectionId));
  }
}
