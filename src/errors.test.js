import { describe, expect, it } from 'vitest';
import { friendlyError, OFFLINE } from './errors.js';

describe('friendlyError', () => {
  it('replaces connection and server failures with a plain message', () => {
    expect(friendlyError(new TypeError('Failed to fetch'), 'x')).toBe(OFFLINE);
    expect(friendlyError({ message: 'TypeError: Load failed' }, 'x')).toBe(OFFLINE);
    expect(friendlyError({ message: '{}' }, 'x')).toBe(OFFLINE);
    expect(friendlyError({ name: 'AuthRetryableFetchError', message: '' }, 'x')).toBe(OFFLINE);
    expect(friendlyError({ status: 526, message: 'oops' }, 'x')).toBe(OFFLINE);
  });
  it('keeps real answers from the server, and falls back when there is no message', () => {
    expect(friendlyError({ status: 400, message: 'Invalid login credentials' }, 'x')).toBe('Invalid login credentials');
    expect(friendlyError({}, 'Could not sign in')).toBe('Could not sign in');
  });
});
