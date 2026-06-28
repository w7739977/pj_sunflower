# 开放型杂交公式

## 设计意图

传统合成游戏使用 **配方表**：A + B → 固定 C。玩家学会的是配方记忆。
本项目使用 **规则驱动**：A + B → 由属性规则**动态生成** C'。玩家学会的是「属性相性规律」。

这是本作核心差异化卖点 —— 每局都是新物种，重玩性天然高。

## 输入 / 输出

```
Input:
  plantA : Plant(level=4, elements=[...])
  plantB : Plant(level=4, elements=[...])
  seed   : number
  runAffixes : AffixId[]   // 局内已选词条，影响抽取池

Output:
  product : Plant(level=5, species=<variant>, affixes=[...])
```

## 5 步流程

### 1. AttributeResolver — 解析属性签名
- 取两株元素的 **交集** = 共同属性 → 主属性候选
- 若无交集 → 取 **并集** 中权重最高者
- 输出 `AttributeSignature { primary, secondary, union, intersection }`

### 2. HydrationTable — 查相性
- 按 (primary, secondary) 在 `data/hydration.json` 查无序对
- 输出 4 方向之一：
  - `burst-dps` 爆发输出
  - `chain-control` 连锁控制
  - `aura-support` 光环辅助
  - `special` 特殊（融合稀有方向）

### 3. VariantTemplate — 采样物种壳
- 按方向从 `variant-templates.json` 池采样一个 5 阶物种模板
- 模板决定基础数值 / emoji / 视觉感
- 采样权重受主属性匹配度影响

### 4. AffixGenerator — 抽词条
- 数量：2–4 个（稀有度越高越多）
- 来源池：方向相关词条 + 通用词条
- 排除：当前局内 `runAffixes`（避免重复 / 冲突）
- 抽样算法：权重不放回抽样，由 `seed` 驱动

### 5. 产出 Plant
- 组合 (variant 模板 + affixes) → 5 阶 Plant
- 重算 `derived`（power / range / cooldown）

## 确定性

**关键约束**：相同 (plantA, plantB, seed, runAffixes) → 完全相同产物。

测试 `tests/core/hybrid/HybridEngine.test.ts` 必须验证这一点。
单局回放、Bug 复现、平衡性回归全部依赖此约束。

## 示例

```
plantA = 火爆椒 4阶 (elements=[fire])
plantB = 电仙人掌 4阶 (elements=[thunder])
seed   = 0x5eed_0001

→ 交集为空，并集={fire, thunder}
→ hydration[fire,thunder] = burst-dps
→ 模板池 burst-dps 中采样 → "炽雷荊棘"
→ 词条池（方向加权）抽 3 个 → [af.power25, af.crit, af.burnDot]

product = 炽雷荊棘 5阶
          power=200, range=4, cooldown=500ms
          affixes=[锋刃, 暴击, 灼烧]
```

## 数值平衡要点（M2 调参）

- 同方向词条不得堆叠过多（避免单维溢出）
- special 方向稀有度锁（避免开局即出 special）
- 5 阶基础数值 = 4 阶 × 2.5 × 模板系数
- 词条乘区相互独立（不叠加乘）
