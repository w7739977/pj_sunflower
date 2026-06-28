/**
 * 背景：深森林绿径向渐变 + 装饰（草丛 / 光斑）。
 *
 * 装饰基于固定种子，避免每帧抖动。
 */
const DECOR: ReadonlyArray<{ x: number; y: number; emoji: string; size: number; alpha: number }> = [
  { x: 80,  y: 480, emoji: '🌿', size: 28, alpha: 0.45 },
  { x: 200, y: 510, emoji: '🌱', size: 22, alpha: 0.4 },
  { x: 360, y: 490, emoji: '🍃', size: 24, alpha: 0.35 },
  { x: 480, y: 515, emoji: '🌿', size: 26, alpha: 0.4 },
  { x: 540, y: 100, emoji: '✨', size: 14, alpha: 0.25 },
  { x: 120, y: 200, emoji: '·',  size: 12, alpha: 0.5 },
  { x: 420, y: 80,  emoji: '·',  size: 10, alpha: 0.4 },
  { x: 300, y: 350, emoji: '✨', size: 12, alpha: 0.2 },
  { x: 620, y: 500, emoji: '🌿', size: 22, alpha: 0.35 },
  { x: 920, y: 510, emoji: '🌱', size: 20, alpha: 0.3 },
];

export function drawBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // 径向渐变
  const grad = ctx.createRadialGradient(w / 2, h / 2, 80, w / 2, h / 2, w * 0.75);
  grad.addColorStop(0, '#1a2a1a');
  grad.addColorStop(1, '#0a1410');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 顶部 HUD 底色带（视觉分隔）
  const top = ctx.createLinearGradient(0, 0, 0, 64);
  top.addColorStop(0, '#101a14');
  top.addColorStop(1, '#0c1410');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, w, 64);
  ctx.strokeStyle = '#2a3a2a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 64.5);
  ctx.lineTo(w, 64.5);
  ctx.stroke();

  // 左战场区轻微暗化
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(10, 70, 600, 460);
  ctx.strokeStyle = '#1f2a1f';
  ctx.strokeRect(10.5, 70.5, 600, 460);

  // 右背包区底色
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(620, 70, 330, 460);
  ctx.strokeStyle = '#1f2a1f';
  ctx.strokeRect(620.5, 70.5, 330, 460);

  // 装饰
  for (const d of DECOR) {
    ctx.globalAlpha = d.alpha;
    ctx.font = `${d.size}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7bb53a';
    ctx.fillText(d.emoji, d.x, d.y);
  }
  ctx.globalAlpha = 1;
}
