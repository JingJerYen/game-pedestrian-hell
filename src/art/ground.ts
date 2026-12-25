// 地面貼圖：紅磚人行道、標線型人行道、機車道、車道、對向道，外加滿地補丁與人孔蓋。
import * as THREE from "three";
import { fitText, INK } from "../gfx/atlas";
import { FONT } from "../gfx/fonts";
import { walkman } from "./signs";
import { ROAD } from "../tuning";

const W = 2048;
let seed = 5;
const rnd = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export interface GroundTheme { asphalt: string; patch: string; brick: string; brickLine: string; walk: string; line: string; yellow: string; red: string; lava: boolean }
export const DAY_GROUND: GroundTheme = { asphalt: "#7b7a86", patch: "#6a6975", brick: "#c98a6e", brickLine: "#a4674f", walk: "#3f9f74", line: "#f7f4ea", yellow: "#ffc72e", red: "#d63a33", lava: false };
export const HELL_GROUND: GroundTheme = { asphalt: "#4a3440", patch: "#3a2530", brick: "#7a3a35", brickLine: "#4f1f1f", walk: "#5a2c48", line: "#ffd9a8", yellow: "#ffb000", red: "#ff3b1f", lava: true };

export function groundTexture(t: GroundTheme, len: number, crossing: boolean, variant = 0): THREE.CanvasTexture {
  seed = 5 + variant * 97 + (t.lava ? 31 : 0);
  const cv = document.createElement("canvas"); cv.width = W; cv.height = crossing ? 1024 : 2048;
  const c = cv.getContext("2d")!, H = cv.height;
  const X = (x: number): number => ((x - ROAD.left) / (ROAD.right - ROAD.left)) * W; // 公尺 → 像素
  const Y = (z: number): number => (z / len) * H;
  const px = W / (ROAD.right - ROAD.left), py = H / len;
  const rect = (x0: number, z0: number, x1: number, z1: number, f: string): void => { c.fillStyle = f; c.fillRect(X(x0), Y(z0), X(x1) - X(x0), Y(z1) - Y(z0)); };
  rect(ROAD.left, 0, ROAD.right, len, t.asphalt);
  // 柏油顆粒與補丁
  for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? "rgba(255,255,255,.07)" : "rgba(20,10,30,.09)"; c.fillRect(rnd() * W, rnd() * H, 5, 3); }
  const patch = (x: number, z: number, w: number, l: number): void => { c.fillStyle = t.patch; c.beginPath(); c.roundRect(X(x), Y(z), w * px, l * py, 14); c.fill(); c.strokeStyle = "rgba(28,20,32,.5)"; c.lineWidth = 5; c.stroke(); };
  for (let i = 0; i < (crossing ? 3 : 7); i++) patch(ROAD.lane1Right + rnd() * 8, rnd() * len * 0.9, 0.7 + rnd() * 1.6, 0.8 + rnd() * 3.4);
  if (t.lava) for (let i = 0; i < 9; i++) { // 地裂岩漿
    let x = X(ROAD.left + rnd() * 14), y = rnd() * H; const pts: [number, number][] = [[x, y]];
    for (let k = 0; k < 7; k++) { x += (rnd() - 0.5) * 150; y += 26 + rnd() * 40; pts.push([x, y]); }
    for (const [w, s] of [[22, "#1d0a10"], [12, "#ff5a1f"], [5, "#ffe14d"]] as const) { c.strokeStyle = s; c.lineWidth = w; c.lineJoin = "round"; c.beginPath(); pts.forEach(([a, b], k) => (k ? c.lineTo(a, b) : c.moveTo(a, b))); c.stroke(); }
  }
  const manhole = (x: number, z: number): void => {
    c.save(); c.translate(X(x), Y(z)); c.scale(1, py / px); c.beginPath(); c.arc(0, 0, 0.42 * px, 0, 7); c.fillStyle = "#8f8d99"; c.fill(); c.strokeStyle = INK; c.lineWidth = 8; c.stroke();
    c.lineWidth = 5; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-0.3 * px, i * 0.13 * px); c.lineTo(0.3 * px, i * 0.13 * px); c.stroke(); } c.restore();
  };

  if (!crossing) {
    // lane 0：紅磚人行道，磚有翹起、缺角
    rect(ROAD.left, 0, ROAD.lane0Right, len, t.brick);
    c.strokeStyle = t.brickLine; c.lineWidth = 4; const bw = 0.44 * px, bh = 0.44 * py;
    for (let r = 0; r * bh < H + bh; r++) for (let k = 0; k * bw < X(ROAD.lane0Right); k++) {
      const x = k * bw, y = r * bh; if (rnd() < 0.16) { c.fillStyle = rnd() > 0.5 ? "rgba(255,230,200,.3)" : "rgba(60,20,30,.22)"; c.fillRect(x, y, bw, bh); }
      c.strokeRect(x, y, bw, bh); if ((r + k) % 2 === 0) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + bw, y + bh); c.stroke(); }
    }
    rect(ROAD.lane0Right - 0.62, 0, ROAD.lane0Right - 0.3, len, t.lava ? "#a86a1f" : "#e8bf3a"); // 導盲磚（常常通往電線桿）
    c.fillStyle = "rgba(120,80,10,.45)"; for (let y = 6; y < H; y += 20) for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(X(ROAD.lane0Right - 0.56 + k * 0.1), y, 5, 4, 0, 0, 7); c.fill(); }
    rect(ROAD.lane0Right - 0.14, 0, ROAD.lane0Right, len, "#d9d3c7"); c.fillStyle = INK; c.fillRect(X(ROAD.lane0Right) - 3, 0, 6, H); // 緣石
    // lane 1：標線型人行道
    rect(ROAD.lane0Right, 0, ROAD.lane1Right, len, t.walk);
    for (let i = 0; i < 90; i++) { c.fillStyle = t.asphalt; c.globalAlpha = 0.5; c.fillRect(X(ROAD.lane0Right) + rnd() * 2.1 * px, rnd() * H, 6 + rnd() * 26, 3 + rnd() * 8); } c.globalAlpha = 1; // 掉漆
    rect(ROAD.lane1Right - 0.16, 0, ROAD.lane1Right, len, t.line);
    rect(ROAD.lane1Right + 0.06, 0, ROAD.lane1Right + 0.18, len, t.red); // 紅線（沒用）
    const cx = X((ROAD.lane0Right + ROAD.lane1Right) / 2), cy = Y(len * (0.28 + variant * 0.3));
    c.save(); c.translate(cx, cy); c.scale(1, (py / px) * 1.9); walkman(c, 0, 0, 0.72 * px, t.line); c.restore();
    c.save(); c.translate(cx, cy + 1.6 * py * 1.4); c.scale(1, (py / px) * 1.7); ["人", "行", "道"].forEach((ch, i) => fitText(c, t.lava ? ["奈", "何", "道"][i] : ch, -0.75 * px, 0.2 * px + i * 1.35 * px, 1.5 * px, 1.25 * px, FONT.black, t.line)); c.restore();
    // lane 2/3：機車道與車道
    for (let z = 0; z < len; z += 4) rect(ROAD.lane2Right - 0.06, z, ROAD.lane2Right + 0.06, z + 2, t.line);
    c.save(); c.translate(X(ROAD.lane2Right + 1.1), Y(len * 0.62)); c.rotate(Math.PI); c.scale(1, (py / px) * 2.2); fitText(c, variant ? "50" : "慢", -0.8 * px, -0.8 * px, 1.6 * px, 1.6 * px, FONT.black, t.line, { squeeze: true }); c.restore();
    // 右側路肩
    rect(ROAD.oppRight, 0, ROAD.right, len, t.walk); rect(ROAD.oppRight, 0, ROAD.oppRight + 0.14, len, t.line);
    for (let z = 0.4; z < len; z += 1.1) rect(ROAD.oppRight + 0.3, z, ROAD.right - 0.5, z + 0.07, t.line); // 機車格
    manhole(1.0, len * 0.3); manhole(3.6, len * 0.12); manhole(6.2, len * 0.78);
    for (const x of [ROAD.center - 0.09, ROAD.center + 0.13]) rect(x, 0, x + 0.12, len, t.yellow);
  } else {
    // 路口：近、遠兩條斑馬線＋待轉區＋停止線
    for (const z0 of [ROAD.zebraNear, ROAD.zebraFar]) for (let x = ROAD.left + 0.2; x < ROAD.right; x += 0.92) {
      rect(x, len - z0 - 1.5, x + 0.52, len - z0 + 1.5, t.line);
      for (let k = 0; k < 5; k++) { c.fillStyle = t.asphalt; c.globalAlpha = 0.55; c.fillRect(X(x) + rnd() * 0.5 * px, Y(len - z0 - 1.5) + rnd() * 3 * py, 6 + rnd() * 18, 4); c.globalAlpha = 1; }
    }
    rect(0.2, 0.5, 4.3, 0.85, t.line);
    c.strokeStyle = t.line; c.lineWidth = 0.1 * px; c.strokeRect(X(5.2), Y(5.6), 1.9 * px, 2.2 * py); // 機車待轉格
    manhole(2.4, len / 2);
    c.save(); c.translate(X(1.2), Y(len / 2)); c.strokeStyle = t.yellow; c.lineWidth = 7; c.strokeRect(-1.4 * px, -1.3 * py, 3.4 * px, 2.6 * py); for (let i = -1; i < 4; i++) { c.beginPath(); c.moveTo((-1.4 + i * 0.85) * px, 1.3 * py); c.lineTo((-0.55 + i * 0.85) * px, -1.3 * py); c.stroke(); } c.restore();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 8;
  return tex;
}
