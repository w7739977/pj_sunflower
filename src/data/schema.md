# 数据表 Schema

数据驱动：所有静态数据放在本目录。运行时由 loader 装载并校验。

## species.json — 物种原型表
- `id`: string (SpeciesId 前缀 `sp.`)
- `name`: string
- `element`: `fire` | `water` | `thunder` | `poison` | `physical`
- `role`: `dps` | `control` | `support`
- `baseRarity`: `common` | `rare` | `epic` | `legendary`
- `basePower`: number — 1 阶基础攻击
- `baseRange`: number — 攻击范围（格）
- `baseCooldownMs`: number — 攻击间隔（ms）
- `emoji`: string — 原型期占位美术

## affixes.json — 词条池
- `id`: string (AffixId 前缀 `af.`)
- `name`, `description`: string
- `rarity`: `common` | `rare` | `epic` | `legendary`
- `effect`: object — 多区乘/加数；具体字段在 M3 与 DamageFormula 联动定型

## hydration.json — 属性相性表
- `a`, `b`: Element — 无序对
- `direction`: `burst-dps` | `chain-control` | `aura-support` | `special`
- `flavor`: string — 玩家可见的描述

## waves.json — 波次模板
- `id`: string (WaveId 前缀 `w.`)
- `index`: number
- `isBoss?`: boolean
- `entries[]`:
  - `monsterArchetypeId`: string — 引用 monster 原型（M3 补 monster.json）
  - `count`, `intervalMs`, `delayMs`: number

## 待补
- `monsters.json` — 怪物原型（M3）
- `variant-templates.json` — 变体模板池（M2）
