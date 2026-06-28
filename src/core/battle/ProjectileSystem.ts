/**
 * 投射物（M3 简化：未使用飞行投射物，所有命中即时结算）。
 *
 * 保留接口骨架供未来扩展（链式 / 范围 / DoT 等）。
 */
export interface Projectile {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly targetInstanceId: number;
  readonly damage: number;
  readonly element: string;
  readonly effects: readonly string[];
}

export function stepProjectiles(_dtMs: number, _projectiles: Projectile[]): Projectile[] {
  return [];
}
