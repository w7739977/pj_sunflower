/**
 * 变体模板（5 阶物种壳）。
 *
 * 每个方向（burst-dps / chain-control / aura-support / special）下若干模板。
 * 模板决定基础数值、emoji、视觉感；词条由 AffixGenerator 单独生成。
 */
import type { VariantTemplateId } from '../../types/ids';
import type { HybridDirection } from './HydrationTable';
import type { Element, Role, Rarity } from '../../types/attrs';
import type { SeededRandom } from '../rng/SeededRandom';

export interface VariantTemplate {
  readonly id: VariantTemplateId;
  readonly direction: HybridDirection;
  readonly primaryElement: Element;
  readonly role: Role;
  readonly rarity: Rarity;
  readonly power: number;
  readonly range: number;
  readonly cooldownMs: number;
  readonly emoji: string;
  readonly displayName: string;
}

export type VariantTemplatePool = ReadonlyMap<VariantTemplateId, VariantTemplate>;

export function filterByDirection(
  pool: VariantTemplatePool,
  direction: HybridDirection,
): readonly VariantTemplate[] {
  return Array.from(pool.values()).filter(t => t.direction === direction);
}

/**
 * 按方向采样一个变体模板。
 *
 * 权重：与主属性相同时 ×2（鼓励属性连贯）。
 * 池为空时抛错（数据问题）。
 */
export function sampleTemplate(
  pool: VariantTemplatePool,
  direction: HybridDirection,
  primaryElement: Element,
  rng: SeededRandom,
): VariantTemplate {
  const candidates = filterByDirection(pool, direction);
  if (candidates.length === 0) {
    throw new Error(`VariantTemplate: empty pool for direction ${direction}`);
  }
  // 构造加权表
  const weighted: { t: VariantTemplate; w: number }[] = candidates.map(t => ({
    t,
    w: t.primaryElement === primaryElement ? 2 : 1,
  }));
  const total = weighted.reduce((s, x) => s + x.w, 0);
  let roll = rng.next() * total;
  for (const w of weighted) {
    roll -= w.w;
    if (roll <= 0) return w.t;
  }
  // 浮点兜底
  return weighted[weighted.length - 1]!.t;
}
