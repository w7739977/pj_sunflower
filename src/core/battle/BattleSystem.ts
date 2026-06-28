/**
 * 战斗系统（M3）。
 *
 * 管理怪物实例、波次调度、塔冷却与攻击结算、胜负条件。
 * 由 Game.tick 调用 step(dtMs) 推进。
 *
 * 塔位置：由外部传入的「slots」描述（每塔有 plantId、屏幕坐标、攻击范围 px、冷却 ms、剩余冷却、攻击力、元素）。
 */
import type { BattleField } from './BattleField';
import { posAtProgress, pathLength } from './BattleField';
import type { Monster } from './Monster';
import type { MonsterArchetypeRegistry } from './MonsterArchetype';
import type { MonsterId } from '../../types/ids';
import { asMonsterId } from '../../types/ids';
import type { Element } from '../../types/attrs';
import { elementCounter, computeDamage } from './DamageFormula';
import { WaveRunner } from './WaveSpawner';
import type { Wave, WaveTable } from './WaveSpawner';

/** 塔位（由 Game 从背包映射而来）。 */
export interface TowerSlot {
  readonly row: number;
  readonly col: number;
  readonly plantId: string;
  readonly x: number;
  readonly y: number;
  readonly power: number;
  readonly level: number;
  readonly element: Element;
  readonly range: number;       // 攻击范围 px
  readonly cooldownMs: number;
  cooldownRemaining: number;
}

/** 塔攻击事件（供渲染层消费做投射物 / 飘字 / 粒子）。 */
export interface AttackEvent {
  readonly fromX: number;
  readonly fromY: number;
  readonly toX: number;
  readonly toY: number;
  readonly targetInstanceId: number;
  readonly dmg: number;
  readonly element: Element;
  readonly killed: boolean;
}

export interface BattleSnapshot {
  readonly monsters: readonly Monster[];
  readonly waveIndex: number;
  readonly totalWaves: number;
  readonly isBossWave: boolean;
  readonly waveProgress: number; // 0..1 当前波次推进度（已生成 / 总数）
  readonly livesRemaining: number;
  readonly score: number;
}

export interface BattleCallbacks {
  readonly onMonsterKilled?: (bounty: number) => void;
  readonly onMonsterLeaked?: () => void;
  readonly onWaveCleared?: (waveIndex: number, isBoss: boolean) => void;
}

export class BattleSystem {
  private monsters: Monster[] = [];
  private waveRunner: WaveRunner | undefined;
  private waveIndex = -1; // -1 = 尚未开始
  private monsterInstanceCounter = 1;
  private callbacks: BattleCallbacks;

  constructor(
    private readonly field: BattleField,
    private readonly archetypes: MonsterArchetypeRegistry,
    private readonly waveTable: WaveTable,
    callbacks: BattleCallbacks = {},
  ) {
    this.callbacks = callbacks;
  }

  get currentWaveIndex(): number { return this.waveIndex; }
  get totalWaves(): number { return this.waveTable.length; }
  get isBossWave(): boolean {
    const w = this.currentWaveData();
    return w?.isBoss === true;
  }
  get monsterCount(): number { return this.monsters.length; }

  private currentWaveData(): Wave | undefined {
    if (this.waveIndex < 0) return undefined;
    return this.waveTable.find(w => w.index === this.waveIndex);
  }

  /** 开始下一波；返回 false 表示无更多波。 */
  startNextWave(): boolean {
    const next = this.waveTable.find(w => w.index === this.waveIndex + 1);
    if (!next) return false;
    this.waveIndex = next.index;
    this.waveRunner = new WaveRunner(next);
    return true;
  }

  /** 是否所有波次都已通关。 */
  get allWavesDone(): boolean {
    return this.waveIndex >= 0
      && this.waveRunner?.isFinishedSpawning === true
      && this.monsters.length === 0
      && !this.waveTable.some(w => w.index > this.waveIndex);
  }

  snapshot(): BattleSnapshot {
    const total = this.waveRunner?.totalCount ?? 0;
    const spawned = this.waveRunner?.spawnedCount ?? 0;
    return {
      monsters: this.monsters.slice(),
      waveIndex: this.waveIndex,
      totalWaves: this.waveTable.length,
      isBossWave: this.isBossWave,
      waveProgress: total === 0 ? 0 : spawned / total,
      livesRemaining: 0, // 由 Game 管理
      score: 0,
    };
  }

  /** 主推进函数。返回事件标签集合供 Game 决策。 */
  step(dtMs: number, towers: readonly TowerSlot[]): BattleStepResult {
    const events: string[] = [];
    const attacks: AttackEvent[] = [];

    // 1. 波次生成
    if (this.waveRunner) {
      const ids = this.waveRunner.step(dtMs);
      for (const id of ids) {
        const m = this.spawnMonster(asMonsterId(id));
        if (m) this.monsters.push(m);
      }
    }

    // 2. 怪物推进
    const totalLen = pathLength(this.field);
    const dtSec = dtMs / 1000;
    for (const m of this.monsters) {
      if (m.dead || m.leaked) continue;
      m.pathProgress += (m.speed * dtSec) / totalLen;
      const pos = posAtProgress(this.field, m.pathProgress);
      m.x = pos.x;
      m.y = pos.y;
      if (m.hitFlashMs > 0) m.hitFlashMs = Math.max(0, m.hitFlashMs - dtMs);
      if (m.pathProgress >= 1) {
        m.leaked = true;
        events.push('leaked');
        this.callbacks.onMonsterLeaked?.();
      }
    }

    // 3. 塔攻击
    for (const t of towers) {
      if (t.cooldownRemaining > 0) t.cooldownRemaining -= dtMs;
      if (t.cooldownRemaining > 0) continue;
      const target = this.pickTarget(t);
      if (!target) continue;
      // 计算伤害
      const dmg = computeDamage({
        basePower: t.power,
        level: t.level,
        attackElement: t.element,
        targetResist: target.resist,
        affixMultipliers: [],
      });
      target.hp -= dmg;
      target.hitFlashMs = 80;
      t.cooldownRemaining = t.cooldownMs;
      const killed = target.hp <= 0 && !target.dead;
      attacks.push({
        fromX: t.x, fromY: t.y,
        toX: target.x, toY: target.y,
        targetInstanceId: target.instanceId,
        dmg, element: t.element, killed,
      });
      if (killed) {
        target.dead = true;
        events.push('killed');
        this.callbacks.onMonsterKilled?.(target.bounty);
      }
    }

    // 4. 清理死亡 / 漏怪
    if (this.monsters.some(m => m.dead || m.leaked)) {
      this.monsters = this.monsters.filter(m => !m.dead && !m.leaked);
    }

    // 5. 波次结束检测
    if (this.waveRunner
        && this.waveRunner.isFinishedSpawning
        && this.monsters.length === 0) {
      const finishedWaveIndex = this.waveIndex;
      const finishedIsBoss = this.isBossWave;
      // 标记 waveRunner 完成以避免重复触发
      this.waveRunner = undefined;
      events.push('wave-cleared');
      this.callbacks.onWaveCleared?.(finishedWaveIndex, finishedIsBoss);
    }

    return { events, attacks };
  }

  private pickTarget(t: TowerSlot): Monster | undefined {
    // 选择路径上靠前（progress 最大的、即最接近终点）的、在范围内的怪物
    let best: Monster | undefined;
    let bestProgress = -1;
    for (const m of this.monsters) {
      if (m.dead || m.leaked) continue;
      const dx = m.x - t.x;
      const dy = m.y - t.y;
      if (dx * dx + dy * dy > t.range * t.range) continue;
      if (m.pathProgress > bestProgress) {
        bestProgress = m.pathProgress;
        best = m;
      }
    }
    return best;
  }

  private spawnMonster(id: MonsterId): Monster | undefined {
    const a = this.archetypes.get(id);
    if (!a) return undefined;
    const start = posAtProgress(this.field, 0);
    return {
      instanceId: this.monsterInstanceCounter++,
      archetypeId: a.id,
      archetype: a,
      hp: a.baseHp,
      maxHp: a.baseHp,
      speed: a.speed,
      resist: a.resist,
      bounty: a.bounty,
      emoji: a.emoji,
      pathProgress: 0,
      x: start.x,
      y: start.y,
      dead: false,
      leaked: false,
      hitFlashMs: 0,
      bobPhase: Math.random() * Math.PI * 2,
    };
  }

  /** 元素克制查询（暴露给 UI 显示）。 */
  counterHint(attacker: Element, defender: Element): number {
    return elementCounter(attacker, defender);
  }
}

export interface BattleStepResult {
  readonly events: readonly string[];
  readonly attacks: readonly AttackEvent[];
}
