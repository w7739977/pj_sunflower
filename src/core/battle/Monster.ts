/**
 * 怪物运行时实例 + 原型引用。
 */
import type { MonsterId } from '../../types/ids';
import type { Element } from '../../types/attrs';
import type { MonsterArchetype } from './MonsterArchetype';

/** 怪物原型（数据）—— 重导出便于外部单点引用。 */
export type { MonsterArchetype } from './MonsterArchetype';

export interface Monster {
  readonly instanceId: number;
  readonly archetypeId: MonsterId;
  readonly archetype: MonsterArchetype;
  hp: number;
  readonly maxHp: number;
  readonly speed: number;        // px/s
  readonly resist: ReadonlyMap<Element, number>;
  readonly bounty: number;
  readonly emoji: string;
  /** 沿路径的进度 0..1（0=出生，1=终点）。 */
  pathProgress: number;
  /** 当前屏幕坐标（由 pathProgress 与路径总长换算）。 */
  x: number;
  y: number;
  /** 已被击杀（用于清理）。 */
  dead: boolean;
  /** 已抵达终点（用于扣命清理）。 */
  leaked: boolean;
  /** 命中闪光剩余 ms（>0 时绘制白色叠加）。 */
  hitFlashMs: number;
  /** 渲染层上下浮动初相（0..2π，由出生时随机）。 */
  bobPhase: number;
}
