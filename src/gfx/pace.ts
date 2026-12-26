// 畫面節奏：讓每一格走的時間平均，跑不動時自動降解析度。
import { TUNING } from "../tuning";

export class Pace {
  ratio: number; fps = 60;
  private readonly max: number; private avg = 1 / 60; private debt = 0;
  private n = 0; private sum = 0; private before = 0; private useless = 0; private good: number; private locked = false;
  // saved：上次玩到最後的解析度，這次從高一級開始試
  constructor(saved?: number) { const Q = TUNING.quality; this.max = Math.min(devicePixelRatio, Q.maxRatio); this.ratio = this.good = Math.min(this.max, saved ? Math.max(Q.minRatio, saved) / Q.step : this.max); }

  // 瀏覽器給的時間會前後抖幾毫秒，直接拿來用，路面就會一快一慢。這裡走平均值，差的先記帳，欠太多才一次補
  smooth(real: number): number {
    this.fps += (1 / Math.max(real, 0.001) - this.fps) * 0.05;
    if (real > this.avg * 1.6 || real < this.avg * 0.5) { this.avg += (real - this.avg) * 0.1; const dt = real + this.debt; this.debt = 0; return Math.max(0.001, dt); } // 真的掉格：照實走
    this.avg += (real - this.avg) * 0.1; this.debt += real - this.avg; let dt = this.avg; if (Math.abs(this.debt) > this.avg * 0.5) { dt += this.debt; this.debt = 0; } return dt;
  }
  // 回傳 true＝解析度變了，要重設畫布
  watch(real: number): boolean {
    const Q = TUNING.quality; if (this.locked || real > 0.1) return false; this.sum += real; if (++this.n < Q.window) return false;
    const ms = (this.sum / this.n) * 1000; this.n = this.sum = 0;
    if (this.before) { // 上一輪剛降過：有變快嗎？
      if (ms > this.before * 0.94) this.useless++; else { this.useless = 0; this.good = this.ratio; } this.before = 0;
      if (this.useless >= 2) { this.locked = true; const back = this.good !== this.ratio; this.ratio = this.good; return back; } // 降了也沒用（省電模式鎖 30 格之類的）：還原，不要白白變糊
    }
    if (ms <= Q.slowMs || this.ratio <= Q.minRatio) return false; this.before = ms; this.ratio = Math.max(Q.minRatio, this.ratio * Q.step); return true;
  }
}
