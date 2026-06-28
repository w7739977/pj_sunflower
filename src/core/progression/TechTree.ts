/**
 * 局外科技树（M3+ 暂留接口）。
 */
export interface TechNode {
  readonly id: string;
  readonly name: string;
  readonly cost: number;
  readonly requires: readonly string[];
  readonly effect: string;
}

export type TechTree = readonly TechNode[];

export function isUnlocked(_tree: TechTree, unlocked: readonly string[], nodeId: string): boolean {
  return unlocked.includes(nodeId);
}
