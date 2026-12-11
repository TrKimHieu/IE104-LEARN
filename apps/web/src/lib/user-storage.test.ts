import { describe, expect, it } from 'vitest';
import { setStorageOwner, userKey } from './user-storage';

describe('userKey', () => {
  it('mỗi tài khoản một khóa', () => {
    setStorageOwner('a');
    const a = userKey('learn.today');
    setStorageOwner('b');
    expect(userKey('learn.today')).not.toBe(a);
    setStorageOwner('');
    expect(userKey('learn.today')).toBe('learn.today');
  });
});
