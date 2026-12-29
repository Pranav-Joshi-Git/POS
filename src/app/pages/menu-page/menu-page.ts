import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { MenuItem } from '../../models/menu-item.model';
import { ConfirmService } from '../../services/confirm.service';
import { createId } from '../../utils/create-id';
import { downloadTextFile } from '../../utils/download-file';
import { CategoryManagerDialog } from '../../components/category-manager-dialog/category-manager-dialog';
import { MenuItemForm, MenuItemFormValues } from '../../components/menu-item-form/menu-item-form';
import { MenuItemList } from '../../components/menu-item-list/menu-item-list';
import { ParsedMenu, parseMenuJson } from '../../utils/menu-json';
import { MenuService } from '../../services/menu.service';

// A short message shown above the list after an action (green for success, red for error).
interface StatusMessage {
  text: string;
  isError: boolean;
}

// Menu management screen: list of items on the left, add/edit form on the right.
@Component({
  selector: 'app-menu-page',
  imports: [MenuItemList, MenuItemForm, CategoryManagerDialog],
  templateUrl: './menu-page.html',
})
export class MenuPage {
  protected readonly menuService = inject(MenuService);
  private readonly confirmService = inject(ConfirmService);
  private readonly itemForm = viewChild(MenuItemForm);
  private readonly formPanel = viewChild<ElementRef<HTMLElement>>('formPanel');

  protected readonly editingItem = signal<MenuItem | null>(null); // null = form is adding a new item
  protected readonly statusMessage = signal<StatusMessage | null>(null);
  protected readonly isCategoryDialogOpen = signal(false); // true while the "Edit categories" popup is open

  // Called when "Edit categories" is tapped next to the category dropdown.
  protected openCategoryDialog(): void {
    this.isCategoryDialogOpen.set(true);
  }

  // Called when the "Edit categories" popup is closed.
  protected closeCategoryDialog(): void {
    this.isCategoryDialogOpen.set(false);
  }

  // Called when Edit is tapped on a row: loads that item into the form.
  // On phones and tablets the form is below the list, so the screen scrolls down to it.
  protected onEdit(item: MenuItem): void {
    this.statusMessage.set(null);
    this.editingItem.set(item);

    const formIsBesideTheList = window.matchMedia('(min-width: 1024px)').matches;
    if (!formIsBesideTheList) {
      this.formPanel()?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // Called when Cancel is tapped in the form while editing.
  protected onCancelEdit(): void {
    this.editingItem.set(null);
  }

  // Called when the form is saved: updates the item being edited, or adds a new one.
  protected async onSaved(values: MenuItemFormValues): Promise<void> {
    const editing = this.editingItem();
    const item: MenuItem = { id: editing ? editing.id : createId(), ...values };

    const wasSaved = await this.runAction(
      () => this.menuService.saveItem(item),
      `Saved "${item.name}".`,
    );
    if (wasSaved) {
      this.editingItem.set(null);
      this.itemForm()?.clear();
    }
  }

  // Called when Delete is tapped on a row: asks first, then removes the item.
  protected async onDelete(item: MenuItem): Promise<void> {
    const confirmed = await this.confirmService.ask({
      title: 'Delete item?',
      message: `"${item.name}" will be removed from the menu.`,
      confirmLabel: 'Delete',
      isDanger: true,
    });
    if (!confirmed) {
      return;
    }

    const wasDeleted = await this.runAction(
      () => this.menuService.deleteItem(item.id),
      `Deleted "${item.name}".`,
    );

    // If the deleted item was open in the form, empty the form.
    if (wasDeleted && this.editingItem()?.id === item.id) {
      this.editingItem.set(null);
    }
  }

  // Called when the Available / Sold out button is tapped on a row.
  protected async onAvailabilityToggled(item: MenuItem): Promise<void> {
    const updatedItem: MenuItem = { ...item, available: !item.available };
    const status = updatedItem.available ? 'available' : 'sold out';

    await this.runAction(
      () => this.menuService.saveItem(updatedItem),
      `"${item.name}" is now ${status}.`,
    );
  }

  // Called when "Load default menu" is tapped (only shown while the menu is empty).
  protected async onLoadDefaultMenu(): Promise<void> {
    await this.runAction(() => this.menuService.loadDefaultMenu(), 'Default menu loaded.');
  }

  // Called when "Export" is tapped: downloads the menu as a .json file.
  protected onExport(): void {
    const menu: ParsedMenu = {
      categories: this.menuService.categories(),
      items: this.menuService.items(),
    };
    const text = JSON.stringify(menu, null, 2);
    downloadTextFile('crunchx-menu.json', text, 'application/json');
    this.showMessage('Menu exported.', false);
  }

  // Called when a file is chosen for "Import": checks it, asks before replacing, then replaces the menu.
  protected async onImportFileChosen(event: Event): Promise<void> {
    const fileInput = event.target as HTMLInputElement;
    const file = fileInput.files?.[0];
    if (!file) {
      return;
    }

    let importedMenu: ParsedMenu;
    try {
      importedMenu = parseMenuJson(await file.text());
    } catch (error) {
      this.showMessage(this.getErrorText(error), true);
      return;
    } finally {
      fileInput.value = ''; // lets the same file be chosen again later
    }

    const currentCount = this.menuService.items().length;
    if (currentCount > 0) {
      const confirmed = await this.confirmService.ask({
        title: 'Replace the menu?',
        message: `The current menu (${currentCount} items) will be replaced by the ${importedMenu.items.length} items in this file.`,
        confirmLabel: 'Replace menu',
        isDanger: true,
      });
      if (!confirmed) {
        return;
      }
    }

    const wasImported = await this.runAction(
      () => this.menuService.replaceMenu(importedMenu.items, importedMenu.categories),
      `Imported ${importedMenu.items.length} items.`,
    );
    if (wasImported) {
      this.editingItem.set(null);
    }
  }

  // Runs a menu change and shows a green message if it works or a red one if it fails.
  // Returns true when the change worked.
  private async runAction(action: () => Promise<void>, successText: string): Promise<boolean> {
    try {
      await action();
      this.showMessage(successText, false);
      return true;
    } catch (error) {
      this.showMessage(this.getErrorText(error), true);
      return false;
    }
  }

  // Shows a message above the item list.
  private showMessage(text: string, isError: boolean): void {
    this.statusMessage.set({ text, isError });
  }

  // Turns an error into text for the user.
  private getErrorText(error: unknown): string {
    return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
  }
}
