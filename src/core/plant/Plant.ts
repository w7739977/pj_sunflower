/**
 * 植物实体。
 *
 * 一株植物 = 物种 + 等级 + 词条 + 来源记录。
 * 5 阶（level=5）即杂交产物；其 species 为「变体模板」物种。
 */
import type { PlantId, SpeciesId, AffixId, VariantTemplateId } from '../../types/ids';

export type PlantLevel = 1 | 2 | 3 | 4 | 5;

export interface Plant {
  readonly id: PlantId;
  readonly speciesId: SpeciesId;
  readonly level: PlantLevel;
  readonly affixes: readonly AffixId[];
  /** 若为 5 阶杂交产物，记录所用变体模板。 */
  readonly variantFrom: VariantTemplateId | undefined;
  /** 计算用派生属性快照（由系统在变更后重算）。 */
  readonly derived: PlantDerived;
}

/** 由属性 + 词条 + 等级折算出的最终战斗属性。 */
export interface PlantDerived {
  readonly power: number;
  readonly range: number;
  readonly cooldownMs: number;
}

/** 序列化形态（用于存档）。 */
export interface PlantSerialized {
  readonly id: string;
  readonly speciesId: string;
  readonly level: number;
  readonly affixes: readonly string[];
  readonly variantFrom: string | undefined;
  readonly derived: PlantDerived;
}
