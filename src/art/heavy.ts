// 第二趟的大傢伙：火車、神轎、三太子、娃娃車、橡皮艇、魔王垃圾車。車頭一律朝 +z，y=0 是地面。
import type { Sculpt } from "../gfx/sculpt";
import type { SignArt } from "./signs";
import { TUNING } from "../tuning";
import { DARK, face, GLASS, horns, tail, wheel } from "./vehicles";

const SKIN = 0xffcfa3, GOLD = 0xffc53a, RED = 0xc4141b;
type V3 = [number, number, number];

// 區間車：兩節，第一節有臉
export function train(s: Sculpt, art: SignArt): void {
  const L = TUNING.train.length, n = 2, cl = L / n, W = 2.7, top = 3.55;
  for (let i = 0; i < n; i++) {
    const z = L / 2 - cl * (i + 0.5), len = cl - 0.5;
    s.box(0, 0.62, z, W, top - 0.62, len, 0xe9edf0, { taper: [0.92, 1] }); s.box(0, 0.62, z, W + 0.06, 0.5, len, 0x1f57b5, { ink: 0.8 });
    for (const m of [-1, 1]) for (let k = 0; k < 2; k++) s.at(m * (W / 2 + 0.005), 0, z + (k - 0.5) * len * 0.5, () => s.face([-len * 0.24, 1.15, 0], [len * 0.24, 1.15, 0], [len * 0.24, 3.05, -0.09], [-len * 0.24, 3.05, -0.09], 0xffffff, { r: art.misc.trainSide, glow: 0.8 }), (m * Math.PI) / 2);
    for (const q of [-1, 1]) for (const m of [-1, 1]) for (const d of [-0.9, 0.9]) s.cyl(m * 0.95, 0.42, z + q * len * 0.34 + d, 0.42, 0.22, DARK, { axis: "x", seg: 10 });
    s.box(0, 0.3, z, 1.8, 0.4, len * 0.86, 0x3a3540); s.box(0, top, z, 1.6, 0.26, len * 0.5, 0x9aa3a8);
  }
  for (const m of [-1, 1]) { s.at(0, top + 0.25, L / 2 - cl * 0.5, () => s.box(m * 0.4, 0, 0, 0.07, 1.1, 0.07, DARK), 0, 0, -m * 0.5); } s.box(0, top + 1.1, L / 2 - cl * 0.5, 1.8, 0.08, 0.3, DARK); // 集電弓
  const z = L / 2 - 0.24; // 車頭：大臉
  s.box(0, 0.62, z, W * 0.98, top - 0.7, 0.4, 0xffcf3f, { taper: [0.9, 0.8] });
  s.face([-1.05, 1.95, z + 0.24], [1.05, 1.95, z + 0.24], [0.98, 2.85, z + 0.2], [-0.98, 2.85, z + 0.2], GLASS, { ink: 1 }); s.panel(0, 2.92, z + 0.22, 1.7, 0.42, art.misc.trainFace, { glow: 1, ink: 0.8 });
  face(s, art, z + 0.26, 1.5, W, 1.5); s.box(0, 0.3, z + 0.1, 2.3, 0.36, 0.4, 0x3a3540);
}

// 娃娃車：黃色、有耳朵，停在路中間
export function kinderBus(s: Sculpt, art: SignArt): void {
  const W = 1.86, col = 0xffc81f;
  for (const x of [-0.83, 0.83]) for (const z of [1.3, -1.3]) wheel(s, x, z);
  s.extrude([[2.05, 0.28], [2.08, 1.0], [1.86, 1.25], [1.62, 2.08], [-2.05, 2.12], [-2.1, 0.28]], 0, W, col, { w2: W * 0.94 });
  s.box(0, 0.62, -0.1, W + 0.03, 0.16, 3.9, 0xe4322b, { ink: 0 });
  s.face([-0.8, 1.3, 1.86], [0.8, 1.3, 1.86], [0.74, 1.95, 1.68], [-0.74, 1.95, 1.68], GLASS, { ink: 0.8 }); s.face([0.78, 1.3, -2.11], [-0.78, 1.3, -2.11], [-0.74, 1.95, -2.09], [0.74, 1.95, -2.09], GLASS, { ink: 0.8 });
  for (const m of [-1, 1]) {
    for (let i = 0; i < 4; i++) { s.box(m * W * 0.475, 1.28, 1.0 - i * 0.86, 0.06, 0.6, 0.66, 0xbfe4f2, { ink: 0.8 }); s.ball(m * W * 0.49, 1.5, 1.0 - i * 0.86, 0.06, 0.2, 0.2, SKIN, { seg: 7, ink: 0.7 }); s.ball(m * W * 0.49, 1.62, 1.0 - i * 0.86, 0.07, 0.13, 0.21, 0xffe14d, { seg: 7, ink: 0 }); }
    s.cyl(m * 0.56, 2.1, 1.1, 0.26, 0.42, col, { r2: 0.03, seg: 8 }); s.box(m * W * 0.36, 0.8, -2.1, 0.3, 0.2, 0.06, 0xff3b30, { glow: 1 });
  }
  s.panel(0, 2.0, 1.72, 1.3, 0.3, art.misc.kinder, { ink: 0.8 }); s.at(0, 0, -2.12, () => s.panel(0, 0.98, 0, 1.3, 0.3, art.misc.kinder, { ink: 0.8 }), Math.PI);
  face(s, art, 2.08, 0.84, W, 1.05);
}

// 三太子：大頭電音，走路會左右搖
export function dancer(s: Sculpt, art: SignArt, robe: number, skin: number, tall: boolean): void {
  const H = tall ? 1.35 : 1;
  for (const m of [-1, 1]) { s.box(m * 0.2, 0, 0.05, 0.24, 0.62 * H, 0.26, 0xfff6e0); s.box(m * 0.2, 0, 0.12, 0.28, 0.14, 0.42, 0x17904d); }
  s.box(0, 0.5 * H, 0, 1.0, 1.0 * H, 0.62, robe, { taper: [0.8, 0.86] }); s.box(0, 0.5 * H, 0, 1.06, 0.14, 0.68, GOLD); s.panel(0, 0.72 * H, 0.33, 0.5, 0.56 * H, art.misc.ling, { ink: 0.7 });
  for (const m of [-1, 1]) { // 手舉高、袖子甩出去
    s.at(m * 0.44, 1.36 * H, 0, () => { s.box(0, 0, 0, 0.26, 0.7, 0.28, robe); s.box(0, 0.62, 0, 0.34, 0.2, 0.36, GOLD); s.ball(0, 0.92, 0, 0.15, 0.15, 0.15, 0xffffff, { seg: 7 }); }, 0, 0, -m * (tall ? 0.35 : 0.85));
    s.at(m * 0.34, 1.2 * H, -0.42, () => s.box(0, 0, 0, 0.05, 1.5, 0.05, 0x8a6a45), 0, -0.3, -m * 0.4); s.at(m * 0.95, 2.4 * H, -0.85, () => { s.box(m * 0.2, -0.2, 0, 0.5, 0.42, 0.04, m > 0 ? RED : 0x17904d); }, 0, 0, -m * 0.2); // 背上的令旗
  }
  const y = 1.5 * H; // 大頭
  s.ball(0, y + 0.52, 0, 0.6, 0.58, 0.54, skin, { seg: 14 }); s.box(0, y + 0.82, 0, 1.3, 0.24, 1.0, robe, { taper: [0.86, 0.9] }); s.box(0, y + 1.04, 0.1, 1.0, 0.34, 0.7, GOLD, { taper: [0.6, 0.7] });
  for (const x of [-0.55, 0, 0.55]) s.ball(x, y + 1.2 - Math.abs(x) * 0.3, 0.42, 0.13, 0.13, 0.13, 0xff4fa0, { glow: 1, seg: 7 });
  for (const m of [-1, 1]) { s.ball(m * 0.22, y + 0.56, 0.48, 0.11, 0.09, 0.05, DARK, { seg: 8, ink: 0 }); s.at(m * 0.22, y + 0.72, 0.5, () => s.box(0, 0, 0, 0.26, 0.05, 0.05, DARK, { ink: 0 }), 0, 0, m * 0.3); s.ball(m * 0.36, y + 0.34, 0.42, 0.1, 0.07, 0.05, 0xff8f8f, { seg: 7, ink: 0 }); }
  s.box(0, y + 0.22, 0.52, 0.22, 0.07, 0.04, 0xd3161c, { ink: 0 });
}

// 神轎：四個人扛，底下剛好鑽得過去
export function sedan(s: Sculpt, art: SignArt): void {
  for (const m of [-1, 1]) {
    s.box(m * 1.62, 1.32, 0, 0.16, 0.16, 4.0, 0x8a5a2a); s.box(0, 1.24, m * 1.1, 3.4, 0.14, 0.14, 0x8a5a2a);
    for (const z of [-1.55, 1.55]) { // 轎夫：只有腳踩在兩側，中間是空的
      s.box(m * 1.98, 0, z - 0.12, 0.2, 0.62, 0.24, 0xfff6e0); s.box(m * 1.98, 0, z + 0.16, 0.2, 0.62, 0.24, 0xfff6e0); s.box(m * 1.98, 0.6, z, 0.46, 0.64, 0.36, 0xffd21f); s.ball(m * 1.98, 1.52, z, 0.25, 0.25, 0.25, SKIN, { seg: 9 }); s.cyl(m * 1.98, 1.62, z, 0.36, 0.2, 0xe4322b, { r2: 0.05, seg: 10 });
    }
  }
  s.box(0, 1.1, 0, 2.0, 0.24, 1.9, RED); s.box(0, 1.34, 0, 1.7, 1.0, 1.6, 0x8f1016, { faces: { pz: art.misc.deity, nz: art.misc.deity }, glow: 0.7 }); s.box(0, 1.3, 0, 2.06, 0.1, 1.96, GOLD);
  for (const x of [-0.86, 0.86]) for (const z of [-0.8, 0.8]) s.cyl(x, 1.34, z, 0.08, 1.05, GOLD, { seg: 7 });
  s.extrude([[1.25, 2.36], [0, 3.02], [-1.25, 2.36]], 0, 2.5, 0xd8752a, { w2: 1.9 }); s.box(0, 2.96, 0, 2.1, 0.16, 0.18, 0x2f9c7c); s.ball(0, 3.24, 0, 0.18, 0.18, 0.18, 0xff5a1f, { glow: 1, seg: 8 });
  for (const m of [-1, 1]) { s.at(m * 1.05, 2.98, 0, () => s.box(0, 0, 0, 0.6, 0.14, 0.16, 0x2f9c7c), 0, 0, m * 0.6); for (const z of [-1.1, 1.1]) s.ball(m * 0.98, 2.16, z, 0.16, 0.2, 0.16, 0xffd23f, { glow: 1, seg: 8 }); }
  s.face([-1.0, 0.95, 0.98], [1.0, 0.95, 0.98], [1.0, 1.16, 0.98], [-1.0, 1.16, 0.98], 0xffffff, { r: art.misc.festoon, glow: 1 }); s.face([1.0, 0.95, -0.98], [-1.0, 0.95, -0.98], [-1.0, 1.16, -0.98], [1.0, 1.16, -0.98], 0xffffff, { r: art.misc.festoon, glow: 1 });
}

// 橡皮艇：在馬路上划
export function boat(s: Sculpt, art: SignArt): void {
  const o = 0xff6a2b;
  for (const m of [-1, 1]) s.cyl(m * 0.52, 0.45, -0.1, 0.24, 2.5, o, { axis: "z", seg: 9 }); s.at(0, 0.5, 1.2, () => s.cyl(0, 0, 0, 0.25, 1.1, o, { axis: "x", seg: 9 })); s.cyl(0, 0.45, -1.2, 0.22, 1.0, o, { axis: "x", seg: 9 }); s.box(0, 0.34, 0, 0.9, 0.1, 2.2, 0x4a4754);
  s.box(0, 0.5, -1.45, 0.34, 0.7, 0.3, DARK); s.panel(0, 0.62, 1.48, 0.7, 0.18, art.plates[4], { ink: 0.6 });
  for (const m of [-1, 1]) s.box(m * 0.34, 0.78, 1.32, 0.24, 0.16, 0.1, 0xfff3b0, { glow: 1 });
  for (const [x, z, shirt, hat] of [[0, -0.6, 0xffd21f, 0xe4322b], [0.05, 0.45, 0x3a6ec2, 0xffffff]] as const) { s.box(x, 0.6, z, 0.46, 0.56, 0.32, shirt); s.box(x, 0.66, z + 0.01, 0.52, 0.4, 0.36, o, { ink: 0.8 }); s.ball(x, 1.4, z, 0.24, 0.24, 0.24, SKIN, { seg: 9 }); s.ball(x, 1.46, z - 0.02, 0.27, 0.24, 0.28, hat, { yMin: 0, seg: 9 }); s.box(x, 1.4, z + 0.21, 0.32, 0.08, 0.04, DARK, { ink: 0 }); }
  for (const m of [-1, 1]) s.at(m * 0.4, 0.9, 0.5, () => { s.box(0, -0.5, 0, 0.05, 1.3, 0.05, 0x8a6a45); s.box(0, -0.7, 0, 0.2, 0.4, 0.05, 0xffd21f); }, 0, 0.3, m * 0.8);
}

// 魔王二：索命垃圾車。車頭朝 +z 是「臉」，車尾朝 -z 是會張開的大嘴（丟垃圾的地方）
export function garbageTruck(s: Sculpt, art: SignArt): void {
  const W = 3.5, G = 0x3f8f2f, Y = 0xffd21f, L = 7.6, z1 = L / 2;
  for (const x of [-1.5, 1.5]) for (const z of [2.5, -1.2, -2.6]) wheel(s, x, z, 0.6, 0.44);
  s.box(0, 0.62, 0, W * 0.8, 0.34, L * 0.95, 0x3a2f3a);
  s.extrude([[z1, 0.8], [z1 + 0.04, 1.7], [z1 - 0.3, 3.1], [z1 - 1.9, 3.15], [z1 - 1.95, 0.8]], 0, W, Y, { w2: W * 0.92 }); // 車頭
  s.box(0, 0.95, -0.9, W * 1.02, 2.45, L - 2.3, G, { taper: [0.94, 0.98] }); for (let i = 0; i < 4; i++) for (const m of [-1, 1]) s.box(m * W * 0.5, 0.95, 1.4 - i * 1.4, 0.14, 2.4, 0.18, 0x2c6a22);
  for (const m of [-1, 1]) s.at(m * (W * 0.5 + 0.08), 0, -0.9, () => s.panel(0, 1.55, 0, 4.4, 1.05, art.misc.trashSide, { ink: 1, glow: 0.7 }), (m * Math.PI) / 2);
  s.face([-1.45, 1.86, z1 + 0.04], [1.45, 1.86, z1 + 0.04], [1.36, 2.86, z1 - 0.22], [-1.36, 2.86, z1 - 0.22], GLASS, { ink: 1 }); s.panel(0, 3.02, z1 - 0.3, 2.5, 0.56, art.misc.elise, { glow: 1, ink: 1 });
  // 臉：怒眼＋獠牙
  const z = z1 + 0.06;
  for (const m of [-1, 1]) {
    const a: V3 = [m * 0.3, 1.32, z], b: V3 = [m * 1.4, 1.5, z], c: V3 = [m * 1.45, 1.98, z + 0.02], d: V3 = [m * 0.3, 1.62, z];
    if (m > 0) s.face(a, b, c, d, 0xf4ffa0, { glow: 1, ink: 2 }); else s.face(b, a, d, c, 0xf4ffa0, { glow: 1, ink: 2 });
    s.ball(m * 0.72, 1.56, z + 0.02, 0.15, 0.17, 0.05, 0xd3161c, { glow: 1 }); s.at(m * 0.75, 1.02, z + 0.08, () => s.cyl(0, 0, 0, 0.14, 0.5, 0xfff6e0, { r2: 0.02, seg: 7 }), 0, Math.PI);
    s.cyl(m * 1.2, 3.18, z1 - 1.0, 0.2, 0.34, 0xff8a1f, { seg: 9, glow: 1 }); s.box(m * (W / 2 + 0.22), 2.0, z1 - 0.3, 0.3, 0.7, 0.16, DARK);
  }
  s.box(0, 0.98, z - 0.02, 2.4, 0.34, 0.1, 0x120f1a); for (let i = 0; i < 7; i++) s.box(-0.96 + i * 0.32, 1.12, z + 0.05, 0.2, 0.18, 0.06, 0xfff6e0, { ink: 0.8 });
  s.box(0, 0.5, z1, W, 0.34, 0.3, 0x4a4754); horns(s, 3.1, z1 - 0.7, 1.2, 2.4);
  s.cyl(0, 3.5, -1.0, 0.34, 0.6, 0xdfe3e6, { r2: 0.6, axis: "z", seg: 10 }); // 大聲公
  // 車尾大嘴：黑洞＋兩排牙＋垃圾袋
  const b = -z1 - 0.02;
  s.box(0, 0.9, b + 0.1, W * 0.98, 2.5, 0.5, 0x2c6a22, { taper: [0.92, 1] }); s.face([1.3, 1.1, b - 0.17], [-1.3, 1.1, b - 0.17], [-1.2, 2.75, b - 0.17], [1.2, 2.75, b - 0.17], 0x0c0510, { ink: 1.4 });
  for (let i = 0; i < 6; i++) for (const [y, up] of [[2.75, false], [1.1, true]] as const) s.at(-1.0 + i * 0.4, y, b - 0.24, () => s.cyl(0, 0, 0, 0.15, 0.42, 0xfff6e0, { r2: 0.01, seg: 6 }), 0, up ? 0 : Math.PI);
  s.box(0, 0.72, b - 0.2, W * 0.9, 0.3, 0.5, Y); for (const m of [-1, 1]) s.box(m * 1.45, 2.9, b - 0.1, 0.4, 0.3, 0.12, 0xff3b30, { glow: 1 });
  s.at(0, 0, b - 0.02, () => s.panel(0, 2.98, 0.16, 2.0, 0.44, art.misc.noTrash, { glow: 1, ink: 0.8 }), Math.PI); void tail;
}
// 垃圾袋：魔王丟過來的，也是你要丟回去的
// lite：路邊當佈景的，面數少一半
export function bag(s: Sculpt, c = 0x3aa0e0, lite = false): void { s.ball(0, 0.34, 0, 0.44, 0.36, 0.42, c, { seg: lite ? 6 : 10 }); s.cyl(0, 0.62, 0, 0.12, 0.2, c, { r2: 0.05, seg: lite ? 4 : 7 }); for (const m of [-1, 1]) s.at(m * 0.1, 0.8, 0, () => s.box(0, 0, 0, 0.1, 0.24, 0.05, c), 0, 0, -m * 0.7); }
