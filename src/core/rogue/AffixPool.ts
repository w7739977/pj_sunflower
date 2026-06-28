/**
 * 局内 Roguelite 词条池。
 *
 * 数据驱动：data/affixes.json。
 */
import type { AffixId } from '../../types/ids';
import type { Rarity } from '../../types/attrs';
import type { SeededRandom } from '../rng/SeededRandom';

export interface Affix {
  readonly id: AffixId;
  readonly name: string;
  readonly description: string;
  readonly rarity: Rarity;
  /** 词条效果的多区乘数 / 加数。 */
  readonly effect: Readonly<Record<string, number>>;
}

export type AffixPool = ReadonlyMap<AffixId, Affix>;

const RARITY_WEIGHT: Readonly<Record<Rarity, number>> = {
  common: 5,
  rare: 3,
  epic: 1.2,
  legendary: 0.5,
};

export interface RogueSampleInput {
  readonly pool: AffixPool;
  readonly rng: SeededRandom;
  readonly ownedAffixes: readonly AffixId[];
  readonly count: number;
}

/** 三选一采样：不放回加权抽样。 */
export function sampleRogueChoices(input: RogueSampleInput): readonly AffixId[] {
  const owned = new Set(input.ownedAffixes);
  const candidates = Array.from(input.pool.values()).filter(a => !owned.has(a.id));
  if (candidates.length === 0) return [];

  const weighted = candidates.map(a => ({ a, w: RARITY_WEIGHT[a.rarity] }));
  const out: AffixId[] = [];
  const n = Math.min(input.count, weighted.length);
  for (let i = 0; i < n; i++) {
    const arr = weighted.filter(x => !out.includes(x.a.id));
    const total = arr.reduce((s, x) => s + x.w, 0);
    let roll = input.rng.next() * total;
    let picked = arr[arr.length - 1]!.a;
    for (const item of arr) {
      roll -= item.w;
      if (roll <= 0) { picked = item.a; break; }
    }
    out.push(picked.id);
  }
  return out;
}
