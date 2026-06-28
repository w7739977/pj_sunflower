/**
 * 杂交词条生成器。
 *
 * 输入：种子、属性方向、当前局内词条池（避免重复/冲突）。
 * 输出：2-4 个 AffixId（受稀有度概率与方向加权影响）。
 *
 * 关键约束：相同输入 → 相同输出（确定性）。
 *
 * 方向加权（默认）：
 *   burst-dps     → 偏 power / crit 类
 *   chain-control → 偏 chain / slow / stun 类
 *   aura-support  → 偏 aura / range 类
 *   special       → 全池平均
 *
 * 词条方向相关性通过 effect 字段的关键字嗅探实现（轻量）。
 */
import type { AffixId } from '../../types/ids';
import type { SeededRandom } from '../rng/SeededRandom';
import type { HybridDirection } from './HydrationTable';
import type { Affix, AffixPool } from '../rogue/AffixPool';
import type { Rarity } from '../../types/attrs';

export interface AffixGenInput {
  readonly rng: SeededRandom;
  readonly direction: HybridDirection;
  readonly count: number; // 2-4
  readonly ownedAffixes: readonly AffixId[]; // 排除集
  readonly pool: AffixPool;
}

const RARITY_WEIGHT: Readonly<Record<Rarity, number>> = {
  common: 5,
  rare: 3,
  epic: 1.2,
  legendary: 0.4,
};

/** 方向 → effect 字段关键字（命中则加权）。 */
const DIRECTION_KEYWORDS: Readonly<Record<HybridDirection, readonly string[]>> = {
  'burst-dps': ['power', 'crit', 'execute', 'multiCast'],
  'chain-control': ['chain', 'slow', 'stun', 'puncture'],
  'aura-support': ['aura', 'range', 'lifeSteal'],
  'special': [],
};

/** 主入口：不放回加权抽样 count 个词条。 */
export function generateAffixes(input: AffixGenInput): readonly AffixId[] {
  const { rng, direction, count, ownedAffixes, pool } = input;
  const owned = new Set(ownedAffixes);
  const keywords = DIRECTION_KEYWORDS[direction];

  // 候选池：排除已拥有
  const candidates = Array.from(pool.values()).filter(a => !owned.has(a.id));
  if (candidates.length === 0) return [];

  // 权重计算
  const weighted: { affix: Affix; w: number }[] = candidates.map(a => {
    let w = RARITY_WEIGHT[a.rarity];
    // 方向加权：effect 中含关键字 → ×1.8
    for (const k of keywords) {
      if (k in a.effect) { w *= 1.8; break; }
    }
    return { affix: a, w };
  });

  const out: AffixId[] = [];
  const remaining = new Set(weighted);
  const n = Math.min(count, weighted.length);
  for (let i = 0; i < n; i++) {
    const arr = Array.from(remaining);
    const total = arr.reduce((s, x) => s + x.w, 0);
    let roll = rng.next() * total;
    let picked: Affix | undefined;
    for (const item of arr) {
      roll -= item.w;
      if (roll <= 0) { picked = item.affix; break; }
    }
    if (!picked) picked = arr[arr.length - 1]!.affix;
    out.push(picked.id);
    // 不放回：从 remaining 删除
    for (const item of arr) {
      if (item.affix.id === picked.id) { remaining.delete(item); break; }
    }
  }
  return out;
}
