/**
 * 粒子：径向爆开 + 重力 + 淡出。
 */
export interface ParticleSpawn {
  readonly x: number;
  readonly y: number;
  readonly color: string;
  readonly speed?: number;
  readonly lifeMs?: number;
  readonly size?: number;
}

export class Particle {
  private elapsed = 0;
  private readonly life: number;
  private readonly size: number;
  private vx: number;
  private vy: number;
  private readonly color: string;
  private x: number;
  private y: number;

  constructor(rng: () => number, spawn: ParticleSpawn) {
    this.life = spawn.lifeMs ?? 450;
    this.size = spawn.size ?? 3;
    const angle = rng() * Math.PI * 2;
    const sp = spawn.speed ?? 60 + rng() * 80;
    this.vx = Math.cos(angle) * sp;
    this.vy = Math.sin(angle) * sp - 30;
    this.color = spawn.color;
    this.x = spawn.x;
    this.y = spawn.y;
  }

  get done(): boolean { return this.elapsed >= this.life; }

  update(dtMs: number): void {
    const dt = dtMs / 1000;
    this.elapsed += dtMs;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += 200 * dt;
    this.vx *= 0.96;
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const t = Math.min(1, this.elapsed / this.life);
    const alpha = 1 - t;
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * (1 - t * 0.5), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}
