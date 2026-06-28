/**
 * 属性相性表。
 *
 * 数据驱动：data/hydration.json。
 * 表键 = 无序元素对，例如 fire+thunder 与 thunder+fire 等价。
 */
import type { Element } from '../../types/attrs';

export type HybridDirection = 'burst-dps' | 'chain-control' | 'aura-support' | 'special';

export interface HydrationEntry {
  readonly a: Element;
  readonly b: Element;
  readonly direction: HybridDirection;
  readonly flavor: string;
}

export type HydrationTable = ReadonlyMap<string, HydrationEntry>;

/** 表键（无序对）。 */
export function hydrationKey(a: Element, b: Element): string {
  return a < b ? `${a}+${b}` : `${b}+${a}`;
}

export function lookupHydration(
  table: HydrationTable,
  a: Element,
  b: Element,
): HydrationEntry | undefined {
  return table.get(hydrationKey(a, b));
}

/** 默认方向（无相性条目时使用）。 */
export const DEFAULT_DIRECTION: HybridDirection = 'aura-support';
