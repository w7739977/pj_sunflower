# pj_sunflower 项目进展

> 更新时间：2026-06-28
> 部署地址：http://119.91.53.223:3008/ （pm2 驻留 pjsunflower）

## 一、项目定位

植物 / 自然风的 5–10 分钟单局塔防。融合 4 大核心元素：
1. **背包 Like 合成塔防**（4×2 紧凑网格 + 同种合并 1→2→3→4 阶）
2. **开放型杂交公式**（差异化卖点）：任意两株 4 阶同属性植物 → 5 阶动态生成（按属性相性，非预设配方）
3. **Roguelite 三选一词条**（每 3 波触发）
4. **局外 RPG 养成**（玩家等级 + 精灵 + 属性折算）

技术栈：TypeScript 5 strict + Vite + Vitest + Canvas 2D（Cocos 壳为远期目标）。

---

## 二、里程碑总览

| 里程碑 | 状态 | 完成内容 |
|---|---|---|
| Scaffold | ✅ | pnpm 工程、tsconfig、vite、vitest、目录骨架、空实现 + 类型 |
| **M1** | ✅ | 8 格背包拖拽合成（同种 1→2→3→4 阶） |
| **M2** | ✅ | 开放型杂交引擎（种子确定性可回放，含测试） |
| **M3** | ✅ | 完整单局：战斗 / HUD / Rogue / 局外养成 / 结算存档 |
| **V2 视觉重设** | ✅ | 参考《保卫向日葵》：左 S 形战场 + 右背包 + 顶部 HUD；投射物 / 飘字 / 粒子特效；怪物 bobbing + 塔呼吸 |
| **数值 / 测试 / 微策略** | ✅ | range 平衡、3 个 skipped 测试启用、相邻同元素增益、双倍速按钮 |
| **Cocos 接入** | 📋 已调研 | 见 `docs/cocos-integration.md`，待用户准备 Cocos Dashboard 工程 |

---

## 三、当前能力清单

### 玩法
- 开局随机抽 3 物种池（保证可合到 4 阶），8 格填满 1 阶
- 拖拽合成（同种同阶），合并后自动补满空格
- 进入杂交模式后 1–3 阶仍可拖动，4 阶植物点击选格（最多 2 株）
- 5 阶杂交产物含随机词条 + 揭晓弹层
- 战斗中拖动 / 杂交可继续（无时间割裂）
- 每 3 波 Rogue 三选一词条
- 相邻同元素 +15% / 个攻击力（微策略）
- 双倍速切换（1x ⇄ 2x）

### 视觉
- 横屏 960×540：顶部 HUD 条 + 左 S 形战场 + 右 4×2 背包 + 右下按钮区
- S 形 6 点 5 段弯曲路径（藤蔓边 + 石板色 + 起终旗）
- 怪物：椭圆阴影 + sin 浮动 bobbing + HP 条 + 受击白底叠加
- 塔（植物）：呼吸缩放 + 攻击瞬间发光环
- 投射物：彩色小球 + 拖尾（~180ms 飞行）
- 命中：飘字 `−N` + 5 颗火花粒子；致死：12 颗大爆裂 + 金色 `KILL` 飘字
- 背景：径向森林绿渐变 + 草丛 / 光斑装饰
- 词条栏：已得 affix 横排卡片

### 局外
- localStorage 存档（`pjsun.profile` 键）
- 玩家等级（每级 +2% 塔攻击力）
- 精灵加成（按 bonusRatio 折算）

---

## 四、工程指标

| 指标 | 数值 |
|---|---|
| 测试通过 | **45 / 45** （10 个测试文件，0 skipped） |
| `pnpm typecheck` | ✅ 全绿 |
| `pnpm build` | ✅ ~57 kB gzip 18 kB |
| 部署 | pm2 `pjsunflower`，端口 3008，HTTP 200 |

---

## 五、TODO 列表

### 近期（待启动）
| # | 任务 | 优先级 | 说明 |
|---|---|---|---|
| 1 | 数值平衡调参 | ✅ 已完成 | range ×100→×150；怪物 HP/速度微调 |
| 2 | M3-10 启用测试 | ✅ 已完成 | DamageFormula / Inheritance 测试补全断言 |
| 3 | 相邻增益 + 双倍速 | ✅ 已完成 | `forEachNeighbor` + 1x/2x 切换 |
| 4 | Cocos 接入调研 | ✅ 文档完成 | `docs/cocos-integration.md` |

### 中期（功能扩充）
- [ ] **内容量扩充**：6 物种 → 20+；15 词条 → 50+；10 波 → 30 波（含 5/10/15/20 多 Boss 节点）
- [ ] **许愿池抽卡**：Boss / 精英击杀奖励抽奖，保底 2 阶、最高 4 阶
- [ ] **大格输出型植物**：占 2×2 格的高 DPS 植物（区分输出 / 控制 / 辅助）
- [ ] **装备系统**：6 部位装备（品质 / 等级 / 镶嵌）
- [ ] **植物图鉴**：解锁过的植物 + 杂交结果记录
- [ ] **自动合成 / 自动召唤**：便捷性设计
- [ ] **三倍速 / 月卡机制**（参考原作）

### 远期（架构与平台）
- [ ] **Cocos Creator 壳接入**（已在 `docs/cocos-integration.md` 落地指南）
- [ ] **美术资源替换**：emoji → 立绘 / 动画 / Spine
- [ ] **音效 / BGM**
- [ ] **竖屏适配**：当前固定 960×540 横屏，移动端需响应式
- [ ] **多平台打包**：微信小游戏 / Android APK / Steam

### 长期（运营）
- [ ] 限时活动 / 通行证
- [ ] 社交玩法（助战 / 排行榜）
- [ ] 内购平衡（避免 IAA 强广告体验）

---

## 六、目录索引

```
pj_sunflower/
├── src/
│   ├── main.ts                  # Web 原型入口
│   ├── core/                    # 纯逻辑层（与渲染解耦）
│   │   ├── game/                # Game / GameState / GameLoop / Phase
│   │   ├── plant/               # Plant / Species / Factory / Derived
│   │   ├── backpack/            # Backpack / Slot / MergeRule / Adjacency
│   │   ├── hybrid/              # HybridEngine / AttributeResolver / ...
│   │   ├── battle/              # BattleSystem / Field / Spawner / Damage
│   │   ├── rogue/               # RogueChoice / AffixPool
│   │   ├── progression/         # PlayerProfile / SpritePet / InheritanceRule
│   │   └── rng/                 # SeededRandom
│   ├── data/                    # species / affixes / hydration / waves / monsters
│   ├── render/                  # Web 渲染适配层（Cocos 接入时整个替换）
│   │   ├── CanvasRenderer.ts
│   │   ├── effects/             # Projectile / FloatingText / Particle / Coordinator
│   │   ├── views/               # Backpack / Battle / HUD / Hybrid / RogueChoice / Background / AffixBar
│   │   ├── sprites/             # SpriteAtlas（emoji 占位）
│   │   └── input/               # DragController
│   ├── persist/                 # LocalStorageAdapter
│   ├── debug/                   # DevConsole
│   └── types/                   # ids / attrs / events
├── tests/                       # 10 个测试文件 45 用例
├── docs/                        # gdd / roadmap / hybrid-formula / cocos-integration
├── PROGRESS.md                  # 本文件
└── package.json / vite.config.ts / vitest.config.ts / tsconfig.json
```

---

## 七、验证步骤（每次发版前）

```bash
pnpm typecheck     # 必须 0 错
pnpm test          # 必须 45/45 通过
pnpm build         # 必须产出 dist/
pm2 restart pjsunflower
curl -I http://127.0.0.1:3008/   # HTTP 200
```

---

## 八、参考与原创性

灵感来源：《花园特攻队》《吃不到我呀》《正中靶心》《Bag Fight》《保卫向日葵》。
差异化卖点：**开放型杂交公式** —— 玩家学属性相性规律而非背配方表。
已避开《保卫向日葵》的几个 IAP 重度设计（许愿池抽卡、装备镶嵌、6 部位养成），原型聚焦核心循环验证。
