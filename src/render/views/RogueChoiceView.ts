/**
 * Roguelite 三选一弹窗。
 */
import type { Affix } from '../../core/rogue/AffixPool';

export const ROGUE_BOX: { x: number; y: number; w: number; h: number } = { x: 130, y: 80, w: 700, h: 380 };

export interface RogueCardRect { x: number; y: number; w: number; h: number; }

export function rogueCardRects(): readonly RogueCardRect[] {
  const cardW = 200;
  const cardH = 260;
  const gap = 20;
  const totalW = cardW * 3 + gap * 2;
  const startX = (960 - totalW) / 2;
  const y = 150;
  return [0, 1, 2].map(i => ({
    x: startX + i * (cardW + gap),
    y,
    w: cardW,
    h: cardH,
  }));
}

export function pointInRect(p: { x: number; y: number }, r: { x: number; y: number; w: number; h: number }): boolean {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

const RARITY_COLOR: Readonly<Record<string, string>> = {
  common: '#888',
  rare: '#3aa3e8',
  epic: '#b53aa3',
  legendary: '#fcd34d',
};

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawRogueChoice(
  ctx: CanvasRenderingContext2D,
  offered: readonly Affix[],
  hoveredIndex: number | undefined,
): void {
  // 遮罩
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(0, 0, 960, 540);

  // 标题
  ctx.fillStyle = '#fcd34d';
  ctx.font = 'bold 26px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('⚡ 选择一项词条 ⚡', 960 / 2, 110);

  const rects = rogueCardRects();
  for (let i = 0; i < offered.length; i++) {
    const a = offered[i]!;
    const r = rects[i]!;
    const color = RARITY_COLOR[a.rarity] ?? '#888';
    const hovered = hoveredIndex === i;

    ctx.fillStyle = hovered ? '#22222c' : '#15151c';
    ctx.strokeStyle = hovered ? color : '#444';
    ctx.lineWidth = hovered ? 3 : 1.5;
    roundRect(ctx, r.x, r.y, r.w, r.h, 14);
    ctx.fill();
    ctx.stroke();

    // 稀有度标签
    ctx.fillStyle = color;
    ctx.font = '11px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(a.rarity.toUpperCase(), r.x + 12, r.y + 12);

    // emoji 占位（用 ⚜）
    ctx.font = '50px serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚜', r.x + r.w / 2, r.y + 80);

    // 名称
    ctx.fillStyle = '#eee';
    ctx.font = 'bold 20px ui-monospace, monospace';
    ctx.fillText(a.name, r.x + r.w / 2, r.y + 145);

    // 描述（简单折行）
    ctx.fillStyle = '#aaa';
    ctx.font = '13px ui-monospace, monospace';
    wrapText(ctx, a.description, r.x + r.w / 2, r.y + 180, r.w - 24, 18);

    // 提示
    ctx.fillStyle = hovered ? color : '#666';
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillText(hovered ? '点击选择' : '', r.x + r.w / 2, r.y + r.h - 18);
  }
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, maxW: number, lh: number): void {
  const words = text.split('');
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line + w;
    if (ctx.measureText(test).width > maxW && line.length > 0) {
      ctx.fillText(line, cx, cy);
      line = w;
      cy += lh;
    } else {
      line = test;
    }
  }
  if (line.length > 0) ctx.fillText(line, cx, cy);
}

/** 战斗结算弹层。 */
export const RESULT_BOX: { x: number; y: number; w: number; h: number } = { x: 230, y: 100, w: 500, h: 340 };

export function drawResult(
  ctx: CanvasRenderingContext2D,
  result: { win: boolean; score: number; wavesCleared: number },
  buttonHovered: boolean,
): void {
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(0, 0, 960, 540);

  const b = RESULT_BOX;
  ctx.fillStyle = '#15151c';
  ctx.strokeStyle = result.win ? '#fcd34d' : '#e84a3a';
  ctx.lineWidth = 3;
  roundRect(ctx, b.x, b.y, b.w, b.h, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = result.win ? '#fcd34d' : '#e84a3a';
  ctx.font = 'bold 36px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(result.win ? '🏆  胜  利' : '💀  失  败', b.x + b.w / 2, b.y + 80);

  ctx.fillStyle = '#eee';
  ctx.font = '18px ui-monospace, monospace';
  ctx.fillText(`得分  ${result.score}`, b.x + b.w / 2, b.y + 150);
  ctx.fillStyle = '#aaa';
  ctx.font = '14px ui-monospace, monospace';
  ctx.fillText(`通关波次  ${result.wavesCleared}`, b.x + b.w / 2, b.y + 184);

  // 重新开始按钮
  const btn = { x: b.x + b.w / 2 - 100, y: b.y + 240, w: 200, h: 50 };
  ctx.fillStyle = buttonHovered ? '#3a4030' : '#222';
  ctx.strokeStyle = buttonHovered ? '#fcd34d' : '#555';
  ctx.lineWidth = 2;
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = buttonHovered ? '#fcd34d' : '#ddd';
  ctx.font = 'bold 18px ui-monospace, monospace';
  ctx.fillText('再来一局', btn.x + btn.w / 2, btn.y + btn.h / 2);
}

export function pointInRestartButton(p: { x: number; y: number }): boolean {
  const b = RESULT_BOX;
  const btn = { x: b.x + b.w / 2 - 100, y: b.y + 240, w: 200, h: 50 };
  return pointInRect(p, btn);
}
