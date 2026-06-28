/**
 * 同种合并规则。
 *
 * 1 阶 × 2 → 2 阶；2 阶 × 2 → 3 阶；3 阶 × 2 → 4 阶。
 * 4 阶不再合并（进入杂交流程产出 5 阶）。
 *
 * M1：合并后的词条为空（继承策略 M2 接入）。
 */
import type { Plant, PlantLevel } from '../plant/Plant';

export type MergeReject = 'different-species' | 'different-level' | 'max-level' | 'empty';

export interface MergeResult {
  readonly ok: boolean;
  readonly reject?: MergeReject;
  /** 合并产物（ok=true 时存在，新 id）。 */
  readonly product?: Plant;
}

export function tryMerge(a: Plant | undefined, b: Plant | undefined): MergeResult {
  if (!a || !b) return { ok: false, reject: 'empty' };
  if (a.speciesId !== b.speciesId) return { ok: false, reject: 'different-species' };
  if (a.level !== b.level) return { ok: false, reject: 'different-level' };
  if (a.level >= 4) return { ok: false, reject: 'max-level' };

  const newLevel = (a.level + 1) as PlantLevel;
  return {
    ok: true,
    product: {
      id: b.id, // 复用 b 的 id，便于调用方就地替换
      speciesId: a.speciesId,
      level: newLevel,
      affixes: [],
      variantFrom: undefined,
      derived: {
        // 用 a 的派生做基础，乘一个等级倍率比
        power: a.derived.power * (levelRatio(newLevel) / levelRatio(a.level)),
        range: a.derived.range,
        cooldownMs: a.derived.cooldownMs,
      },
    },
  };
}

function levelRatio(level: PlantLevel): number {
  const table: Readonly<Record<PlantLevel, number>> = {
    1: 1.0, 2: 1.6, 3: 2.4, 4: 3.6, 5: 5.5,
  };
  return table[level];
}
