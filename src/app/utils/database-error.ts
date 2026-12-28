// Turns a Firestore error code into a message for the person at the counter.
export function getDatabaseErrorMessage(code: string): string {
  switch (code) {
    case 'permission-denied':
      return 'You are not allowed to do this.';
    case 'resource-exhausted':
      return 'The free daily limit of the database is used up. It starts again around 1:30 PM IST.';
    case 'unavailable':
    case 'deadline-exceeded':
      return 'No internet connection. Check the network and try again.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

// Reads the text code Firestore puts on its errors, e.g. "permission-denied".
export function getErrorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return String((error as { code: unknown }).code).replace('firestore/', '');
  }
  return '';
}

// Runs a database call. If it fails with a Firestore error, throws an Error with a message that
// can be shown on screen. Errors of our own (without a Firestore code) are passed on unchanged.
export async function runDatabaseCall<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    const code = getErrorCode(error);
    if (code === '') {
      throw error;
    }
    throw new Error(getDatabaseErrorMessage(code));
  }
}
