/**
 * 拖拽控制器（M1）。
 *
 * 行为：
 * - pointerdown 命中已占用格 → 进入拖拽（外部 onTryDrag 决定是否启动）
 * - pointermove → 更新光标（驱动幽灵绘制）
 * - pointerup：
 *   - 命中其它格 → 调用 onDrop(from, to)
 *   - 命中空白 / 同格 → onCancel(from)
 *
 * 同时维护 isDragging / dragFrom / cursor 状态供 Renderer 读取。
 */
export interface Pointer { x: number; y: number; }

export interface DragControllerCallbacks {
  /** pointerdown 后由外部决定是否启动拖拽。返回 true 表示启动。 */
  readonly onTryDragStart: (cell: { row: number; col: number }, p: Pointer) => boolean;
  readonly onChange: () => void;
  readonly onDrop: (from: { row: number; col: number }, to: { row: number; col: number }, p: Pointer) => void;
  readonly onCancel: (from: { row: number; col: number }, p: Pointer) => void;
  /** 由外部提供：屏幕坐标 → 网格坐标。 */
  readonly pickCell: (p: Pointer) => { row: number; col: number } | undefined;
}

export class DragController {
  private dragging = false;
  private dragFrom: { row: number; col: number } | undefined;
  private lastPointer: Pointer = { x: 0, y: 0 };

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly cbs: DragControllerCallbacks,
  ) {}

  attach(): void {
    this.canvas.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
  }

  detach(): void {
    this.canvas.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
  }

  isDragging(): boolean { return this.dragging; }
  dragSource(): { row: number; col: number } | undefined { return this.dragFrom; }
  cursor(): Pointer { return this.lastPointer; }

  private toLocal(e: PointerEvent): Pointer {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  private onDown = (e: PointerEvent): void => {
    const p = this.toLocal(e);
    this.lastPointer = p;
    const cell = this.cbs.pickCell(p);
    if (!cell) return;
    if (this.cbs.onTryDragStart(cell, p)) {
      this.dragging = true;
      this.dragFrom = cell;
      this.cbs.onChange();
    }
  };

  private onMove = (e: PointerEvent): void => {
    if (!this.dragging) return;
    this.lastPointer = this.toLocal(e);
    this.cbs.onChange();
  };

  private onUp = (e: PointerEvent): void => {
    if (!this.dragging || !this.dragFrom) return;
    const p = this.toLocal(e);
    const from = this.dragFrom;
    this.dragging = false;
    this.dragFrom = undefined;
    const to = this.cbs.pickCell(p);
    if (to && (to.row !== from.row || to.col !== from.col)) {
      this.cbs.onDrop(from, to, p);
    } else {
      this.cbs.onCancel(from, p);
    }
  };
}
