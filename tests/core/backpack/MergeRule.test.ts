/**
 * MergeRule 测试。
 */
import { describe, it, expect } from 'vitest';
import { tryMerge } from '../../../src/core/backpack/MergeRule';
import { loadSpeciesRegistry } from '../../../src/data/Loader';
import { createLevel1Plant, withLevel } from '../../../src/core/plant/PlantFactory';

const reg = loadSpeciesRegistry();
const ids = Array.from(reg.keys());
const species = reg.get(ids[0]!)!;

describe('MergeRule', () => {
  it('merges two same-species same-level plants → next level', () => {
    const a = createLevel1Plant(species);
    const b = createLevel1Plant(species);
    const r = tryMerge(a, b);
    expect(r.ok).toBe(true);
    expect(r.product!.level).toBe(2);
  });

  it('rejects different species', () => {
    const other = reg.get(ids[1]!)!;
    const a = createLevel1Plant(species);
    const b = createLevel1Plant(other);
    expect(tryMerge(a, b).reject).toBe('different-species');
  });

  it('rejects different levels', () => {
    const a = createLevel1Plant(species);
    const b = withLevel(createLevel1Plant(species), species, 2);
    expect(tryMerge(a, b).reject).toBe('different-level');
  });

  it('rejects two level-4 plants (must hybridize instead)', () => {
    const a = withLevel(createLevel1Plant(species), species, 4);
    const b = withLevel(createLevel1Plant(species), species, 4);
    expect(tryMerge(a, b).reject).toBe('max-level');
  });

  it('rejects when either side is undefined', () => {
    const a = createLevel1Plant(species);
    expect(tryMerge(a, undefined).reject).toBe('empty');
    expect(tryMerge(undefined, undefined).reject).toBe('empty');
  });

  it('chains 1→2→3→4', () => {
    let a = createLevel1Plant(species);
    let b = createLevel1Plant(species);
    let r = tryMerge(a, b);
    expect(r.product!.level).toBe(2);

    a = withLevel(createLevel1Plant(species), species, 3);
    b = withLevel(createLevel1Plant(species), species, 3);
    r = tryMerge(a, b);
    expect(r.product!.level).toBe(4);
  });
});
