/**
 * 物种原型。
 *
 * 数据驱动：与 species.json 一一对应。
 * M3 最小内容量：5 元素各 1 种 + 1 物理 = 6 种。
 */
import type { SpeciesId } from '../../types/ids';
import type { Element, Role, Rarity } from '../../types/attrs';

export interface PlantSpecies {
  readonly id: SpeciesId;
  readonly name: string;
  readonly element: Element;
  readonly role: Role;
  readonly baseRarity: Rarity;
  /** 1 阶基础攻击（dps / control 强度 / support 强度共用一个数值轴）。 */
  readonly basePower: number;
  /** 攻击范围（格）。 */
  readonly baseRange: number;
  /** 攻击间隔（ms）。 */
  readonly baseCooldownMs: number;
  /** 显示用 emoji（原型期占位美术）。 */
  readonly emoji: string;
}

/** 物种注册表。运行时由 data/species.json 装载。 */
export type SpeciesRegistry = ReadonlyMap<SpeciesId, PlantSpecies>;
