// 路障與道具的造型。每個函式把東西捏在 (0,0,0) 附近，正面朝 +z。
import { Sculpt } from "../gfx/sculpt";
import type { SignArt } from "./signs";
import { scooter } from "./vehicles";

const DARK = 0x2a2633, CEMENT = 0xb9b2a6;
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
const R = (a: number, b: number): number => a + Math.random() * (b - a);

export function cone(s: Sculpt, x = 0, z = 0): void {
  s.box(x, 0, z, 0.46, 0.06, 0.46, 0x3b3946); s.cyl(x, 0.06, z, 0.19, 0.66, 0xff6a2b, { r2: 0.05, seg: 9 });
  s.cyl(x, 0.3, z, 0.145, 0.15, 0xffffff, { r2: 0.11, seg: 9, ink: 0 });
}
function plant(s: Sculpt, x: number, z: number, h = 0.5): void {
  s.cyl(x, 0, z, 0.2, 0.32, pick([0xc76b43, 0x3a6ec2, 0xe9e2d2, 0xd8262c]), { r2: 0.27, seg: 8 });
  const g = pick([0x3f9c4e, 0x2f8a5a, 0x6db84a]);
  for (let i = 0; i < 4; i++) s.ball(x + R(-0.13, 0.13), 0.32 + h * R(0.3, 0.8), z + R(-0.13, 0.13), 0.2, 0.22, 0.2, g, { seg: 6 });
}

// ── 矮的：跳過去 ──
export const LOW: ((s: Sculpt, a: SignArt) => void)[] = [
  (s) => { cone(s, -0.68); cone(s, 0.68); s.box(0, 0.5, 0, 1.4, 0.11, 0.09, 0xffd21f); for (const x of [-0.42, 0, 0.42]) s.box(x, 0.5, 0, 0.18, 0.115, 0.095, DARK, { ink: 0 }); },
  (s, a) => { plant(s, -0.6, 0.05, 0.4); plant(s, 0.62, -0.05, 0.4); s.box(0, 0, 0.02, 0.86, 0.34, 0.1, 0xf3ead2, { faces: { pz: a.misc.private } }); },
  (s) => { s.cyl(-0.45, 0, 0, 0.42, 0.24, DARK, { seg: 12 }); s.cyl(-0.45, 0.24, 0, 0.42, 0.24, 0x3b3946, { seg: 12 }); s.cyl(0.5, 0, 0.1, 0.42, 0.24, DARK, { seg: 12 }); s.cyl(-0.45, 0.4, 0, 0.2, 0.1, 0x120f1a, { seg: 10, ink: 0 }); },
  (s) => { for (const x of [-0.72, 0, 0.72]) { s.ball(x, 0.32, 0, 0.32, 0.34, 0.32, CEMENT, { seg: 9 }); s.cyl(x, 0, 0, 0.26, 0.1, 0x8d8577, { seg: 9 }); } }, // 石球車阻
  (s) => { // 睡在路中間的黑狗
    s.ball(0, 0.24, 0, 0.62, 0.24, 0.3, 0x3a3038, { seg: 10 }); s.ball(0.62, 0.26, 0.1, 0.24, 0.2, 0.2, 0x3a3038, { seg: 8 }); s.ball(0.82, 0.21, 0.14, 0.12, 0.09, 0.1, 0xc98f5e, { seg: 6 });
    for (const z of [0.0, 0.24]) s.cyl(0.56, 0.4, z, 0.07, 0.16, 0x3a3038, { r2: 0.01, seg: 5 }); s.box(-0.72, 0.16, 0.08, 0.4, 0.09, 0.09, 0x3a3038); for (const x of [-0.3, 0.26]) s.box(x, 0, 0.32, 0.13, 0.12, 0.34, 0xc98f5e);
  },
  (s, a) => { s.at(0, 0, 0, () => scooter(s, a, { lite: false }), Math.PI / 2 + 0.1); }, // 橫著停的機車
];
export const LOW_WORK: ((s: Sculpt, a: SignArt) => void)[] = [
  LOW[0],
  (s, a) => { s.box(0, 0.3, 0, 1.9, 0.5, 0.1, 0xffffff, { faces: { pz: a.misc.work, nz: a.misc.work } }); for (const x of [-0.8, 0.8]) { s.box(x, 0, 0, 0.1, 0.86, 0.12, 0xdfe3e6); s.box(x, 0, 0, 0.12, 0.07, 0.7, 0xdfe3e6); s.ball(x, 0.95, 0, 0.1, 0.12, 0.1, 0xff5a1f, { glow: 1, seg: 7 }); } },
  (s) => { s.cyl(0, 0.01, 0, 0.72, 0.03, 0x120f1a, { seg: 14 }); s.cyl(0, 0.0, 0, 0.84, 0.025, 0x8f8d99, { seg: 14 }); s.at(0.72, 0.05, -0.4, () => s.cyl(0, 0, 0, 0.5, 0.07, 0x8f8d99, { seg: 12 }), 0, 0.3); cone(s, -0.8, 0.4); cone(s, 0.85, 0.5); }, // 沒蓋的人孔
  (s) => { for (let i = 0; i < 8; i++) s.box(R(-0.6, 0.6), R(0, 0.2), R(-0.3, 0.3), 0.46, 0.22, 0.24, pick([0xb5533c, 0x9c4630]), { taper: [0.96, 0.96] }); s.box(0, 0.42, 0, 1.0, 0.07, 0.16, 0xc98f5e); },
];

// ── 高的：滑過去（底緣約 0.95 m）──
export const HIGH: ((s: Sculpt, a: SignArt) => void)[] = [
  (s, a) => { for (const x of [-0.98, 0.98]) { s.cyl(x, 0, 0, 0.055, 2.5, 0xc98f5e, { seg: 6 }); s.box(x, 0, 0, 0.3, 0.12, 0.3, CEMENT); } s.box(0, 1.0, 0, 1.9, 0.82, 0.05, 0xffffff, { faces: { pz: pick(a.banners), nz: a.banners[0] }, glow: 0.6 }); },
  (s, a) => { // 曬棉被
    for (const x of [-0.95, 0.95]) { s.at(x, 0, 0, () => { s.box(0, 0, 0.3, 0.06, 2.1, 0.06, CEMENT); }, 0, -0.15); s.at(x, 0, 0, () => s.box(0, 0, -0.3, 0.06, 2.1, 0.06, CEMENT), 0, 0.15); } s.cyl(0, 2.02, 0, 0.04, 2.1, 0xc98f5e, { axis: "x", seg: 6 });
    s.box(-0.44, 0.98, 0, 0.84, 1.08, 0.16, 0xd8262c, { faces: { pz: a.misc.cloth, nz: a.misc.cloth } }); s.box(0.46, 1.04, 0, 0.8, 1.0, 0.16, 0xffe9b0); s.box(0.46, 1.3, 0.005, 0.8, 0.18, 0.165, 0x8fd9ff, { ink: 0 });
  },
];
export const HIGH_WORK: ((s: Sculpt, a: SignArt) => void)[] = [
  (s, a) => { for (const x of [-0.98, 0.98]) for (const z of [-0.3, 0.3]) s.cyl(x, 0, z, 0.05, 3.2, 0xffc31f, { seg: 6 }); for (const y of [1.0, 2.0]) s.box(0, y, 0, 2.05, 0.08, 0.7, 0xc98f5e); s.box(0, 1.08, 0.33, 1.9, 0.52, 0.06, 0xffffff, { faces: { pz: a.misc.work, nz: a.misc.work } }); s.box(0.3, 2.08, 0, 0.7, 0.4, 0.4, 0x8d8577); },
  (s) => { for (const x of [-0.95, 0.95]) { s.box(x, 0, 0, 0.16, 1.5, 0.16, 0xff6a2b); s.box(x, 0, 0, 0.5, 0.1, 0.5, CEMENT); } for (let i = 0; i < 5; i++) s.cyl(R(-0.1, 0.1), 1.05 + i * 0.1, R(-0.12, 0.12), 0.045, R(2.3, 2.9), pick([0xb5533c, 0x8a5a4a]), { axis: "x", seg: 6 }); s.box(0, 0.98, 0.2, 0.3, 0.34, 0.02, 0xe4322b); }, // 一捆鋼筋
];
export const HIGH_NIGHT: ((s: Sculpt, a: SignArt) => void)[] = [
  (s) => { for (const x of [-0.98, 0.98]) s.cyl(x, 0, 0, 0.05, 2.3, 0xdfe3e6, { seg: 6 }); const c = pick([0xe4322b, 0x3a6ec2, 0x2fa38f]); for (let i = 0; i < 5; i++) { s.at(-0.84 + i * 0.42, 1.5, 0, () => s.box(0, 0, 0, 0.42, 0.06, 1.5, i % 2 ? 0xffffff : c, { ink: i % 2 ? 0.7 : 1 }), 0, 0.42); s.box(-0.84 + i * 0.42, 0.98, 0.68, 0.42, 0.24, 0.04, i % 2 ? 0xffffff : c, { ink: 0.8 }); } for (const x of [-0.6, 0, 0.6]) s.ball(x, 1.08, 0.4, 0.13, 0.15, 0.13, 0xfff3b0, { glow: 1, seg: 7 }); },
  HIGH[0],
];

// ── 整條擋住、檢舉也沒用 ──
export const BLOCK: ((s: Sculpt, a: SignArt) => void)[] = [
  (s, a) => { s.box(0, 0, 0, 1.6, 0.16, 0.9, CEMENT); s.box(0, 0.16, 0, 1.5, 1.5, 0.8, 0x4e9c80, { faces: { pz: a.misc.transformer, nz: a.misc.transformer } }); s.box(0, 1.66, 0, 1.6, 0.1, 0.9, 0x3f7f69); }, // 彩繪變電箱
  (s, a) => { s.cyl(0, 0, 0, 0.27, 7.5, CEMENT, { r2: 0.2, seg: 10 }); for (let i = 0; i < 4; i++) s.cyl(0, 0.3 + i * 0.42, 0, 0.285, 0.21, i % 2 ? DARK : 0xffd21f, { r2: 0.28, seg: 10, ink: 0 }); s.panel(0, 2.0, 0.3, 0.5, 0.62, a.misc.noPark, { ink: 1 }); s.box(0, 6.5, 0, 1.7, 0.12, 0.12, 0x8d8577); s.cyl(0.5, 5.2, 0, 0.26, 0.8, 0x9aa3a8, { seg: 9 }); }, // 電線桿
  (s, a) => { const e = pick(a.election); for (const m of [-1, 1]) s.box(m * 0.72, 0, 0, 0.09, 2.6, 0.09, 0x8a6a45); s.box(0, 0.42, 0, 1.6, 2.08, 0.08, 0xffffff, { faces: { pz: e, nz: e }, glow: 0.5 }); for (const m of [-1, 1]) { s.box(m * 0.72, 0, -0.35, 0.3, 0.3, 0.4, 0xe9e2d2); s.at(m * 0.98, 0, 0, () => { s.cyl(0, 0, 0, 0.025, 2.9, 0xdfe3e6, { seg: 5 }); s.box(m * 0.2, 2.1, 0, 0.42, 0.75, 0.02, pick([0xe4322b, 0x1c8a3a, 0x3a6ec2, 0xff8a1f])); }, 0, 0, -m * 0.12); } }, // 選舉看板
];
export const STALL: ((s: Sculpt, a: SignArt) => void)[] = [0xe4322b, 0x3a6ec2, 0xf2a03d].map((c, k) => (s: Sculpt, a: SignArt) => { // 攤車
  s.box(0, 0.5, 0, 1.75, 0.66, 1.0, 0xcfd6da); s.box(0, 0.62, 0.52, 1.6, 0.46, 0.04, 0xffffff, { faces: { pz: a.shops[[1, 2, 12][k]].h, nz: a.shops[1].h }, glow: 1 }); for (const x of [-0.6, 0.6]) s.cyl(x, 0.24, 0, 0.24, 0.1, DARK, { axis: "x", seg: 10 });
  for (const x of [-0.8, 0.8]) s.cyl(x, 1.16, -0.4, 0.035, 1.2, 0xdfe3e6, { seg: 5 }); s.box(0, 2.3, 0, 2.05, 0.1, 1.5, c); for (let i = 0; i < 5; i++) s.box(-0.82 + i * 0.41, 2.06, 0.74, 0.41, 0.26, 0.05, i % 2 ? 0xffffff : c, { ink: 0.8 });
  s.cyl(-0.4, 1.16, 0.1, 0.3, 0.2, 0x4a4754, { r2: 0.34, seg: 10 }); s.cyl(0.42, 1.16, 0.1, 0.24, 0.3, 0xdfe3e6, { seg: 10 }); s.ball(0, 1.95, 0.4, 0.14, 0.16, 0.14, 0xfff3b0, { glow: 1, seg: 8 });
  s.box(0.1, 0.5, -0.56, 0.42, 1.1, 0.26, pick([0xffffff, 0x2fa38f])); s.ball(0.1, 1.82, -0.56, 0.2, 0.22, 0.2, 0xffcfa3, { seg: 8 }); s.ball(0.1, 1.88, -0.58, 0.22, 0.2, 0.22, 0xe4322b, { yMin: 0, seg: 8 });
});

export function scooterRow(s: Sculpt, a: SignArt, n = 4): void { // 一整排機車斜停
  for (let i = 0; i < n; i++) s.at(R(-0.08, 0.08), 0, (i - (n - 1) / 2) * 0.72, () => scooter(s, a, { lite: true }), Math.PI / 2 + 0.22 + R(-0.05, 0.05));
}
export function trafficSignal(s: Sculpt, a: SignArt, flip: number): void { // 號誌桿＋行人燈
  s.cyl(0, 0, 0, 0.11, 5.6, 0x8f9aa0, { seg: 8 }); s.box(flip * 1.5, 5.2, 0, 3.2, 0.1, 0.1, 0x8f9aa0);
  s.at(flip * 2.6, 4.8, 0.1, () => { s.box(0, 0, 0, 1.5, 0.5, 0.24, 0x24212b); ([0x5a2020, 0x5a4a18, 0x2dff9b] as const).forEach((c, i) => s.cyl(-0.48 + i * 0.48, 0.25, 0.13, 0.18, 0.04, c, { axis: "z", seg: 10, glow: i === 2 ? 1 : 0, ink: 0.6 })); });
  s.at(0, 2.3, 0.18, () => { s.box(0, 0, 0, 0.5, 1.0, 0.24, 0x24212b); s.panel(0, 0.05, 0.13, 0.42, 0.42, a.misc.greenman, { glow: 1 }); s.panel(0, 0.52, 0.13, 0.42, 0.42, a.misc.redman, { glow: 1 }); });
}
export function gate(s: Sculpt, a: SignArt, idx: number): void { // 牌樓：每一殿的入口，跨越整條路
  const red = 0xb51a22, gold = 0xffc53a, jade = 0x2f9c7c;
  const xs = [-4.45, 4.5, 9.8];
  for (const x of xs) { s.box(x, 0, 0, 0.9, 0.5, 0.9, CEMENT); s.cyl(x, 0.5, 0, 0.3, 6.6, red, { seg: 10 }); s.cyl(x, 0.7, 0, 0.34, 0.24, gold, { seg: 10 }); s.cyl(x, 5.4, 0, 0.36, 0.3, gold, { seg: 10 }); }
  s.box(2.7, 5.3, 0, 15.2, 0.46, 0.5, jade); s.box(2.7, 6.9, 0, 15.6, 0.4, 0.6, red);
  s.box(0, 5.62, 0.1, 6.6, 1.3, 0.3, 0x8f1016, { faces: { pz: a.courts[idx], nz: a.courts[idx] }, glow: 1, ink: 1.4 });
  s.box(7.1, 5.72, 0.1, 4.4, 1.1, 0.26, 0x8f1016, { faces: { pz: a.misc.gate, nz: a.misc.gate }, glow: 1, ink: 1.2 });
  for (const [cx, w, y] of [[0, 8.4, 7.3], [7.1, 5.2, 7.3], [1.2, 5.2, 8.6]] as const) { // 燕尾脊屋頂
    s.extrude([[1.1, y], [0, y + 0.95], [-1.1, y]], cx, w, 0xd8752a, { w2: w * 0.86 }); s.box(cx, y + 0.9, 0, w * 0.9, 0.2, 0.22, jade);
    for (const m of [-1, 1]) s.at(cx + m * w * 0.45, y + 0.95, 0, () => s.box(0, 0, 0, 0.9, 0.2, 0.2, jade, { taper: [0.4, 0.6] }), 0, 0, m * 0.6);
  }
  s.ball(1.2, 10.1, 0, 0.36, 0.36, 0.36, 0xff5a1f, { glow: 1, seg: 10 });
  for (const x of [-3.2, -1.1, 1.1, 3.2]) { s.box(x, 4.95, 0, 0.03, 0.4, 0.03, DARK, { ink: 0 }); s.ball(x, 4.7, 0, 0.36, 0.42, 0.36, 0xe4322b, { glow: 1, seg: 10 }); s.cyl(x, 5.05, 0, 0.18, 0.1, gold, { seg: 8 }); s.box(x, 4.0, 0, 0.08, 0.32, 0.08, gold, { ink: 0.6 }); }
}
export function grocery(s: Sculpt, a: SignArt, front: import("../gfx/sculpt").Region): void { // 終點柑仔店（正面 +z）
  s.box(0, 0, -3, 7, 3.4, 6, 0xf0c9b4); s.panel(0, 0.1, 0.02, 6.2, 2.9, front, { glow: 1 });
  s.box(0, 3.3, 0.3, 7.2, 1.3, 0.6, 0xffe9b0, { faces: { pz: a.misc.grocery }, glow: 1, ink: 1.4 });
  for (let i = 0; i < 10; i++) s.at(-3.15 + i * 0.7, 2.9, 0.7, () => s.box(0, 0, 0, 0.7, 0.07, 1.5, i % 2 ? 0xffffff : 0xe4322b, { ink: 0.8 }), 0, 0.3);
  s.box(0, 0, 1.1, 3.4, 0.7, 0.7, 0x8a6a45);
  for (let i = 0; i < 7; i++) { s.cyl(-1.4 + i * 0.46, 0.7, 1.1, 0.13, 0.4, 0x3b1d12, { seg: 8 }); s.cyl(-1.4 + i * 0.46, 1.1, 1.1, 0.05, 0.2, 0xe4322b, { seg: 6 }); s.box(-1.4 + i * 0.46, 0.78, 1.24, 0.2, 0.2, 0.02, 0xffe14d, { ink: 0.5 }); }
  s.box(3.3, 4.8, 0.7, 0.2, 3, 1, 0xd3161c, { faces: { px: a.misc.groceryV, nx: a.misc.groceryV }, glow: 1 });
}
