import { describe, expect, it } from 'vitest';
import { sanitizeState } from '../src/lib/sanitize';
import { defaultState } from '../src/lib/store';

const clean = (x: unknown) => sanitizeState(x, defaultState());
const profile = { nickname: 'x', why: '', goalDays: 90, createdAt: Date.now() };

describe('first-run tutorial flag', () => {
  it('is pending for a brand new user', () => {
    expect(defaultState().tutorialSeen).toBe(false);
    expect(clean({}).tutorialSeen).toBe(false);
  });

  it('is not shown to people who used the app before it existed', () => {
    expect(clean({ profile }).tutorialSeen).toBe(true);
  });

  it('survives a reload either way', () => {
    expect(clean({ profile, tutorialSeen: false }).tutorialSeen).toBe(false);
    expect(clean({ profile, tutorialSeen: true }).tutorialSeen).toBe(true);
    expect(clean({ profile, tutorialSeen: 'no' }).tutorialSeen).toBe(true);
  });
});
