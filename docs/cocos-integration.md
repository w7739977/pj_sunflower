# Cocos Creator 壳接入指南

## 目标

将现有 `src/core/` 纯逻辑包原样复用，仅替换 `src/render/` 与 `src/main.ts` 的 Web Canvas 适配层，导出可在 Cocos Creator 3.8+ 中运行的移动 / Steam 包。

## 架构原则

```
pj_sunflower/
├── packages/
│   └── core/              # ← 抽离自 src/core，纯逻辑、零渲染依赖
│       ├── package.json   #   name: "@pjsun/core", main: dist/index.js
│       └── src/...
│
├── web-prototype/         # ← 当前 src/main.ts + src/render/* 的归宿
│       └── (Canvas 2D 原型，保留作开发调试)
│
└── cocos-shell/           # ← Cocos Creator 工程（用 Cocos Dashboard 新建）
    ├── assets/
    │   ├── scripts/
    │   │   ├── GameRoot.ts        # 挂在场景根节点，调 core.bootstrap()
    │   │   ├── render/
    │   │   │   ├── BackpackTile.ts # Prefab + Sprite 组件，替代 BackpackView
    │   │   │   ├── MonsterSprite.ts
    │   │   │   ├── ProjectileNode.ts
    │   │   │   └── ...
    │   │   └── input/
    │   │       └── DragInteraction.ts  # 替代 DragController
    │   └── scenes/
    │       └── Main.scene
    └── project.json
```

## 三种集成模式对比

| 模式 | 优点 | 缺点 | 适用 |
|---|---|---|---|
| **构建产物消费（推荐）** | 与 Cocos 编辑器兼容性最好；不破坏 core 包「纯逻辑」 | 需 `pnpm build` 后才生效 | **本项目采用** |
| 源码引用 (path mapping) | 即改即用 | Cocos 资源扫描 / UUID 生成易出错 | 不推荐 |
| 全量拷贝到 assets/ | 简单粗暴 | core 沾染 cc.* 引擎 API；失去单测能力 | 不推荐 |

## 接入步骤

### 1. 抽离 core 包

```bash
# 在仓库根
mkdir -p packages/core
mv src/core packages/core/src
cat > packages/core/package.json <<'EOF'
{
  "name": "@pjsun/core",
  "version": "0.1.0",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "scripts": {
    "build": "tsc -p tsconfig.json --outDir dist",
    "test": "vitest run"
  }
}
EOF
```

在根 `pnpm-workspace.yaml` 加：
```yaml
packages:
  - 'packages/*'
  - 'web-prototype'
  - 'cocos-shell'
```

### 2. 让 cocos-shell 引用 core

```bash
cd cocos-shell
pnpm add @pjsun/core@workspace:*
```

Cocos Creator 3.8+ 通过 `assets/scripts/` 下的 TS 文件用 ESM `import { Game } from '@pjsun/core'`。需要在 Cocos 项目根 `tsconfig.json` 配置 `moduleResolution: "bundler"` 或 `"node"`。

> ⚠️ 参考 [Cocos 官方模块说明](https://docs.cocos.com/creator/3.8/manual/zh/scripting/modules/example.html) —— ESM / CJS 互操作规则。

### 3. 实现 cocos-shell 渲染层

为每个 `src/render/views/XxxView.ts` 提供对应的 Cocos Prefab + Component：

| Web 原型 (Canvas 2D) | Cocos 等价物 |
|---|---|
| `CanvasRenderer.draw(ctx)` 主循环 | `GameRoot.ts#update(dt)` 调 `game.tick()` |
| `BackpackView` 自绘 | `BackpackTile.prefab`（Sprite + Label），由 `BackpackGrid.ts` 脚本驱动 |
| `BattleView` 自绘路径 | `Path.prefab`（用 Graphics 组件或预绘制 Sprite） |
| `Monster.emoji` 字符 | `Monster.prefab` + SpriteFrame（替换 emoji 为真实美术） |
| `Projectile` / `Particle` / `FloatingText` | 同名 Prefab + Tween 动画 / 粒子系统 |
| `DragController` 鼠标事件 | 节点 `Node` 挂 `UIDrag` 组件，监听 `EventTouch` |
| `localStorage` 存档 | `sys.localStorage`（Cocos 内置同 API） |

### 4. core 包的边界纪律

接入后 **`packages/core/src/**` 严禁**：
- `import 'cc'` 或任何 Cocos 引擎 API
- `import 'phaser'` / DOM API / `window` / `document`
- 任何 `setTimeout` / `requestAnimationFrame`（用纯 `dt` 参数推进）

允许：纯 TypeScript、`Math.random`、`Map`/`Set`、纯数据计算。

### 5. 验证清单

接入后保留：
- `pnpm --filter @pjsun/core test` 仍 45 通过
- `pnpm --filter web-prototype dev` 仍能跑（保留 Web 原型作回归对照）
- `pnpm --filter cocos-shell build` 在 Cocos 编辑器中构建移动 APK / 微信小游戏 / Steam 包成功

## 风险与坑

1. **ESM / CJS 互操作**：core 包 `package.json` 要明确 `"type": "module"` 或 `"main": "dist/index.js"` 指向 CJS；Cocos 3.8+ 对两者兼容但混用导致 default import 错误。
2. **数据序列化**：`Map` / `Set` 不能直接进 Cocos 序列化资源，要转 `{}` / `[]`。
3. **数字精度**：Cocos 引擎 `Vec3` 用 float32；core 用 number（float64）。坐标在传到 Cocos 前做 `Math.fround` 不会丢失实际精度。
4. **资源 UUID**：Cocos 通过 meta 文件 UUID 引用资源，**不要**把 core 包生成的字符串 id 当成 Cocos `node.uuid`。
5. **运行环境差异**：小游戏平台不支持 `performance.now()`，用 `director.getTotalTime()`。

## 不做的事

- ❌ 不在 core 里写「如果是 Cocos 环境就 …」分支判断
- ❌ 不把 Cocos 资源 prefab 信息泄露到 core
- ❌ 不在 Web 原型中提前抽 core 包（除非用户决定正式接入）

## 启动接入的时机信号

当出现以下任一情况时，启动接入：
- 用户买/下载了 Cocos Creator 安装包并新建工程
- 美术资源到位（替换 emoji 立绘）
- 需要打包微信小游戏 / Android APK / Steam 构建
- 性能瓶颈出现（Canvas 自绘 > 200 个粒子掉帧）

## 参考链接

- [Cocos Creator 外部模块使用](https://docs.cocos.com/creator/3.8/manual/zh/scripting/modules/example.html)
- [Managing TypeScript Packages in Monorepos (Nx)](https://nx.dev/blog/managing-ts-packages-in-monorepos)
- [The Ultimate Guide to TypeScript Monorepos](https://dev.to/mxro/the-ultimate-guide-to-typescript-monorepos-5ap7)
