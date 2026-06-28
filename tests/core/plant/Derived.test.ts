import { describe, it, expect } from 'vitest';
import { computeDerived, levelMultiplier } from '../../../src/core/plant/Derived';
import { loadSpeciesRegistry } from '../../../src/data/Loader';

const reg = loadSpeciesRegistry();
const ids = Array.from(reg.keys());
const species = reg.get(ids[0]!)!;

describe('Derived', () => {
  it('level 1 multiplier is 1.0', () => {
    expect(levelMultiplier(1)).toBe(1.0);
  });

  it('derived.power scales with level', () => {
    const d1 = computeDerived(species, 1);
    const d4 = computeDerived(species, 4);
    expect(d4.power).toBeGreaterThan(d1.power * 3);
  });

  it('derived.range stays constant across levels', () => {
    const d1 = computeDerived(species, 1);
    const d5 = computeDerived(species, 5);
    expect(d5.range).toBe(d1.range);
  });
});
