/**
 * 植物精灵养成。
 *
 * M3 最小：1 个槽位，固定 bonusRatio 0.2。
 * 后续扩展：养成、解锁更多槽。
 */
import type { Element } from '../../types/attrs';

export interface SpritePet {
  readonly id: string;
  readonly name: string;
  readonly element: Element;
  readonly level: number;
  readonly bonusRatio: number;
}

export const DEFAULT_PET: SpritePet = {
  id: 'pet.sprout',
  name: '幼苗',
  element: 'physical',
  level: 1,
  bonusRatio: 0.2,
};

export function levelUp(pet: SpritePet): SpritePet {
  return { ...pet, level: pet.level + 1 };
}
