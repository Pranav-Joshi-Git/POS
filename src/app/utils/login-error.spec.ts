import { getLoginErrorMessage } from './login-error';

describe('getLoginErrorMessage', () => {
  it('uses one message for a wrong password and an unknown email', () => {
    expect(getLoginErrorMessage('auth/invalid-credential')).toBe('Wrong email or password.');
    expect(getLoginErrorMessage('auth/user-not-found')).toBe('Wrong email or password.');
  });

  it('explains a missing internet connection', () => {
    expect(getLoginErrorMessage('auth/network-request-failed')).toContain('internet');
  });

  it('has a general message for codes it does not know', () => {
    expect(getLoginErrorMessage('auth/something-new')).toBe('Could not sign in. Please try again.');
  });
});
