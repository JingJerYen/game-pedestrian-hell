// 圖集：把所有招牌／店面／牆面畫在兩張大 canvas 上，全場只用兩張貼圖。
import * as THREE from "three";
import type { Region } from "./sculpt";

export type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;

export class Atlas {
  readonly canvas = document.createElement("canvas");
  readonly texture: THREE.CanvasTexture;
  private readonly c: CanvasRenderingContext2D;
  private x = 4;
  private y = 4;
  private rowH = 0;
  constructor(private readonly page: 1 | 2, private readonly size = 2048, private readonly height = size) {
    this.canvas.width = size; this.canvas.height = height;
    this.c = this.canvas.getContext("2d")!;
    this.c.fillStyle = "#888";
    this.c.fillRect(0, 0, size, height);
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.NoColorSpace;
    this.texture.anisotropy = 8;
  }
  // 要一塊 w×h 像素的格子並畫上去，回傳 UV 區域
  add(w: number, h: number, draw: Draw): Region {
    const pad = 6;
    if (this.x + w + pad > this.size) { this.x = 4; this.y += this.rowH + pad; this.rowH = 0; }
    if (this.y + h > this.height) { console.warn("atlas full", this.page, w, h); this.x = 4; this.y = 4; }
    const { x, y } = this;
    this.c.save();
    this.c.beginPath();
    this.c.rect(x - 2, y - 2, w + 4, h + 4);
    this.c.clip();
    this.c.translate(x, y);
    draw(this.c, w, h);
    this.c.restore();
    this.x += w + pad;
    this.rowH = Math.max(this.rowH, h);
    const s = this.size, t = this.height, e = 0.5;
    return { u0: (x + e) / s, u1: (x + w - e) / s, v0: 1 - (y + h - e) / t, v1: 1 - (y + e) / t, page: this.page };
  }
  get used(): number { return (this.y + this.rowH) / this.height; }
}

// ── canvas 小工具（全部畫風共用同樣的墨色與線寬）──
export const INK = "#1c1420";
export function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath(); c.roundRect(x, y, w, h, r);
}
export function inkRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, lw = 4): void {
  c.fillStyle = fill; c.fillRect(x, y, w, h);
  if (lw > 0) { c.strokeStyle = INK; c.lineWidth = lw; c.strokeRect(x, y, w, h); }
}
export interface TextOpts { stroke?: string; sw?: number; stroke2?: string; sw2?: number; align?: CanvasTextAlign; squeeze?: boolean }
// 把字塞進指定的框（自動縮放），橫排
export function fitText(c: CanvasRenderingContext2D, t: string, x: number, y: number, w: number, h: number, font: string, fill: string, o: TextOpts = {}): void {
  c.save();
  let px = h;
  c.font = `${px}px ${font}`;
  const m = c.measureText(t).width;
  let sx = 1;
  if (m > w) { if (o.squeeze && w / m > 0.62) sx = w / m; else { px *= (w / m) / (o.squeeze ? 0.8 : 1); sx = o.squeeze ? 0.8 : 1; } }
  else if (m < w * 0.9 && o.squeeze) sx = Math.min((w * 0.96) / m, 1.25);
  c.font = `${px}px ${font}`;
  c.textAlign = o.align ?? "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  c.translate(o.align === "left" ? x : x + w / 2, y + h / 2 + px * 0.04);
  c.scale(sx, 1);
  if (o.stroke2) { c.strokeStyle = o.stroke2; c.lineWidth = o.sw2 ?? 14; c.strokeText(t, 0, 0); }
  if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = o.sw ?? 8; c.strokeText(t, 0, 0); }
  c.fillStyle = fill; c.fillText(t, 0, 0);
  c.restore();
}
// 直排：一字一格平均分配
export function vertText(c: CanvasRenderingContext2D, t: string, x: number, y: number, w: number, h: number, font: string, fill: string, o: TextOpts = {}): void {
  const chars = [...t], cell = h / chars.length, px = Math.min(w, cell * 1.04);
  c.save();
  c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  c.font = `${px}px ${font}`;
  const sy = Math.min(1.3, (cell * 0.98) / px);
  chars.forEach((ch, i) => {
    c.save();
    c.translate(x + w / 2, y + cell * (i + 0.5) + px * 0.03);
    const cw = c.measureText(ch).width || px;
    c.scale(Math.min(1.25, (w * 0.98) / cw), sy);
    if (o.stroke2) { c.strokeStyle = o.stroke2; c.lineWidth = o.sw2 ?? 14; c.strokeText(ch, 0, 0); }
    if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = o.sw ?? 8; c.strokeText(ch, 0, 0); }
    c.fillStyle = fill; c.fillText(ch, 0, 0);
    c.restore();
  });
  c.restore();
}
