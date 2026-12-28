import { AppUser } from '../models/user.model';

// What the app needs from "somewhere that handles logins".
// LocalAuthStorage uses test logins kept in the browser (tests only); FirebaseAuthStorage is the real one.
export abstract class AuthStorage {
  // Returns the person who is signed in right now, or null if nobody is.
  abstract getSignedInUser(): Promise<AppUser | null>;

  // Signs in. Throws an Error with a message that can be shown on screen if the login is wrong.
  abstract signIn(email: string, password: string): Promise<AppUser>;

  // Signs out.
  abstract signOut(): Promise<void>;

  // Sends an email with a link to choose a new password. Throws an Error with a message for the screen.
  abstract sendPasswordReset(email: string): Promise<void>;
}
