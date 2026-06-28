/**
 * 顶层 Game 类。
 *
 * M1: 背包合成
 * M2: 开放杂交
 * M3: 完整单局循环（battle / rogue / result）
 */
import type { GameState, RunState, HybridRecord, RogueOffering, RunResult } from './GameState';
import type { Phase } from './Phase';
import { createInitialRunState } from './GameState';
import type { PlantId, SpeciesId, VariantTemplateId, AffixId } from '../../types/ids';
import type { Plant } from '../plant/Plant';
import type { PlantSpecies } from '../plant/PlantSpecies';
import type { Element } from '../../types/attrs';
import type { AnyDomainEvent } from '../../types/events';
import { createLevel1Plant, withLevel } from '../plant/PlantFactory';
import { createHybridPlant } from '../plant/HybridPlantFactory';
import {
  createEmptyBackpack,
  swap as bpSwap,
  placeAt,
  plantAt,
  slotAt,
  findEmpty,
  type Backpack,
} from '../backpack/Backpack';
import { tryMerge } from '../backpack/MergeRule';
import { SeededRandom } from '../rng/SeededRandom';
import { hybridize, type HybridDeps } from '../hybrid/HybridEngine';
import type { AffixPool, Affix } from '../rogue/AffixPool';
import { sampleRogueChoices } from '../rogue/AffixPool';
import type { MonsterArchetypeRegistry } from '../battle/MonsterArchetype';
import type { WaveTable } from '../battle/WaveSpawner';
import { BattleSystem, type TowerSlot, type BattleStepResult } from '../battle/BattleSystem';
import { DEFAULT_FIELD } from '../battle/BattleField';

export type EventListener = (e: AnyDomainEvent) => void;

export interface GameDeps {
  readonly speciesRegistry: ReadonlyMap<SpeciesId, PlantSpecies>;
  readonly hybridDeps: HybridDeps;
  readonly monsterArchetypes: MonsterArchetypeRegistry;
  readonly waveTable: WaveTable;
}

const ROGUE_INTERVAL = 3; // 每 3 波一次
const POOL_SIZE = 3; // 每局物种池收紧到 3 种，保证可合到 4 阶

export class Game {
  private state: GameState;
  private listeners: Set<EventListener> = new Set();
  private readonly rng: SeededRandom;
  private readonly deps: GameDeps;
  private battle: BattleSystem | undefined;
  private speciesPool: ReadonlySet<SpeciesId>;

  constructor(initialState: GameState, deps: GameDeps) {
    this.state = initialState;
    this.deps = deps;
    this.rng = new SeededRandom(initialState.seed);
    this.speciesPool = this.rollSpeciesPool();
  }

  /** 从 registry 中随机抽 POOL_SIZE 种作为本局物种池。 */
  private rollSpeciesPool(): ReadonlySet<SpeciesId> {
    const all = Array.from(this.deps.speciesRegistry.keys());
    const n = Math.min(POOL_SIZE, all.length);
    const pool = new Set<SpeciesId>();
    while (pool.size < n) {
      pool.add(this.rng.pick(all));
    }
    return pool;
  }

  /** 本局物种池（用于渲染 / 调试）。 */
  getSpeciesPool(): readonly SpeciesId[] {
    return Array.from(this.speciesPool);
  }

  getSnapshot(): GameState { return this.state; }
  getBattle(): BattleSystem | undefined { return this.battle; }
  subscribe(fn: EventListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  protected emit(e: AnyDomainEvent): void {
    for (const l of this.listeners) l(e);
  }
  private setRun(run: RunState): void {
    this.state = { ...this.state, run };
  }

  // ===== M1：背包合成 =====

  spawnRandomPlant(): PlantId | undefined {
    const empty = findEmpty(this.state.run.backpack);
    if (!empty) return undefined;
    const ids = Array.from(this.speciesPool);
    const picked = this.rng.pick(ids);
    const species = this.deps.speciesRegistry.get(picked)!;
    return this.placeNewPlant(species, empty.row, empty.col);
  }

  placeNewPlant(species: PlantSpecies, row: number, col: number): PlantId {
    const plant = createLevel1Plant(species);
    const plants = new Map(this.state.run.plants);
    plants.set(plant.id, plant);
    const backpack = placeAt(this.state.run.backpack, row, col, plant.id);
    this.setRun({ ...this.state.run, plants, backpack });
    this.emit({ tag: 'plant:spawned', at: this.state.run.tick, plantId: plant.id, species: species.id });
    return plant.id;
  }

  fillBackpackToFull(): void {
    let run = this.state.run;
    const ids = Array.from(this.speciesPool);
    for (let i = 0; i < run.backpack.slots.length; i++) {
      const empty = findEmpty(run.backpack);
      if (!empty) break;
      const picked = this.rng.pick(ids);
      const species = this.deps.speciesRegistry.get(picked)!;
      const plant = createLevel1Plant(species);
      const plants = new Map(run.plants);
      plants.set(plant.id, plant);
      const backpack = placeAt(run.backpack, empty.row, empty.col, plant.id);
      run = { ...run, plants, backpack };
    }
    this.setRun(run);
    this.emit({ tag: 'backpack:slot-changed', at: run.tick });
  }

  swapSlots(a: { row: number; col: number }, b: { row: number; col: number }): boolean {
    const bp = bpSwap(this.state.run.backpack, a, b);
    if (bp === this.state.run.backpack) return false;
    this.setRun({ ...this.state.run, backpack: bp });
    this.emit({ tag: 'backpack:slot-changed', at: this.state.run.tick });
    return true;
  }

  mergeOrMove(
    from: { row: number; col: number },
    to: { row: number; col: number },
  ): 'moved' | 'merged' | 'rejected-max' | 'rejected-mismatch' | 'rejected-samepos' {
    if (from.row === to.row && from.col === to.col) return 'rejected-samepos';
    const run = this.state.run;
    const fromId = plantAt(run.backpack, from.row, from.col);
    const toId = plantAt(run.backpack, to.row, to.col);
    if (fromId === undefined) return 'rejected-mismatch';

    if (toId === undefined) {
      const bp1 = placeAt(run.backpack, from.row, from.col, undefined);
      const bp2 = placeAt(bp1, to.row, to.col, fromId);
      this.setRun({ ...run, backpack: bp2 });
      this.emit({ tag: 'backpack:slot-changed', at: run.tick });
      return 'moved';
    }

    const a = run.plants.get(fromId)!;
    const b = run.plants.get(toId)!;
    const result = tryMerge(a, b);
    if (!result.ok) {
      if (result.reject === 'max-level') return 'rejected-max';
      return 'rejected-mismatch';
    }
    const product = result.product!;
    const species = this.deps.speciesRegistry.get(product.speciesId)!;
    const upgraded = withLevel(b, species, product.level);

    const plants = new Map(run.plants);
    plants.delete(fromId);
    plants.set(upgraded.id, upgraded);

    const bp1 = placeAt(run.backpack, from.row, from.col, undefined);
    const bp2 = placeAt(bp1, to.row, to.col, upgraded.id);

    const maxLevelReached = Math.max(run.maxLevelReached, upgraded.level);
    this.setRun({ ...run, plants, backpack: bp2, maxLevelReached });
    this.emit({ tag: 'plant:merged', at: run.tick, resultId: upgraded.id, fromIds: [fromId, toId] });
    this.emit({ tag: 'backpack:slot-changed', at: run.tick });
    // 合并后自动补满空格（保证可继续合成至 4 阶）
    this.refillEmpty();
    return 'merged';
  }

  /** 把背包所有空格补满 1 阶植物（从本局物种池中随机抽）。 */
  refillEmpty(): void {
    let run = this.state.run;
    const ids = Array.from(this.speciesPool);
    let changed = false;
    for (;;) {
      const empty = findEmpty(run.backpack);
      if (!empty) break;
      const picked = this.rng.pick(ids);
      const species = this.deps.speciesRegistry.get(picked)!;
      const plant = createLevel1Plant(species);
      const plants = new Map(run.plants);
      plants.set(plant.id, plant);
      const backpack = placeAt(run.backpack, empty.row, empty.col, plant.id);
      run = { ...run, plants, backpack };
      changed = true;
    }
    if (changed) {
      this.setRun(run);
      this.emit({ tag: 'backpack:slot-changed', at: run.tick });
    }
  }

  rerollAll(): void {
    const fresh = createEmptyBackpack(this.state.run.backpack.rows, this.state.run.backpack.cols);
    let run: RunState = { ...this.state.run, backpack: fresh, plants: new Map<PlantId, Plant>(), hybridSelection: [] };
    this.setRun(run);
    const ids = Array.from(this.speciesPool);
    for (let i = 0; i < run.backpack.slots.length; i++) {
      const empty = findEmpty(run.backpack);
      if (!empty) break;
      const picked = this.rng.pick(ids);
      const species = this.deps.speciesRegistry.get(picked)!;
      const plant = createLevel1Plant(species);
      const plants = new Map(run.plants);
      plants.set(plant.id, plant);
      const backpack = placeAt(run.backpack, empty.row, empty.col, plant.id);
      run = { ...run, plants, backpack };
    }
    this.setRun(run);
    this.emit({ tag: 'backpack:slot-changed', at: run.tick });
  }

  setPhase(phase: Phase): void {
    this.setRun({ ...this.state.run, phase });
    this.emit({ tag: 'phase:enter', at: this.state.run.tick, phase });
  }

  // ===== M2：开放杂交 =====

  toggleHybridSelection(cell: { row: number; col: number }):
    'added' | 'removed' | 'rejected-not-level4' | 'rejected-full' {
    const run = this.state.run;
    const id = plantAt(run.backpack, cell.row, cell.col);
    if (id === undefined) return 'rejected-not-level4';
    const plant = run.plants.get(id);
    if (!plant || plant.level !== 4) return 'rejected-not-level4';

    const existsIdx = run.hybridSelection.findIndex(s => s.row === cell.row && s.col === cell.col);
    if (existsIdx >= 0) {
      const sel = run.hybridSelection.slice();
      sel.splice(existsIdx, 1);
      this.setRun({ ...run, hybridSelection: sel });
      this.emit({ tag: 'backpack:slot-changed', at: run.tick });
      return 'removed';
    }
    if (run.hybridSelection.length >= 2) return 'rejected-full';
    this.setRun({ ...run, hybridSelection: [...run.hybridSelection, cell] });
    this.emit({ tag: 'backpack:slot-changed', at: run.tick });
    return 'added';
  }

  clearHybridSelection(): void {
    if (this.state.run.hybridSelection.length === 0) return;
    this.setRun({ ...this.state.run, hybridSelection: [] });
    this.emit({ tag: 'backpack:slot-changed', at: this.state.run.tick });
  }

  hybridizeSelected(): { ok: true; record: HybridRecord } | { ok: false; reason: string } {
    const run = this.state.run;
    const sel = run.hybridSelection;
    if (sel.length !== 2) return { ok: false, reason: 'need exactly 2 selected' };

    const [fromCell, toCell] = sel;
    const fromId = plantAt(run.backpack, fromCell!.row, fromCell!.col);
    const toId = plantAt(run.backpack, toCell!.row, toCell!.col);
    if (!fromId || !toId) return { ok: false, reason: 'selected slot empty' };

    const plantA = run.plants.get(fromId)!;
    const plantB = run.plants.get(toId)!;
    if (plantA.level !== 4 || plantB.level !== 4) {
      return { ok: false, reason: 'not level 4' };
    }

    const speciesA = this.deps.speciesRegistry.get(plantA.speciesId);
    const speciesB = this.deps.speciesRegistry.get(plantB.speciesId);
    if (!speciesA || !speciesB) return { ok: false, reason: 'species missing' };

    const elementA: Element[] = [speciesA.element];
    const elementB: Element[] = [speciesB.element];

    const hybridRng = this.rng.derive(0xabcd1234);
    const result = hybridize(this.deps.hybridDeps, {
      plantA, plantB, elementA, elementB,
      rng: hybridRng,
      runAffixes: run.ownedAffixes,
    });

    const affixPool: AffixPool = this.deps.hybridDeps.affixPool;
    const affixEffects = result.affixes
      .map(id => affixPool.get(id))
      .filter((x): x is Affix => x !== undefined);
    const affixNames = affixEffects.map(a => a.name);

    const product = createHybridPlant(result.template, result.affixes, affixEffects, plantB.id);

    const plants = new Map(run.plants);
    plants.delete(plantA.id);
    plants.set(product.id, product);

    const bp1 = placeAt(run.backpack, fromCell!.row, fromCell!.col, undefined);
    const bp2 = placeAt(bp1, toCell!.row, toCell!.col, product.id);

    const record: HybridRecord = {
      direction: result.direction,
      templateId: result.template.id,
      displayName: result.template.displayName,
      emoji: result.template.emoji,
      affixNames,
      resultPlantId: product.id,
    };

    const maxLevelReached = Math.max(run.maxLevelReached, 5);
    this.setRun({
      ...run,
      plants,
      backpack: bp2,
      hybridSelection: [],
      lastHybrid: record,
      maxLevelReached,
    });
    this.emit({
      tag: 'plant:hybridized',
      at: run.tick,
      resultId: product.id,
      fromIds: [plantA.id, plantB.id],
    });
    this.emit({ tag: 'backpack:slot-changed', at: run.tick });
    return { ok: true, record };
  }

  dismissLastHybrid(): void {
    if (this.state.run.lastHybrid === undefined) return;
    this.setRun({ ...this.state.run, lastHybrid: undefined });
    this.emit({ tag: 'backpack:slot-changed', at: this.state.run.tick });
  }

  // ===== M3：战斗循环 =====

  /** 开始战斗：进入 battle phase 并启动第一波。 */
  startBattle(): void {
    if (this.state.run.battleStarted) return;
    this.battle = new BattleSystem(
      DEFAULT_FIELD,
      this.deps.monsterArchetypes,
      this.deps.waveTable,
      {
        onMonsterKilled: (bounty) => {
          this.setRun({
            ...this.state.run,
            score: this.state.run.score + bounty,
          });
        },
        onMonsterLeaked: () => {
          const lives = Math.max(0, this.state.run.livesRemaining - 1);
          this.setRun({ ...this.state.run, livesRemaining: lives });
          if (lives === 0) this.endRun(false);
        },
        onWaveCleared: (waveIndex, isBoss) => {
          this.setRun({ ...this.state.run, wavesCleared: this.state.run.wavesCleared + 1 });
          // 只有最后一波通关才算胜利（终局 Boss）
          const maxWaveIndex = this.deps.waveTable.reduce((m, w) => Math.max(m, w.index), -1);
          if (waveIndex >= maxWaveIndex) {
            this.endRun(true);
            return;
          }
          // Boss / mini-boss 波额外触发一次 Rogue；普通波按 ROGUE_INTERVAL 触发
          if (isBoss || (waveIndex + 1) % ROGUE_INTERVAL === 0) {
            this.offerRogueChoice();
          }
        },
      },
    );
    this.battle.startNextWave();
    this.setRun({
      ...this.state.run,
      battleStarted: true,
      waveIndex: 0,
      phase: 'battle',
    });
    this.emit({ tag: 'phase:enter', at: this.state.run.tick, phase: 'battle' });
    this.emit({
      tag: 'wave:start',
      at: this.state.run.tick,
      waveId: `w.${0}` as never,
      index: 0,
    });
  }

  /** 推进一个固定步长 tick。towers 由外部按背包布局计算后传入。返回 battle 步进结果（含 attacks）。 */
  tick(dtMs: number, towers: readonly TowerSlot[]): BattleStepResult {
    const run = this.state.run;
    if (run.phase !== 'battle' || !this.battle) {
      // tick 在非 battle 阶段仍累计
      this.setRun({ ...run, tick: run.tick + 1 });
      return { events: [], attacks: [] };
    }
    this.setRun({ ...run, tick: run.tick + 1 });
    const result = this.battle.step(dtMs, towers);

    // 波次完成 → 下一波 / 胜负
    if (this.battle.allWavesDone && run.phase === 'battle') {
      // 所有波打完且 Boss 死了
      this.endRun(true);
      return result;
    }

    // 当前波 runner 已结束 + 怪物清空 → 启动下一波（非 Boss 且未触发 endRun）
    if (!this.battle.allWavesDone && this.battle.monsterCount === 0) {
      const nextWaveIndex = this.battle.currentWaveIndex + 1;
      // 若 rogue offering 待选，phase 已切到 rogue，由玩家选择后继续
      if (this.state.run.phase === 'battle') {
        const started = this.battle.startNextWave();
        if (started) {
          this.setRun({ ...this.state.run, waveIndex: nextWaveIndex });
        }
      }
    }
    return result;
  }

  /** 提供 Rogue 三选一。 */
  private offerRogueChoice(): void {
    const offered = sampleRogueChoices({
      pool: this.deps.hybridDeps.affixPool,
      rng: this.rng.derive(0xcafebabe),
      ownedAffixes: this.state.run.ownedAffixes,
      count: 3,
    });
    const offering: RogueOffering = { offered };
    this.setRun({ ...this.state.run, phase: 'rogue', rogueOffering: offering });
    this.emit({ tag: 'phase:enter', at: this.state.run.tick, phase: 'rogue' });
    this.emit({ tag: 'rogue:choice-offered', at: this.state.run.tick, choices: offered });
  }

  /** 玩家选择 Rogue 词条。 */
  pickRogueChoice(affixId: AffixId): { ok: true } | { ok: false; reason: string } {
    const run = this.state.run;
    const offering = run.rogueOffering;
    if (!offering) return { ok: false, reason: 'no active offering' };
    if (!offering.offered.includes(affixId)) return { ok: false, reason: 'invalid pick' };

    this.setRun({
      ...run,
      ownedAffixes: [...run.ownedAffixes, affixId],
      rogueOffering: undefined,
      phase: 'battle',
    });
    this.emit({ tag: 'rogue:choice-picked', at: run.tick, picked: affixId });
    this.emit({ tag: 'phase:enter', at: run.tick, phase: 'battle' });
    // 继续下一波
    if (this.battle) this.battle.startNextWave();
    return { ok: true };
  }

  /** 结束单局。 */
  private endRun(win: boolean): void {
    const result: RunResult = {
      win,
      score: this.state.run.score,
      wavesCleared: this.state.run.wavesCleared,
    };
    this.setRun({ ...this.state.run, phase: 'result', result });
    this.emit({ tag: 'phase:enter', at: this.state.run.tick, phase: 'result' });
    this.emit({ tag: 'game:result', at: this.state.run.tick, win, score: result.score });
  }

  /** 重新开始一局（保留 progression）。 */
  restart(seed?: number): void {
    const newSeed = seed ?? (this.rng.derive(0x12345678).next() * 0xffffffff) >>> 0;
    const freshRun: RunState = {
      ...createInitialRunState(),
      plants: new Map(),
    };
    this.battle = undefined;
    // 重置 RNG 为新种子
    (this as unknown as { rng: SeededRandom }).rng = new SeededRandom(newSeed);
    // 重置本局物种池
    (this as unknown as { speciesPool: ReadonlySet<SpeciesId> }).speciesPool = this.rollSpeciesPool();
    this.state = { ...this.state, run: freshRun, seed: newSeed };
  }

  // ===== 工具 =====

  getPlant(id: PlantId): Plant | undefined { return this.state.run.plants.get(id); }
  plantAt(row: number, col: number): Plant | undefined {
    const id = plantAt(this.state.run.backpack, row, col);
    return id === undefined ? undefined : this.state.run.plants.get(id);
  }
  backpack(): Backpack { return this.state.run.backpack; }
  isLocked(row: number, col: number): boolean {
    return slotAt(this.state.run.backpack, row, col).locked;
  }
  isInHybridSelection(row: number, col: number): boolean {
    return this.state.run.hybridSelection.some(s => s.row === row && s.col === col);
  }

  /** 派生属性乘区：玩家等级 × (1+精灵)。供 TowerSlot 构造时使用。 */
  get damageMultiplier(): number {
    return this.state.progression.damageMult;
  }
}
