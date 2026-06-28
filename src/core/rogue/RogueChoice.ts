/**
 * 三选一词条事件。
 *
 * 在 battle 阶段每 3 波触发一次。
 * 选择后：词条加入 RunState.ownedAffixes，并影响后续杂交 / 塔属性。
 */
import type { AffixId } from '../../types/ids';

export interface RogueChoice {
  readonly offered: readonly AffixId[];
  readonly atTick: number;
}

export function makeRogueChoice(offered: readonly AffixId[], atTick: number): RogueChoice {
  return { offered, atTick };
}

/** 校验 picked 必须在 offered 内。 */
export function isValidPick(offered: readonly AffixId[], picked: AffixId): boolean {
  return offered.includes(picked);
}
