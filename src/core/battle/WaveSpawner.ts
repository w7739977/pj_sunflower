/**
 * 波次生成器（数据）+ 运行时调度器。
 */
import type { WaveId } from '../../types/ids';
import { asWaveId } from '../../types/ids';

export interface WaveSpawnEntry {
  readonly monsterArchetypeId: string;
  readonly count: number;
  readonly intervalMs: number;
  readonly delayMs: number;
}

export interface Wave {
  readonly id: WaveId;
  readonly index: number;
  readonly entries: readonly WaveSpawnEntry[];
  readonly isBoss?: boolean;
}

export type WaveTable = readonly Wave[];

interface WavesJsonShape {
  readonly items: ReadonlyArray<{
    readonly id: string;
    readonly index: number;
    readonly isBoss?: boolean;
    readonly entries: ReadonlyArray<{
      readonly monsterArchetypeId: string;
      readonly count: number;
      readonly intervalMs: number;
      readonly delayMs: number;
    }>;
  }>;
}

import wavesRaw from '../../data/waves.json';

export function loadWaveTable(): WaveTable {
  const raw = wavesRaw as WavesJsonShape;
  return raw.items.map(it => ({
    id: asWaveId(it.id),
    index: it.index,
    ...(it.isBoss === true ? { isBoss: true } : {}),
    entries: it.entries,
  }));
}

/** 单波次的运行时调度器。 */
export class WaveRunner {
  private readonly queue: ReadonlyArray<{
    archetypeId: string;
    atMs: number;
  }>;
  private elapsedMs = 0;
  private nextIdx = 0;
  readonly totalCount: number;
  spawnedCount = 0;

  constructor(wave: Wave) {
    const q: { archetypeId: string; atMs: number }[] = [];
    for (const e of wave.entries) {
      for (let i = 0; i < e.count; i++) {
        q.push({ archetypeId: e.monsterArchetypeId, atMs: e.delayMs + i * e.intervalMs });
      }
    }
    q.sort((a, b) => a.atMs - b.atMs);
    this.queue = q;
    this.totalCount = q.length;
  }

  /** 推进 dtMs，返回这段时间内应生成的怪物 archetype id 列表。 */
  step(dtMs: number): readonly string[] {
    this.elapsedMs += dtMs;
    const out: string[] = [];
    while (this.nextIdx < this.queue.length) {
      const item = this.queue[this.nextIdx]!;
      if (item.atMs > this.elapsedMs) break;
      out.push(item.archetypeId);
      this.nextIdx++;
      this.spawnedCount++;
    }
    return out;
  }

  get isFinishedSpawning(): boolean { return this.nextIdx >= this.queue.length; }
}

export function currentWave(table: WaveTable, index: number): Wave | undefined {
  return table.find(w => w.index === index);
}
