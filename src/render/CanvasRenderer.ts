/**
 * Web 原型渲染器（V2 布局）。
 *
 * 顶部 HUD 条 + 左 S 形战场 + 右背包 + 右下按钮区。
 * 集成 EffectsCoordinator 渲染投射物 / 飘字 / 粒子。
 */
import type { Game } from '../core/game/Game';
import type { BackpackSlot } from '../core/backpack/BackpackSlot';
import type { Plant } from '../core/plant/Plant';
import type { PlantSpecies, SpeciesRegistry } from '../core/plant/PlantSpecies';
import type { Affix } from '../core/rogue/AffixPool';
import {
  drawBackpack,
  pickCell,
  DEFAULT_LAYOUT,
  type BackpackDrawContext,
} from './views/BackpackView';
import { drawBattle, setBattleClock } from './views/BattleView';
import { drawHUD, type HUDData } from './views/HUDView';
import {
  drawRogueChoice,
  drawResult,
  rogueCardRects,
  pointInRect,
  pointInRestartButton,
} from './views/RogueChoiceView';
import {
  drawHybridEnterButton,
  drawHybridModeUI,
  drawReveal,
  HYBRID_ENTER_BUTTON,
  HYBRID_GO_BUTTON,
  HYBRID_CANCEL_BUTTON,
  REVEAL_BOX,
} from './views/HybridView';
import { drawBackground } from './views/BackgroundView';
import { drawAffixBar } from './views/AffixBarView';
import { EffectsCoordinator } from './effects/EffectsCoordinator';
import type { BattleField } from '../core/battle/BattleField';
import type { TowerSlot } from '../core/battle/BattleSystem';
import { DEFAULT_FIELD } from '../core/battle/BattleField';

export interface RerollButtonRect { x: number; y: number; w: number; h: number; }
export const REROLL_BUTTON: RerollButtonRect = { x: 632, y: 252, w: 306, h: 40 };
export const START_BUTTON: { x: number; y: number; w: number; h: number } = { x: 632, y: 360, w: 306, h: 44 };
export const RANGE_BUTTON: { x: number; y: number; w: number; h: number } = { x: 632, y: 360, w: 306, h: 32 };
export const SPEED_BUTTON: { x: number; y: number; w: number; h: number } = { x: 632, y: 400, w: 150, h: 32 };

export interface RendererCallbacks {
  readonly onRerollClick: () => void;
  readonly onHybridEnterClick: () => void;
  readonly onHybridGoClick: () => void;
  readonly onHybridCancelClick: () => void;
  readonly onRevealClose: () => void;
  readonly onSlotClick: (row: number, col: number) => void;
  readonly onStartBattle: () => void;
  readonly onRoguePick: (index: number) => void;
  readonly onRestart: () => void;
  readonly onToggleRanges: () => void;
  readonly onToggleSpeed: () => void;
}

export interface RendererOptions {
  readonly canvas: HTMLCanvasElement;
  readonly speciesRegistry: SpeciesRegistry;
  readonly affixPool: import('../core/rogue/AffixPool').AffixPool;
  readonly getCursor: () => { x: number; y: number };
  readonly getDrag: () => { from: { row: number; col: number } | undefined; isDragging: boolean };
  readonly getHybridMode: () => boolean;
  readonly getShowRanges: () => boolean;
  readonly getGameSpeed: () => number;
  readonly effects: EffectsCoordinator;
  readonly callbacks: RendererCallbacks;
}

export class CanvasRenderer {
  private rafId: number | null = null;
  private unsubscribe: (() => void) | undefined;
  private dirty = true;

  constructor(
    private readonly game: Game,
    private readonly opts: RendererOptions,
  ) {}

  start(): void {
    const ctx = this.opts.canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas2D not supported');

    this.unsubscribe = this.game.subscribe(() => { this.dirty = true; });
    this.opts.canvas.addEventListener('pointermove', () => { this.dirty = true; });
    this.opts.canvas.addEventListener('click', this.onClick);

    const render = () => {
      if (this.dirty) {
        this.draw(ctx);
        this.dirty = false;
      }
      this.rafId = requestAnimationFrame(render);
    };
    this.dirty = true;
    render();
  }

  requestRedraw(): void { this.dirty = true; }

  stop(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    this.opts.canvas.removeEventListener('click', this.onClick);
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  private onClick = (e: MouseEvent): void => {
    const rect = this.opts.canvas.getBoundingClientRect();
    const scaleX = this.opts.canvas.width / rect.width;
    const scaleY = this.opts.canvas.height / rect.height;
    const p = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };

    const run = this.game.getSnapshot().run;
    const phase = run.phase;
    const hybridMode = this.opts.getHybridMode();

    if (run.lastHybrid !== undefined) {
      const cx = REVEAL_BOX.x + REVEAL_BOX.w - 30;
      const cy = REVEAL_BOX.y + 24;
      if (Math.abs(p.x - cx) < 20 && Math.abs(p.y - cy) < 20) this.opts.callbacks.onRevealClose();
      return;
    }

    if (phase === 'result') {
      if (pointInRestartButton(p)) this.opts.callbacks.onRestart();
      return;
    }

    if (phase === 'rogue') {
      const rects = rogueCardRects();
      for (let i = 0; i < rects.length; i++) {
        if (pointInRect(p, rects[i]!)) { this.opts.callbacks.onRoguePick(i); return; }
      }
      return;
    }

    if (hybridMode) {
      if (pointInRect(p, HYBRID_GO_BUTTON)) { this.opts.callbacks.onHybridGoClick(); return; }
      if (pointInRect(p, HYBRID_CANCEL_BUTTON)) { this.opts.callbacks.onHybridCancelClick(); return; }
      const cell = pickCell(p.x, p.y, this.game.backpack());
      if (cell) { this.opts.callbacks.onSlotClick(cell.row, cell.col); return; }
      return;
    }

    if (pointInRect(p, REROLL_BUTTON)) { this.opts.callbacks.onRerollClick(); return; }
    if (pointInRect(p, HYBRID_ENTER_BUTTON)) { this.opts.callbacks.onHybridEnterClick(); return; }
    if (phase === 'prepare' && pointInRect(p, START_BUTTON)) { this.opts.callbacks.onStartBattle(); return; }
    if (phase === 'battle' && pointInRect(p, RANGE_BUTTON)) { this.opts.callbacks.onToggleRanges(); return; }
    if (phase === 'battle' && pointInRect(p, SPEED_BUTTON)) {
      this.opts.callbacks.onToggleSpeed(); return;
    }
  };

  private draw(ctx: CanvasRenderingContext2D): void {
    const w = this.opts.canvas.width;
    const h = this.opts.canvas.height;
    const snap = this.game.getSnapshot();
    const run = snap.run;
    const cursor = this.opts.getCursor();
    const hybridMode = this.opts.getHybridMode();
    const phase = run.phase;
    const clock = performance.now();

    drawBackground(ctx, w, h);

    setBattleClock(clock);

    // 标题（左上小字）
    ctx.fillStyle = '#eee';
    ctx.font = '14px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`pj_sunflower · ${phase}${hybridMode ? '/hybrid-select' : ''}`, 280, 22);
    ctx.fillStyle = '#666';
    ctx.font = '10px ui-monospace, monospace';
    const hint = phase === 'prepare'
      ? '拖动合成 → 4 阶可杂交 → ▶ 开始游戏'
      : phase === 'battle'
        ? (hybridMode ? '点 4 阶植物选/取消' : '战斗中，可继续合成 / 杂交')
        : phase === 'rogue'
          ? '选择一项词条'
          : '';
    ctx.fillText(hint, 280, 42);

    // 战场
    const battle = this.game.getBattle();
    const inBattleLike = phase === 'battle' || phase === 'rogue' || phase === 'result';
    const field: BattleField = DEFAULT_FIELD;
    if (inBattleLike) {
      const towers = computeTowers(this.game, this.opts.speciesRegistry);
      drawBattle(ctx, field, battle ? battle.snapshot().monsters : [], towers, this.opts.getShowRanges());
    }

    // 特效（投射物 / 飘字 / 粒子）
    this.opts.effects.draw(ctx);

    // 背包
    const drawCtx: BackpackDrawContext = {
      backpack: run.backpack,
      plantOf: (slot: BackpackSlot): Plant | undefined =>
        slot.plantId ? this.game.getPlant(slot.plantId) : undefined,
      speciesOf: (plant: Plant): PlantSpecies | undefined => {
        if (plant.level === 5 && run.lastHybrid && run.lastHybrid.resultPlantId === plant.id) {
          return {
            id: plant.speciesId,
            name: run.lastHybrid.displayName,
            element: 'fire',
            role: 'dps',
            baseRarity: 'legendary',
            basePower: plant.derived.power,
            baseRange: plant.derived.range,
            baseCooldownMs: plant.derived.cooldownMs,
            emoji: run.lastHybrid.emoji,
          };
        }
        return this.opts.speciesRegistry.get(plant.speciesId);
      },
      dragFrom: this.opts.getDrag().from,
      cursor,
      isDragging: this.opts.getDrag().isDragging,
      hybridMode,
      hybridSelected: run.hybridSelection,
    };
    drawBackpack(ctx, drawCtx);

    // 按钮区
    const hasLevel4 = Array.from(run.plants.values()).some(p => p.level === 4);
    if (!hybridMode) {
      this.drawSmallButton(ctx, REROLL_BUTTON, '↻ 刷新', pointInRect(cursor, REROLL_BUTTON));
      drawHybridEnterButton(ctx, hasLevel4, pointInRect(cursor, HYBRID_ENTER_BUTTON));
      if (phase === 'prepare') {
        this.drawSmallButton(ctx, START_BUTTON, '▶ 开始游戏', pointInRect(cursor, START_BUTTON), true);
      }
      if (phase === 'battle') {
        const on = this.opts.getShowRanges();
        this.drawSmallButton(ctx, RANGE_BUTTON, on ? '◉ 显示范围 ON' : '◯ 显示范围 OFF', pointInRect(cursor, RANGE_BUTTON));
        const sp = this.opts.getGameSpeed();
        this.drawSmallButton(ctx, SPEED_BUTTON, sp === 2 ? '⏩ 2x' : '▶ 1x', pointInRect(cursor, SPEED_BUTTON), sp === 2);
      }
    } else {
      drawHybridModeUI(
        ctx,
        run.hybridSelection.length,
        pointInRect(cursor, HYBRID_GO_BUTTON),
        pointInRect(cursor, HYBRID_CANCEL_BUTTON),
      );
    }

    // 顶部 HUD + 词条栏
    if (inBattleLike) {
      const snap2 = battle ? battle.snapshot() : null;
      const hud: HUDData = {
        waveIndex: snap2 ? snap2.waveIndex : run.waveIndex,
        totalWaves: snap2 ? snap2.totalWaves : 10,
        livesRemaining: run.livesRemaining,
        livesMax: 3,
        score: run.score,
        waveProgress: snap2 ? snap2.waveProgress : 0,
        isBossWave: snap2 ? snap2.isBossWave : false,
        phase,
      };
      drawHUD(ctx, hud);
    }

    // 词条栏（已获得 affix）—— 仅 battle/rogue/result
    if (inBattleLike) {
      const affixes = run.ownedAffixes
        .map(id => this.opts.affixPool.get(id))
        .filter((x): x is Affix => x !== undefined);
      drawAffixBar(ctx, { affixes, originX: 16, originY: 90 });
    }

    // 揭晓弹层
    if (run.lastHybrid !== undefined) {
      const cx = REVEAL_BOX.x + REVEAL_BOX.w - 30;
      const cy = REVEAL_BOX.y + 24;
      const closeHovered = Math.abs(cursor.x - cx) < 20 && Math.abs(cursor.y - cy) < 20;
      drawReveal(ctx, run.lastHybrid, closeHovered);
    }

    // Rogue 弹层
    if (phase === 'rogue' && run.rogueOffering) {
      const affixes = run.rogueOffering.offered
        .map(id => this.opts.affixPool.get(id))
        .filter((x): x is Affix => x !== undefined);
      const rects = rogueCardRects();
      let hoveredIndex: number | undefined;
      for (let i = 0; i < rects.length; i++) {
        if (pointInRect(cursor, rects[i]!)) { hoveredIndex = i; break; }
      }
      drawRogueChoice(ctx, affixes, hoveredIndex);
    }

    // Result 弹层
    if (phase === 'result' && run.result) {
      drawResult(ctx, run.result, pointInRestartButton(cursor));
    }
  }

  private drawSmallButton(
    ctx: CanvasRenderingContext2D,
    r: { x: number; y: number; w: number; h: number },
    label: string,
    hovered: boolean,
    primary = false,
  ): void {
    ctx.fillStyle = primary
      ? (hovered ? '#3a4030' : '#2c3520')
      : (hovered ? '#2a3340' : '#1c1c22');
    ctx.strokeStyle = primary ? '#fcd34d' : (hovered ? '#f4c20d' : '#3a3a44');
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = primary ? '#fcd34d' : '#eee';
    ctx.font = 'bold 14px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2);
  }
}

export { DEFAULT_LAYOUT, pickCell };

function computeTowers(
  game: Game,
  speciesRegistry: SpeciesRegistry,
): readonly TowerSlot[] {
  const towers: TowerSlot[] = [];
  const bp = game.backpack();
  const cellSize = DEFAULT_LAYOUT.cellSize;
  const gap = DEFAULT_LAYOUT.gap;
  for (let r = 0; r < bp.rows; r++) {
    for (let c = 0; c < bp.cols; c++) {
      const slot = bp.slots[r * bp.cols + c]!;
      if (!slot.plantId) continue;
      const plant = game.getPlant(slot.plantId);
      if (!plant) continue;
      const species = speciesRegistry.get(plant.speciesId);
      const element = species?.element ?? 'fire';
      const x = DEFAULT_LAYOUT.originX + c * (cellSize + gap) + cellSize / 2;
      const y = DEFAULT_LAYOUT.originY + r * (cellSize + gap) + cellSize / 2;
      towers.push({
        row: r, col: c, plantId: plant.id,
        x, y,
        power: plant.derived.power,
        level: plant.level,
        element,
        range: plant.derived.range * 150,
        cooldownMs: plant.derived.cooldownMs,
        cooldownRemaining: Math.random() * plant.derived.cooldownMs,
      });
    }
  }
  return towers;
}
