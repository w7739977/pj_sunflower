/**
 * 开发调试控制台。
 *
 * 原型期按 F1 呼出，提供：刷怪 / 加资源 / 解锁全图 / 跳波。
 *
 * TODO(M3): 真正接入 Game 命令。
 */
export class DevConsole {
  private bound = false;

  constructor(private readonly _toggleKey: KeyboardEvent['key'] = 'F1') {}

  attach(): void {
    if (this.bound) return;
    window.addEventListener('keydown', this.onKey);
    this.bound = true;
  }

  detach(): void {
    if (!this.bound) return;
    window.removeEventListener('keydown', this.onKey);
    this.bound = false;
  }

  private onKey = (e: KeyboardEvent): void => {
    if (e.key !== this._toggleKey) return;
    console.log('[pj_sunflower] dev console toggle (TODO)');
  };
}
