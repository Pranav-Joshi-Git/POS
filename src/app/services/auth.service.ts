import { Injectable, computed, inject, signal } from '@angular/core';
import { AppUser, UserRole } from '../models/user.model';
import { AuthStorage } from './auth-storage';
import { OutletSession } from './outlet-session';
import { SettingsService } from './settings.service';

// Tells the rest of the app who is signed in and what that person may do.
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly storage = inject(AuthStorage);
  private readonly settingsService = inject(SettingsService);
  private readonly outletSession = inject(OutletSession);

  readonly user = signal<AppUser | null>(null);
  readonly isAdmin = computed(() => this.user()?.role === 'admin');

  // Admin can always void. Counter can only if the owner switched it on in Settings.
  readonly canVoid = computed(
    () =>
      this.isAdmin() || (this.user() !== null && this.settingsService.settings().counterCanVoid),
  );

  // Resolves once we know whether somebody is already signed in (after a page reload).
  private readonly ready: Promise<void>;

  constructor() {
    this.ready = this.loadUser();
  }

  // Waits until the saved login has been read. Route guards call this before deciding.
  whenReady(): Promise<void> {
    return this.ready;
  }

  // True if the signed-in person has one of the given roles.
  hasRole(roles: UserRole[]): boolean {
    const user = this.user();
    return user !== null && roles.includes(user.role);
  }

  async signIn(email: string, password: string): Promise<void> {
    this.setUser(await this.storage.signIn(email, password));
  }

  // Emails a link for choosing a new password.
  async sendPasswordReset(email: string): Promise<void> {
    await this.storage.sendPasswordReset(email);
  }

  async signOut(): Promise<void> {
    await this.storage.signOut();
    this.user.set(null);
  }

  private async loadUser(): Promise<void> {
    this.setUser(await this.storage.getSignedInUser());
  }

  // Remembers who is signed in, and tells the storages which outlet to use.
  private setUser(user: AppUser | null): void {
    this.user.set(user);
    if (user !== null) {
      this.outletSession.setOutletId(user.outletId);
    }
  }
}
