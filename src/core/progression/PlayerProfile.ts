/**
 * 玩家局外存档。
 */
import type { SpeciesId, AffixId } from '../../types/ids';

export interface PlayerProfile {
  readonly version: number;
  readonly level: number;
  readonly exp: number;
  readonly coins: number;
  readonly unlockedSpecies: readonly SpeciesId[];
  readonly unlockedAffixSlots: number;
  readonly ownedAffixes: readonly AffixId[];
  readonly bestScore: number;
  readonly totalRuns: number;
  readonly totalWins: number;
}

export function createNewProfile(): PlayerProfile {
  return {
    version: 1,
    level: 1,
    exp: 0,
    coins: 0,
    unlockedSpecies: [],
    unlockedAffixSlots: 0,
    ownedAffixes: [],
    bestScore: 0,
    totalRuns: 0,
    totalWins: 0,
  };
}

/** 单局结算时记录战果，返回新 profile。 */
export function applyRunResult(
  profile: PlayerProfile,
  result: { win: boolean; score: number; gainedExp: number; gainedCoins: number },
): PlayerProfile {
  const exp = profile.exp + result.gainedExp;
  const level = computeLevel(exp);
  return {
    ...profile,
    exp,
    level,
    coins: profile.coins + result.gainedCoins,
    bestScore: Math.max(profile.bestScore, result.score),
    totalRuns: profile.totalRuns + 1,
    totalWins: profile.totalWins + (result.win ? 1 : 0),
  };
}

/** 简单升级公式：level n 需要 100 * n^1.5 经验。 */
function computeLevel(totalExp: number): number {
  let lv = 1;
  let need = 100;
  let acc = 0;
  while (totalExp >= acc + need) {
    acc += need;
    lv++;
    need = Math.round(100 * Math.pow(lv, 1.5));
  }
  return lv;
}
