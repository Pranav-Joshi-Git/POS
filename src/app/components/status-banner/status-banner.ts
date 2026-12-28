import { Component, computed, inject } from '@angular/core';
import { MenuService } from '../../services/menu.service';
import { ReadCounterService } from '../../services/read-counter.service';
import { SettingsService } from '../../services/settings.service';

// A strip under the top bar for problems everyone should notice: the menu or settings could not
// be loaded (with a Retry button), or the free daily database reads are running low.
@Component({
  selector: 'app-status-banner',
  templateUrl: './status-banner.html',
})
export class StatusBanner {
  private readonly settingsService = inject(SettingsService);
  private readonly menuService = inject(MenuService);
  protected readonly readCounter = inject(ReadCounterService);

  // The reason the menu or settings could not be loaded, or empty when both loaded fine.
  protected readonly loadError = computed(
    () => this.settingsService.loadError() || this.menuService.loadError(),
  );

  // True once this device has used the share of the free reads that is set in Settings.
  protected readonly isReadWarning = computed(() => {
    const warningShare = this.settingsService.settings().readWarningPercent / 100;
    return this.readCounter.readsToday() >= this.readCounter.limit * warningShare;
  });

  // Tries to load whatever failed to load.
  protected retry(): void {
    if (this.settingsService.loadError() !== '') {
      void this.settingsService.loadSettings();
    }
    if (this.menuService.loadError() !== '') {
      void this.menuService.loadMenu();
    }
  }
}
