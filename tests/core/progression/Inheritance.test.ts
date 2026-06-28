import { describe, it, expect } from 'vitest';
import {
  playerLevelMult,
  petBonus,
  totalMultiplier,
} from '../../../src/core/progression/InheritanceRule';
import type { PlayerProfile } from '../../../src/core/progression/PlayerProfile';
import type { SpritePet } from '../../../src/core/progression/SpritePet';

function profile(level: number): PlayerProfile {
  return {
    version: 1,
    level,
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

function pet(level: number, bonusRatio: number): SpritePet {
  return { id: 'pet.test', name: '测试精灵', element: 'physical', level, bonusRatio };
}

describe('InheritanceRule', () => {
  it('playerLevelMult: 每级 +2%', () => {
    expect(playerLevelMult(profile(1))).toBe(1.0);
    expect(playerLevelMult(profile(2))).toBe(1.02);
    expect(playerLevelMult(profile(11))).toBeCloseTo(1.2, 5);
  });

  it('petBonus: bonusRatio × level/10', () => {
    expect(petBonus({ profile: profile(1), pets: [] })).toBe(0);
    // bonusRatio 0.5, level 10 → 0.5 × 1 = 0.5
    expect(petBonus({ profile: profile(1), pets: [pet(10, 0.5)] })).toBeCloseTo(0.5, 5);
  });

  it('totalMultiplier = playerMult × (1 + petBonus)', () => {
    const m = totalMultiplier({ profile: profile(6), pets: [pet(10, 0.3)] });
    // (1 + 5*0.02) × (1 + 0.3) = 1.1 × 1.3 = 1.43
    expect(m).toBeCloseTo(1.43, 5);
  });
});
