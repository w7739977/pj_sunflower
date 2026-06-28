/**
 * 全局属性与角色枚举。
 *
 * 设计意图：5 元素 × 3 职责的组合空间，作为「开放型杂交」的输入维度。
 * 不要随便扩展 —— 改动会波及相性表、伤害公式、词条池。
 */

/** 元素属性。植物与怪物共有。 */
export type Element = 'fire' | 'water' | 'thunder' | 'poison' | 'physical';

/** 战场职责。决定物种在战场上的角色定位。 */
export type Role = 'dps' | 'control' | 'support';

/** 稀有度。影响词条数量与基础数值乘区。 */
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

/** 属性集合辅助类型。 */
export const ALL_ELEMENTS: readonly Element[] = ['fire', 'water', 'thunder', 'poison', 'physical'] as const;
export const ALL_ROLES: readonly Role[] = ['dps', 'control', 'support'] as const;
