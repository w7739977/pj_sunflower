# pj_sunflower

植物主题 · 背包Like 合成塔防 · 开放型杂交 · 单局 5–10 分钟。

目标平台：移动 App / Steam。
当前阶段：**Scaffold（骨架已就绪，业务逻辑待 M1+ 实现）**。

## 设计要点

- **背包Like 合成塔防**：8 格随机刷位，相同植物合并升级
- **开放型杂交公式（差异化卖点）**：同属性同阶 4 阶任意两株可合，5 阶产物按属性规则**动态生成**而非预设配方
- **Roguelite 三选一**：每 3 波提供词条选择
- **局外 RPG 养成**：精灵 / 玩家等级按比例折算入局内

详见 `docs/gdd.md`、`docs/hybrid-formula.md`。

## 技术栈

| 层 | 选型 |
|---|---|
| 语言 | TypeScript 5 (strict) |
| 构建 | Vite |
| 测试 | Vitest |
| 渲染（原型期） | Canvas 2D |
| 包管理 | pnpm |

核心逻辑 (`src/core/*`) 与渲染解耦，后期接入 Cocos Creator 仅替换 `src/render/*`。

## 快速开始

```bash
pnpm install
pnpm dev          # 启动原型 http://localhost:5173
pnpm test         # 运行测试
pnpm typecheck    # 类型检查
pnpm build        # 产物构建
```

## 目录索引

```
src/
├── core/       # 纯逻辑（与渲染解耦）
│   ├── game/      # 顶层 Game / 状态 / 阶段 / 循环
│   ├── plant/     # 植物实体与物种
│   ├── backpack/  # 8 格背包与合并规则
│   ├── hybrid/    # 开放型杂交引擎（差异化核心）
│   ├── battle/    # 战场 / 怪物 / 波次 / 投射物 / 伤害
│   ├── rogue/     # Roguelite 词条
│   ├── progression/ # 局外养成
│   └── rng/       # 种子化 RNG
├── data/       # JSON 静态数据表
├── render/     # Canvas 原型渲染（后期替换为 Cocos）
├── persist/    # 存档适配器
├── debug/      # 开发调试工具
└── types/      # 跨模块共享类型

tests/          # 单元 + 集成测试
docs/           # GDD / 杂交公式 / Roadmap
```

## 路线图

- [x] **Scaffold** — 骨架 + 类型 + 数据 schema + 占位渲染
- [ ] **M1** — 背包合成可玩（8 格拖拽 → 4 阶）
- [ ] **M2** — 开放杂交可玩（4 阶 × 4 阶 → 5 阶变体）
- [ ] **M3** — 完整单局（battle + rogue + progression + 存档）
- [ ] **Cocos 壳接入** — 替换 render，打包 iOS/Android + Steam

详见 `docs/roadmap.md`。
