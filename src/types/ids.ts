/**
 * Branded ID 类型。
 *
 * 防止 PlantId / SpeciesId / AffixId 之间意外互换；
 * 编译期捕获「把 species 当 plant 用」类错误。
 */

declare const brand: unique symbol;

export type Branded<T extends string, B extends string> = T & { readonly [brand]: B };

export type PlantId = Branded<string, 'Plant'>;
export type SpeciesId = Branded<string, 'Species'>;
export type AffixId = Branded<string, 'Affix'>;
export type VariantTemplateId = Branded<string, 'VariantTemplate'>;
export type WaveId = Branded<string, 'Wave'>;
export type MonsterId = Branded<string, 'Monster'>;

/** 由原始字符串构造 branded id。 */
export function asPlantId(s: string): PlantId { return s as PlantId; }
export function asSpeciesId(s: string): SpeciesId { return s as SpeciesId; }
export function asAffixId(s: string): AffixId { return s as AffixId; }
export function asVariantTemplateId(s: string): VariantTemplateId { return s as VariantTemplateId; }
export function asWaveId(s: string): WaveId { return s as WaveId; }
export function asMonsterId(s: string): MonsterId { return s as MonsterId; }
