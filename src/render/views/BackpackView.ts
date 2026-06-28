/**
 * 8 格背包视图。
 *
 * 绘制内容：
 * - 网格外框（每个 slot 一个圆角矩形）
 * - 已占用 slot：物种 emoji + 等级数字 + power 数值
 * - 拖拽中：源格虚化，幽灵跟随光标
 * - 目标格高亮（同种可合并 / 异种拒绝）
 */
import type { Backpack } from '../../core/backpack/Backpack';
import type { BackpackSlot } from '../../core/backpack/BackpackSlot';
import type { Plant } from '../../core/plant/Plant';
import type { PlantSpecies } from '../../core/plant/PlantSpecies';
import { ELEMENT_COLORS } from '../sprites/SpriteAtlas';
import type { Element } from '../../types/attrs';
import { tryMerge } from '../../core/backpack/MergeRule';

export interface BackpackLayout {
  readonly originX: number;
  readonly originY: number;
  readonly cellSize: number;
  readonly gap: number;
}

export const DEFAULT_LAYOUT: BackpackLayout = {
  originX: 632,
  originY: 84,
  cellSize: 72,
  gap: 6,
};

export interface BackpackDrawContext {
  readonly backpack: Backpack;
  /** 由 Game 提供：PlantId → Plant 实体。 */
  readonly plantOf: (slot: BackpackSlot) => Plant | undefined;
  readonly speciesOf: (plant: Plant) => PlantSpecies | undefined;
  readonly dragFrom: { row: number; col: number } | undefined;
  readonly cursor: { x: number; y: number };
  readonly isDragging: boolean;
  /** M2：杂交模式（不响应拖拽，只展示）。 */
  readonly hybridMode: boolean;
  /** M2：当前选中的杂交格。 */
  readonly hybridSelected: readonly { row: number; col: number }[];
}

/** 屏幕坐标 → 网格坐标；不在网格内返回 undefined。 */
export function pickCell(
  px: number,
  py: number,
  bp: Backpack,
  layout: BackpackLayout = DEFAULT_LAYOUT,
): { row: number; col: number } | undefined {
  for (let r = 0; r < bp.rows; r++) {
    for (let c = 0; c < bp.cols; c++) {
      const x = layout.originX + c * (layout.cellSize + layout.gap);
      const y = layout.originY + r * (layout.cellSize + layout.gap);
      if (px >= x && px <= x + layout.cellSize && py >= y && py <= y + layout.cellSize) {
        return { row: r, col: c };
      }
    }
  }
  return undefined;
}

export function cellRect(
  row: number,
  col: number,
  layout: BackpackLayout = DEFAULT_LAYOUT,
): { x: number; y: number; w: number; h: number } {
  return {
    x: layout.originX + col * (layout.cellSize + layout.gap),
    y: layout.originY + row * (layout.cellSize + layout.gap),
    w: layout.cellSize,
    h: layout.cellSize,
  };
}

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackpack(
  ctx: CanvasRenderingContext2D,
  drawCtx: BackpackDrawContext,
  layout: BackpackLayout = DEFAULT_LAYOUT,
): void {
  const { backpack, plantOf, speciesOf, dragFrom, isDragging, hybridMode, hybridSelected } = drawCtx;

  // 拖拽源植物
  const dragPlant = dragFrom ? plantOf(backpack.slots[dragFrom.row * backpack.cols + dragFrom.col]!) : undefined;

  // hover 目标格
  const hoverCell = (!hybridMode && isDragging) ? pickCell(drawCtx.cursor.x, drawCtx.cursor.y, backpack, layout) : undefined;

  // 1. 绘制每格外框 + 植物
  for (let r = 0; r < backpack.rows; r++) {
    for (let c = 0; c < backpack.cols; c++) {
      const rect = cellRect(r, c, layout);
      const slot = backpack.slots[r * backpack.cols + c]!;
      const isSource = dragFrom && dragFrom.row === r && dragFrom.col === c;

      ctx.globalAlpha = isSource ? 0.25 : 1.0;

      ctx.fillStyle = '#1c1c22';
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
      ctx.fill();

      // 边框：判断 hover 是否可合并
      let borderColor = '#33333a';
      let borderWidth = 1.5;
      if (hoverCell && hoverCell.row === r && hoverCell.col === c && !isSource && dragPlant) {
        const targetSlot = backpack.slots[r * backpack.cols + c]!;
        const targetPlant = targetSlot.plantId ? plantOf(targetSlot) : undefined;
        if (!targetPlant) {
          borderColor = '#3aa3e8'; // 空格：移动
          borderWidth = 3;
        } else {
          const merge = tryMerge(dragPlant, targetPlant);
          borderColor = merge.ok ? '#f4c20d' : '#e84a3a';
          borderWidth = 3;
        }
      }
      // 杂交模式：4 阶植物额外金边
      const plant = plantOf(slot);
      const isHybridCandidate = hybridMode && plant !== undefined && plant.level === 4;
      const isSelected = hybridSelected.some(s => s.row === r && s.col === c);
      if (isHybridCandidate && !isSelected) {
        borderColor = '#a3e635';
        borderWidth = 2;
      }
      if (isSelected) {
        borderColor = '#fcd34d';
        borderWidth = 4;
      }
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = borderWidth;
      ctx.stroke();

      ctx.globalAlpha = 1.0;

      // 植物
      if (!isSource) {
        if (plant) {
          const cx = rect.x + rect.w / 2;
          const cy = rect.y + rect.h / 2;
          drawPlantSprite(ctx, cx, cy, rect.w, plant, speciesOf(plant));
        }
      }
    }
  }

  // 2. 拖拽幽灵（非杂交模式）
  if (!hybridMode && isDragging && dragPlant && dragFrom) {
    drawPlantSprite(ctx, drawCtx.cursor.x, drawCtx.cursor.y, 90, dragPlant, speciesOf(dragPlant));
  }
}

/** 单株植物的绘制（emoji + 等级 + power）。 */
export function drawPlantSprite(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, size: number,
  plant: Plant,
  species: PlantSpecies | undefined,
): void {
  const element: Element = species?.element ?? 'physical';
  const color = ELEMENT_COLORS[element];

  ctx.fillStyle = color + '22';
  ctx.beginPath();
  ctx.arc(x, y, size * 0.42, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = `${Math.floor(size * 0.5)}px serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(species?.emoji ?? '?', x, y - size * 0.04);

  ctx.font = 'bold 13px ui-monospace, monospace';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`Lv${plant.level}`, x - size * 0.4, y - size * 0.42);

  ctx.font = '11px ui-monospace, monospace';
  ctx.fillStyle = '#aaa';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${Math.round(plant.derived.power)}`, x, y + size * 0.34);
}
