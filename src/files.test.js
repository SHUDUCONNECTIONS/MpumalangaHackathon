import { describe, expect, it } from 'vitest';
import { storagePath } from './files.jsx';

describe('storagePath', () => {
  it('keeps a storage path as it is', () => {
    expect(storagePath('1b2c/1700000000-deck.pdf')).toBe('1b2c/1700000000-deck.pdf');
  });
  it('turns an old public URL into its path', () => {
    expect(storagePath('https://abc.supabase.co/storage/v1/object/public/submissions/1b2c/17-my%20deck.pdf')).toBe('1b2c/17-my deck.pdf');
  });
  it('ignores empty values and URLs outside the bucket', () => {
    expect(storagePath('')).toBe('');
    expect(storagePath(null)).toBe('');
    expect(storagePath('https://example.com/file.pdf')).toBe('');
  });
});
