# Roadmap

## 当前状态
**Scaffold 阶段完成** —— 工程骨架、类型契约、数据 schema、占位渲染就绪。
所有模块业务逻辑留 `TODO(M1/M2/M3)`，可 `pnpm dev` 启动、`pnpm test` 全绿。

---

## M1 — 背包合成可玩 (~?)
**目标**：8 格拖拽合成 + 1 阶 → 4 阶升级链可玩，验证手感。

涉及模块：
- `core/plant/PlantFactory.ts` — createLevel1Plant / 序列化
- `core/plant/Plant.ts` — derived 计算（无词条）
- `core/backpack/MergeRule.ts` — tryMerge 完整实现
- `core/backpack/Backpack.ts` — 网格 / add / remove / swap
- `render/views/BackpackView.ts` — 绘制网格 + 植物
- `render/input/DragController.ts` — 指针拖拽 + 命中测试
- `render/CanvasRenderer.ts` — 接入 Game.subscribe diff 绘制

完成定义：能在浏览器里拖动合成，看到 4 阶植物出现。

---

## M2 — 开放杂交可玩 (~?)
**目标**：4 阶 × 4 阶 → 5 阶变体可玩，验证差异化核心。

涉及模块：
- `core/hybrid/AttributeResolver.ts` — 属性签名
- `core/hybrid/HydrationTable.ts` — 相性查表
- `core/hybrid/VariantTemplate.ts` — 模板池 + 采样
- `core/hybrid/AffixGenerator.ts` — 词条抽样
- `core/hybrid/HybridEngine.ts` — 串联 + 确定性
- `data/variant-templates.json` — 8 个变体模板
- `render/views/HybridView.ts` — 选两株 → 揭晓交互
- `tests/core/hybrid/*.test.ts` — 启用跳过用例

完成定义：能产生 5 阶变体，相同输入结果一致。

---

## M3 — 完整单局 (~?)
**目标**：完整 prepare → battle → hybrid → rogue → result 循环。

涉及模块：
- `core/game/Game.ts` — tick / phase 状态机
- `core/game/GameLoop.ts` — 接入 Game.tick
- `core/battle/*` — 战场 / 怪物 / 波次 / 投射物 / 伤害
- `core/rogue/*` — 三选一词条
- `core/progression/*` — 玩家存档 / 精灵 / 继承
- `core/plant/Plant.ts` — derived 支持词条乘区
- `data/monsters.json` — 怪物原型
- `render/views/BattleView / RogueChoiceView / HUDView`
- `persist/LocalStorageAdapter.ts` — 存档
- 各模块 `*.test.ts` — 启用跳过用例

完成定义：能完整跑一局，胜负结算，存档恢复。

---

## Cocos 壳接入 (~?)
**目标**：替换 `src/render/` 实现，原生打包 iOS/Android + Steam。

不变：
- 全部 `src/core/*` 原样复用
- `src/types/*`、`src/data/*` 原样复用

替换：
- `src/render/CanvasRenderer.ts` → Cocos Director 实现
- `src/render/views/*` → Cocos Node + 组件
- `src/render/input/*` → Cocos EventTarget
- `src/persist/LocalStorageAdapter.ts` → sys.localStorage（同 API）

---

## 节奏
- 每个 milestone 都以「可玩 demo + 单测全绿」为完成判据
- 数值平衡延后到 M3 之后单独迭代
- 美术资源量产延后到 Cocos 接入之后
