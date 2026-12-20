// When leaving a settings screen has to be confirmed.
import { describe, expect, it } from 'vitest';
import { losesChanges } from '../apps/web/src/panel/unsaved.ts';

const prices = '/panel/a/local/precios';

describe('leaving with unsaved changes', () => {
  it('asks when going to another screen, also with the Back button', () => {
    expect(losesChanges(true, prices, '/panel/a', 'PUSH')).toBe(true);
    expect(losesChanges(true, prices, '/panel/a/local', 'POP')).toBe(true);
  });
  it('does not ask without changes or on the same screen', () => {
    expect(losesChanges(false, prices, '/panel/a', 'PUSH')).toBe(false);
    expect(losesChanges(true, prices, prices, 'PUSH')).toBe(false);
  });
  it('never stops a redirect of the app: after saving, or when the session ends', () => {
    expect(losesChanges(true, prices, '/panel/a/local', 'REPLACE')).toBe(false);
    expect(losesChanges(true, prices, '/login', 'REPLACE')).toBe(false);
  });
});
