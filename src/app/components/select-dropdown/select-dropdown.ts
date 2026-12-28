import { Component, ElementRef, computed, inject, input, output, signal } from '@angular/core';

// Room the open list needs, in pixels. Matches max-h-72 (18rem) in the template.
const LIST_HEIGHT_IN_PIXELS = 288;

// One choice in the dropdown. `value` is what the app uses, `label` is what the cashier sees.
export interface SelectOption {
  value: string;
  label: string;
}

// A dropdown in the app's own style. Tapping the box opens a list; tapping a row picks it.
// Used instead of the browser's <select>, whose open list cannot be styled.
@Component({
  selector: 'app-select-dropdown',
  templateUrl: './select-dropdown.html',
  host: {
    class: 'relative block',
    '(document:click)': 'onDocumentClick($event)',
    '(keydown.escape)': 'onEscape($event)',
  },
})
export class SelectDropdown {
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly options = input.required<SelectOption[]>();
  readonly value = input.required<string>(); // the chosen option's value
  readonly placeholder = input(''); // shown when no option matches the value
  readonly valueChange = output<string>();

  protected readonly isOpen = signal(false);
  protected readonly opensUpwards = signal(false); // true when there is too little room below the box

  // The text shown in the closed box.
  protected readonly selectedLabel = computed(() => {
    const selectedOption = this.options().find((option) => option.value === this.value());
    return selectedOption ? selectedOption.label : '';
  });

  // Opens or closes the list. It opens upwards if the space below the box is too small.
  protected toggle(): void {
    if (this.isOpen()) {
      this.isOpen.set(false);
      return;
    }

    const boxBottom = this.elementRef.nativeElement.getBoundingClientRect().bottom;
    const spaceBelow = window.innerHeight - boxBottom;
    this.opensUpwards.set(spaceBelow < LIST_HEIGHT_IN_PIXELS);
    this.isOpen.set(true);
  }

  // Called when a row is tapped.
  protected pick(option: SelectOption): void {
    this.valueChange.emit(option.value);
    this.isOpen.set(false);
  }

  // Closes the list when something outside this component is tapped.
  protected onDocumentClick(event: Event): void {
    const tappedInside = this.elementRef.nativeElement.contains(event.target as Node);
    if (!tappedInside) {
      this.isOpen.set(false);
    }
  }

  // Escape closes the list first. It is stopped here so a popup around the dropdown stays open.
  protected onEscape(event: Event): void {
    if (this.isOpen()) {
      event.stopPropagation();
      this.isOpen.set(false);
    }
  }
}
