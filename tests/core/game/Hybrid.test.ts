import { describe, it, expect } from 'vitest';
import { Game } from '../../../src/core/game/Game';
import { createInitialRunState, type GameState } from '../../../src/core/game/GameState';
import {
  loadSpeciesRegistry,
  loadHydrationTable,
  loadVariantTemplatePool,
  loadAffixPool,
  loadMonsterArchetypes,
  loadWaveTable,
} from '../../../src/data/Loader';
import { createLevel1Plant, withLevel } from '../../../src/core/plant/PlantFactory';
import { placeAt } from '../../../src/core/backpack/Backpack';

const reg = loadSpeciesRegistry();
const hybridDeps = {
  hydration: loadHydrationTable(),
  variants: loadVariantTemplatePool(),
  affixPool: loadAffixPool(),
};
const fullDeps = {
  speciesRegistry: reg,
  hybridDeps,
  monsterArchetypes: loadMonsterArchetypes(),
  waveTable: loadWaveTable(),
};

function makeGameWithTwoLevel4(): Game {
  const speciesArr = Array.from(reg.values());
  const sp1 = speciesArr[0]!;
  const sp2 = speciesArr[1]!;
  const plant1 = withLevel(createLevel1Plant(sp1), sp1, 4);
  const plant2 = withLevel(createLevel1Plant(sp2), sp2, 4);

  let run = createInitialRunState();
  const plants = new Map(run.plants);
  plants.set(plant1.id, plant1);
  plants.set(plant2.id, plant2);
  let backpack = placeAt(run.backpack, 0, 0, plant1.id);
  backpack = placeAt(backpack, 0, 1, plant2.id);
  run = { ...run, plants, backpack, maxLevelReached: 4 };

  const state: GameState = {
    run,
    progression: { playerLevel: 1, spriteBonusRatio: 0.2, damageMult: 1.0 },
    seed: 999,
  };
  return new Game(state, fullDeps);
}

describe('Game hybridize flow', () => {
  it('selects and hybridizes two level-4 plants into level 5', () => {
    const g = makeGameWithTwoLevel4();
    expect(g.toggleHybridSelection({ row: 0, col: 0 })).toBe('added');
    expect(g.toggleHybridSelection({ row: 0, col: 1 })).toBe('added');
    const r = g.hybridizeSelected();
    expect(r.ok).toBe(true);
    if (r.ok) {
      const product = g.getPlant(r.record.resultPlantId);
      expect(product?.level).toBe(5);
      expect(product?.variantFrom).toBeDefined();
    }
  });

  it('rejects selection of non-level-4 plant', () => {
    const state: GameState = {
      run: createInitialRunState(),
      progression: { playerLevel: 1, spriteBonusRatio: 0.2, damageMult: 1.0 },
      seed: 1,
    };
    const g = new Game(state, fullDeps);
    const sp = Array.from(reg.values())[0]!;
    g.placeNewPlant(sp, 0, 0); // 1 阶
    expect(g.toggleHybridSelection({ row: 0, col: 0 })).toBe('rejected-not-level4');
  });

  it('toggles selection off when clicking selected cell', () => {
    const g = makeGameWithTwoLevel4();
    expect(g.toggleHybridSelection({ row: 0, col: 0 })).toBe('added');
    expect(g.toggleHybridSelection({ row: 0, col: 0 })).toBe('removed');
  });

  it('rejects third selection', () => {
    const speciesArr = Array.from(reg.values());
    const mk = (sp: typeof speciesArr[number], lv: 1 | 2 | 3 | 4 | 5 = 4) =>
      withLevel(createLevel1Plant(sp), sp, lv);
    const p1 = mk(speciesArr[0]!);
    const p2 = mk(speciesArr[1]!);
    const p3 = mk(speciesArr[2]!);
    const plants = new Map<ReturnType<typeof createLevel1Plant>['id'], ReturnType<typeof createLevel1Plant>>();
    plants.set(p1.id, p1);
    plants.set(p2.id, p2);
    plants.set(p3.id, p3);
    let bp = createInitialRunState().backpack;
    bp = placeAt(bp, 0, 0, p1.id);
    bp = placeAt(bp, 0, 1, p2.id);
    bp = placeAt(bp, 1, 0, p3.id);
    const state: GameState = {
      run: { ...createInitialRunState(), plants, backpack: bp, maxLevelReached: 4 },
      progression: { playerLevel: 1, spriteBonusRatio: 0.2, damageMult: 1.0 },
      seed: 1,
    };
    const g = new Game(state, fullDeps);
    expect(g.toggleHybridSelection({ row: 0, col: 0 })).toBe('added');
    expect(g.toggleHybridSelection({ row: 0, col: 1 })).toBe('added');
    expect(g.toggleHybridSelection({ row: 1, col: 0 })).toBe('rejected-full');
  });

  it('rejects hybridize without 2 selected', () => {
    const g = makeGameWithTwoLevel4();
    const r = g.hybridizeSelected();
    expect(r.ok).toBe(false);
  });
});
