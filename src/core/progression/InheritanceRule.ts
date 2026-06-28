/**
 * 局外 → 局内属性折算。
 *
 * 简化版：玩家等级给塔 power 一个乘区加成（每级 +2%），精灵按 bonusRatio 折算后乘入。
 * 实际 M3 不重新计算 Plant.derived，而是在 BattleSystem 构造 TowerSlot 时叠加。
 */
import type { PlayerProfile } from './PlayerProfile';
import type { SpritePet } from './SpritePet';

export interface InheritanceContext {
  readonly profile: PlayerProfile;
  readonly pets: readonly SpritePet[];
}

/** 玩家等级乘区（每级 +2%）。 */
export function playerLevelMult(profile: PlayerProfile): number {
  return 1 + (profile.level - 1) * 0.02;
}

/** 精灵总加成（所有精灵 bonusRatio * level / 10）。 */
export function petBonus(ctx: InheritanceContext): number {
  return ctx.pets.reduce((s, p) => s + p.bonusRatio * (p.level / 10), 0);
}

/** 综合乘区（玩家 × (1 + 精灵)）。 */
export function totalMultiplier(ctx: InheritanceContext): number {
  return playerLevelMult(ctx.profile) * (1 + petBonus(ctx));
}
