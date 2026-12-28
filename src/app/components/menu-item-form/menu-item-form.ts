import { Component, computed, effect, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MenuItem } from '../../models/menu-item.model';
import { SelectDropdown, SelectOption } from '../select-dropdown/select-dropdown';

// What the form hands back when saved: an item without its id (the Menu page decides the id).
export type MenuItemFormValues = Omit<MenuItem, 'id'>;

// Form on the right of the Menu screen, used both to add a new item and to edit an existing one.
@Component({
  selector: 'app-menu-item-form',
  imports: [ReactiveFormsModule, SelectDropdown],
  templateUrl: './menu-item-form.html',
})
export class MenuItemForm {
  private readonly formBuilder = inject(NonNullableFormBuilder);

  readonly editingItem = input<MenuItem | null>(null); // null = adding a new item
  readonly categories = input.required<string[]>(); // choices for the category dropdown
  readonly saved = output<MenuItemFormValues>();
  readonly cancelled = output<void>();
  readonly editCategoriesRequested = output<void>();

  // The rows of the category dropdown: "No category" first, then every category.
  protected readonly categoryOptions = computed<SelectOption[]>(() => {
    const categoryRows = this.categories().map((category) => ({
      value: category,
      label: category,
    }));
    return [{ value: '', label: 'No category' }, ...categoryRows];
  });

  protected readonly inputClasses =
    'w-full rounded-xl border border-line bg-surface px-3 py-2.5 dark:border-line-dark dark:bg-surface-dark';

  protected readonly form = this.formBuilder.group({
    category: [''], // '' means "No category"
    name: ['', Validators.required],
    description: [''],
    price: this.formBuilder.control<number | null>(null, [
      Validators.required,
      Validators.pattern('^[0-9]+$'), // whole rupees only
    ]),
    available: [true],
  });

  // The chosen category as a signal, so the dropdown updates whenever the form is filled or reset.
  protected readonly selectedCategory = toSignal(this.form.controls.category.valueChanges, {
    initialValue: this.form.controls.category.value,
  });

  constructor() {
    // Whenever a different item is picked for editing, fill the form with it.
    // When no item is picked, show an empty form.
    effect(() => {
      const item = this.editingItem();
      if (item) {
        this.form.reset({
          category: item.category,
          name: item.name,
          description: item.description,
          price: item.price,
          available: item.available,
        });
      } else {
        this.clear();
      }
    });

    // If the chosen category was renamed or deleted, go back to "No category".
    effect(() => {
      const categoryNames = this.categories();
      const chosen = this.form.controls.category.value;
      if (chosen !== '' && !categoryNames.includes(chosen)) {
        this.form.controls.category.setValue('');
      }
    });
  }

  // Empties the form so a new item can be typed in.
  clear(): void {
    this.form.reset({ category: '', name: '', description: '', price: null, available: true });
  }

  // Called when Save is tapped: checks the fields and hands the values to the Menu page.
  protected onSubmit(): void {
    const values = this.form.getRawValue();
    const name = values.name.trim();
    const price = values.price;

    if (this.form.invalid || name === '' || price === null) {
      this.form.markAllAsTouched();
      return;
    }

    this.saved.emit({
      category: values.category,
      name,
      description: values.description.trim(),
      price,
      available: values.available,
    });
  }
}
