/**
 * 占位美术资源映射。
 *
 * 原型期用 emoji + 色块；M3 之后由 Cocos 资源管线接管。
 */
import type { Element } from '../../types/attrs';

export const ELEMENT_COLORS: Readonly<Record<Element, string>> = {
  fire: '#e84a3a',
  water: '#3a8ce8',
  thunder: '#f4c20d',
  poison: '#7bb53a',
  physical: '#9a9a9a',
};

/** 通过 emoji 字符串渲染（无图集）。 */
export function drawEmoji(
  ctx: CanvasRenderingContext2D,
  emoji: string,
  x: number,
  y: number,
  size: number,
): void {
  ctx.font = `${size}px serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, x, y);
}
