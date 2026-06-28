/**
 * 杂交交互视图。
 *
 * M2 设计：
 * - 4 阶植物可点击进入「杂交选择」模式（点击切换选中，最多两格）
 * - 选满两格 → 画「⚡ 杂交」按钮
 * - 点按钮 → 调用 onHybridize → 揭晓弹层（5 阶产物 + 词条）
 * - 揭晓弹层右上角 ✕ 关闭
 *
 * 入口由 CanvasRenderer 决定：当背包里出现 4 阶植物时显示「⚡ 进入杂交」按钮；
 * 进入后背包点击行为切换为「选格」而非「拖拽」。
 */
import type { HybridRecord } from '../../core/game/GameState';

export interface HybridModeButtonRect { x: number; y: number; w: number; h: number; }
export const HYBRID_ENTER_BUTTON: HybridModeButtonRect = { x: 632, y: 300, w: 306, h: 52 };
export const HYBRID_GO_BUTTON: HybridModeButtonRect = { x: 632, y: 252, w: 306, h: 60 };
export const HYBRID_CANCEL_BUTTON: HybridModeButtonRect = { x: 632, y: 322, w: 306, h: 40 };

export interface RevealRect { x: number; y: number; w: number; h: number; }
export const REVEAL_BOX: RevealRect = { x: 230, y: 90, w: 500, h: 360 };

export function pointInRect(p: { x: number; y: number }, r: { x: number; y: number; w: number; h: number }): boolean {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawHybridEnterButton(
  ctx: CanvasRenderingContext2D,
  hasLevel4: boolean,
  hovered: boolean,
): void {
  const r = HYBRID_ENTER_BUTTON;
  if (!hasLevel4) {
    ctx.globalAlpha = 0.35;
  }
  ctx.fillStyle = hovered ? '#3a2a40' : '#2a1c30';
  ctx.strokeStyle = hovered ? '#f4c20d' : '#6a3a5a';
  ctx.lineWidth = 2;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = hasLevel4 ? '#fcd34d' : '#888';
  ctx.font = 'bold 18px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(hasLevel4 ? '⚡  进入杂交模式' : '⚡  需要 Lv4 植物', r.x + r.w / 2, r.y + r.h / 2);
}

export function drawHybridModeUI(
  ctx: CanvasRenderingContext2D,
  selectedCount: number,
  goHovered: boolean,
  cancelHovered: boolean,
): void {
  const go = HYBRID_GO_BUTTON;
  const cancel = HYBRID_CANCEL_BUTTON;
  const ready = selectedCount === 2;

  ctx.fillStyle = ready ? (goHovered ? '#3a4030' : '#2c3520') : '#1c1c22';
  ctx.strokeStyle = ready ? '#f4c20d' : '#444';
  ctx.lineWidth = 2;
  roundRect(ctx, go.x, go.y, go.w, go.h, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = ready ? '#fcd34d' : '#666';
  ctx.font = 'bold 20px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ready ? '⚡  执行杂交 (2/2)' : `选择 4 阶植物 (${selectedCount}/2)`, go.x + go.w / 2, go.y + go.h / 2);

  ctx.fillStyle = cancelHovered ? '#3a2230' : '#1c1c22';
  ctx.strokeStyle = cancelHovered ? '#e84a3a' : '#444';
  roundRect(ctx, cancel.x, cancel.y, cancel.w, cancel.h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = cancelHovered ? '#f87171' : '#888';
  ctx.font = '14px ui-monospace, monospace';
  ctx.fillText('退出杂交模式', cancel.x + cancel.w / 2, cancel.y + cancel.h / 2);
}

export function drawReveal(
  ctx: CanvasRenderingContext2D,
  record: HybridRecord,
  closeHovered: boolean,
): void {
  // 遮罩
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, 960, 540);

  // 主体框
  const b = REVEAL_BOX;
  ctx.fillStyle = '#15151c';
  ctx.strokeStyle = '#f4c20d';
  ctx.lineWidth = 3;
  roundRect(ctx, b.x, b.y, b.w, b.h, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#888';
  ctx.font = '12px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`方向：${record.direction}`, b.x + b.w / 2, b.y + 30);

  // emoji 大图
  ctx.font = '90px serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(record.emoji, b.x + b.w / 2, b.y + 110);

  // 名称
  ctx.fillStyle = '#fcd34d';
  ctx.font = 'bold 26px ui-monospace, monospace';
  ctx.fillText(record.displayName, b.x + b.w / 2, b.y + 200);

  // 词条
  ctx.fillStyle = '#ddd';
  ctx.font = '14px ui-monospace, monospace';
  ctx.fillText('— 词条 —', b.x + b.w / 2, b.y + 240);
  ctx.fillStyle = '#a3e635';
  ctx.font = '13px ui-monospace, monospace';
  for (let i = 0; i < record.affixNames.length; i++) {
    ctx.fillText(`• ${record.affixNames[i]}`, b.x + b.w / 2, b.y + 270 + i * 22);
  }

  // 关闭按钮
  const cx = b.x + b.w - 30;
  const cy = b.y + 24;
  ctx.fillStyle = closeHovered ? '#f87171' : '#888';
  ctx.font = 'bold 22px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('×', cx, cy);
}
