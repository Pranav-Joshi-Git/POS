import { Component, inject, output, signal } from '@angular/core';
import { MenuService } from '../../services/menu.service';

// Popup for adding, renaming and deleting categories.
// It talks to MenuService itself, so the Menu page only needs to open and close it.
@Component({
  selector: 'app-category-manager-dialog',
  templateUrl: './category-manager-dialog.html',
  host: { '(document:keydown.escape)': 'closed.emit()' },
})
export class CategoryManagerDialog {
  protected readonly menuService = inject(MenuService);

  readonly closed = output<void>();

  protected readonly renamingCategory = signal<string | null>(null); // row currently being renamed
  protected readonly deletingCategory = signal<string | null>(null); // row waiting for delete confirmation
  protected readonly errorText = signal('');

  protected readonly inputClasses =
    'min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 py-2.5 dark:border-line-dark dark:bg-surface-dark';

  // How many items belong to the category.
  protected countItems(category: string): number {
    return this.menuService.items().filter((item) => item.category === category).length;
  }

  // The warning shown before a category is deleted.
  protected getDeleteWarning(category: string): string {
    const count = this.countItems(category);
    if (count === 0) {
      return `Delete "${category}"?`;
    }

    const itemWord = count === 1 ? 'item' : 'items';
    return `Deleting "${category}" removes it from ${count} ${itemWord}. They will have no category, but you can still find them under All.`;
  }

  // Called when an up or down arrow is tapped on a row.
  protected async move(category: string, direction: number): Promise<void> {
    await this.runAction(() => this.menuService.moveCategory(category, direction));
  }

  // Called when Rename is tapped on a row: turns that row into a text box.
  protected startRename(category: string): void {
    this.errorText.set('');
    this.deletingCategory.set(null);
    this.renamingCategory.set(category);
  }

  // Called when Save is tapped on a row being renamed.
  protected async saveRename(oldName: string, newName: string): Promise<void> {
    const worked = await this.runAction(() => this.menuService.renameCategory(oldName, newName));
    if (worked) {
      this.renamingCategory.set(null);
    }
  }

  // Called when Delete is tapped on a row: shows the warning with Cancel / Delete buttons.
  protected startDelete(category: string): void {
    this.errorText.set('');
    this.renamingCategory.set(null);
    this.deletingCategory.set(category);
  }

  // Called when the delete is confirmed.
  protected async confirmDelete(category: string): Promise<void> {
    const worked = await this.runAction(() => this.menuService.deleteCategory(category));
    if (worked) {
      this.deletingCategory.set(null);
    }
  }

  // Called when Add is tapped (or Enter is pressed) in the "new category" box.
  protected async addCategory(nameInput: HTMLInputElement): Promise<void> {
    const worked = await this.runAction(() => this.menuService.addCategory(nameInput.value));
    if (worked) {
      nameInput.value = '';
    }
  }

  // Runs a change and shows the error in the popup if it fails. Returns true when it worked.
  private async runAction(action: () => Promise<void>): Promise<boolean> {
    try {
      await action();
      this.errorText.set('');
      return true;
    } catch (error) {
      this.errorText.set(error instanceof Error ? error.message : 'Something went wrong.');
      return false;
    }
  }
}
