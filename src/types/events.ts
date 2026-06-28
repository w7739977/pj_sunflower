/**
 * 领域事件类型。
 *
 * Game 通过 EventEmitter 广播这些事件；render 层订阅以驱动 UI。
 * 严禁在事件 payload 中携带可变引用 —— 一律快照。
 */
import type { PlantId, SpeciesId, AffixId, WaveId } from './ids';
import type { Phase } from '../core/game/Phase';

/** 全部事件标签。 */
export type EventTag =
  | 'phase:enter'
  | 'plant:spawned'
  | 'plant:merged'
  | 'plant:hybridized'
  | 'backpack:slot-changed'
  | 'monster:spawned'
  | 'monster:killed'
  | 'monster:leaked'
  | 'projectile:fired'
  | 'damage:dealt'
  | 'wave:start'
  | 'wave:cleared'
  | 'rogue:choice-offered'
  | 'rogue:choice-picked'
  | 'affix:added'
  | 'player:profile-changed'
  | 'game:result';

/** 事件基类型。 */
export interface DomainEvent<T extends EventTag = EventTag> {
  readonly tag: T;
  readonly at: number; // 模拟时刻（tick）
}

export interface PhaseEnterEvent extends DomainEvent<'phase:enter'> {
  readonly phase: Phase;
}
export interface PlantSpawnedEvent extends DomainEvent<'plant:spawned'> {
  readonly plantId: PlantId;
  readonly species: SpeciesId;
}
export interface PlantMergedEvent extends DomainEvent<'plant:merged'> {
  readonly resultId: PlantId;
  readonly fromIds: readonly PlantId[];
}
export interface PlantHybridizedEvent extends DomainEvent<'plant:hybridized'> {
  readonly resultId: PlantId;
  readonly fromIds: readonly PlantId[];
}
export interface BackpackSlotChangedEvent extends DomainEvent<'backpack:slot-changed'> {}
export interface WaveStartEvent extends DomainEvent<'wave:start'> {
  readonly waveId: WaveId;
  readonly index: number;
}
export interface RogueChoiceOfferedEvent extends DomainEvent<'rogue:choice-offered'> {
  readonly choices: readonly AffixId[];
}
export interface RogueChoicePickedEvent extends DomainEvent<'rogue:choice-picked'> {
  readonly picked: AffixId;
}
export interface GameResultEvent extends DomainEvent<'game:result'> {
  readonly win: boolean;
  readonly score: number;
}

/** 全部具体事件联合。 */
export type AnyDomainEvent =
  | PhaseEnterEvent
  | PlantSpawnedEvent
  | PlantMergedEvent
  | PlantHybridizedEvent
  | BackpackSlotChangedEvent
  | WaveStartEvent
  | RogueChoiceOfferedEvent
  | RogueChoicePickedEvent
  | GameResultEvent;
