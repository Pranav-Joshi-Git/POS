import { Component, forwardRef, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

// An on/off switch with a round knob that slides across, in the same style as the theme toggle.
// It works inside reactive forms with formControlName, like a checkbox does, and is used for
// the yes/no settings. Put the switch and its text inside one <label> so tapping the text works too.
@Component({
  selector: 'app-toggle-switch',
  template: `
    <button
      type="button"
      role="switch"
      [attr.aria-checked]="isOn()"
      [disabled]="isDisabled()"
      (click)="toggle()"
      (blur)="onTouched()"
      [class]="isOn() ? onClasses : offClasses"
      class="h-7 w-12 rounded-full p-1 transition-colors duration-200 disabled:opacity-50"
    >
      <span
        [class.translate-x-5]="isOn()"
        class="block size-5 rounded-full bg-white shadow transition-transform duration-200"
      ></span>
    </button>
  `,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ToggleSwitch), multi: true },
  ],
  host: { class: 'inline-flex shrink-0' },
})
export class ToggleSwitch implements ControlValueAccessor {
  protected readonly isOn = signal(false);
  protected readonly isDisabled = signal(false);

  protected readonly onClasses = 'bg-brand-orange';
  protected readonly offClasses = 'bg-ink/20 dark:bg-white/20';

  // The form tells the switch what to show, and listens for changes through these two functions.
  private onChange: (value: boolean) => void = () => {};
  protected onTouched: () => void = () => {};

  // Called by the form to set the switch (for example when saved settings are loaded).
  writeValue(value: boolean): void {
    this.isOn.set(Boolean(value));
  }

  registerOnChange(onChange: (value: boolean) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  // Called by the form when the control is disabled or enabled.
  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }

  // Flips the switch and tells the form.
  protected toggle(): void {
    const newValue = !this.isOn();
    this.isOn.set(newValue);
    this.onChange(newValue);
    this.onTouched();
  }
}
