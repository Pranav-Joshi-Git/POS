import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ToggleSwitch } from './toggle-switch';

// A tiny form that holds one switch, so the switch can be tested the way the Settings page uses it.
@Component({
  imports: [ReactiveFormsModule, ToggleSwitch],
  template: `<app-toggle-switch [formControl]="control" />`,
})
class TestForm {
  control = new FormControl(false, { nonNullable: true });
}

describe('ToggleSwitch', () => {
  function createForm() {
    const fixture = TestBed.createComponent(TestForm);
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    return { fixture, button, control: fixture.componentInstance.control };
  }

  it('shows the value of the form control', () => {
    const { fixture, button, control } = createForm();
    expect(button.getAttribute('aria-checked')).toBe('false');

    control.setValue(true);
    fixture.detectChanges();
    expect(button.getAttribute('aria-checked')).toBe('true');
  });

  it('flips the form control when tapped', () => {
    const { fixture, button, control } = createForm();

    button.click();
    fixture.detectChanges();
    expect(control.value).toBe(true);
    expect(button.getAttribute('aria-checked')).toBe('true');

    button.click();
    expect(control.value).toBe(false);
  });

  it('cannot be tapped while the control is disabled', () => {
    const { fixture, button, control } = createForm();
    control.disable();
    fixture.detectChanges();

    expect(button.disabled).toBe(true);
  });
});
