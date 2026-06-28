/**
 * 战场视图（V2）：S 形多段路径 + 怪物 bobbing + 阴影 + 塔呼吸 / 攻击发光。
 */
import type { Monster } from '../../core/battle/Monster';
import type { BattleField } from '../../core/battle/BattleField';
import type { TowerSlot } from '../../core/battle/BattleSystem';
import { ELEMENT_COLORS } from '../sprites/SpriteAtlas';

const PATH_W = 44;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** 全局相位（用于呼吸 / 浮动）；外部传入「当前时间戳 ms」。 */
let _clock = 0;
export function setBattleClock(ms: number): void { _clock = ms; }

export function drawBattle(
  ctx: CanvasRenderingContext2D,
  field: BattleField,
  monsters: readonly Monster[],
  towers: readonly TowerSlot[],
  showRanges: boolean,
): void {
  drawPath(ctx, field);

  if (showRanges) {
    ctx.strokeStyle = 'rgba(244,194,13,0.18)';
    ctx.fillStyle = 'rgba(244,194,13,0.05)';
    for (const t of towers) {
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.range, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // 塔（先画底下，避免遮怪怪物）
  for (const t of towers) drawTower(ctx, t);

  // 怪物
  for (const m of monsters) drawMonster(ctx, m);
}

function drawPath(ctx: CanvasRenderingContext2D, field: BattleField): void {
  const pts = field.waypoints;
  if (pts.length < 2) return;

  // 外层藤蔓描边
  ctx.strokeStyle = '#2e4a2a';
  ctx.lineWidth = PATH_W + 8;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]!.x, pts[i]!.y);
  ctx.stroke();

  // 内层石板色
  ctx.strokeStyle = '#3a3a30';
  ctx.lineWidth = PATH_W;
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]!.x, pts[i]!.y);
  ctx.stroke();

  // 中线虚线（点缀）
  ctx.strokeStyle = 'rgba(120,140,90,0.3)';
  ctx.lineWidth = 1;
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]!.x, pts[i]!.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // 起点旗（蓝）
  drawFlag(ctx, pts[0]!.x, pts[0]!.y, '#3a8ce8');
  // 终点旗（红）
  drawFlag(ctx, pts[pts.length - 1]!.x, pts[pts.length - 1]!.y, '#e84a3a');
}

function drawFlag(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, y - 18, 3, 36);
  ctx.beginPath();
  ctx.moveTo(x + 1, y - 18);
  ctx.lineTo(x + 14, y - 14);
  ctx.lineTo(x + 1, y - 8);
  ctx.closePath();
  ctx.fill();
}

function drawMonster(ctx: CanvasRenderingContext2D, m: Monster): void {
  if (m.dead) return;
  const bob = Math.sin(_clock / 180 + m.bobPhase) * 3;
  const cx = m.x;
  const cy = m.y + bob;

  // 阴影
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(m.x, m.y + 12, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // emoji
  ctx.font = '30px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (m.hitFlashMs > 0) {
    // 受击白底圆
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillText(m.emoji, cx, cy);

  // HP 条
  const w = 36, h = 4;
  const x = m.x - w / 2, y = m.y + 18;
  ctx.fillStyle = '#000';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#3a3a3a';
  ctx.fillRect(x, y, w, h);
  const ratio = Math.max(0, m.hp / m.maxHp);
  ctx.fillStyle = ratio > 0.5 ? '#a3e635' : ratio > 0.25 ? '#f4c20d' : '#e84a3a';
  ctx.fillRect(x, y, w * ratio, h);
}

function drawTower(ctx: CanvasRenderingContext2D, t: TowerSlot): void {
  const color = ELEMENT_COLORS[t.element] ?? '#f4c20d';
  const breath = 1 + Math.sin(_clock / 600 + t.row * 1.7 + t.col * 0.3) * 0.04;
  const justFired = t.cooldownRemaining > t.cooldownMs - 120;

  // 底座光晕
  ctx.fillStyle = color + '22';
  ctx.beginPath();
  ctx.arc(t.x, t.y, 30 * breath, 0, Math.PI * 2);
  ctx.fill();

  // 攻击发光环
  if (justFired) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 24 + (t.cooldownMs - t.cooldownRemaining) / 120 * 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  void roundRect;
}
