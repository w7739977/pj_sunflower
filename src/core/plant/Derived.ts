/**
 * 派生属性计算。
 *
 * M1：仅按等级缩放，词条乘区留接口（M3 接入）。
 *
 * 等级乘区：level 1 → 1.0；2 → 1.6；3 → 2.4；4 → 3.6；5 → 5.5
 * （5 阶基础数值会在杂交模板里再次校准）
 */
import type { PlantSpecies } from './PlantSpecies';
import type { PlantDerived, PlantLevel } from './Plant';

const LEVEL_MULT: Readonly<Record<PlantLevel, number>> = {
  1: 1.0,
  2: 1.6,
  3: 2.4,
  4: 3.6,
  5: 5.5,
};

export function levelMultiplier(level: PlantLevel): number {
  return LEVEL_MULT[level];
}

/** 由物种 + 等级计算派生属性（暂无词条乘区）。 */
export function computeDerived(species: PlantSpecies, level: PlantLevel): PlantDerived {
  const k = LEVEL_MULT[level];
  return {
    power: species.basePower * k,
    range: species.baseRange,
    cooldownMs: species.baseCooldownMs,
  };
}
