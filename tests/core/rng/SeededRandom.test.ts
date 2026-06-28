import { describe, it, expect } from 'vitest';
import { SeededRandom } from '../../../src/core/rng/SeededRandom';

describe('SeededRandom', () => {
  it('produces deterministic sequence for the same seed', () => {
    const a = new SeededRandom(42);
    const b = new SeededRandom(42);
    for (let i = 0; i < 100; i++) {
      expect(a.next()).toBe(b.next());
    }
  });

  it('nextInt stays in [min, max]', () => {
    const r = new SeededRandom(7);
    for (let i = 0; i < 500; i++) {
      const v = r.nextInt(3, 9);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(9);
    }
  });

  it('pick never returns undefined', () => {
    const r = new SeededRandom(123);
    const arr = ['x', 'y', 'z'];
    for (let i = 0; i < 50; i++) {
      expect(arr).toContain(r.pick(arr));
    }
  });
});
