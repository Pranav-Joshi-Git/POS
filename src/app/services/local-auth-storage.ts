import { Injectable } from '@angular/core';
import { AppUser } from '../models/user.model';
import { AuthStorage } from './auth-storage';

const SESSION_KEY = 'crunchx-session';

// A test login with its password.
interface TestLogin extends AppUser {
  password: string;
}

// Logins used only by the unit tests. The app itself signs in through FirebaseAuthStorage.
const TEST_LOGINS: TestLogin[] = [
  {
    id: 'test-admin',
    email: 'admin@crunchx.test',
    password: 'admin123',
    role: 'admin',
    outletId: 'main',
  },
  {
    id: 'test-counter',
    email: 'counter@crunchx.test',
    password: 'counter123',
    role: 'counter',
    outletId: 'main',
  },
];

// Keeps the signed-in person in this browser (localStorage). Used by the unit tests only.
@Injectable()
export class LocalAuthStorage extends AuthStorage {
  async getSignedInUser(): Promise<AppUser | null> {
    const savedText = localStorage.getItem(SESSION_KEY);
    if (!savedText) {
      return null;
    }
    return JSON.parse(savedText) as AppUser;
  }

  async signIn(email: string, password: string): Promise<AppUser> {
    const login = TEST_LOGINS.find(
      (testLogin) =>
        testLogin.email === email.trim().toLowerCase() && testLogin.password === password,
    );
    if (!login) {
      throw new Error('Wrong email or password.');
    }

    const user: AppUser = {
      id: login.id,
      email: login.email,
      role: login.role,
      outletId: login.outletId,
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    return user;
  }

  async signOut(): Promise<void> {
    localStorage.removeItem(SESSION_KEY);
  }

  async sendPasswordReset(): Promise<void> {
    throw new Error('Password reset needs Firebase.');
  }
}
