import { getDatabaseErrorMessage, getErrorCode, runDatabaseCall } from './database-error';

describe('database errors', () => {
  it('reads the code from a Firestore error', () => {
    expect(getErrorCode({ code: 'permission-denied' })).toBe('permission-denied');
    expect(getErrorCode({ code: 'firestore/unavailable' })).toBe('unavailable');
    expect(getErrorCode(new Error('plain'))).toBe('');
  });

  it('explains a refused action, a used-up daily limit and a missing connection', () => {
    expect(getDatabaseErrorMessage('permission-denied')).toContain('not allowed');
    expect(getDatabaseErrorMessage('resource-exhausted')).toContain('daily limit');
    expect(getDatabaseErrorMessage('unavailable')).toContain('internet');
    expect(getDatabaseErrorMessage('other')).toContain('Something went wrong');
  });

  it('turns a Firestore failure into a readable error', async () => {
    const failing = () => Promise.reject({ code: 'resource-exhausted' });
    await expect(runDatabaseCall(failing)).rejects.toThrow('daily limit');
  });

  it('passes our own errors on unchanged', async () => {
    const failing = () => Promise.reject(new Error('This order is already voided.'));
    await expect(runDatabaseCall(failing)).rejects.toThrow('This order is already voided.');
  });

  it('returns the result when nothing fails', async () => {
    expect(await runDatabaseCall(() => Promise.resolve(5))).toBe(5);
  });
});
