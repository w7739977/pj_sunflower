/**
 * 开放型杂交引擎 —— 差异化核心。
 *
 * 流程（详见 docs/hybrid-formula.md）：
 *   1. AttributeResolver 解析两株 4 阶植物的属性签名。
 *   2. HydrationTable 查相性 → 决定 HybridDirection。
 *   3. VariantTemplate 池采样物种壳。
 *   4. AffixGenerator 抽 2-4 个词条（受种子 + 局内词条影响）。
 *   5. 产出 5 阶 Plant（由调用方决定如何生成 Plant 实体）。
 *
 * 确定性：相同 (plantA, plantB, seed, runAffixes, table, pool) → 完全相同输出。
 */
import type { Plant } from '../plant/Plant';
import type { AffixId } from '../../types/ids';
import type { SeededRandom } from '../rng/SeededRandom';
import type { Element } from '../../types/attrs';

import { resolveSignature } from './AttributeResolver';
import { lookupHydration, DEFAULT_DIRECTION, type HydrationTable, type HybridDirection } from './HydrationTable';
import { sampleTemplate, type VariantTemplatePool, type VariantTemplate } from './VariantTemplate';
import { generateAffixes, type AffixGenInput } from './AffixGenerator';
import type { AffixPool } from '../rogue/AffixPool';

export interface HybridDeps {
  readonly hydration: HydrationTable;
  readonly variants: VariantTemplatePool;
  readonly affixPool: AffixPool;
}

export interface HybridInput {
  readonly plantA: Plant;     // 必须 level=4
  readonly plantB: Plant;     // 必须 level=4
  readonly elementA: readonly Element[]; // 由外部从 species 派生
  readonly elementB: readonly Element[];
  readonly rng: SeededRandom;
  readonly runAffixes: readonly AffixId[];
}

export interface HybridOutput {
  readonly direction: HybridDirection;
  readonly template: VariantTemplate;
  readonly affixes: readonly AffixId[];
}

/** 计算杂交结果（纯逻辑，不含 Plant 实体构造）。 */
export function hybridize(deps: HybridDeps, input: HybridInput): HybridOutput {
  if (input.plantA.level !== 4 || input.plantB.level !== 4) {
    throw new Error(`HybridEngine: both plants must be level 4 (got ${input.plantA.level}, ${input.plantB.level})`);
  }

  // 1. 解析属性签名
  const sig = resolveSignature(input.elementA, input.elementB);

  // 2. 查相性
  const secondary = sig.secondary[0] ?? sig.primary;
  const entry = lookupHydration(deps.hydration, sig.primary, secondary);
  const direction: HybridDirection = entry?.direction ?? DEFAULT_DIRECTION;

  // 3. 采样变体模板（用派生子 RNG，不影响后续词条抽取）
  const tRng = input.rng.derive(0xa1);
  const template = sampleTemplate(deps.variants, direction, sig.primary, tRng);

  // 4. 抽词条
  // 数量：special 4，否则 3；词条池很小时自适应
  const desired = direction === 'special' ? 4 : 3;
  const affixInput: AffixGenInput = {
    rng: input.rng.derive(0xa2),
    direction,
    count: desired,
    ownedAffixes: input.runAffixes,
    pool: deps.affixPool,
  };
  const affixes = generateAffixes(affixInput);

  return { direction, template, affixes };
}
