/**
 * Web 原型入口（V2 视觉重设）。
 */
import { Game } from './core/game/Game';
import { createInitialRunState, type GameState } from './core/game/GameState';
import {
  loadSpeciesRegistry,
  loadHydrationTable,
  loadVariantTemplatePool,
  loadAffixPool,
  loadMonsterArchetypes,
  loadWaveTable,
  allSpeciesIds,
} from './data/Loader';
import { CanvasRenderer } from './render/CanvasRenderer';
import { DragController } from './render/input/DragController';
import { GameLoop } from './core/game/GameLoop';
import { pickCell, DEFAULT_LAYOUT } from './render/views/BackpackView';
import { DevConsole } from './debug/DevConsole';
import { loadProfile, saveProfile } from './persist/LocalStorageAdapter';
import { applyRunResult } from './core/progression/PlayerProfile';
import { DEFAULT_PET } from './core/progression/SpritePet';
import { totalMultiplier } from './core/progression/InheritanceRule';
import { EffectsCoordinator } from './render/effects/EffectsCoordinator';
import { forEachNeighbor } from './core/backpack/Adjacency';
import type { AffixId } from './types/ids';
import type { TowerSlot } from './core/battle/BattleSystem';

function bootstrap(): void {
  const canvas = document.getElementById('game');
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error('canvas#game not found');

  const speciesRegistry = loadSpeciesRegistry();
  if (allSpeciesIds(speciesRegistry).length === 0) throw new Error('species registry empty');

  const affixPool = loadAffixPool();
  const hybridDeps = {
    hydration: loadHydrationTable(),
    variants: loadVariantTemplatePool(),
    affixPool,
  };

  // 局外存档 → progression projection
  const profile = loadProfile();
  const damageMult = totalMultiplier({ profile, pets: [DEFAULT_PET] });

  const initialState: GameState = {
    run: createInitialRunState(),
    progression: { playerLevel: profile.level, spriteBonusRatio: DEFAULT_PET.bonusRatio, damageMult },
    seed: 0x5eed0001,
  };

  const game = new Game(initialState, {
    speciesRegistry,
    hybridDeps,
    monsterArchetypes: loadMonsterArchetypes(),
    waveTable: loadWaveTable(),
  });
  game.fillBackpackToFull();
  game.setPhase('prepare');

  let hybridMode = false;
  let showRanges = false;
  let gameSpeed = 1; // 1x / 2x

  const effects = new EffectsCoordinator();

  function setHybridMode(v: boolean): void {
    hybridMode = v;
    if (!v) game.clearHybridSelection();
    renderer.requestRedraw();
  }

  function newRun(): void {
    const freshState: GameState = {
      run: createInitialRunState(),
      progression: { playerLevel: profile.level, spriteBonusRatio: DEFAULT_PET.bonusRatio, damageMult },
      seed: (Math.random() * 0xffffffff) >>> 0,
    };
    (game as unknown as { state: GameState }).state = freshState;
    game.fillBackpackToFull();
    game.setPhase('prepare');
    setHybridMode(false);
    effects.clear();
    renderer.requestRedraw();
  }

  // 拖拽（杂交模式下 4 阶植物留给选格点击；其他植物仍可拖动合成）
  const drag = new DragController(canvas, {
    pickCell: (p) => pickCell(p.x, p.y, game.backpack()),
    onTryDragStart: (cell) => {
      const plant = game.plantAt(cell.row, cell.col);
      if (!plant) return false;
      if (hybridMode && plant.level === 4) return false;
      return true;
    },
    onChange: () => renderer.requestRedraw(),
    onDrop: (from, to) => {
      if (hybridMode) return;
      game.mergeOrMove(from, to);
      renderer.requestRedraw();
    },
    onCancel: () => renderer.requestRedraw(),
  });
  drag.attach();

  const renderer = new CanvasRenderer(game, {
    canvas,
    speciesRegistry,
    affixPool,
    getCursor: () => drag.cursor(),
    getDrag: () => {
      const from = drag.dragSource();
      return { from: from === undefined ? undefined : from, isDragging: drag.isDragging() };
    },
    getHybridMode: () => hybridMode,
    getShowRanges: () => showRanges,
    getGameSpeed: () => gameSpeed,
    effects,
    callbacks: {
      onRerollClick: () => { game.rerollAll(); setHybridMode(false); renderer.requestRedraw(); },
      onHybridEnterClick: () => setHybridMode(true),
      onHybridGoClick: () => {
        const r = game.hybridizeSelected();
        if (!r.ok) console.warn('[hybrid] failed:', r.reason);
        renderer.requestRedraw();
      },
      onHybridCancelClick: () => setHybridMode(false),
      onRevealClose: () => { game.dismissLastHybrid(); renderer.requestRedraw(); },
      onSlotClick: (row, col) => {
        const r = game.toggleHybridSelection({ row, col });
        if (r === 'rejected-full') console.info('[hybrid] already selected 2');
        renderer.requestRedraw();
      },
      onStartBattle: () => {
        game.startBattle();
        renderer.requestRedraw();
      },
      onRoguePick: (i) => {
        const offering = game.getSnapshot().run.rogueOffering;
        if (!offering) return;
        const picked = offering.offered[i] as AffixId | undefined;
        if (!picked) return;
        game.pickRogueChoice(picked);
        renderer.requestRedraw();
      },
      onRestart: () => {
        const result = game.getSnapshot().run.result;
        if (result) {
          const updated = applyRunResult(profile, {
            win: result.win,
            score: result.score,
            gainedExp: result.score,
            gainedCoins: result.score,
          });
          saveProfile(updated);
        }
        newRun();
      },
      onToggleRanges: () => { showRanges = !showRanges; renderer.requestRedraw(); },
      onToggleSpeed: () => { gameSpeed = gameSpeed === 1 ? 2 : 1; renderer.requestRedraw(); },
    },
  });
  renderer.start();

  // GameLoop：battle 推进战斗并消费 attacks；非 battle 仅推进 effects（粒子收尾）
  // gameSpeed=2 时每步内跑两次（虚拟倍速）
  const loop = new GameLoop((dtMs) => {
    const phase = game.getSnapshot().run.phase;
    for (let i = 0; i < gameSpeed; i++) {
      if (phase === 'battle') {
        const towers = computeTowersForGame(game, speciesRegistry, damageMult);
        const result = game.tick(dtMs, towers);
        for (const a of result.attacks) effects.pushAttack(a);
      }
      effects.update(dtMs);
    }
    renderer.requestRedraw();
  }, { stepMs: 1000 / 30, maxStepsPerFrame: 5 });
  loop.start();

  const dev = new DevConsole('F1');
  dev.attach();

  (window as unknown as { __pj_sunflower: unknown }).__pj_sunflower = { game, renderer, drag, loop, effects };

  console.info('[pj_sunflower] V2 booted. 拖动合成 → 4 阶可杂交 → ▶ 开始游戏。');
}

/** 计算塔位（与 CanvasRenderer.computeTowers 保持坐标一致；附加 damageMult + 相邻增益）。 */
function computeTowersForGame(
  game: Game,
  speciesRegistry: ReturnType<typeof loadSpeciesRegistry>,
  damageMult: number,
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
      // 相邻同元素 +15% / 个
      let sameElNeighbors = 0;
      forEachNeighbor(bp, r, c, ({ row, col }) => {
        const otherId = bp.slots[row * bp.cols + col]!.plantId;
        if (!otherId) return;
        const otherPlant = game.getPlant(otherId);
        if (!otherPlant) return;
        const otherSpecies = speciesRegistry.get(otherPlant.speciesId);
        if (otherSpecies?.element === element) sameElNeighbors++;
      });
      const adjMult = 1 + 0.15 * sameElNeighbors;
      const x = DEFAULT_LAYOUT.originX + c * (cellSize + gap) + cellSize / 2;
      const y = DEFAULT_LAYOUT.originY + r * (cellSize + gap) + cellSize / 2;
      towers.push({
        row: r, col: c, plantId: plant.id,
        x, y,
        power: plant.derived.power * adjMult * damageMult,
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

bootstrap();
