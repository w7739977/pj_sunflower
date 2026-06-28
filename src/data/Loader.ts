/**
 * 静态数据装载器。
 *
 * 从 src/data/*.json 读取并构造类型化注册表。
 * 装载失败立即抛错 —— 数据错误应尽早暴露。
 */
import type { SpeciesRegistry, PlantSpecies } from '../core/plant/PlantSpecies';
import type { Element, Role, Rarity } from '../types/attrs';
import { ALL_ELEMENTS, ALL_ROLES } from '../types/attrs';
import type { SpeciesId } from '../types/ids';
import { asSpeciesId } from '../types/ids';
import type {
  HydrationTable,
  HydrationEntry,
  HybridDirection,
} from '../core/hybrid/HydrationTable';
import { hydrationKey } from '../core/hybrid/HydrationTable';
import type { VariantTemplatePool, VariantTemplate } from '../core/hybrid/VariantTemplate';
import type { VariantTemplateId } from '../types/ids';
import { asVariantTemplateId } from '../types/ids';
import type { AffixPool, Affix } from '../core/rogue/AffixPool';
import type { AffixId } from '../types/ids';
import { asAffixId } from '../types/ids';

import speciesRaw from './species.json';
import hydrationRaw from './hydration.json';
import variantsRaw from './variant-templates.json';
import affixesRaw from './affixes.json';
import monstersRaw from './monsters.json';
import type { MonsterArchetypeRegistry, MonsterArchetype } from '../core/battle/MonsterArchetype';
import type { MonsterId } from '../types/ids';
import { asMonsterId } from '../types/ids';

const ELEMENT_SET = new Set<Element>(ALL_ELEMENTS);
const ROLE_SET = new Set<Role>(ALL_ROLES);
const RARITY_SET = new Set<Rarity>(['common', 'rare', 'epic', 'legendary']);
const DIRECTION_SET = new Set<HybridDirection>(['burst-dps', 'chain-control', 'aura-support', 'special']);

function assertElement(x: unknown, ctx: string): Element {
  if (typeof x !== 'string' || !ELEMENT_SET.has(x as Element)) {
    throw new Error(`data ${ctx}: invalid element "${x}"`);
  }
  return x as Element;
}
function assertRole(x: unknown, ctx: string): Role {
  if (typeof x !== 'string' || !ROLE_SET.has(x as Role)) {
    throw new Error(`data ${ctx}: invalid role "${x}"`);
  }
  return x as Role;
}
function assertRarity(x: unknown, ctx: string): Rarity {
  if (typeof x !== 'string' || !RARITY_SET.has(x as Rarity)) {
    throw new Error(`data ${ctx}: invalid rarity "${x}"`);
  }
  return x as Rarity;
}

interface SpeciesJsonShape {
  readonly items: ReadonlyArray<{
    readonly id: string;
    readonly name: string;
    readonly element: string;
    readonly role: string;
    readonly baseRarity: string;
    readonly basePower: number;
    readonly baseRange: number;
    readonly baseCooldownMs: number;
    readonly emoji: string;
  }>;
}
interface HydrationJsonShape {
  readonly items: ReadonlyArray<{
    readonly a: string;
    readonly b: string;
    readonly direction: string;
    readonly flavor: string;
  }>;
}
interface VariantsJsonShape {
  readonly items: ReadonlyArray<{
    readonly id: string;
    readonly direction: string;
    readonly primaryElement: string;
    readonly role: string;
    readonly rarity: string;
    readonly power: number;
    readonly range: number;
    readonly cooldownMs: number;
    readonly emoji: string;
    readonly displayName: string;
  }>;
}
interface AffixesJsonShape {
  readonly items: ReadonlyArray<{
    readonly id: string;
    readonly name: string;
    readonly description: string;
    readonly rarity: string;
    readonly effect: Record<string, number>;
  }>;
}

export function loadSpeciesRegistry(): SpeciesRegistry {
  const raw = speciesRaw as SpeciesJsonShape;
  const map = new Map<SpeciesId, PlantSpecies>();
  for (const it of raw.items) {
    const id = asSpeciesId(it.id);
    if (map.has(id)) throw new Error(`data species: duplicate id "${it.id}"`);
    map.set(id, {
      id,
      name: it.name,
      element: assertElement(it.element, `species ${it.id}`),
      role: assertRole(it.role, `species ${it.id}`),
      baseRarity: assertRarity(it.baseRarity, `species ${it.id}`),
      basePower: it.basePower,
      baseRange: it.baseRange,
      baseCooldownMs: it.baseCooldownMs,
      emoji: it.emoji,
    });
  }
  return map;
}

export function loadHydrationTable(): HydrationTable {
  const raw = hydrationRaw as HydrationJsonShape;
  const map = new Map<string, HydrationEntry>();
  for (const it of raw.items) {
    const a = assertElement(it.a, `hydration ${it.a}+${it.b}`);
    const b = assertElement(it.b, `hydration ${it.a}+${it.b}`);
    if (!DIRECTION_SET.has(it.direction as HybridDirection)) {
      throw new Error(`data hydration: invalid direction "${it.direction}"`);
    }
    const key = hydrationKey(a, b);
    if (map.has(key)) throw new Error(`data hydration: duplicate pair ${key}`);
    map.set(key, { a, b, direction: it.direction as HybridDirection, flavor: it.flavor });
  }
  return map;
}

export function loadVariantTemplatePool(): VariantTemplatePool {
  const raw = variantsRaw as VariantsJsonShape;
  const map = new Map<VariantTemplateId, VariantTemplate>();
  for (const it of raw.items) {
    const id = asVariantTemplateId(it.id);
    if (map.has(id)) throw new Error(`data variant: duplicate id "${it.id}"`);
    if (!DIRECTION_SET.has(it.direction as HybridDirection)) {
      throw new Error(`data variant ${it.id}: invalid direction "${it.direction}"`);
    }
    map.set(id, {
      id,
      direction: it.direction as HybridDirection,
      primaryElement: assertElement(it.primaryElement, `variant ${it.id}`),
      role: assertRole(it.role, `variant ${it.id}`),
      rarity: assertRarity(it.rarity, `variant ${it.id}`),
      power: it.power,
      range: it.range,
      cooldownMs: it.cooldownMs,
      emoji: it.emoji,
      displayName: it.displayName,
    });
  }
  return map;
}

export function loadAffixPool(): AffixPool {
  const raw = affixesRaw as AffixesJsonShape;
  const map = new Map<AffixId, Affix>();
  for (const it of raw.items) {
    const id = asAffixId(it.id);
    if (map.has(id)) throw new Error(`data affix: duplicate id "${it.id}"`);
    map.set(id, {
      id,
      name: it.name,
      description: it.description,
      rarity: assertRarity(it.rarity, `affix ${it.id}`),
      effect: it.effect,
    });
  }
  return map;
}

/** 全部已加载的物种 id 列表（用于随机刷新）。 */
export function allSpeciesIds(reg: SpeciesRegistry): readonly SpeciesId[] {
  return Array.from(reg.keys());
}

interface MonstersJsonShape {
  readonly items: ReadonlyArray<{
    readonly id: string;
    readonly name: string;
    readonly baseHp: number;
    readonly speed: number;
    readonly resist: Record<string, number>;
    readonly bounty: number;
    readonly emoji: string;
  }>;
}

export { loadWaveTable } from '../core/battle/WaveSpawner';

export function loadMonsterArchetypes(): MonsterArchetypeRegistry {
  const raw = monstersRaw as MonstersJsonShape;
  const map = new Map<MonsterId, MonsterArchetype>();
  for (const it of raw.items) {
    const id = asMonsterId(it.id);
    if (map.has(id)) throw new Error(`data monster: duplicate id "${it.id}"`);
    const resist = new Map<Element, number>();
    for (const [k, v] of Object.entries(it.resist)) {
      resist.set(assertElement(k, `monster ${it.id} resist`), v);
    }
    map.set(id, {
      id,
      name: it.name,
      baseHp: it.baseHp,
      speed: it.speed,
      resist,
      bounty: it.bounty,
      emoji: it.emoji,
    });
  }
  return map;
}
