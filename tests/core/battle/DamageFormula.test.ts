import { describe, it, expect } from 'vitest';
import { computeDamage, elementCounter } from '../../../src/core/battle/DamageFormula';
import type { Element } from '../../../src/types/attrs';

function resistOf(entries: [Element, number][]): ReadonlyMap<Element, number> {
  return new Map(entries);
}

describe('DamageFormula', () => {
  it('should apply element counter multiplier (fire → thunder = 1.5x)', () => {
    // 攻击方 fire, 防御方 thunder → 克制 1.5
    expect(elementCounter('fire', 'thunder')).toBe(1.5);
    // 反向被克
    expect(elementCounter('thunder', 'fire')).toBe(0.75);
    // 无关
    expect(elementCounter('fire', 'fire')).toBe(1.0);
    // physical 中立
    expect(elementCounter('physical', 'fire')).toBe(1.0);
  });

  it('should respect target resist (sub-linear reduction)', () => {
    // basePower=100, level=1, attackElement=fire, target fire resist=0.5
    const dmg = computeDamage({
      basePower: 100,
      level: 1,
      attackElement: 'fire',
      targetResist: resistOf([['fire', 0.5]]),
      affixMultipliers: [],
    });
    // 无克制（inferDefender 选抗性最高 = fire，attack 也是 fire → 同元素 1.0）
    // 100 × 1 × 1 × (1 - 0.5) = 50
    expect(dmg).toBe(50);
  });

  it('should clamp to at least 1 damage', () => {
    const dmg = computeDamage({
      basePower: 1,
      level: 1,
      attackElement: 'water',
      targetResist: resistOf([['water', 0.99]]),
      affixMultipliers: [],
    });
    expect(dmg).toBeGreaterThanOrEqual(1);
  });

  it('should apply level multiplier', () => {
    const dmg1 = computeDamage({
      basePower: 30, level: 1, attackElement: 'fire',
      targetResist: resistOf([]), affixMultipliers: [],
    });
    const dmg4 = computeDamage({
      basePower: 30, level: 4, attackElement: 'fire',
      targetResist: resistOf([]), affixMultipliers: [],
    });
    // level 4 mult = 3.6 vs level 1 = 1.0
    expect(dmg4 / dmg1).toBeCloseTo(3.6, 5);
  });
});
