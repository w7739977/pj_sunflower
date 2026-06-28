/**
 * 植物工厂。
 *
 * 职责：
 * 1. 创建 1 阶初始植物（prepare 阶段选择 / 商店刷新）。
 * 2. 升级（合并后产物）。
 * 3. 从存档反序列化重建。
 * 4. 内部自增 id 生成。
 */
import type { Plant, PlantLevel, PlantDerived } from './Plant';
import type { PlantSerialized } from './Plant';
import type { PlantId, SpeciesId } from '../../types/ids';
import { asPlantId } from '../../types/ids';
import type { PlantSpecies } from './PlantSpecies';
import { computeDerived } from './Derived';

let nextIdCounter = 1;

export function nextPlantId(): PlantId {
  return asPlantId(`p${nextIdCounter++}`);
}

/** 重置 id 计数器（仅测试使用）。 */
export function _resetPlantIdCounterForTest(): void {
  nextIdCounter = 1;
}

export function createLevel1Plant(species: PlantSpecies): Plant {
  return {
    id: nextPlantId(),
    speciesId: species.id,
    level: 1,
    affixes: [],
    variantFrom: undefined,
    derived: computeDerived(species, 1),
  };
}

/** 由现有植物升级到指定等级（保留 id 不变；用于合并产物）。 */
export function withLevel(
  plant: Plant,
  species: PlantSpecies,
  newLevel: PlantLevel,
  derivedOverride?: PlantDerived,
): Plant {
  return {
    id: plant.id,
    speciesId: species.id,
    level: newLevel,
    affixes: plant.affixes,
    variantFrom: plant.variantFrom,
    derived: derivedOverride ?? computeDerived(species, newLevel),
  };
}

export function serializePlant(p: Plant): PlantSerialized {
  return {
    id: p.id,
    speciesId: p.speciesId,
    level: p.level,
    affixes: p.affixes,
    variantFrom: p.variantFrom,
    derived: p.derived,
  };
}

export function deserializePlant(s: PlantSerialized): Plant {
  return {
    id: asPlantId(s.id),
    speciesId: s.speciesId as SpeciesId,
    level: s.level as PlantLevel,
    affixes: s.affixes as Plant['affixes'],
    variantFrom: s.variantFrom as Plant['variantFrom'],
    derived: s.derived,
  };
}
