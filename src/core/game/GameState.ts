/**
 * 单局不可变状态快照。
 */
import type { Plant } from '../plant/Plant';
import type { Backpack } from '../backpack/Backpack';
import type { PlantId, AffixId, VariantTemplateId } from '../../types/ids';
import type { Phase } from './Phase';
import { createEmptyBackpack } from '../backpack/Backpack';

export interface HybridRecord {
  readonly direction: string;
  readonly templateId: VariantTemplateId;
  readonly displayName: string;
  readonly emoji: string;
  readonly affixNames: readonly string[];
  readonly resultPlantId: PlantId;
}

export interface RogueOffering {
  readonly offered: readonly AffixId[];
}

export interface RunResult {
  readonly win: boolean;
  readonly score: number;
  readonly wavesCleared: number;
}

export interface RunState {
  readonly tick: number;
  readonly phase: Phase;
  readonly backpack: Backpack;
  readonly plants: ReadonlyMap<PlantId, Plant>;
  readonly ownedAffixes: readonly AffixId[];
  readonly waveIndex: number;
  readonly livesRemaining: number;
  readonly score: number;
  readonly maxLevelReached: number;
  readonly hybridSelection: readonly { row: number; col: number }[];
  readonly lastHybrid: HybridRecord | undefined;
  /** 当前待选的 Roguelite 词条（rogue phase）。 */
  readonly rogueOffering: RogueOffering | undefined;
  /** 最近一次结算（result phase）。 */
  readonly result: RunResult | undefined;
  /** 已通关的波数（含当前）。 */
  readonly wavesCleared: number;
  /** 战斗是否已开始（用于 UI 显示"开始游戏"按钮）。 */
  readonly battleStarted: boolean;
}

export interface ProgressionProjection {
  readonly playerLevel: number;
  readonly spriteBonusRatio: number;
  readonly damageMult: number;
}

export interface GameState {
  readonly run: RunState;
  readonly progression: ProgressionProjection;
  readonly seed: number;
}

export function createInitialRunState(): RunState {
  return {
    tick: 0,
    phase: 'prepare',
    backpack: createEmptyBackpack(2, 4),
    plants: new Map(),
    ownedAffixes: [],
    waveIndex: 0,
    livesRemaining: 3,
    score: 0,
    maxLevelReached: 1,
    hybridSelection: [],
    lastHybrid: undefined,
    rogueOffering: undefined,
    result: undefined,
    wavesCleared: 0,
    battleStarted: false,
  };
}
