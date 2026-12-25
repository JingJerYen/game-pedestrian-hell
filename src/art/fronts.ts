// 店面與牆面：一樓店內、樓上的磁磚牆＋窗。跟招牌同一套墨線與色塊。
import { Atlas, INK, fitText, inkRect } from "../gfx/atlas";
import { FONT } from "../gfx/fonts";
import type { Region } from "../gfx/sculpt";
import type { FrontKind } from "../content";

type C = CanvasRenderingContext2D;
let seed = 99;
const rnd = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = <T,>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)];
const POP = ["#ff5a4d", "#ffd23f", "#2fb8a0", "#3d7be0", "#ff8fb8", "#ffffff", "#ff9a3c", "#7ccf5a"];

const line = (c: C, x0: number, y0: number, x1: number, y1: number, w = 4, s = INK): void => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
const tubes = (c: C, w: number): void => { for (const x of [w * 0.22, w * 0.6]) { c.fillStyle = "#fffde8"; c.fillRect(x, 8, w * 0.18, 8); } };
// 貨架：一排排彩色小盒
const shelf = (c: C, x: number, y: number, w: number, h: number, rows: number): void => {
  inkRect(c, x, y, w, h, "#f3ead2", 4);
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    for (let k = 4; k < w - 10;) { const bw = 8 + rnd() * 10, bh = rh * (0.45 + rnd() * 0.35); c.fillStyle = pick(POP); c.fillRect(x + k, y + (r + 1) * rh - bh - 3, bw, bh); k += bw + 2; }
    line(c, x, y + (r + 1) * rh, x + w, y + (r + 1) * rh, 3);
  }
};
const room = (c: C, w: number, h: number, wall: string, floor: string): void => { c.fillStyle = wall; c.fillRect(0, 0, w, h); c.fillStyle = floor; c.fillRect(0, h * 0.86, w, h * 0.14); tubes(c, w); };
const person = (c: C, x: number, y: number, s: number, shirt: string): void => {
  c.lineWidth = 4; c.strokeStyle = INK; c.fillStyle = shirt; c.beginPath(); c.roundRect(x - s * 0.42, y - s * 0.9, s * 0.84, s * 0.95, s * 0.2); c.fill(); c.stroke();
  c.fillStyle = "#ffd3ac"; c.beginPath(); c.arc(x, y - s * 1.2, s * 0.36, 0, 7); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(x, y - s * 1.3, s * 0.37, Math.PI, 0); c.fill();
};

const FRONTS: Record<FrontKind, (c: C, w: number, h: number) => void> = {
  cvs(c, w, h) {
    room(c, w, h, "#fdfbe8", "#d9e6e8"); shelf(c, 14, 44, w * 0.3, h * 0.7, 5); shelf(c, w * 0.68, 44, w * 0.29, h * 0.7, 5);
    inkRect(c, w * 0.36, 26, w * 0.28, h * 0.82, "#c9eef2", 6); line(c, w * 0.5, 26, w * 0.5, h * 0.88, 6);
    fitText(c, "歡迎光臨", w * 0.37, 50, w * 0.26, 26, FONT.black, "#e4572e");
    for (const x of [w * 0.4, w * 0.54]) line(c, x, h * 0.72, x + 26, h * 0.4, 5, "rgba(255,255,255,.9)");
  },
  eatery(c, w, h) {
    room(c, w, h, "#fff0c9", "#c98f5e");
    for (let i = 0; i < 6; i++) { inkRect(c, 12 + i * (w / 6.3), 28, w / 7.5, 56, pick(["#fff", "#ffe14d", "#ffd2d2"]), 3); fitText(c, pick(["滷肉飯", "貢丸湯", "燙青菜", "乾麵", "魯蛋", "蛋餅"]), 14 + i * (w / 6.3), 38, w / 8, 34, FONT.black, "#c9151b", { squeeze: true }); }
    person(c, w * 0.26, h * 0.6, 44, "#fff"); person(c, w * 0.74, h * 0.62, 40, "#7ccf5a");
    inkRect(c, 0, h * 0.6, w * 0.56, h * 0.36, "#cfd6da", 6); line(c, 0, h * 0.72, w * 0.56, h * 0.72, 3); // 不鏽鋼攤頭
    for (let i = 0; i < 3; i++) { c.fillStyle = "#8f9aa0"; c.beginPath(); c.ellipse(40 + i * 62, h * 0.6, 24, 10, 0, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); c.fillStyle = "rgba(255,255,255,.75)"; c.beginPath(); c.arc(40 + i * 62, h * 0.48, 12, 0, 7); c.arc(48 + i * 62, h * 0.4, 9, 0, 7); c.fill(); }
    inkRect(c, w * 0.62, h * 0.74, w * 0.3, 12, "#e4322b", 4); line(c, w * 0.77, h * 0.78, w * 0.77, h * 0.95, 6);
  },
  tea(c, w, h) {
    room(c, w, h, "#bfe9ff", "#6fa8c9");
    for (let i = 0; i < 4; i++) { inkRect(c, 14 + i * (w / 4.2), 26, w / 4.8, 78, "#fff", 4); fitText(c, pick(["珍奶", "紅茶", "青茶", "冬瓜"]), 20 + i * (w / 4.2), 32, w / 6, 28, FONT.round, "#1f5fbf"); for (let k = 0; k < 3; k++) line(c, 22 + i * (w / 4.2), 72 + k * 10, 14 + i * (w / 4.2) + w / 6, 72 + k * 10, 3, "#8aa"); }
    person(c, w * 0.3, h * 0.66, 46, "#1f5fbf"); person(c, w * 0.66, h * 0.66, 46, "#ffd23f");
    inkRect(c, 0, h * 0.64, w, h * 0.36, "#1f5fbf", 6); c.fillStyle = "#ffd23f"; c.fillRect(0, h * 0.68, w, 12);
    for (let i = 0; i < 6; i++) { inkRect(c, 26 + i * 58, h * 0.5, 24, 36, pick(["#e7b98a", "#c96b2c", "#9ed36a", "#ffb7cf"]), 4); line(c, 40 + i * 58, h * 0.5, 46 + i * 58, h * 0.42, 5, "#e4322b"); }
  },
  moto(c, w, h) {
    room(c, w, h, "#cfd3cf", "#7c7f80"); shelf(c, w * 0.62, 34, w * 0.34, h * 0.42, 3);
    for (let i = 0; i < 5; i++) { c.lineWidth = 12; c.strokeStyle = INK; c.beginPath(); c.arc(34 + i * 42, 54, 17, 0, 7); c.stroke(); }
    const bike = (x: number, col: string): void => { for (const dx of [-34, 34]) { c.lineWidth = 9; c.strokeStyle = INK; c.beginPath(); c.arc(x + dx, h * 0.8, 17, 0, 7); c.stroke(); } c.fillStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 46, h * 0.68); c.lineTo(x - 6, h * 0.64); c.lineTo(x + 8, h * 0.76); c.lineTo(x + 26, h * 0.5); c.lineTo(x + 40, h * 0.7); c.lineTo(x + 20, h * 0.84); c.lineTo(x - 30, h * 0.8); c.closePath(); c.fill(); c.stroke(); };
    bike(w * 0.2, "#e4322b"); bike(w * 0.52, "#2fb8a0"); person(c, w * 0.8, h * 0.8, 40, "#3d7be0"); c.fillStyle = "rgba(28,20,32,.5)"; c.beginPath(); c.ellipse(w * 0.4, h * 0.93, 50, 8, 0, 0, 7); c.fill();
  },
  betel(c, w, h) {
    c.fillStyle = "#1a4a35"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { c.save(); c.translate(w / 2, h * 0.5); c.rotate(-1.5 + i * 0.375); c.fillStyle = ["#ff4fa0", "#fff24a", "#53f0ff"][i % 3]; c.fillRect(-7, -h * 0.5, 14, h * 0.34); c.restore(); } // 孔雀霓虹
    inkRect(c, w * 0.14, h * 0.32, w * 0.72, h * 0.62, "#c9f3e4", 7); person(c, w * 0.5, h * 0.78, 50, "#ff4fa0"); inkRect(c, w * 0.14, h * 0.74, w * 0.72, h * 0.22, "#fff24a", 6); fitText(c, "包葉 菁仔 冷飲", w * 0.18, h * 0.78, w * 0.64, 36, FONT.black, "#0f8a4b", { squeeze: true });
  },
  claw(c, w, h) {
    room(c, w, h, "#ffd9ec", "#b06ad1");
    for (let i = 0; i < 4; i++) { const x = 12 + i * (w / 4.1); inkRect(c, x, 30, w / 4.6, h * 0.62, "#dff7ff", 5); inkRect(c, x, 24, w / 4.6, 24, POP[i], 5); line(c, x + 36, 48, x + 36, 78, 4); line(c, x + 28, 90, x + 36, 78, 4); line(c, x + 44, 90, x + 36, 78, 4); for (let k = 0; k < 9; k++) { c.fillStyle = pick(POP); c.beginPath(); c.arc(x + 14 + (k % 4) * 16, h * 0.6 - Math.floor(k / 4) * 15, 10, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); } inkRect(c, x, h * 0.67, w / 4.6, h * 0.24, POP[i], 5); }
  },
  clinic(c, w, h) {
    room(c, w, h, "#f4fffb", "#bcd9d2"); shelf(c, 12, 40, w * 0.34, h * 0.48, 4); shelf(c, w * 0.62, 40, w * 0.34, h * 0.48, 4);
    c.fillStyle = "#e4322b"; c.fillRect(w * 0.47, 40, 22, 66); c.fillRect(w * 0.47 - 22, 62, 66, 22); person(c, w * 0.5, h * 0.74, 44, "#fff"); inkRect(c, w * 0.1, h * 0.68, w * 0.8, h * 0.26, "#ffffff", 6); c.fillStyle = "#0b8f55"; c.fillRect(w * 0.1 + 4, h * 0.74, w * 0.8 - 8, 14);
  },
  office(c, w, h) {
    c.fillStyle = "#e9e2d2"; c.fillRect(0, 0, w, h); inkRect(c, 16, 24, w * 0.52, h * 0.7, "#a9d4d9", 6); line(c, 16 + w * 0.26, 24, 16 + w * 0.26, h * 0.8, 5); inkRect(c, w * 0.64, 20, w * 0.3, h * 0.78, "#7d4a2b", 6);
    for (let i = 0; i < 4; i++) { inkRect(c, 26 + (i % 2) * 96, 36 + Math.floor(i / 2) * 72, 84, 62, pick(["#d3161c", "#ffe14d", "#fff"]), 3); fitText(c, pick(["賀", "金榜", "專治", "保證"]), 30 + (i % 2) * 96, 42 + Math.floor(i / 2) * 72, 76, 48, FONT.brush, pick(["#111", "#17479e"])); }
    fitText(c, "請上二樓", w * 0.66, 40, w * 0.26, 30, FONT.black, "#ffe14d"); line(c, w * 0.7, h * 0.5, w * 0.7, h * 0.6, 7, "#ffcf3f");
  },
  shutter(c, w, h) {
    c.fillStyle = "#b9c0bd"; c.fillRect(0, 0, w, h); for (let y = 10; y < h; y += 15) { line(c, 0, y, w, y, 3, "rgba(28,20,32,.55)"); c.fillStyle = "rgba(255,255,255,.25)"; c.fillRect(0, y + 2, w, 4); }
    inkRect(c, w * 0.1, h * 0.3, 92, 66, "#fff", 5); fitText(c, "請勿停車", w * 0.1 + 6, h * 0.3 + 6, 80, 30, FONT.black, "#d3161c", { squeeze: true }); fitText(c, "拖吊自負", w * 0.1 + 6, h * 0.3 + 36, 80, 24, FONT.black, INK);
    c.save(); c.translate(w * 0.66, h * 0.55); c.rotate(-0.14); fitText(c, "停一下", -86, -34, 172, 66, FONT.brush, "#e4322b", { squeeze: true }); c.restore(); // 塗鴉
    for (const x of [16, w - 44]) { inkRect(c, x, 22, 28, 96, "#d3161c", 3); fitText(c, "春", x + 2, 28, 24, 26, FONT.brush, INK); }
  },
  hardware(c, w, h) {
    room(c, w, h, "#f6e3b8", "#9c7b52"); shelf(c, 8, 30, w * 0.46, h * 0.56, 5); shelf(c, w * 0.52, 30, w * 0.46, h * 0.56, 5);
    for (let i = 0; i < 5; i++) { const x = 34 + i * 72; c.fillStyle = POP[i]; c.beginPath(); c.moveTo(x - 24, h * 0.72); c.lineTo(x + 24, h * 0.72); c.lineTo(x + 17, h * 0.95); c.lineTo(x - 17, h * 0.95); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); line(c, x + 8, h * 0.72, x + 16, h * 0.44, 6, "#8a5a2c"); }
  },
  temple(c, w, h) {
    c.fillStyle = "#6d0b10"; c.fillRect(0, 0, w, h); c.fillStyle = "#ffcf3f"; c.fillRect(0, h * 0.2, w, 7);
    for (const x of [w * 0.12, w * 0.88]) { c.fillStyle = "#e4322b"; c.beginPath(); c.ellipse(x, h * 0.4, 30, 38, 0, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); fitText(c, "平安", x - 22, h * 0.34, 44, 26, FONT.brush, "#ffdf6b"); }
    inkRect(c, w * 0.28, h * 0.3, w * 0.44, h * 0.44, "#ffb52b", 6); for (let i = 0; i < 3; i++) { c.fillStyle = ["#8f1016", "#111", "#8f1016"][i]; c.beginPath(); c.arc(w * 0.38 + i * w * 0.12, h * 0.52, 19, 0, 7); c.fill(); c.fillStyle = "#ffdcb0"; c.beginPath(); c.arc(w * 0.38 + i * w * 0.12, h * 0.52, 11, 0, 7); c.fill(); }
    inkRect(c, w * 0.2, h * 0.74, w * 0.6, h * 0.2, "#a01219", 6); for (const dx of [-14, 0, 14]) line(c, w * 0.5 + dx, h * 0.74, w * 0.5 + dx, h * 0.6, 4, "#ffdf6b");
  },
  fruit(c, w, h) {
    room(c, w, h, "#fff7d6", "#8a6a45"); for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) { const x = 8 + k * (w / 4.1), y = h * 0.36 + r * h * 0.19, col = pick(["#e4322b", "#ffd23f", "#ff9a3c", "#7ccf5a", "#b06ad1"]); inkRect(c, x, y, w / 4.4, h * 0.16, "#c98f5e", 4); for (let i = 0; i < 7; i++) { c.fillStyle = col; c.beginPath(); c.arc(x + 12 + i * 11, y + 6, 9, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); } }
    for (let i = 0; i < 3; i++) { inkRect(c, 40 + i * 120, 26, 74, 40, "#fff", 3); fitText(c, pick(["3粒100", "包甜", "試吃"]), 44 + i * 120, 30, 66, 32, FONT.brush, "#d3161c"); }
  },
};

// ── 樓上牆面：牆材 × 窗型 ──
const WALLS: { base: string; line: string; kind: "sq" | "brick" | "wash" | "band" }[] = [
  { base: "#efe6d0", line: "#d3c4a2", kind: "sq" }, // 米白方磚
  { base: "#d98f6c", line: "#b56a48", kind: "brick" }, // 紅磚二丁掛
  { base: "#b9d8c4", line: "#94bda4", kind: "sq" }, // 薄荷馬賽克
  { base: "#c9c3b8", line: "#a59e90", kind: "wash" }, // 洗石子
  { base: "#f0c9b4", line: "#d9a48a", kind: "band" }, // 粉橘
  { base: "#a9bfd6", line: "#86a0bc", kind: "sq" }, // 灰藍
];
export const WALL_COLORS = WALLS.map((w) => parseInt(w.base.slice(1), 16));

function wall(c: C, w: number, h: number, k: number): void {
  const W = WALLS[k];
  c.fillStyle = W.base; c.fillRect(0, 0, w, h); c.strokeStyle = W.line; c.lineWidth = 2;
  if (W.kind === "sq") { for (let i = 0; i <= w; i += 16) line(c, i, 0, i, h, 2, W.line); for (let i = 0; i <= h; i += 16) line(c, 0, i, w, i, 2, W.line); }
  else if (W.kind === "brick") { for (let r = 0; r * 12 <= h; r++) { line(c, 0, r * 12, w, r * 12, 2, W.line); for (let i = (r % 2) * 16; i < w; i += 32) line(c, i, r * 12, i, r * 12 + 12, 2, W.line); } }
  else if (W.kind === "wash") { c.fillStyle = W.line; for (let i = 0; i < 260; i++) c.fillRect(rnd() * w, rnd() * h, 3, 3); }
  else { c.fillStyle = W.line; c.fillRect(0, h - 16, w, 16); for (let i = 0; i < h; i += 24) line(c, 0, i, w, i, 2, W.line); }
  // 雨漬：從窗台往下流
  c.fillStyle = "rgba(60,50,60,.13)"; for (let i = 0; i < 4; i++) { const x = rnd() * w; c.fillRect(x, h * (0.6 + rnd() * 0.2), 4 + rnd() * 8, h * 0.4); }
}
function glassPane(c: C, x: number, y: number, w: number, h: number, lit: boolean): void {
  inkRect(c, x, y, w, h, lit ? "#ffdf8a" : "#5f93a6", 5);
  if (lit) { c.fillStyle = "#ff9f6b"; c.fillRect(x + 5, y + 5, w * 0.24, h - 10); c.fillRect(x + w - w * 0.24 - 5, y + 5, w * 0.24, h - 10); }
  else { c.fillStyle = "rgba(255,255,255,.42)"; c.beginPath(); c.moveTo(x + w * 0.14, y + h - 6); c.lineTo(x + w * 0.42, y + 6); c.lineTo(x + w * 0.58, y + 6); c.lineTo(x + w * 0.3, y + h - 6); c.fill(); }
  line(c, x + w / 2, y, x + w / 2, y + h, 5);
}
const WINDOWS: ((c: C, w: number, h: number) => void)[] = [
  (c, w, h) => { glassPane(c, w * 0.14, h * 0.2, w * 0.72, h * 0.5, false); inkRect(c, w * 0.1, h * 0.7, w * 0.8, 9, "#fff", 4); },
  (c, w, h) => { glassPane(c, w * 0.14, h * 0.2, w * 0.72, h * 0.5, true); inkRect(c, w * 0.1, h * 0.7, w * 0.8, 9, "#fff", 4); },
  (c, w, h) => { // 花鐵窗
    glassPane(c, w * 0.12, h * 0.18, w * 0.76, h * 0.54, false); c.strokeStyle = "#fff"; c.lineWidth = 4;
    for (let i = 0; i <= 6; i++) line(c, w * 0.12 + (i * w * 0.76) / 6, h * 0.18, w * 0.12 + (i * w * 0.76) / 6, h * 0.72, 4, "#f4f4f4");
    for (let k = 0; k < 2; k++) { c.strokeStyle = "#f4f4f4"; c.lineWidth = 4; c.beginPath(); c.arc(w * (0.31 + k * 0.38), h * 0.45, w * 0.13, 0, 7); c.stroke(); c.beginPath(); c.moveTo(w * (0.18 + k * 0.38), h * 0.45); c.lineTo(w * (0.31 + k * 0.38), h * 0.32); c.lineTo(w * (0.44 + k * 0.38), h * 0.45); c.lineTo(w * (0.31 + k * 0.38), h * 0.58); c.closePath(); c.stroke(); }
    c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(w * 0.12, h * 0.18, w * 0.76, h * 0.54);
  },
  (c, w, h) => { // 陽台＋曬衣
    c.fillStyle = "#3a3344"; c.fillRect(w * 0.06, h * 0.1, w * 0.88, h * 0.66); line(c, w * 0.08, h * 0.24, w * 0.92, h * 0.24, 4, "#ddd");
    for (let i = 0; i < 5; i++) inkRect(c, w * (0.12 + i * 0.16), h * 0.24, w * 0.12, h * (0.2 + rnd() * 0.14), pick(POP), 3);
    inkRect(c, w * 0.04, h * 0.62, w * 0.92, h * 0.22, "#e9e2d2", 5); for (let i = 1; i < 9; i++) line(c, w * (0.04 + i * 0.102), h * 0.62, w * (0.04 + i * 0.102), h * 0.84, 3);
  },
];

export interface WallArt { fronts: Record<FrontKind, Region>; mods: Region[][]; cage: Region; tin: Region[]; plain: Region[]; far: Region }
export function buildWalls(a: Atlas): WallArt {
  const fronts = {} as Record<FrontKind, Region>;
  for (const k of Object.keys(FRONTS) as FrontKind[]) fronts[k] = a.add(400, 236, (c, w, h) => { FRONTS[k](c, w, h); c.strokeStyle = INK; c.lineWidth = 8; c.strokeRect(0, 0, w, h); });
  const mods = WALLS.map((_, i) => WINDOWS.map((win) => a.add(176, 176, (c, w, h) => { wall(c, w, h, i); win(c, w, h); })));
  const plain = WALLS.map((_, i) => a.add(176, 176, (c, w, h) => wall(c, w, h, i)));
  // 外凸鐵窗籠：格柵後面塞滿雜物、盆栽
  const cage = a.add(220, 176, (c, w, h) => {
    c.fillStyle = "#3b4a57"; c.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) inkRect(c, 6 + i * 30, h - 40 - rnd() * 34, 26, 80, pick(["#c98f5e", "#7ccf5a", "#3d7be0", "#ff8fb8", "#e9e2d2"]), 3);
    c.fillStyle = "#3f9c4e"; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(rnd() * w, h - 44 - rnd() * 40, 11, 0, 7); c.fill(); }
    for (let i = 0; i <= 9; i++) line(c, (i * w) / 9, 0, (i * w) / 9, h, 5, "#eef3f4"); for (const y of [0.05, 0.36, 0.68, 0.96]) line(c, 0, h * y, w, h * y, 6, "#eef3f4");
    c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(0, 0, w, h);
  });
  const tin = ["#3f8f86", "#3d6fb0", "#b5533c"].map((k) => a.add(200, 150, (c, w, h) => { c.fillStyle = k; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 14) { c.fillStyle = "rgba(255,255,255,.2)"; c.fillRect(x, 0, 5, h); c.fillStyle = "rgba(28,20,32,.35)"; c.fillRect(x + 9, 0, 3, h); } inkRect(c, w * 0.3, h * 0.3, w * 0.4, h * 0.36, "#5f93a6", 5); line(c, w * 0.5, h * 0.3, w * 0.5, h * 0.66, 4); }));
  const far = a.add(400, 300, (c, w, h) => { c.fillStyle = "#c9c3b8"; c.fillRect(0, 0, w, h); for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) inkRect(c, 14 + x * 64, 14 + y * 58, 44, 34, rnd() > 0.6 ? "#ffdf8a" : "#5f93a6", 4); });
  return { fronts, mods, cage, tin, plain, far };
}
