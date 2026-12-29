import { isTestProject } from './test-project';

describe('isTestProject', () => {
  it('is true for the dev project', () => {
    expect(isTestProject('crunchx-pos-dev')).toBe(true);
  });

  it('is false for the live project', () => {
    expect(isTestProject('crunchx-pos')).toBe(false);
  });
});
