// What a person who signs in is allowed to do.
// Counter: billing and orders. Admin: everything for the outlet.
export type UserRole = 'counter' | 'admin';

// A signed-in person.
export interface AppUser {
  id: string;
  email: string;
  role: UserRole;
  outletId: string; // the outlet this person works at, e.g. "main"
}
