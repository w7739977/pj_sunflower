import type { PlantId } from '../../types/ids';

/**
 * 背包单格。
 *
 * occupied: 是否被植物占用（不规则战场会有空格）
 * locked: 开局未解锁（付费/养成解锁）
 * adjacencyBonus: 邻居增益标识（如「相邻雷系 +攻」）
 */
export interface BackpackSlot {
  readonly row: number;
  readonly col: number;
  readonly plantId: PlantId | undefined;
  readonly locked: boolean;
  readonly adjacencyBonus?: string;
}

export function makeSlot(row: number, col: number, plantId?: PlantId, locked = false): BackpackSlot {
  return { row, col, plantId, locked };
}

export function isOccupied(slot: BackpackSlot): boolean {
  return slot.plantId !== undefined;
}
