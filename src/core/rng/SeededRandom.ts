/**
 * 种子化 RNG（mulberry32）。
 *
 * 全局唯一随机源；杂交/词条/刷新都从此取数。
 * 同种子 + 同调用序列 → 同结果，保证可回放与单测稳定。
 */

export class SeededRandom {
  private state: number;

  constructor(seed: number) {
    // 避免 0 种子（会退化成全 0）
    this.state = seed >>> 0;
    if (this.state === 0) this.state = 0x9e3779b9;
  }

  /** 返回 [0,1) 浮点。 */
  next(): number {
    this.state |= 0;
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** 整数 [min, max] 闭区间。 */
  nextInt(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  /** 从数组中取一个元素。调用方需保证数组非空。 */
  pick<T>(arr: readonly T[]): T {
    if (arr.length === 0) throw new Error('SeededRandom.pick: empty array');
    // noUncheckedIndexedAccess: pick 总返回 T
    return arr[Math.floor(this.next() * arr.length)]!;
  }

  /** 派生子种子（不污染主链）。 */
  derive(salt: number): SeededRandom {
    return new SeededRandom((this.state ^ Math.imul(salt, 0x85ebca6b)) >>> 0);
  }
}
