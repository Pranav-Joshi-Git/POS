import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Logo } from '../../components/logo/logo';
import { TestEnvironmentBanner } from '../../components/test-environment-banner/test-environment-banner';
import { AuthService } from '../../services/auth.service';

// Sign-in screen: email and password.
@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, Logo, TestEnvironmentBanner],
  templateUrl: './login-page.html',
})
export class LoginPage {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder).nonNullable;

  protected readonly errorMessage = signal('');
  protected readonly infoMessage = signal('');
  protected readonly isSigningIn = signal(false);

  protected readonly form = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected readonly inputClasses =
    'mt-1 min-h-11 w-full rounded-xl border border-line bg-surface px-3 dark:border-line-dark dark:bg-surface-dark';

  // Called when Sign in is tapped: checks the login and opens the Billing screen.
  protected async onSubmit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.errorMessage.set('');
    this.infoMessage.set('');
    this.isSigningIn.set(true);
    try {
      const { email, password } = this.form.getRawValue();
      await this.authService.signIn(email, password);
      await this.router.navigateByUrl('/');
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Could not sign in.');
    } finally {
      this.isSigningIn.set(false);
    }
  }

  // Called when "Forgot password?" is tapped: emails a reset link to the address typed in the Email field.
  protected async onForgotPassword(): Promise<void> {
    this.errorMessage.set('');
    this.infoMessage.set('');

    const emailControl = this.form.controls.email;
    if (emailControl.invalid) {
      emailControl.markAsTouched();
      this.errorMessage.set('Type your email above first, then tap "Forgot password?".');
      return;
    }

    try {
      await this.authService.sendPasswordReset(emailControl.value);
      this.infoMessage.set(
        'If this email has a login, a link to choose a new password has been sent. Check your inbox and spam.',
      );
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Could not send the email.');
    }
  }
}
