// 街屋產生器：一段 28 m 的連棟街屋合成一個幾何。騎樓、招牌森林、鐵窗、冷氣、鐵皮加蓋、水塔都在這。
import * as THREE from "three";
import { Sculpt } from "../gfx/sculpt";
import type { SignArt, SignSet } from "./signs";
import { WALL_COLORS, type WallArt } from "./fronts";
import { scooter } from "./vehicles";
import { ROAD } from "../tuning";

export const CHUNK = 28;
export const CROSS = 14;
export const RAIL = 20; // 平交道那一段多長
const R = (a: number, b: number): number => a + Math.random() * (b - a);
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
const G = 3.3, FH = 2.9; // 一樓高、樓上每層高

// 一棟：正面朝 +z、寬沿 x、騎樓往後退
function house(s: Sculpt, art: SignArt, walls: WallArt, w: number, set: SignSet, extra: SignSet, hell: boolean): void {
  const floors = Math.floor(R(2, 5)), k = Math.floor(Math.random() * walls.mods.length), H = G + floors * FH;
  const tint = hell ? pick([0xd9a0a0, 0xb98aa8, 0xc98f7c]) : 0xffffff;
  const col = new THREE.Color(WALL_COLORS[k]).multiply(new THREE.Color(tint)).getHex();
  // 主體
  s.box(0, G, -4, w, H - G, 8, col);
  const n = Math.max(1, Math.round(w / 2.5)), mw = w / n;
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
    const win = pick([0, 0, 1, 2, 2, 3]), x = -w / 2 + mw * (i + 0.5), y = G + f * FH;
    s.panel(x, y, 0.015, mw, FH, walls.mods[k][win], { tint, glow: win === 1 ? 0.95 : 0.1 });
    const roll = Math.random();
    if (roll < 0.3) { // 外凸鐵窗籠
      s.box(x, y + 0.55, 0.32, mw * 0.8, 1.6, 0.62, 0xdfe6e6, { faces: { pz: walls.cage, px: walls.cage, nx: walls.cage }, tint });
      s.box(x, y + 2.15, 0.42, mw * 0.88, 0.09, 0.9, pick([0x3f9c74, 0x3d6fb0, 0xb5533c, 0xdfe6e6]));
    } else if (roll < 0.62) { // 冷氣＋滴水管
      const ax = x + mw * R(-0.25, 0.25); s.box(ax, y + 0.12, 0.25, 0.78, 0.52, 0.46, 0xe9ebe6); s.cyl(ax + 0.1, y + 0.38, 0.49, 0.19, 0.04, 0x6b7078, { axis: "z", seg: 9, ink: 0.7 });
    } else if (roll < 0.78) s.at(x, y + 2.3, 0.35, () => s.box(0, 0, 0, mw * 0.9, 0.06, 0.9, pick([0x3f9c74, 0xe4783c, 0x3d6fb0]), { ink: 0.8 }), 0, 0.42); // 雨遮
  }
  s.cyl(w / 2 - 0.12, G, 0.1, 0.055, H - G, 0xc9c3b8, { seg: 5, ink: 0.7 });
  // 一樓：騎樓退進去，店面整片亮著
  s.box(0, 0, -5, w, G, 6, 0x6b5f6b, { skip: ["py"] });
  s.panel(0, 0.02, -1.98, w - 0.3, 2.85, walls.fronts[set.shop.front], { glow: 0.95, tint: hell ? 0xffd0d0 : 0xffffff });
  s.face([-w / 2, 0.012, 0.0], [w / 2, 0.012, 0.0], [w / 2, 0.012, -2], [-w / 2, 0.012, -2], pick([0xc9b9a0, 0xb0a797, 0xc98f7c, 0xa9b8b0])); // 騎樓地坪（每家不一樣高）
  s.face([-w / 2, G - 0.02, -2], [w / 2, G - 0.02, -2], [w / 2, G - 0.02, 0], [-w / 2, G - 0.02, 0], 0x5c5266);
  for (const m of [-1, 1]) { s.box(m * (w / 2 - 0.24), 0, -0.24, 0.46, G, 0.46, col); if (Math.random() < 0.6) s.panel(m * (w / 2 - 0.24), R(0.9, 1.3), 0.0, 0.36, 0.5, pick(art.election), { ink: 0.5 }); }
  if (hell || Math.random() < 0.25) for (const x of [-w * 0.25, w * 0.25]) { s.ball(x, 2.62, -0.4, 0.26, 0.3, 0.26, 0xe4322b, { glow: 1, seg: 8 }); s.box(x, 2.1, -0.4, 0.06, 0.24, 0.06, 0xffc53a, { ink: 0.5 }); }
  // 騎樓裡：機車、盆栽（這就是為什麼你得走外面）
  for (let x = -w / 2 + 0.9; x < w / 2 - 0.7; x += R(0.8, 1.7)) if (Math.random() < 0.55) s.at(x, 0, -0.85, () => scooter(s, art, { lite: true }), R(-0.3, 0.3));
  // 橫招
  const sw = Math.min(w - 0.16, 5.4), sh = sw * R(0.19, 0.225);
  s.box(0, G - 0.12, 0.2, sw, sh, 0.34, 0x3b3946, { faces: { pz: set.h }, glow: 1, ink: 1.2 });
  if (Math.random() < 0.45 && floors > 2) { const w2 = sw * R(0.6, 0.9); s.box(R(-0.3, 0.3), G + FH + 0.1, 0.16, w2, w2 * 0.21, 0.24, 0x3b3946, { faces: { pz: extra.h }, glow: 1, ink: 1.2 }); }
  // 直招：伸到馬路上空，高低錯落
  const vs: [number, number, number, SignSet][] = [[-(w / 2 - 0.35), G + R(0.9, 1.6), R(0.95, 1.25), set]];
  if (Math.random() < 0.75) vs.push([w / 2 - 0.5, G + R(1.4, 3.4), R(0.8, 1.15), extra]);
  if (floors > 2 && Math.random() < 0.5) vs.push([R(-0.3, 0.3), G + FH + R(1.6, 3), R(0.8, 1.05), pick([set, extra])]);
  for (const [x, y, d, v] of vs) { const h = d * 3.4; s.box(x, y, 0.3 + d / 2, 0.24, h, d, 0x3b3946, { faces: { px: v.v, nx: v.v }, glow: 1, ink: 1.2 }); for (const q of [0.15, 0.8]) s.box(x, y + h * q, 0.15, 0.08, 0.08, 0.4, 0x3b3946, { ink: 0 }); }
  // 屋頂：女兒牆、鐵皮加蓋、不鏽鋼水塔、天線
  s.box(0, H, -0.1, w, 0.55, 0.22, col); s.box(-w / 2 + 0.1, H, -3, 0.2, 0.5, 6, col, { ink: 0.8 });
  const r = Math.random();
  if (r < 0.6) { const t = pick(walls.tin); s.box(0, H, -3.2, w * 0.86, 2.3, 4.6, 0x8d8577, { faces: { pz: t, px: t, nx: t }, tint }); s.at(0, H + 2.36, -3, () => s.box(0, 0, 0, w * 0.96, 0.12, 5.4, pick([0x3f8f86, 0x3d6fb0, 0xb5533c])), 0, 0.09); }
  const ty = r < 0.6 ? H + 2.6 : H;
  s.cyl(w * R(-0.3, 0.3), ty + 0.5, -2.2, 0.62, 1.25, 0xdfe6ea, { seg: 10 }); s.cyl(w * 0.0, ty, -2.2, 0.05, 0.5, 0x4a4754, { seg: 4, ink: 0 });
  if (Math.random() < 0.5) { s.cyl(w * 0.32, H, -0.8, 0.025, 2.6, 0x3b3946, { seg: 4, ink: 0 }); for (const q of [1.8, 2.1, 2.4]) s.box(w * 0.32, H + q, -0.8, 0.9, 0.04, 0.04, 0x3b3946, { ink: 0 }); }
  if (Math.random() < 0.5) for (let i = 0; i < 3; i++) s.ball(-w * 0.3 + i * 0.5, H + 0.7, -0.4, 0.34, 0.3, 0.3, pick([0x3f9c4e, 0x2f8a5a]), { seg: 6 });
}

function widths(total: number): number[] { // 面寬加起來剛好等於 total
  const out: number[] = []; let left = total;
  while (left > 0.01) { let w = R(3.9, 5.6); if (left - w < 3.9) w = left > 7.8 ? left / 2 : left; out.push(w); left -= w; }
  return out;
}
export function streetSide(art: SignArt, walls: WallArt, side: "left" | "right", hell: boolean, order: number): THREE.BufferGeometry {
  const s = new Sculpt(), sets = hell ? art.hell : art.shops;
  let i = order * 5; // 錯開起點，相鄰段落不會重複同一家店
  let z = 0;
  for (const w of widths(CHUNK)) {
    const set = sets[i % sets.length], extra = sets[(i * 7 + 3) % sets.length]; i++;
    const c = z + w / 2; z += w;
    if (side === "left") s.at(ROAD.left, 0, -c, () => house(s, art, walls, w, set, extra, hell), Math.PI / 2);
    else s.at(ROAD.right, 0, -c, () => house(s, art, walls, w, set, extra, hell), -Math.PI / 2);
  }
  if (side === "right") { // 右側路肩整排機車（也不是人行道）
    for (let k = 1; k < CHUNK - 1; k += R(0.75, 1.0)) if (Math.random() < 0.82) s.at(8.75, 0, -k, () => scooter(s, art, { lite: true }), -Math.PI / 2 + R(-0.12, 0.12));
  }
  // 電線桿＋糾纏的電線
  const px = side === "left" ? ROAD.left - 0.0 : ROAD.right - 0.35;
  s.cyl(px, 0, -CHUNK * 0.5, 0.17, 9.2, 0xb9b2a6, { r2: 0.12, seg: 8 }); s.box(px, 8.4, -CHUNK * 0.5, 1.9, 0.12, 0.12, 0x8d8577); s.box(px, 7.7, -CHUNK * 0.5, 1.4, 0.12, 0.12, 0x8d8577);
  s.cyl(px + (side === "left" ? 0.5 : -0.5), 6.6, -CHUNK * 0.5, 0.3, 0.95, 0x9aa3a8, { seg: 9 });
  for (const [dx, y, sag] of [[-0.8, 8.5, 0.9], [0.8, 8.5, 0.7], [-0.5, 7.8, 1.2], [0.6, 7.8, 0.8], [0, 6.4, 0.6]] as const) wire(s, [px + dx, y, CHUNK * 0.5], [px + dx, y, -CHUNK * 0.5], sag);
  if (side === "left") { wire(s, [px, 7.8, -CHUNK * 0.5], [ROAD.right, 8.3, -CHUNK * 0.5 - 3], 0.8); wire(s, [px, 7.2, -CHUNK * 0.5], [ROAD.right, 7.6, -CHUNK * 0.5 + 4], 1.1); }
  return s.build();
}
function wire(s: Sculpt, a: [number, number, number], b: [number, number, number], sag: number): void {
  const n = 7, t = 0.028; let p = a;
  for (let i = 1; i <= n; i++) {
    const u = i / n, q: [number, number, number] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u];
    s.face([p[0], p[1] - t, p[2]], [q[0], q[1] - t, q[2]], [q[0], q[1] + t, q[2]], [p[0], p[1] + t, p[2]], 0x2a2433); s.face([q[0], q[1] - t, q[2]], [p[0], p[1] - t, p[2]], [p[0], p[1] + t, p[2]], [q[0], q[1] + t, q[2]], 0x2a2433);
    s.face([p[0] - t, p[1], p[2]], [p[0] + t, p[1], p[2]], [q[0] + t, q[1], q[2]], [q[0] - t, q[1], q[2]], 0x2a2433); s.face([p[0] + t, p[1], p[2]], [p[0] - t, p[1], p[2]], [q[0] - t, q[1], q[2]], [q[0] + t, q[1], q[2]], 0x2a2433);
    p = q;
  }
}
// 路口：兩側橫巷的街景（往左右延伸的矮房）＋紅綠燈
export function crossing(art: SignArt, walls: WallArt, hell: boolean, signal: (s: Sculpt, a: SignArt, flip: number) => void): THREE.BufferGeometry {
  const s = new Sculpt(), sets = hell ? art.hell : art.shops;
  for (const m of [-1, 1]) { // 橫巷兩側的側牆招牌＋盡頭
    const ex = m < 0 ? ROAD.left : ROAD.right;
    s.face(...((m < 0 ? [[ex - 30, 0.005, 0], [ex, 0.005, 0], [ex, 0.005, -CROSS], [ex - 30, 0.005, -CROSS]] : [[ex, 0.005, 0], [ex + 30, 0.005, 0], [ex + 30, 0.005, -CROSS], [ex, 0.005, -CROSS]]) as [[number, number, number], [number, number, number], [number, number, number], [number, number, number]]), hell ? 0x4a3440 : 0x7b7a86);
    for (let i = 0; i < 4; i++) { const h = R(8, 15), x = ex + m * (9 + i * 6.5); s.box(x, 0, -CROSS - 4, 6.4, h, 8, 0xc9c3b8, { faces: { pz: walls.far } }); s.box(x, 3.2, -CROSS + 0.2, 5, 1, 0.3, 0x3b3946, { faces: { pz: pick(sets).h }, glow: 1 }); s.box(x + 2.4, 4.6, -CROSS + 0.8, 0.24, 3.4, 1, 0x3b3946, { faces: { px: pick(sets).v, nx: pick(sets).v }, glow: 1 }); }
  }
  for (const m of [-1, 1]) { // 轉角大樓的側牆：選舉看板＋巨幅招牌（台灣路口的標準配備）
    const x = (m < 0 ? ROAD.left : ROAD.right) + m * 3.4, z = -CROSS + 0.12, e = pick(art.election);
    s.box(x, 4.1, z, 3.6, 4.7, 0.16, 0x3b3946, { faces: { pz: e }, glow: 1, ink: 1.3 }); s.box(x, 2.7, z, 6.2, 1.3, 0.16, 0x3b3946, { faces: { pz: pick(sets).h }, glow: 1, ink: 1.3 });
  }
  s.at(ROAD.left + 0.35, 0, -CROSS + 0.4, () => signal(s, art, 1)); s.at(ROAD.right - 0.4, 0, -CROSS + 0.4, () => signal(s, art, -1));
  return s.build();
}
// 平交道：鐵軌往左右延伸，兩側是圍籬、電線桿、遮斷機
export function railway(art: SignArt, walls: WallArt): THREE.BufferGeometry {
  const s = new Sculpt(), tz = -ROAD.railTrack, x0 = ROAD.left - 34, x1 = ROAD.right + 34, cx = (x0 + x1) / 2, w = x1 - x0;
  for (const m of [-1, 1]) { const ex = m < 0 ? ROAD.left : ROAD.right, a = Math.min(ex, ex + m * 34), b = Math.max(ex, ex + m * 34); s.face([a, 0.005, 0], [b, 0.005, 0], [b, 0.005, -RAIL], [a, 0.005, -RAIL], 0x9a8f7c); }
  s.face([x0, 0.02, tz + 1.9], [x1, 0.02, tz + 1.9], [x1, 0.02, tz - 1.9], [x0, 0.02, tz - 1.9], 0x6f675f);
  for (let x = x0; x < x1; x += 1.25) if (x < ROAD.left - 0.4 || x > ROAD.right + 0.2) s.box(x, 0.02, tz, 0.42, 0.1, 3.0, 0x8a6a4a, { ink: 0.8 });
  s.face([ROAD.left, 0.03, tz + 1.75], [ROAD.right, 0.03, tz + 1.75], [ROAD.right, 0.03, tz - 1.75], [ROAD.left, 0.03, tz - 1.75], 0xb0703c); for (let i = 0; i < 7; i++) s.box((ROAD.left + ROAD.right) / 2, 0.02, tz + 1.5 - i * 0.5, ROAD.right - ROAD.left, 0.02, 0.05, 0x7a4a26, { ink: 0 }); // 橡膠墊
  for (const m of [-1, 1]) s.box(cx, 0.05, tz + m * 0.75, w, 0.1, 0.12, 0xd9dde2, { ink: 1 });
  for (const m of [-1, 1]) { const ex = m < 0 ? ROAD.left - 0.5 : ROAD.right + 0.3; // 警示燈＋交叉標誌
    s.cyl(ex, 0, tz + 3.1, 0.09, 4.4, 0x2a2633, { seg: 7 }); for (const q of [-1, 1]) { s.cyl(ex + q * 0.34, 3.0, tz + 3.24, 0.24, 0.1, 0xff3b30, { axis: "z", seg: 11, glow: 1 }); s.at(ex, 4.1, tz + 3.2, () => s.box(0, -0.12, 0, 1.7, 0.24, 0.06, 0xffd21f), 0, 0, q * 0.62); } s.panel(ex, 2.1, tz + 3.22, 1.3, 0.5, art.misc.stopLook, { ink: 1, glow: 0.7 });
    for (let i = 0; i < 9; i++) { s.box(ex + m * (1.4 + i * 1.9), 0, -1.2, 0.12, 1.4, 0.12, 0xffc31f, { ink: 0.8 }); s.box(ex + m * (1.4 + i * 1.9), 0, -RAIL + 0.8, 0.12, 1.4, 0.12, 0xffc31f, { ink: 0.8 }); } for (const z of [-1.2, -RAIL + 0.8]) for (const y of [0.55, 1.15]) s.box(ex + m * 9, y, z, 16.4, 0.12, 0.06, 0xffffff, { ink: 0.8 });
    for (const d of [7, 24]) { s.cyl(ex + m * d, 0, tz - 2.6, 0.13, 7.4, 0x8d8577, { seg: 7 }); s.box(ex + m * d, 6.6, tz - 1.4, 0.1, 0.1, 2.6, 0x8d8577, { ink: 0.7 }); }
    for (let i = 0; i < 4; i++) { const h = 6 + ((i * 7) % 5) * 1.4; s.box(ex + m * (6 + i * 7), 0, -RAIL - 4, 6.8, h, 7.6, 0xc9c3b8, { faces: { pz: walls.far } }); }
  }
  s.box(cx, 5.9, tz, w, 0.05, 0.05, 0x2a2433, { ink: 0 });
  return s.build();
}
