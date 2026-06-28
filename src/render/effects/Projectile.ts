/**
 * 投射物：塔位 → 怪物位置的飞行小球。
 *
 * 渲染层独立时间轴：从 fromX/fromY 飞到 toX/toY，飞行时长 fixed（默认 180ms）。
 * 到达后由 EffectsCoordinator 触发飘字 + 粒子。
 */
import type { Element } from '../../types/attrs';
import { ELEMENT_COLORS } from '../sprites/SpriteAtlas';

export interface ProjectileSpawn {
  readonly fromX: number;
  readonly fromY: number;
  readonly toX: number;
  readonly toY: number;
  readonly element: Element;
  readonly dmg: number;
  readonly killed: boolean;
}

interface TrailPoint { x: number; y: number; age: number; }

export class Projectile {
  private elapsed = 0;
  private readonly duration: number;
  private readonly trail: TrailPoint[] = [];
  readonly data: ProjectileSpawn;

  constructor(data: ProjectileSpawn, durationMs = 180) {
    this.data = data;
    this.duration = durationMs;
  }

  get done(): boolean { return this.elapsed >= this.duration; }
  get x(): number {
    const t = Math.min(1, this.elapsed / this.duration);
    return this.data.fromX + (this.data.toX - this.data.fromX) * t;
  }
  get y(): number {
    const t = Math.min(1, this.elapsed / this.duration);
    return this.data.fromY + (this.data.toY - this.data.fromY) * t;
  }

  update(dtMs: number): void {
    this.elapsed += dtMs;
    this.trail.unshift({ x: this.x, y: this.y, age: 0 });
    for (const p of this.trail) p.age += dtMs;
    while (this.trail.length > 8) this.trail.pop();
    while (this.trail.length > 0 && this.trail[this.trail.length - 1]!.age > 220) {
      this.trail.pop();
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const color = ELEMENT_COLORS[this.data.element] ?? '#f4c20d';
    // 拖尾
    for (let i = 0; i < this.trail.length; i++) {
      const p = this.trail[i]!;
      const a = Math.max(0, 1 - p.age / 220) * 0.6;
      const r = Math.max(0.5, 4 - i * 0.4);
      ctx.fillStyle = `${color}${alphaHex(a)}`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // 主体
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function alphaHex(a: number): string {
  const v = Math.max(0, Math.min(255, Math.round(a * 255)));
  return v.toString(16).padStart(2, '0');
}
