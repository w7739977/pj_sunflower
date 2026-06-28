/**
 * 顶部词条栏：横向显示已获得 affix（emoji + 简称）。
 */
import type { Affix } from '../../core/rogue/AffixPool';

export interface AffixBarData {
  readonly affixes: readonly Affix[];
  readonly originX: number;
  readonly originY: number;
}

const RARITY_COLOR: Readonly<Record<string, string>> = {
  common: '#888',
  rare: '#3aa3e8',
  epic: '#b53aa3',
  legendary: '#fcd34d',
};

export function drawAffixBar(ctx: CanvasRenderingContext2D, data: AffixBarData): void {
  const { affixes, originX, originY } = data;
  if (affixes.length === 0) {
    ctx.fillStyle = '#555';
    ctx.font = '11px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('（暂无词条）', originX, originY);
    return;
  }
  let x = originX;
  for (const a of affixes) {
    const color = RARITY_COLOR[a.rarity] ?? '#888';
    // 卡片
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, originY - 12, 86, 24, 6) : rectPath(ctx, x, originY - 12, 86, 24, 6);
    ctx.fill();
    ctx.stroke();
    // 名称缩写
    ctx.fillStyle = color;
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const name = a.name.length > 6 ? a.name.slice(0, 6) : a.name;
    ctx.fillText(name, x + 6, originY);
    x += 92;
  }
}

function rectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
