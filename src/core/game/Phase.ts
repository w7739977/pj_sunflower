/**
 * 单局阶段枚举。
 *
 * 单局循环：Prepare → Battle（含内嵌 Hybrid/Rogue 子阶段）→ Result。
 */

export type Phase =
  | 'prepare'   // 开局选 3 株初始植物
  | 'battle'    // 自动推进波次；玩家可暂停拖动合成
  | 'hybrid'    // 4 阶满后弹出，选两株进入杂交
  | 'rogue'     // 每 3 波后弹出，三选一词条
  | 'result';   // 胜负结算

/** 是否允许从 from 切换到 to。 */
export function canTransition(from: Phase, to: Phase): boolean {
  // TODO(M3): 完整状态机校验
  return from !== to;
}
