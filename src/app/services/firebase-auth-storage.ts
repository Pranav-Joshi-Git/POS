import { Injectable } from '@angular/core';
import { User, sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { AppUser, UserRole } from '../models/user.model';
import { getLoginErrorMessage } from '../utils/login-error';
import { AuthStorage } from './auth-storage';
import { firebaseAuth, firestore } from './firebase-app';

// Real logins with Firebase Authentication. The role and outlet of each person are read from
// the Firestore document users/{uid}.
@Injectable()
export class FirebaseAuthStorage extends AuthStorage {
  async getSignedInUser(): Promise<AppUser | null> {
    // Firebase restores a saved login after a page reload; wait until it has finished doing that.
    await firebaseAuth.authStateReady();

    const firebaseUser = firebaseAuth.currentUser;
    if (firebaseUser === null) {
      return null;
    }

    const user = await this.loadUserRecord(firebaseUser);
    if (user === null) {
      await signOut(firebaseAuth);
    }
    return user;
  }

  async signIn(email: string, password: string): Promise<AppUser> {
    let firebaseUser: User;
    try {
      const result = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
      firebaseUser = result.user;
    } catch (error) {
      throw new Error(getLoginErrorMessage(this.getErrorCode(error)));
    }

    const user = await this.loadUserRecord(firebaseUser);
    if (user === null) {
      await signOut(firebaseAuth);
      throw new Error('This login has no role set up. Ask the owner to finish setting it up.');
    }
    return user;
  }

  async signOut(): Promise<void> {
    await signOut(firebaseAuth);
  }

  async sendPasswordReset(email: string): Promise<void> {
    try {
      await sendPasswordResetEmail(firebaseAuth, email.trim());
    } catch (error) {
      throw new Error(getLoginErrorMessage(this.getErrorCode(error)));
    }
  }

  // Reads the person's role and outlet from users/{uid}. Returns null if there is no valid record.
  private async loadUserRecord(firebaseUser: User): Promise<AppUser | null> {
    const snapshot = await getDoc(doc(firestore, 'users', firebaseUser.uid));
    if (!snapshot.exists()) {
      return null;
    }

    const data = snapshot.data();
    const role = data['role'] as UserRole;
    const outletId = data['outletId'];
    if (
      (role !== 'admin' && role !== 'counter') ||
      typeof outletId !== 'string' ||
      outletId === ''
    ) {
      return null;
    }

    return { id: firebaseUser.uid, email: firebaseUser.email ?? '', role, outletId };
  }

  // Firebase errors carry a text code such as "auth/invalid-credential".
  private getErrorCode(error: unknown): string {
    if (typeof error === 'object' && error !== null && 'code' in error) {
      return String((error as { code: unknown }).code);
    }
    return '';
  }
}
