/**
 * 5 阶杂交植物工厂。
 *
 * 由 HybridEngine 的输出 + 复用旧植物 id，构造一个 5 阶 Plant。
 * 派生属性按模板基础值 + 词条乘区折算。
 */
import type { Plant } from './Plant';
import type { VariantTemplate } from '../hybrid/VariantTemplate';
import type { AffixId } from '../../types/ids';
import { nextPlantId } from './PlantFactory';

interface AffixEffectLike {
  readonly effect: Readonly<Record<string, number>>;
}

/** 应用词条乘区到模板基础数值。
 *  M2 仅识别 powerMul / cooldownMul / rangeFlat 三个键。 */
export function applyAffixes(
  base: { power: number; range: number; cooldownMs: number },
  affixEffects: ReadonlyArray<AffixEffectLike>,
): { power: number; range: number; cooldownMs: number } {
  let powerMul = 1;
  let cooldownMul = 1;
  let rangeFlat = 0;
  for (const a of affixEffects) {
    if (typeof a.effect['powerMul'] === 'number') powerMul *= a.effect['powerMul'];
    if (typeof a.effect['cooldownMul'] === 'number') cooldownMul *= a.effect['cooldownMul'];
    if (typeof a.effect['rangeFlat'] === 'number') rangeFlat += a.effect['rangeFlat'];
  }
  return {
    power: base.power * powerMul,
    range: base.range + rangeFlat,
    cooldownMs: base.cooldownMs * cooldownMul,
  };
}

/** 构造 5 阶 Plant。id 默认新分配；可传入 preferredId 复用旧 id（占位用）。 */
export function createHybridPlant(
  template: VariantTemplate,
  affixes: readonly AffixId[],
  affixEffects: ReadonlyArray<AffixEffectLike>,
  preferredId?: Plant['id'],
): Plant {
  const derived = applyAffixes(
    { power: template.power, range: template.range, cooldownMs: template.cooldownMs },
    affixEffects,
  );
  return {
    id: preferredId ?? nextPlantId(),
    speciesId: template.id as unknown as Plant['speciesId'], // 5 阶用模板 id 作为「speciesId」（变体物种）
    level: 5,
    affixes,
    variantFrom: template.id,
    derived,
  };
}
