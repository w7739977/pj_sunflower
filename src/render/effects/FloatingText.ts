/**
 * 飘字：上浮 + 淡出。
 */
export interface FloatingTextSpawn {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly color: string;
  readonly size?: number;
  readonly lifeMs?: number;
  readonly rise?: number; // 总上浮距离
}

export class FloatingText {
  private elapsed = 0;
  private readonly life: number;
  private readonly rise: number;
  readonly data: FloatingTextSpawn;

  constructor(data: FloatingTextSpawn) {
    this.data = data;
    this.life = data.lifeMs ?? 700;
    this.rise = data.rise ?? 32;
  }

  get done(): boolean { return this.elapsed >= this.life; }

  update(dtMs: number): void { this.elapsed += dtMs; }

  draw(ctx: CanvasRenderingContext2D): void {
    const t = Math.min(1, this.elapsed / this.life);
    const alpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
    const y = this.data.y - this.rise * t;
    const size = this.data.size ?? 16;
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = `bold ${size}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // 黑描边
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.strokeText(this.data.text, this.data.x, y);
    ctx.fillStyle = this.data.color;
    ctx.fillText(this.data.text, this.data.x, y);
    ctx.globalAlpha = 1;
  }
}
