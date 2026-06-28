/**
 * 杂交属性解析。
 *
 * 输入两株 4 阶植物的元素 → 输出属性组合签名。
 * 规则：
 *   - 主属性 = 共同属性（交集）的唯一元素；若交集为空，取并集中第一者为主
 *   - 副属性 = 并集去掉主属性后剩余
 *   - secondary 用于在 HydrationTable 中查找相性对
 */
import type { Element } from '../../types/attrs';

export interface AttributeSignature {
  readonly primary: Element;
  readonly secondary: readonly Element[];
  readonly union: readonly Element[];
  readonly intersection: readonly Element[];
}

function intersect(a: readonly Element[], b: readonly Element[]): Element[] {
  const bs = new Set(b);
  return a.filter(x => bs.has(x));
}
function union(a: readonly Element[], b: readonly Element[]): Element[] {
  const s = new Set<Element>([...a, ...b]);
  return Array.from(s);
}

export function resolveSignature(
  a: readonly Element[],
  b: readonly Element[],
): AttributeSignature {
  if (a.length === 0 && b.length === 0) {
    // 双方无属性（不应该发生）→ 默认 physical
    return { primary: 'physical', secondary: [], union: ['physical'], intersection: [] };
  }
  const inter = intersect(a, b);
  const uni = union(a, b);
  const primary: Element = inter[0] ?? uni[0]!;
  const secondary = uni.filter(x => x !== primary);
  return { primary, secondary, union: uni, intersection: inter };
}
