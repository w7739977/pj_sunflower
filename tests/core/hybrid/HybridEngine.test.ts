/**
 * 开放型杂交引擎测试。
 */
import { describe, it, expect } from 'vitest';
import { hybridize, type HybridDeps } from '../../../src/core/hybrid/HybridEngine';
import { loadHydrationTable, loadVariantTemplatePool, loadAffixPool, loadSpeciesRegistry } from '../../../src/data/Loader';
import { SeededRandom } from '../../../src/core/rng/SeededRandom';
import { createLevel1Plant, withLevel } from '../../../src/core/plant/PlantFactory';
import type { Plant } from '../../../src/core/plant/Plant';
import type { Element } from '../../../src/types/attrs';

const deps: HybridDeps = {
  hydration: loadHydrationTable(),
  variants: loadVariantTemplatePool(),
  affixPool: loadAffixPool(),
};
const species = loadSpeciesRegistry();
const ids = Array.from(species.keys());

function makeL4Plant(index: number): { plant: Plant; elements: Element[] } {
  const sp = species.get(ids[index]!)!;
  const plant = withLevel(createLevel1Plant(sp), sp, 4);
  return { plant, elements: [sp.element] };
}

describe('HybridEngine', () => {
  it('is deterministic given the same seed and inputs', () => {
    const a = makeL4Plant(0);
    const b = makeL4Plant(2);
    const out1 = hybridize(deps, {
      plantA: a.plant, plantB: b.plant, elementA: a.elements, elementB: b.elements,
      rng: new SeededRandom(42), runAffixes: [],
    });
    const out2 = hybridize(deps, {
      plantA: a.plant, plantB: b.plant, elementA: a.elements, elementB: b.elements,
      rng: new SeededRandom(42), runAffixes: [],
    });
    expect(out2.template.id).toBe(out1.template.id);
    expect(out2.affixes).toEqual(out1.affixes);
    expect(out2.direction).toBe(out1.direction);
  });

  it('resolves direction from hydration table (fire + thunder → burst-dps)', () => {
    const fireSp = Array.from(species.values()).find(s => s.element === 'fire')!;
    const thunderSp = Array.from(species.values()).find(s => s.element === 'thunder')!;
    const a = { plant: withLevel(createLevel1Plant(fireSp), fireSp, 4), elements: ['fire'] as Element[] };
    const b = { plant: withLevel(createLevel1Plant(thunderSp), thunderSp, 4), elements: ['thunder'] as Element[] };
    const out = hybridize(deps, {
      plantA: a.plant, plantB: b.plant, elementA: a.elements, elementB: b.elements,
      rng: new SeededRandom(7), runAffixes: [],
    });
    expect(out.direction).toBe('burst-dps');
  });

  it('produces a template from the correct direction pool', () => {
    const a = makeL4Plant(0);
    const b = makeL4Plant(2);
    const out = hybridize(deps, {
      plantA: a.plant, plantB: b.plant, elementA: a.elements, elementB: b.elements,
      rng: new SeededRandom(99), runAffixes: [],
    });
    expect(out.template.direction).toBe(out.direction);
  });

  it('does not return duplicate affixes', () => {
    const a = makeL4Plant(0);
    const b = makeL4Plant(1);
    const out = hybridize(deps, {
      plantA: a.plant, plantB: b.plant, elementA: a.elements, elementB: b.elements,
      rng: new SeededRandom(123), runAffixes: [],
    });
    const set = new Set(out.affixes);
    expect(set.size).toBe(out.affixes.length);
  });

  it('excludes already-owned affixes', () => {
    const a = makeL4Plant(0);
    const b = makeL4Plant(1);
    // 先取一次产物
    const out1 = hybridize(deps, {
      plantA: a.plant, plantB: b.plant, elementA: a.elements, elementB: b.elements,
      rng: new SeededRandom(55), runAffixes: [],
    });
    // 再用相同植物 + 上次的 affixes 作为排除集
    const out2 = hybridize(deps, {
      plantA: a.plant, plantB: b.plant, elementA: a.elements, elementB: b.elements,
      rng: new SeededRandom(55), runAffixes: out1.affixes,
    });
    for (const id of out1.affixes) {
      expect(out2.affixes).not.toContain(id);
    }
  });

  it('throws when either plant is not level 4', () => {
    const sp = species.get(ids[0]!)!;
    const l1 = createLevel1Plant(sp);
    const l4 = withLevel(createLevel1Plant(sp), sp, 4);
    expect(() => hybridize(deps, {
      plantA: l1, plantB: l4, elementA: [sp.element], elementB: [sp.element],
      rng: new SeededRandom(1), runAffixes: [],
    })).toThrow();
  });
});
