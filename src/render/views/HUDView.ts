/**
 * HUD：顶部横向条（h=64）。
 *  左：波次 / Boss 标识 + 波次进度条
 *  中：生命
 *  右：分数 + 通关统计
 */
export interface HUDData {
  readonly waveIndex: number;     // 0-based
  readonly totalWaves: number;
  readonly livesRemaining: number;
  readonly livesMax: number;
  readonly score: number;
  readonly waveProgress: number;  // 0..1
  readonly isBossWave: boolean;
  readonly phase: string;
}

export function drawHUD(ctx: CanvasRenderingContext2D, hud: HUDData): void {
  // 顶部分三栏（已在 BackgroundView 描了底色和分隔线）
  const bar = { x: 16, y: 22, w: 240, h: 6 };

  // —— 左：波次 + 进度条 ——
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#888';
  ctx.font = '11px ui-monospace, monospace';
  ctx.fillText('WAVE', 16, 8);
  ctx.fillStyle = hud.isBossWave ? '#fcd34d' : '#eee';
  ctx.font = 'bold 20px ui-monospace, monospace';
  ctx.fillText(
    `${hud.waveIndex + 1}/${hud.totalWaves}${hud.isBossWave ? '  ⚡ BOSS' : ''}`,
    16, 22,
  );
  // 进度条
  ctx.fillStyle = '#2a2a30';
  ctx.fillRect(bar.x, 50, bar.w, bar.h);
  ctx.fillStyle = hud.isBossWave ? '#fcd34d' : '#a3e635';
  ctx.fillRect(bar.x, 50, bar.w * hud.waveProgress, bar.h);

  // —— 中：生命 ——
  ctx.fillStyle = '#888';
  ctx.font = '11px ui-monospace, monospace';
  ctx.fillText('LIVES', 410, 8);
  let heartX = 410;
  for (let i = 0; i < hud.livesMax; i++) {
    ctx.font = '20px serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(i < hud.livesRemaining ? '❤️' : '🖤', heartX, 24);
    heartX += 26;
  }

  // —— 右：分数 ——
  ctx.fillStyle = '#888';
  ctx.font = '11px ui-monospace, monospace';
  ctx.textAlign = 'right';
  ctx.fillText('SCORE', 944, 8);
  ctx.fillStyle = '#eee';
  ctx.font = 'bold 20px ui-monospace, monospace';
  ctx.fillText(`${hud.score}`, 944, 22);
  ctx.fillStyle = '#666';
  ctx.font = '10px ui-monospace, monospace';
  ctx.fillText(
    `${hud.phase === 'result' ? hud.waveIndex + 1 : hud.waveIndex}/${hud.totalWaves} cleared`,
    944, 48,
  );
}
