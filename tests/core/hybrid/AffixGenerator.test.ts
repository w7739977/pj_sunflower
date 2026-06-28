import { describe, it, expect } from 'vitest';
import { generateAffixes } from '../../../src/core/hybrid/AffixGenerator';
import { loadAffixPool } from '../../../src/data/Loader';
import { SeededRandom } from '../../../src/core/rng/SeededRandom';

const pool = loadAffixPool();

describe('AffixGenerator', () => {
  it('respects count when pool is large enough', () => {
    const out = generateAffixes({
      rng: new SeededRandom(1),
      direction: 'burst-dps',
      count: 3,
      ownedAffixes: [],
      pool,
    });
    expect(out.length).toBe(3);
  });

  it('excludes owned affixes', () => {
    const all = Array.from(pool.keys());
    const out = generateAffixes({
      rng: new SeededRandom(2),
      direction: 'burst-dps',
      count: 3,
      ownedAffixes: all.slice(0, 5),
      pool,
    });
    for (const id of all.slice(0, 5)) {
      expect(out).not.toContain(id);
    }
  });

  it('is deterministic given same seed and inputs', () => {
    const a = generateAffixes({
      rng: new SeededRandom(77),
      direction: 'chain-control',
      count: 4,
      ownedAffixes: [],
      pool,
    });
    const b = generateAffixes({
      rng: new SeededRandom(77),
      direction: 'chain-control',
      count: 4,
      ownedAffixes: [],
      pool,
    });
    expect(b).toEqual(a);
  });

  it('returns no duplicates', () => {
    const out = generateAffixes({
      rng: new SeededRandom(321),
      direction: 'special',
      count: 4,
      ownedAffixes: [],
      pool,
    });
    expect(new Set(out).size).toBe(out.length);
  });
});
