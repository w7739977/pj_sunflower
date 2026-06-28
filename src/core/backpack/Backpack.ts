/**
 * 背包容器。
 *
 * 设计：
 * - 矩形 rows × cols 网格。M1 默认 2×4 = 8 格。
 * - slots 可变形（未来支持不规则战场）。
 * - 不可变：变更返回新实例。
 *
 * 容器只存 PlantId 引用；Plant 实体由调用方（Game）持有。
 */
import type { PlantId } from '../../types/ids';
import type { BackpackSlot } from './BackpackSlot';
import { makeSlot } from './BackpackSlot';

export interface Backpack {
  readonly rows: number;
  readonly cols: number;
  readonly slots: readonly BackpackSlot[];
}

export function createEmptyBackpack(rows: number, cols: number): Backpack {
  const slots: BackpackSlot[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      slots.push(makeSlot(r, c));
    }
  }
  return { rows, cols, slots };
}

function idx(b: Backpack, row: number, col: number): number {
  if (row < 0 || row >= b.rows || col < 0 || col >= b.cols) {
    throw new Error(`Backpack: out-of-bounds (${row},${col})`);
  }
  return row * b.cols + col;
}

export function slotAt(b: Backpack, row: number, col: number): BackpackSlot {
  // noUncheckedIndexedAccess: slotAt 必返回值
  return b.slots[idx(b, row, col)]!;
}

export function plantAt(b: Backpack, row: number, col: number): PlantId | undefined {
  return slotAt(b, row, col).plantId;
}

/** 全部格子坐标。 */
export function allCoords(b: Backpack): readonly { row: number; col: number }[] {
  const out: { row: number; col: number }[] = [];
  for (let r = 0; r < b.rows; r++) {
    for (let c = 0; c < b.cols; c++) {
      out.push({ row: r, col: c });
    }
  }
  return out;
}

/** 找空格坐标；无空格返回 undefined。 */
export function findEmpty(b: Backpack): { row: number; col: number } | undefined {
  for (let r = 0; r < b.rows; r++) {
    for (let c = 0; c < b.cols; c++) {
      if (plantAt(b, r, c) === undefined && !slotAt(b, r, c).locked) {
        return { row: r, col: c };
      }
    }
  }
  return undefined;
}

/** 在指定格子放入植物（覆盖校验由调用方处理）。 */
export function placeAt(b: Backpack, row: number, col: number, plantId: PlantId | undefined): Backpack {
  const i = idx(b, row, col);
  const old = b.slots[i]!;
  const slots = b.slots.slice();
  slots[i] = makeSlot(row, col, plantId, old.locked);
  return { rows: b.rows, cols: b.cols, slots };
}

/** 交换两格内容。空格与空格交换也允许。 */
export function swap(
  b: Backpack,
  a: { row: number; col: number },
  c: { row: number; col: number },
): Backpack {
  const pa = plantAt(b, a.row, a.col);
  const pb = plantAt(b, c.row, c.col);
  let next = placeAt(b, a.row, a.col, pb);
  next = placeAt(next, c.row, c.col, pa);
  return next;
}

/** 收集所有已占用的 PlantId（顺序按 slot 索引）。 */
export function collectOccupied(b: Backpack): readonly PlantId[] {
  const out: PlantId[] = [];
  for (const s of b.slots) {
    if (s.plantId !== undefined) out.push(s.plantId);
  }
  return out;
}
