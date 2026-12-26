// 第二趟的路障：接送、市場、廟會、平交道、颱風、淹水、停電、垃圾場。跟 props.ts 同樣的規矩：正面朝 +z、東西捏在原點附近。
// 高度要對得上 hazards.ts 的 SIZES：矮的 0.6 m 以下跳得過，高的底緣 0.95 m 滑得過。
import type { Sculpt } from "../gfx/sculpt";
import type { SignArt } from "./signs";
import { bag } from "./heavy";
import { cone } from "./props";
import { DARK, scooter } from "./vehicles";

type Prop = (s: Sculpt, a: SignArt) => void;
const SKIN = 0xffcfa3, WOOD = 0xc98f5e, STEEL = 0xcfd6da, CEMENT = 0xb9b2a6;
const R = (a: number, b: number): number => a + Math.random() * (b - a);
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
// 站著的人（臉朝 +z）
export function person(s: Sculpt, x: number, z: number, o: { shirt: number; pants: number; hat?: number; h?: number; arms?: "up" | "push" | "down"; lite?: boolean }): void {
  const seg = o.lite ? 6 : 10;
  s.at(x, 0, z, () => {
    for (const m of [-1, 1]) s.box(m * 0.12, 0, 0, 0.18, 0.62, 0.2, o.pants); s.box(0, 0.58, 0, 0.5, 0.62, 0.32, o.shirt, { taper: [0.86, 0.9] });
    s.ball(0, 1.46, 0, 0.26, 0.26, 0.25, SKIN, { seg }); s.ball(0, 1.52, -0.03, 0.29, 0.26, 0.28, o.hat ?? 0x2b2230, { yMin: 0, seg }); if (o.hat) s.cyl(0, 1.52, 0.02, 0.38, 0.04, o.hat, { seg: seg + 2 });
    for (const m of [-1, 1]) { s.ball(m * 0.1, 1.46, 0.23, 0.03, 0.045, 0.02, DARK, { seg: 6, ink: 0 }); s.at(m * 0.3, 1.14, 0, () => s.box(0, -0.5, 0, 0.13, 0.52, 0.14, o.shirt), 0, o.arms === "push" ? -1.2 : 0, o.arms === "up" ? m * 2.6 : m * 0.12); }
  }, 0, 0, 0, o.h ?? 1);
}
const poles = (s: Sculpt, h: number, c: number): void => { for (const x of [-0.98, 0.98]) { s.cyl(x, 0, 0, 0.055, h, c, { seg: 6 }); s.box(x, 0, 0, 0.32, 0.12, 0.32, CEMENT); } };
const cloth = (s: Sculpt, a: SignArt, k: "fairBanner" | "noTrash" | "pump" | "tape", h: number, glow = 0.7): void => { s.box(0, 1.0, 0, 1.92, h, 0.05, 0xffffff, { faces: { pz: a.misc[k], nz: a.misc[k] }, glow }); };

export const SCHOOL = {
  low: [
    (s, a) => { for (const [x, c] of [[-0.55, 0xe4322b], [0.05, 0x3a6ec2], [0.6, 0xff8fb8]] as const) { s.box(x, 0, 0, 0.46, 0.44, 0.3, c, { taper: [0.92, 0.9], faces: { pz: a.misc.school } }); s.box(x, 0.44, 0, 0.16, 0.07, 0.06, DARK, { ink: 0.6 }); } s.cyl(-0.24, 0, 0.3, 0.08, 0.26, 0x53f0ff, { seg: 7 }); }, // 一地書包
    (s, a) => { cone(s, -0.72); cone(s, 0.72); s.box(0, 0, 0, 0.62, 0.54, 0.1, 0xffd21f, { faces: { pz: a.misc.slow, nz: a.misc.slow } }); },
  ] as Prop[],
  high: [(s, a) => { // 兩個小小導護，一根竹竿攔住整條道
    for (const m of [-1, 1]) person(s, m * 0.94, -0.1, { shirt: 0xffffff, pants: 0x24468f, hat: 0xffd21f, h: 0.76, arms: "push" }); s.cyl(0, 1.06, 0.12, 0.05, 2.3, WOOD, { axis: "x", seg: 6 }); s.box(0, 1.08, 0.13, 1.3, 0.5, 0.03, 0xffd21f, { faces: { pz: a.misc.guard, nz: a.misc.guard }, glow: 0.4 });
  }] as Prop[],
  block: [(s) => { person(s, -0.22, 0, { shirt: 0xff8fb8, pants: 0x3b5a8f }); person(s, 0.34, 0.12, { shirt: 0xffffff, pants: 0x24468f, hat: 0xffd21f, h: 0.68 }); s.box(-0.34, 1.02, 0.34, 0.16, 0.26, 0.05, DARK); s.box(-0.34, 1.05, 0.37, 0.12, 0.2, 0.02, 0xbfe4f2, { glow: 1, ink: 0 }); }] as Prop[], // 家長邊滑手機邊牽小孩
};

const crate = (s: Sculpt, x: number, z: number, food: number[], y = 0): void => { s.box(x, y, z, 0.74, 0.3, 0.6, pick([0x3a6ec2, 0xe4322b, 0x17904d]), { ink: 0.9 }); for (let i = 0; i < 6; i++) s.ball(x - 0.22 + (i % 3) * 0.22, y + 0.34, z - 0.13 + Math.floor(i / 3) * 0.26, 0.14, 0.12, 0.14, pick(food), { seg: 6, ink: 0.8 }); };
export const MARKET = {
  crate,
  basket: [(s, a) => { // 自己滑走的菜籃車
    for (const m of [-1, 1]) s.cyl(m * 0.36, 0.13, -0.1, 0.13, 0.08, DARK, { axis: "x", seg: 9 }); s.box(0, 0.14, 0, 0.72, 0.42, 0.5, 0xffffff, { faces: { pz: a.misc.kaso, nz: a.misc.kaso, px: a.misc.kaso, nx: a.misc.kaso } });
    s.at(-0.1, 0.5, 0, () => s.cyl(0, 0, 0, 0.09, 0.5, 0x8fce5a, { r2: 0.13, seg: 7 }), 0, 0.3, 1.1); s.ball(0.16, 0.56, 0.06, 0.16, 0.13, 0.16, 0xe4322b, { seg: 7 }); s.at(0.38, 0.4, -0.2, () => s.box(0, 0, 0, 0.05, 0.6, 0.05, STEEL), 0, -0.9, -0.5);
  }] as Prop[],
  low: [(s, a) => { crate(s, -0.46, 0, [0x7cc64a, 0xb6e06a]); crate(s, 0.42, 0.02, [0xff8a1f, 0xffc72e]); s.at(0.9, 0, 0.32, () => s.box(0, 0, 0, 0.4, 0.3, 0.04, WOOD, { faces: { pz: a.misc.cheap } }), -0.2, -0.2); }, (s, a) => { s.box(0, 0, 0, 1.6, 0.34, 0.7, 0xdff4f8); for (let i = 0; i < 6; i++) { s.at(-0.62 + i * 0.25, 0.38, 0, () => { s.ball(0, 0, 0, 0.09, 0.07, 0.28, [0x8fb3c9, 0xff9a8a][i % 2], { seg: 7 }); s.cyl(0, 0, -0.36, 0.02, 0.16, 0x8fb3c9, { r2: 0.13, axis: "z", seg: 5 }); }); } s.panel(0, 0.02, 0.36, 0.7, 0.3, a.misc.fresh); }] as Prop[],
  high: [(s, a) => { poles(s, 2.3, STEEL); s.cyl(0, 2.12, 0, 0.04, 2.0, STEEL, { axis: "x", seg: 6 }); s.box(0, 0.98, 0, 1.8, 1.1, 0.1, 0xffffff, { faces: { pz: a.misc.clothes, nz: a.misc.clothes } }); }] as Prop[],
  granny: [0xb06ad1, 0x17904d, 0xe4322b].map((c): Prop => (s, a) => { // 阿嬤推菜籃車
    s.ball(0, 1.5, -0.42, 0.25, 0.25, 0.24, 0xf4c09a, { seg: 9 }); for (let i = 0; i < 9; i++) s.ball(Math.cos(i * 0.7) * 0.2, 1.62 + (i % 3) * 0.07, -0.48 + Math.sin(i * 0.7) * 0.18, 0.13, 0.12, 0.13, 0x8a5fa8, { seg: 6 });
    s.box(0, 0.5, -0.42, 0.54, 0.74, 0.36, c, { taper: [0.8, 0.84], faces: { pz: a.misc.cloth, nz: a.misc.cloth } }); for (const m of [-1, 1]) { s.box(m * 0.13, 0, -0.42, 0.18, 0.54, 0.2, 0x4a3a6a); s.at(m * 0.26, 1.06, -0.36, () => s.box(0, -0.07, 0.24, 0.12, 0.13, 0.52, c), 0, 0.3); s.cyl(m * 0.34, 0.16, 0.32, 0.16, 0.08, DARK, { axis: "x", seg: 9 }); s.box(m * 0.26, 0.5, 0.06, 0.05, 0.46, 0.05, STEEL); }
    s.box(0, 0.2, 0.34, 0.68, 0.56, 0.5, 0xffffff, { faces: { pz: a.misc.kaso, nz: a.misc.kaso, px: a.misc.kaso, nx: a.misc.kaso } }); for (const x of [-0.18, 0.04, 0.2]) s.at(x, 0.7, 0.34, () => s.cyl(0, 0, 0, 0.06, 0.5, 0x8fce5a, { r2: 0.13, seg: 6 }), 0, 0.2, -x * 1.4);
  }),
};

export const FAIR = {
  cracker: [(s) => { // 一整串鞭炮鋪在地上
    s.cyl(0, 0.0, 0, 0.92, 0.03, 0xd3161c, { seg: 12, ink: 0.8 }); for (let i = 0; i < 26; i++) { const t = i * 0.55, r = 0.2 + i * 0.024; s.at(Math.cos(t) * r, 0.1, Math.sin(t) * r * 0.62, () => s.box(0, 0, 0, 0.09, 0.09, 0.26, i % 5 ? 0xe4322b : 0xffcf3f, { ink: 0.8 }), -t); } for (const [x, z] of [[-0.4, 0.1], [0.36, -0.12], [0, 0.26]] as const) s.ball(x, 0.26, z, 0.13, 0.13, 0.13, 0xfff24a, { glow: 1, seg: 6 });
  }] as Prop[],
  high: [(s, a) => { poles(s, 2.5, 0xb51a22); cloth(s, a, "fairBanner", 0.66, 1); for (const x of [-0.7, 0, 0.7]) s.ball(x, 1.9, 0, 0.17, 0.2, 0.17, 0xe4322b, { glow: 1, seg: 8 }); s.cyl(0, 2.2, 0, 0.03, 1.96, WOOD, { axis: "x", seg: 5 }); }] as Prop[],
  block: [
    (s, a) => { s.cyl(0, 0, 0, 0.62, 0.4, 0xb8862c, { r2: 0.5, seg: 10 }); s.cyl(0, 0.4, 0, 0.6, 0.9, 0xc4141b, { r2: 0.66, seg: 10 }); s.panel(0, 0.5, 0.64, 0.6, 0.7, a.misc.incense, { ink: 0.8 }); s.cyl(0, 1.3, 0, 0.7, 0.14, 0xffc53a, { seg: 10 }); for (const [x, h] of [[-0.26, 0.6], [0, 0.95], [0.28, 0.7]] as const) s.cyl(x, 1.4, 0, 0.16, h, 0xff8a1f, { r2: 0.01, seg: 6, glow: 1 }); }, // 金爐
    (s, a) => { for (const m of [-1, 1]) s.cyl(m * 0.4, 0, 0, 0.05, 1.3, WOOD, { seg: 5 }); s.cyl(0, 1.5, 0, 0.72, 0.16, 0xff8fb8, { axis: "z", seg: 14 }); for (let i = 0; i < 12; i++) s.ball(Math.cos(i * 0.524) * 0.66, 1.5 + Math.sin(i * 0.524) * 0.66, 0.06, 0.18, 0.18, 0.12, [0xffd23f, 0xff4fa0, 0xffffff][i % 3], { seg: 6 }); s.panel(0, 1.28, 0.12, 0.6, 0.42, a.misc.ling, { ink: 0.7 }); }, // 花圈架
  ] as Prop[],
};
// 平交道柵欄：從外側伸進來擋兩條道（柱子在 -x 那一端）
export const ARM: Prop = (s, a) => {
  s.box(-2.35, 0, 0, 0.36, 1.5, 0.36, 0xffc31f); s.box(-2.35, 1.5, 0, 0.44, 0.14, 0.44, DARK); for (let i = 0; i < 9; i++) s.box(-1.98 + i * 0.48, 1.0, 0, 0.48, 0.16, 0.1, i % 2 ? 0xffffff : 0xe4322b, { ink: 1.2 }); s.box(0.1, 0.98, 0.07, 1.5, 0.5, 0.05, 0xffffff, { faces: { pz: a.misc.stopLook, nz: a.misc.stopLook }, glow: 0.8 }); for (const x of [-1.3, 1.6]) s.ball(x, 1.26, 0, 0.11, 0.11, 0.11, 0xff3b30, { glow: 1, seg: 7 });
};

export const STORM = {
  low: [
    (s) => { s.cyl(0, 0.24, 0, 0.2, 1.9, 0x7a5a3a, { axis: "x", r2: 0.14, seg: 8 }); for (let i = 0; i < 9; i++) s.ball(R(-0.9, 0.9), R(0.2, 0.42), R(-0.3, 0.34), 0.26, 0.18, 0.24, pick([0x3f8c4e, 0x5aa84a, 0x2f7a4a]), { seg: 6 }); }, // 路樹倒了
    (s, a) => { s.at(0, 0.16, 0, () => scooter(s, a, { lite: true }), Math.PI / 2, 0, 1.25); }, // 被吹倒的機車
    (s) => { s.at(0, 0.1, 0, () => { for (let i = 0; i < 6; i++) s.box(-0.8 + i * 0.32, i % 2 ? 0.05 : 0, 0, 0.32, 0.06, 0.62, i % 2 ? 0x3d6fb0 : 0x5a8ad0, { ink: 0.9 }); }, 0.2, 0.22, 0.1); }, // 鐵皮
  ] as Prop[],
  high: [(s, a) => { s.at(-1.0, 0, 0, () => s.cyl(0, 0, 0, 0.12, 1.9, CEMENT, { seg: 8 })); s.at(-1.05, 1.62, 0, () => s.box(1.05, 0, 0, 2.3, 0.18, 0.2, CEMENT), 0, 0, -0.12); s.box(0.1, 0.98, 0.04, 1.4, 0.44, 0.05, 0xffffff, { faces: { pz: a.misc.tape, nz: a.misc.tape }, glow: 0.6 }); for (const x of [-0.5, 0.2, 0.8]) s.box(x, 1.3, 0.12, 0.03, 0.5, 0.03, DARK, { ink: 0 }); s.box(1.0, 0, 0, 0.12, 1.5, 0.12, WOOD); }] as Prop[], // 斜掉的電線桿
  sign: [1, 7, 11, 15].map((k): Prop => (s, a) => { const g = a.shops[k]; s.at(0, 0.02, 0, () => { s.box(0, 0, 0, 1.75, 1.5, 0.2, 0x3b3946, { faces: { pz: g.v, nz: g.v }, glow: 0.5, ink: 1.3 }); s.box(0, 0.42, 0.13, 1.66, 0.6, 0.05, 0x3b3946, { faces: { pz: g.h }, glow: 0.8, ink: 1 }); }, 0, -0.16, 0.14); for (const x of [-0.6, 0.55]) s.at(x, 1.5, -0.1, () => s.box(0, 0, 0, 0.07, 0.5, 0.07, 0x8d8577), 0, 0, x); }),
};

export const FLOOD = {
  pit: [(s, a) => { s.face([-0.95, 0.31, 0.95], [0.95, 0.31, 0.95], [0.95, 0.31, -0.95], [-0.95, 0.31, -0.95], 0xffffff, { r: a.misc.swirl }); for (let i = 0; i < 4; i++) s.at(0, 0, 0, () => s.ball(0.95, 0.31, 0, 0.12, 0.06, 0.3, 0xfffdf0, { seg: 6 }), i * 1.571); }] as Prop[],
  sandbag: [(s) => { for (const [x, y] of [[-0.62, 0.12], [0, 0.12], [0.62, 0.12], [-0.31, 0.4], [0.31, 0.4]] as const) s.ball(x, y, 0, 0.36, 0.17, 0.28, pick([0xd9b98a, 0xc9a470]), { seg: 8 }); }] as Prop[],
  high: [(s, a) => { poles(s, 2.2, 0xffc31f); cloth(s, a, "pump", 0.6); for (const x of [-0.8, 0, 0.8]) s.ball(x, 1.74, 0, 0.12, 0.12, 0.12, 0xffb000, { glow: 1, seg: 7 }); }] as Prop[],
  block: [
    (s) => { s.at(0, 0.1, 0, () => { s.box(0, 0, 0, 0.9, 1.5, 0.8, 0xf4f1ea); s.box(0, 1.0, 0.41, 0.84, 0.04, 0.02, DARK, { ink: 0 }); for (const y of [0.55, 1.12]) s.box(-0.34, y, 0.44, 0.06, 0.24, 0.06, 0x8f9aa0); s.box(0.12, 1.16, 0.42, 0.2, 0.16, 0.02, 0xffe14d, { ink: 0.5 }); }, 0.2, 0.1, 0.32); s.ball(0.1, 1.72, 0, 0.24, 0.16, 0.36, 0xf2a03d, { seg: 8 }); s.ball(0.12, 1.86, 0.3, 0.17, 0.16, 0.16, 0xf2a03d, { seg: 8 }); for (const m of [-1, 1]) s.cyl(0.12 + m * 0.09, 1.96, 0.3, 0.06, 0.12, 0xf2a03d, { r2: 0.01, seg: 5 }); }, // 漂流冰箱＋貓
    (s, a) => { s.at(0, 0.05, 0, () => scooter(s, a, {}), 0.9, 0.35, 0.35); s.cyl(0.4, 0.3, 0.4, 0.4, 0.2, DARK, { seg: 11 }); },
  ] as Prop[],
};
export const BLACKOUT = {
  low: [(s) => { for (const x of [-0.68, 0, 0.68]) { cone(s, x); s.ball(x, 0.78, 0, 0.09, 0.09, 0.09, 0xff5a1f, { glow: 1, seg: 6 }); } }, (s) => { for (let i = 0; i < 6; i++) { const x = -0.75 + i * 0.3, h = R(0.16, 0.34); s.cyl(x, 0, (i % 2) * 0.14, 0.08, h, 0xfff6e0, { seg: 7 }); s.cyl(x, h, (i % 2) * 0.14, 0.05, 0.16, 0xffb000, { r2: 0.005, seg: 5, glow: 1 }); } }] as Prop[],
  high: [(s, a) => { poles(s, 1.9, 0xffc31f); cloth(s, a, "tape", 0.28); for (const x of [-0.98, 0.98]) s.ball(x, 1.95, 0, 0.12, 0.12, 0.12, 0xff3b30, { glow: 1, seg: 7 }); s.box(0, 1.4, 0, 1.92, 0.08, 0.05, 0xff5a1f, { glow: 1 }); }] as Prop[],
  block: [(s, a) => { s.box(0, 0.1, 0, 1.4, 0.9, 0.8, 0xe4322b); for (const m of [-1, 1]) s.cyl(m * 0.6, 0.16, 0, 0.16, 0.9, DARK, { axis: "z", seg: 9 }); s.box(0, 1.0, 0, 1.3, 0.78, 0.08, 0xffffff, { faces: { pz: a.misc.outage, nz: a.misc.outage } }); for (const m of [-1, 1]) s.box(m * 0.72, 0.2, 0.42, 0.07, 1.6, 0.05, 0xffb000, { glow: 1, ink: 0.7 }); }] as Prop[], // 發電機＋公告
};
export const TRASH = {
  low: [(s) => { bag(s, 0x3aa0e0); s.at(-0.58, 0, 0.1, () => bag(s, 0xff8fb8), 0.6, 0, 0, 0.82); s.at(0.58, 0, -0.06, () => bag(s, 0x17904d), 1.2, 0, 0, 0.86); }] as Prop[],
  high: [(s, a) => { poles(s, 2.2, 0x17904d); cloth(s, a, "noTrash", 0.66, 1); }] as Prop[],
  block: [(s, a) => { for (let i = 0; i < 9; i++) s.at(R(-0.5, 0.5), i < 5 ? 0 : 0.6 + (i - 5) * 0.16, R(-0.3, 0.3), () => bag(s, pick([0x3aa0e0, 0xff8fb8, 0x17904d, 0x2a2633, 0xffd23f]), i > 5), i, 0, R(-0.4, 0.4), R(0.9, 1.2)); s.at(0.3, 1.0, 0.36, () => s.box(0, 0, 0, 0.7, 0.5, 0.05, 0x17904d, { faces: { pz: a.misc.recycle } }), 0.1, 0, 0.12); }] as Prop[],
};
