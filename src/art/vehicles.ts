// 車輛：全部程式捏的玩具比例車。每台車都有「臉」——斜眉車燈＋露齒水箱罩，兇就是了。
// 車頭一律朝 +z（迎面衝過來的方向）。y=0 是地面。
import { Sculpt } from "../gfx/sculpt";
import type { SignArt } from "./signs";

export const DARK = 0x2a2633, GLASS = 0x34506b;
const SHINE = 0xbfe4f2, CHROME = 0xd9dde2, RUBBER = 0x24212b;
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

export function wheel(s: Sculpt, x: number, z: number, r = 0.34, w = 0.24): void {
  s.cyl(x, r, z, r, w, RUBBER, { axis: "x", seg: 12 });
  s.cyl(x + Math.sign(x) * 0.03, r, z, r * 0.55, w, CHROME, { axis: "x", seg: 8, ink: 0.7 });
}
// 車臉：z 是前緣、y 是車燈高度、w 車寬
export function face(s: Sculpt, art: SignArt, z: number, y: number, w: number, big = 1): void {
  const ex = w * 0.31, ew = 0.27 * big, eh = 0.15 * big;
  for (const m of [-1, 1]) {
    // 眼睛：內低外高＝兇
    const x0 = m * (ex - ew), x1 = m * (ex + ew);
    const q = (d: number, c: number, e: number, g: number, ink: number): void => {
      const a: [number, number, number] = [x0 + m * e, y - eh + e, z + d], b: [number, number, number] = [x1 - m * e, y - eh * 0.5 + e, z + d];
      const u: [number, number, number] = [x1 - m * e, y + eh * 1.5 - e, z + d], v: [number, number, number] = [x0 + m * e, y + eh * 0.25 - e, z + d];
      if (m > 0) s.face(a, b, u, v, c, { glow: g, ink }); else s.face(b, a, v, u, c, { glow: g, ink });
    };
    q(0.02, 0xfff3b0, 0, 1, 1.4);
    const px = m * (ex - ew * 0.25);
    s.face([px - 0.05, y - eh * 0.55, z + 0.035], [px + 0.05, y - eh * 0.55, z + 0.035], [px + 0.05, y + eh * 0.55, z + 0.035], [px - 0.05, y + eh * 0.55, z + 0.035], DARK);
  }
  // 嘴：水箱罩＋牙
  const mw = w * 0.5, my = y - 0.36 * big, mh = 0.2 * big;
  s.face([-mw / 2, my, z + 0.02], [mw / 2, my, z + 0.02], [mw * 0.42, my + mh, z + 0.02], [-mw * 0.42, my + mh, z + 0.02], DARK, { ink: 1 });
  for (let i = 0; i < 6; i++) { const x = -mw * 0.4 + (i * mw * 0.8) / 5.6; s.face([x, my + mh * 0.42, z + 0.03], [x + mw * 0.1, my + mh * 0.42, z + 0.03], [x + mw * 0.1, my + mh * 0.96, z + 0.03], [x, my + mh * 0.96, z + 0.03], 0xffffff); }
  s.panel(0, my - 0.2 * big, z + 0.05, 0.46, 0.17, pick(art.plates), { ink: 0.6 });
}
export function tail(s: Sculpt, art: SignArt, z: number, y: number, w: number): void {
  for (const m of [-1, 1]) s.box(m * w * 0.36, y - 0.1, z, w * 0.18, 0.22, 0.06, 0xff3b30, { glow: 1 });
  s.at(0, 0, z - 0.04, () => s.panel(0, y - 0.3, 0, 0.46, 0.17, pick(art.plates), { ink: 0.6 }), Math.PI);
}
export function horns(s: Sculpt, y: number, z: number, x: number, r = 1): void {
  for (const m of [-1, 1]) s.at(m * x, y, z, () => { s.cyl(0, 0, 0, 0.13 * r, 0.3 * r, 0xf2e3c0, { r2: 0.08 * r, seg: 7 }); s.at(0, 0.28 * r, 0, () => s.cyl(0, 0, 0, 0.08 * r, 0.32 * r, 0xf2e3c0, { r2: 0.005, seg: 7 }), 0, 0, m * 0.7); }, 0, 0, -m * 0.7);
}
const shine = (s: Sculpt, x: number, y0: number, z0: number, y1: number, z1: number, w: number): void => {
  s.face([x, y0, z0], [x + w, y0, z0], [x + w + 0.14, y1, z1], [x + 0.14, y1, z1], SHINE);
};

export interface CarOpts { color?: number; horns?: boolean; taxi?: boolean; doorless?: boolean }
export const CAR_COLORS = [0xf4f1ea, 0xc9ced6, 0xe4483c, 0x3a6ec2, 0x2fa38f, 0x3b3946, 0xf2a03d];

export function car(s: Sculpt, art: SignArt, o: CarOpts = {}): void {
  const col = o.taxi ? 0xffc81f : (o.color ?? pick(CAR_COLORS)), W = 1.78;
  for (const x of [-0.8, 0.8]) for (const z of [1.18, -1.18]) wheel(s, x, z);
  s.extrude([[1.92, 0.24], [1.95, 0.66], [1.7, 0.86], [0.7, 0.98], [-1.45, 1.0], [-1.86, 0.9], [-1.93, 0.55], [-1.88, 0.24]], 0, W, col, { w2: W * 0.95 });
  s.box(0, 0.2, 1.88, W * 0.98, 0.2, 0.2, 0x4a4754); s.box(0, 0.2, -1.88, W * 0.98, 0.2, 0.2, 0x4a4754);
  s.extrude([[0.92, 0.94], [0.32, 1.5], [-1.0, 1.52], [-1.5, 0.96]], 0, W * 0.9, col, { w2: W * 0.72 });
  // 擋風玻璃／側窗／後窗
  const hw = W * 0.4, tw = W * 0.33;
  s.face([-hw, 1.02, 0.86], [hw, 1.02, 0.86], [tw, 1.44, 0.41], [-tw, 1.44, 0.41], GLASS, { ink: 0.8 }); shine(s, -0.35, 1.05, 0.85, 1.42, 0.45, 0.16);
  s.face([hw, 1.02, -1.46], [-hw, 1.02, -1.46], [-tw, 1.45, -1.09], [tw, 1.45, -1.09], GLASS, { ink: 0.8 });
  for (const m of [-1, 1]) {
    const bx = m * W * 0.452, bt = m * W * 0.375;
    const a: [number, number, number] = [bx, 1.03, -1.2], b: [number, number, number] = [bx, 1.03, 0.62], c: [number, number, number] = [bt, 1.42, 0.24], d: [number, number, number] = [bt, 1.42, -0.92];
    if (m < 0) s.face(a, b, c, d, GLASS, { ink: 0.8 }); else s.face(b, a, d, c, GLASS, { ink: 0.8 });
    s.box(m * (W * 0.5 + 0.08), 0.98, 0.66, 0.2, 0.15, 0.12, col, { ink: 0.8 });
    s.face(...(m > 0 ? [[W / 2 + 0.005, 0.72, 0.1], [W / 2 + 0.005, 0.72, -0.14], [W / 2, 0.77, -0.14], [W / 2, 0.77, 0.1]] : [[-W / 2 - 0.005, 0.72, -0.14], [-W / 2 - 0.005, 0.72, 0.1], [-W / 2, 0.77, 0.1], [-W / 2, 0.77, -0.14]]) as [[number, number, number], [number, number, number], [number, number, number], [number, number, number]], DARK);
  }
  if (o.taxi) { s.box(0, 1.52, -0.3, 0.6, 0.22, 0.24, 0xfff6c9, { faces: { pz: art.misc.taxi, nz: art.misc.taxi }, glow: 1 }); }
  face(s, art, 1.95, 0.66, W); tail(s, art, -1.93, 0.72, W);
  if (o.horns) horns(s, 1.45, 0.1, 0.5);
}

export function van(s: Sculpt, art: SignArt, o: CarOpts = {}): void {
  const col = o.color ?? pick([0xf4f1ea, 0xdfe3e6, 0x8fb3c9]), W = 1.84;
  for (const x of [-0.82, 0.82]) for (const z of [1.3, -1.3]) wheel(s, x, z);
  s.extrude([[2.05, 0.26], [2.08, 0.9], [1.72, 1.12], [1.2, 1.98], [-2.0, 2.02], [-2.1, 1.0], [-2.08, 0.26]], 0, W, col, { w2: W * 0.92 });
  s.box(0, 0.22, 2.0, W, 0.24, 0.22, 0x4a4754);
  const hw = W * 0.44, tw = W * 0.41;
  s.face([-hw, 1.17, 1.71], [hw, 1.17, 1.71], [tw, 1.86, 1.29], [-tw, 1.86, 1.29], GLASS, { ink: 0.8 }); shine(s, -0.4, 1.2, 1.71, 1.82, 1.34, 0.18);
  s.face([hw, 1.2, -2.1], [-hw, 1.2, -2.1], [-tw, 1.84, -2.045], [tw, 1.84, -2.045], GLASS, { ink: 0.8 });
  for (const m of [-1, 1]) { s.box(m * (W * 0.48), 1.2, -0.35, 0.05, 0.56, 2.7, GLASS, { ink: 0.8 }); s.box(m * (W * 0.5 + 0.1), 1.2, 1.5, 0.2, 0.26, 0.14, col, { ink: 0.8 }); }
  s.box(0, 0.62, -0.2, W + 0.03, 0.1, 3.7, 0x2fa38f, { ink: 0 });
  face(s, art, 2.08, 0.74, W, 1.05); tail(s, art, -2.1, 0.8, W);
  if (o.horns) horns(s, 1.95, 0.9, 0.6);
}

// 藍色發財車
export function blueTruck(s: Sculpt, art: SignArt, load: "board" | "gas" | "sofa" = "board", o: CarOpts = {}): void {
  const col = 0x2a6fd1, W = 1.78;
  for (const x of [-0.78, 0.78]) for (const z of [1.45, -1.35]) wheel(s, x, z);
  s.extrude([[2.2, 0.3], [2.24, 0.95], [1.98, 1.88], [0.95, 1.92], [0.9, 0.3]], 0, W, col, { w2: W * 0.92 });
  s.face([-0.76, 1.06, 2.22], [0.76, 1.06, 2.22], [0.7, 1.74, 2.03], [-0.7, 1.74, 2.03], GLASS, { ink: 0.8 }); shine(s, -0.4, 1.08, 2.23, 1.7, 2.06, 0.18);
  for (const m of [-1, 1]) { s.box(m * 0.87, 1.1, 1.5, 0.05, 0.6, 0.72, GLASS, { ink: 0.8 }); s.box(m * 1.0, 1.15, 2.0, 0.16, 0.3, 0.1, DARK, { ink: 0.8 }); }
  s.box(0, 0.24, 2.18, W, 0.24, 0.2, CHROME);
  s.box(0, 0.62, -0.7, W, 0.14, 3.1, 0x4a4754); // 車斗
  for (const m of [-1, 1]) s.box(m * (W / 2 - 0.04), 0.74, -0.7, 0.08, 0.38, 3.1, col, { ink: 0.8 });
  s.box(0, 0.74, -2.22, W, 0.38, 0.08, col, { ink: 0.8 }); s.box(0, 0.74, 0.86, W, 0.9, 0.08, col, { ink: 0.8 });
  if (load === "gas") for (let i = 0; i < 6; i++) { const x = (i % 2) * 0.78 - 0.39, z = 0.35 - Math.floor(i / 2) * 0.85; s.cyl(x, 0.76, z, 0.32, 0.72, pick([0x9aa3a8, 0xe4483c]), { seg: 9 }); s.cyl(x, 1.48, z, 0.14, 0.14, 0x4a4754, { seg: 7, ink: 0.7 }); }
  else if (load === "sofa") { s.box(0, 0.76, -0.4, 1.4, 0.5, 0.9, 0xb5533c); s.box(0, 1.2, -0.8, 1.4, 0.55, 0.24, 0xb5533c); s.box(0.2, 0.76, -1.6, 0.9, 1.3, 0.7, 0xe9e2d2); s.box(-0.5, 0.76, -1.5, 0.4, 0.9, 0.4, 0x2fa38f); }
  else { s.box(0, 0.76, -0.8, 1.5, 1.2, 0.1, 0x8a6a45, { faces: { pz: art.misc.truckBoard, nz: art.misc.truckBoard } }); for (const x of [-0.5, 0, 0.5]) s.box(x, 0.76, -1.5, 0.12, 1.1, 1.0, 0xdfe3e6, { ink: 0.7 }); s.cyl(0, 1.92, 1.4, 0.16, 0.3, 0xdfe3e6, { r2: 0.26, axis: "z", seg: 9 }); }
  face(s, art, 2.24, 0.78, W); tail(s, art, -2.27, 0.8, W);
  if (o.horns) horns(s, 1.86, 1.4, 0.55);
}

export function bus(s: Sculpt, art: SignArt, o: CarOpts = {}): void {
  const col = o.color ?? pick([0x3aa655, 0x3a6ec2, 0xf2a03d]), W = 2.1, L = 7.4, z1 = L / 2;
  for (const x of [-0.95, 0.95]) for (const z of [2.4, -2.2]) wheel(s, x, z, 0.44, 0.28);
  s.extrude([[z1, 0.34], [z1 + 0.04, 1.4], [z1 - 0.1, 2.9], [-z1, 2.95], [-z1, 0.34]], 0, W, 0xf4f1ea);
  s.box(0, 0.5, 0, W + 0.04, 0.72, L - 0.2, col, { ink: 0.8 });
  s.box(0, 2.95, -0.6, 1.4, 0.24, 3.4, 0xc9ced6);
  s.face([-0.92, 1.3, z1 + 0.06], [0.92, 1.3, z1 + 0.06], [0.9, 2.4, z1], [-0.9, 2.4, z1], GLASS, { ink: 1 }); shine(s, -0.6, 1.34, z1 + 0.08, 2.34, z1 + 0.02, 0.26);
  s.panel(0, 2.46, z1 + 0.02, 1.8, 0.36, art.misc.busface, { glow: 1, ink: 0.8 });
  for (const m of [-1, 1]) { s.box(m * (W / 2), 1.42, 0, 0.05, 0.95, L - 1.0, GLASS, { ink: 0.8 }); for (let i = -2; i <= 2; i++) s.box(m * (W / 2 + 0.01), 1.42, i * 1.15, 0.06, 0.95, 0.1, 0xf4f1ea, { ink: 0 }); s.box(m * (W / 2 + 0.14), 1.9, z1 - 0.05, 0.16, 0.5, 0.12, DARK); }
  s.box(0, 0.28, z1, W, 0.24, 0.2, 0x4a4754);
  face(s, art, z1 + 0.05, 1.0, W, 1.25); tail(s, art, -z1, 1.0, W);
  if (o.horns) horns(s, 2.9, z1 - 0.7, 0.8, 1.6);
}

// 機車（停著的，或加 rider 變成騎士）
export function scooter(s: Sculpt, art: SignArt, o: { color?: number; rider?: "none" | "food" | "uncle" | "lady"; horns?: boolean; lite?: boolean; kid?: boolean } = {}): void {
  const col = o.color ?? pick([0xe4483c, 0xf4f1ea, 0x2fa38f, 0x3a6ec2, 0x3b3946, 0xf2a03d, 0x9ed0c0]), k = o.lite ? 0.8 : 1;
  for (const z of [0.62, -0.58]) { s.cyl(0, 0.25, z, 0.25, 0.13, RUBBER, { axis: "x", seg: o.lite ? 7 : 10, ink: k }); if (!o.lite) s.cyl(0, 0.25, z, 0.12, 0.16, CHROME, { axis: "x", seg: 7, ink: 0 }); }
  s.extrude([[-0.86, 0.5], [-0.8, 0.78], [-0.1, 0.8], [0, 0.62], [-0.1, 0.32], [-0.6, 0.3]], 0, 0.34, col, { ink: k });
  s.box(0, 0.24, 0.12, 0.34, 0.09, 0.5, 0x4a4754, { ink: k }); // 腳踏板
  s.extrude([[0.3, 0.26], [0.26, 0.4], [0.42, 1.0], [0.56, 0.98], [0.72, 0.52], [0.6, 0.4]], 0, 0.4, col, { w2: 0.3, ink: k });
  s.box(0, 0.8, -0.42, 0.3, 0.09, 0.78, DARK, { ink: k });
  s.cyl(0, 1.03, 0.42, 0.035, 0.66, DARK, { axis: "x", seg: 6, ink: k });
  s.box(0, 0.96, 0.47, 0.28, 0.17, 0.14, col, { ink: k });
  s.face([-0.1, 0.72, 0.665], [0.1, 0.72, 0.665], [0.13, 0.86, 0.62], [-0.13, 0.86, 0.62], 0xfff3b0, { glow: 1, ink: k });
  if (!o.lite) for (const m of [-1, 1]) { s.cyl(m * 0.3, 1.05, 0.42, 0.015, 0.22, DARK, { seg: 4, ink: 0.6 }); s.ball(m * 0.32, 1.3, 0.42, 0.085, 0.07, 0.03, CHROME, { seg: 7, ink: 0.8 }); }
  s.box(0, 0.62, -0.88, 0.16, 0.1, 0.05, 0xff3b30, { glow: 1, ink: 0.6 });
  if (o.rider && o.rider !== "none") {
    const food = o.rider === "food", shirt = food ? 0xff4f8b : o.rider === "uncle" ? 0x7fa8c9 : 0xf7d84a, pants = o.rider === "lady" ? 0xb06ad1 : 0x3b3f55;
    for (const m of [-1, 1]) { s.at(m * 0.13, 0.86, -0.12, () => { s.box(0, -0.08, 0.2, 0.15, 0.17, 0.46, pants); s.box(0, -0.52, 0.38, 0.13, 0.5, 0.15, pants); s.box(0, -0.6, 0.44, 0.14, 0.1, 0.26, 0xf4f1ea); }, m * 0.12); }
    s.box(0, 0.86, -0.2, 0.46, 0.56, 0.3, shirt, { taper: [0.86, 0.9] });
    for (const m of [-1, 1]) s.at(m * 0.26, 1.34, -0.14, () => s.box(0, -0.08, 0.28, 0.13, 0.13, 0.62, shirt), -m * 0.08, 0.42);
    s.ball(0, 1.68, -0.14, 0.24, 0.24, 0.24, 0xffcfa3); // 頭
    s.ball(0, 1.71, -0.16, 0.285, 0.27, 0.29, food ? 0xff4f8b : o.rider === "uncle" ? 0x2a2633 : 0xffffff, { yMin: -0.12 }); // 西瓜皮
    s.box(0, 1.66, 0.06, 0.34, 0.09, 0.04, DARK, { ink: 0.7 }); // 墨鏡（兇）
    s.box(0, 1.5, 0.07, 0.2, 0.1, 0.05, 0xffffff, { ink: 0.6 }); // 口罩
    if (food) s.box(0, 0.94, -0.72, 0.66, 0.62, 0.56, 0xff4f8b, { faces: { pz: art.misc.delivery, nz: art.misc.delivery, px: art.misc.delivery, nx: art.misc.delivery } });
    else if (o.rider === "uncle") s.box(0, 0.92, -0.72, 0.4, 0.3, 0.36, 0x4a4754);
    else if (o.kid) { s.box(0, 0.34, 0.2, 0.26, 0.5, 0.2, 0x24468f); s.box(0, 0.8, 0.2, 0.32, 0.4, 0.24, 0xffffff); s.ball(0, 1.32, 0.2, 0.2, 0.2, 0.2, 0xffcfa3, { seg: 9 }); s.ball(0, 1.38, 0.2, 0.23, 0.2, 0.23, 0xffd21f, { yMin: 0, seg: 9 }); s.box(0, 0.9, -0.56, 0.42, 0.44, 0.2, 0xe4322b, { faces: { nz: art.misc.school } }); } // 小孩站前面，書包背後面
    else s.box(0, 0.36, 0.14, 0.3, 0.4, 0.3, 0xffffff, { faces: { px: art.misc.kaso, nx: art.misc.kaso } });
    if (o.horns) horns(s, 1.9, -0.16, 0.16, 0.6);
  }
}

// 腳踏車阿伯
export function bicycle(s: Sculpt, art: SignArt): void {
  for (const z of [0.55, -0.55]) { s.cyl(0, 0.33, z, 0.33, 0.06, RUBBER, { axis: "x", seg: 12 }); s.cyl(0, 0.33, z, 0.25, 0.08, 0xc9ced6, { axis: "x", seg: 10, ink: 0 }); }
  s.box(0, 0.6, 0, 0.07, 0.08, 1.0, 0x17904d); s.box(0, 0.9, -0.3, 0.2, 0.08, 0.3, DARK); s.box(0, 0.95, 0.5, 0.5, 0.05, 0.06, DARK); s.box(0, 0.7, 0.72, 0.36, 0.28, 0.26, 0xffffff, { faces: { pz: art.misc.kaso } });
  s.box(0, 0.95, -0.2, 0.42, 0.52, 0.28, 0xf4f1ea); s.ball(0, 1.7, -0.1, 0.23, 0.23, 0.23, 0xffcfa3); s.cyl(0, 1.78, -0.1, 0.42, 0.18, 0xe8c67a, { r2: 0.04, seg: 10 });
  for (const m of [-1, 1]) { s.at(m * 0.24, 1.38, -0.1, () => s.box(0, -0.06, 0.3, 0.11, 0.11, 0.6, 0xffcfa3), 0, 0.45); s.box(m * 0.12, 0.45, 0.05, 0.13, 0.5, 0.16, 0x3b3f55); }
}

// 魔王：閻王砂石車。車尾朝 +z（它一路倒車對著你）
export function gravelTruck(s: Sculpt, art: SignArt): void {
  const W = 4.2, red = 0x9c1219, gold = 0xffc53a;
  for (const x of [-1.8, 1.8]) for (const z of [2.0, 0.7, -3.4]) wheel(s, x, z, 0.68, 0.5);
  s.box(0, 0.8, -0.8, W * 0.86, 0.4, 7.6, 0x3a2f3a);
  s.box(0, 1.2, 0.5, W, 2.3, 5.4, red, { taper: [1.08, 1.04] }); // 車斗
  for (const x of [-1.4, -0.47, 0.47, 1.4]) s.box(x, 1.2, 3.28, 0.2, 2.2, 0.2, 0x6d0b10);
  for (const m of [-1, 1]) for (let i = 0; i < 5; i++) s.box(m * 2.2, 1.2, -1.7 + i * 1.1, 0.16, 2.2, 0.2, 0x6d0b10);
  s.ball(0, 3.3, 0.5, 2.0, 0.9, 2.5, 0x8d8577, { seg: 12, yMin: 0 });
  for (let i = 0; i < 14; i++) s.box((Math.random() - 0.5) * 3, 3.55 + Math.random() * 0.4, 0.5 + (Math.random() - 0.5) * 3.6, 0.5, 0.36, 0.44, pick([0x6f675b, 0xb0a797, 0x8d8577]), { taper: [0.7, 0.7] });
  s.box(0, 1.2, -3.2, W * 0.94, 2.9, 1.9, red); // 車頭在遠端
  // 車尾門就是臉：怒眼＋獠牙
  const z = 3.42;
  for (const m of [-1, 1]) {
    const a: [number, number, number] = [m * 0.35, 2.15, z], b: [number, number, number] = [m * 1.7, 2.45, z], c: [number, number, number] = [m * 1.75, 3.15, z], d: [number, number, number] = [m * 0.35, 2.6, z];
    if (m > 0) s.face(a, b, c, d, 0xffe9a0, { glow: 1, ink: 2 }); else s.face(b, a, d, c, 0xffe9a0, { glow: 1, ink: 2 });
    s.ball(m * 0.85, 2.52, z, 0.2, 0.22, 0.06, 0xd3161c, { glow: 1 });
    s.box(m * 1.05, 3.02, z + 0.02, 1.5, 0.24, 0.14, gold);
    s.box(m * 1.75, 0.86, z - 0.1, 0.44, 0.34, 0.2, 0xff3b30, { glow: 1 });
    s.at(m * 0.85, 1.32, z + 0.06, () => s.cyl(0, 0, 0, 0.16, 0.6, 0xfff6e0, { r2: 0.02, seg: 7 }));
  }
  s.box(0, 1.5, z - 0.02, 2.5, 0.44, 0.1, 0x1d0a10); for (let i = 0; i < 8; i++) s.box(-1.05 + i * 0.3, 1.74, z + 0.05, 0.2, 0.2, 0.06, 0xfff6e0, { ink: 0.8 });
  s.panel(0, 0.62, z + 0.04, 2.9, 0.62, art.misc.bossTail, { ink: 1, glow: 0.7 });
  s.box(0, 4.0, -3.0, 3.4, 0.95, 0.24, red, { faces: { pz: art.misc.bossFace, nz: art.misc.bossFace }, glow: 1 });
  horns(s, 3.6, 2.6, 1.9, 3.4);
  for (const m of [-1, 1]) { s.cyl(m * 2.1, 3.6, -2.4, 0.17, 1.5, CHROME, { seg: 8 }); s.cyl(m * 2.1, 5.1, -2.4, 0.15, 0.6, 0xff8a1f, { r2: 0.01, seg: 6, glow: 1 }); }
}
