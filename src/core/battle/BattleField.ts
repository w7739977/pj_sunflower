/**
 * 战场。
 *
 * V2：支持 S 形多段折线路径（waypoints）。
 * - 怪物沿 waypoints 顺序前进；
 * - posAtProgress(): {x,y} 由 pathProgress 计算屏幕坐标；
 * - pathLength 累加各段长度。
 */
export interface Waypoint { readonly x: number; readonly y: number; }

export interface BattleField {
  readonly width: number;
  readonly height: number;
  /** 路径节点（≥2 点），怪物按顺序遍历。 */
  readonly waypoints: ReadonlyArray<Waypoint>;
}

/** 默认战场（V2 S 形 6 点）。 */
export const DEFAULT_FIELD: BattleField = {
  width: 960,
  height: 540,
  waypoints: [
    { x: 20, y: 130 },
    { x: 560, y: 130 },
    { x: 60, y: 280 },
    { x: 560, y: 280 },
    { x: 20, y: 430 },
    { x: 600, y: 430 },
  ],
};

/** 给定 pathProgress (0..1) 计算屏幕坐标。 */
export function posAtProgress(field: BattleField, progress: number): Waypoint {
  const pts = field.waypoints;
  if (pts.length === 0) return { x: 0, y: 0 };
  if (pts.length === 1) return pts[0]!;
  const total = pathLength(field);
  const target = Math.max(0, Math.min(1, progress)) * total;
  let walked = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    if (walked + segLen >= target) {
      const t = segLen > 0 ? (target - walked) / segLen : 0;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    walked += segLen;
  }
  return pts[pts.length - 1]!;
}

/** 路径总长度（px）。 */
export function pathLength(field: BattleField): number {
  const pts = field.waypoints;
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    total += Math.hypot(pts[i + 1]!.x - pts[i]!.x, pts[i + 1]!.y - pts[i]!.y);
  }
  return total;
}
