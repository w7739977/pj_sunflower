/**
 * 背包邻接工具（4-邻接：上下左右）。
 *
 * 用于「相邻同元素增益」等机制 —— 原作《保卫向日葵》核心微策略设计。
 */
import type { Backpack } from './Backpack';

export interface Cell { row: number; col: number; }

const NEIGHBOR_DELTAS: ReadonlyArray<readonly [number, number]> = [
  [-1, 0], [1, 0], [0, -1], [0, 1],
];

/** 遍历 4-邻接的有效格子。 */
export function forEachNeighbor(
  bp: Backpack,
  row: number,
  col: number,
  fn: (cell: Cell) => void,
): void {
  for (const [dr, dc] of NEIGHBOR_DELTAS) {
    const r = row + dr;
    const c = col + dc;
    if (r < 0 || r >= bp.rows || c < 0 || c >= bp.cols) continue;
    fn({ row: r, col: c });
  }
}
