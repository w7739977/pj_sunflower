/**
 * 伤害公式。
 *
 * 最终伤害 = 基础 × 等级乘区 × 词条乘区 × 元素克制 × 抗性减免。
 *
 * 元素克制（循环）：fire > thunder > water > poison > fire；physical 中立。
 * 克制倍率 1.5；被克 0.75；无关 1.0。
 *
 * 抗性：同属性减伤（按抗性百分比），克属性不享受加成。
 */
import type { Element } from '../../types/attrs';

const COUNTER_CHAIN: Readonly<Record<Element, Element>> = {
  fire: 'thunder',     // fire 克 thunder
  thunder: 'water',
  water: 'poison',
  poison: 'fire',
  physical: 'fire',    // 占位：physical 不参与循环
};

export interface DamageInput {
  readonly basePower: number;
  readonly level: number;
  readonly attackElement: Element;
  readonly targetResist: ReadonlyMap<Element, number>;
  readonly affixMultipliers: readonly number[];
}

export function elementCounter(attacker: Element, defender: Element): number {
  if (attacker === 'physical' || defender === 'physical') return 1.0;
  if (COUNTER_CHAIN[attacker] === defender) return 1.5;
  if (COUNTER_CHAIN[defender] === attacker) return 0.75;
  return 1.0;
}

const LEVEL_MULT: Readonly<Record<number, number>> = {
  1: 1.0, 2: 1.6, 3: 2.4, 4: 3.6, 5: 5.5,
};

export function computeDamage(input: DamageInput): number {
  const levelMult = LEVEL_MULT[input.level] ?? 1.0;
  const affixMult = input.affixMultipliers.reduce((a, b) => a * b, 1);
  const counter = elementCounter(input.attackElement, /* defender inferred from resist */ inferDefender(input.targetResist));
  const resist = input.targetResist.get(input.attackElement) ?? 0;
  const raw = input.basePower * levelMult * affixMult * counter;
  return Math.max(1, raw * (1 - resist));
}

/** 从抗性表推断 defender 主元素（取抗性最高者）。 */
function inferDefender(resist: ReadonlyMap<Element, number>): Element {
  let best: Element = 'physical';
  let bestVal = -1;
  for (const [k, v] of resist) {
    if (v > bestVal) { bestVal = v; best = k; }
  }
  return best;
}
