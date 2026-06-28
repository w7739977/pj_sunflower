/**
 * 固定步长循环驱动器。
 *
 * 使用积累器（accumulator）消化可变帧时；
 * 战斗结算稳定不受 FPS 抖动影响。
 *
 * TODO(M3): 接入 Game.tick。
 */
export interface GameLoopOptions {
  readonly stepMs: number; // 默认 16.67 (60fps)，battle 阶段建议 33.33 (30fps)
  readonly maxStepsPerFrame: number; // 防止卡顿后雪崩
}

export class GameLoop {
  private accumulator = 0;
  private last = 0;
  private rafId: number | null = null;
  private running = false;

  constructor(
    private readonly step: (dtMs: number) => void,
    private readonly opts: GameLoopOptions = { stepMs: 1000 / 60, maxStepsPerFrame: 5 },
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      const elapsed = now - this.last;
      this.last = now;
      this.accumulator += elapsed;
      let steps = 0;
      while (this.accumulator >= this.opts.stepMs && steps < this.opts.maxStepsPerFrame) {
        this.step(this.opts.stepMs);
        this.accumulator -= this.opts.stepMs;
        steps++;
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }
}
