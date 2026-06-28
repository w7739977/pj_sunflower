/**
 * 怪物原型（数据）。
 *
 * 与 monsters.json 一一对应。
 * 实例化为运行时 Monster 由 WaveSpawner 处理。
 */
import type { MonsterId } from '../../types/ids';
import type { Element } from '../../types/attrs';

export interface MonsterArchetype {
  readonly id: MonsterId;
  readonly name: string;
  readonly baseHp: number;
  readonly speed: number; // px/s
  readonly resist: ReadonlyMap<Element, number>; // 0-1
  readonly bounty: number;
  readonly emoji: string;
}

export type MonsterArchetypeRegistry = ReadonlyMap<MonsterId, MonsterArchetype>;
