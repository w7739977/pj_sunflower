/**
 * 特效协调器：接收塔攻击事件，调度投射物 / 飘字 / 粒子。
 *
 * 与 core 解耦：core 只产出 AttackEvent，渲染层独立维护时间轴与视觉表现。
 */
import type { AttackEvent } from '../../core/battle/BattleSystem';
import { ELEMENT_COLORS } from '../sprites/SpriteAtlas';
import { Projectile } from './Projectile';
import { FloatingText } from './FloatingText';
import { Particle } from './Particle';

export class EffectsCoordinator {
  private projectiles: Projectile[] = [];
  private floats: FloatingText[] = [];
  private particles: Particle[] = [];

  /** 喂入一次攻击 → 创建一个投射物（落地后才触发飘字 / 粒子）。 */
  pushAttack(a: AttackEvent): void {
    this.projectiles.push(new Projectile({
      fromX: a.fromX, fromY: a.fromY,
      toX: a.toX, toY: a.toY,
      element: a.element, dmg: a.dmg, killed: a.killed,
    }));
  }

  update(dtMs: number): void {
    // 投射物推进；落地的转飘字 + 粒子
    const landed: Projectile[] = [];
    this.projectiles = this.projectiles.filter(p => {
      p.update(dtMs);
      if (p.done) { landed.push(p); return false; }
      return true;
    });
    for (const p of landed) this.spawnImpact(p);

    this.floats = this.floats.filter(f => { f.update(dtMs); return !f.done; });
    this.particles = this.particles.filter(p => { p.update(dtMs); return !p.done; });
  }

  private spawnImpact(p: Projectile): void {
    const color = ELEMENT_COLORS[p.data.element] ?? '#f4c20d';
    // 飘字
    this.floats.push(new FloatingText({
      text: `-${Math.round(p.data.dmg)}`,
      x: p.data.toX, y: p.data.toY - 10,
      color, size: 16,
    }));
    // 命中粒子
    const n = p.data.killed ? 12 : 5;
    for (let i = 0; i < n; i++) {
      this.particles.push(new Particle(Math.random, {
        x: p.data.toX, y: p.data.toY,
        color, size: p.data.killed ? 4 : 3,
        speed: p.data.killed ? 100 + Math.random() * 120 : 60 + Math.random() * 80,
      }));
    }
    if (p.data.killed) {
      this.floats.push(new FloatingText({
        text: 'KILL', x: p.data.toX, y: p.data.toY - 32,
        color: '#fcd34d', size: 18, lifeMs: 900, rise: 40,
      }));
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) p.draw(ctx);
    for (const p of this.projectiles) p.draw(ctx);
    for (const f of this.floats) f.draw(ctx);
  }

  clear(): void {
    this.projectiles = [];
    this.floats = [];
    this.particles = [];
  }
}
