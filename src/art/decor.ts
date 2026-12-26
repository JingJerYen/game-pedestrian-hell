// 第二趟的街景佈置：疊在原本街屋上的一層，讓八關一眼就分得出來。只放在路的兩側和頭頂，不會擋路。
// 每一份都是一段 28 m 的幾何（z 從 0 到 -28）。
import type * as THREE from "three";
import { Sculpt } from "../gfx/sculpt";
import type { SignArt } from "./signs";
import { bag } from "./heavy";
import { CHUNK } from "./buildings";
import { LOW } from "./props";
import { MARKET, person, STORM } from "./props2";
import { ROAD } from "../tuning";

export type DecorKey = "school" | "market" | "fair" | "rail" | "storm" | "flood" | "dark" | "trash";
const DARK = 0x2a2633;
const R = (a: number, b: number): number => a + Math.random() * (b - a);
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
const LX = ROAD.left - 0.55, RX = ROAD.right - 1.15; // 左邊騎樓裡、右邊路肩
const each = (from: number, gap: [number, number], fn: (z: number, i: number) => void): void => { let i = 0; for (let z = from; z < CHUNK - 0.5; z += R(...gap)) fn(-z, i++); };
// 橫過馬路上空的一條線：中間會垂下來，沿路掛東西
function line(s: Sculpt, z: number, y: number, sag: number, n: number, hang: (x: number, y: number, i: number) => void): void {
  const a = ROAD.left - 0.2, w = ROAD.right - ROAD.left + 0.4, at = (u: number): number => y - Math.sin(u * Math.PI) * sag;
  for (let i = 0; i < 8; i++) { const u = i / 8, v = (i + 1) / 8, x0 = a + w * u, x1 = a + w * v; s.face([x0, at(u) - 0.03, z], [x1, at(v) - 0.03, z], [x1, at(v) + 0.03, z], [x0, at(u) + 0.03, z], DARK); }
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; hang(a + w * u, at(u), i); }
}
const folk = (s: Sculpt, x: number, z: number, ry: number, kid = false): void => { s.at(x, 0, z, () => person(s, 0, 0, { shirt: pick([0xff8fb8, 0x3a6ec2, 0xffd23f, 0x2fa38f, 0xffffff]), pants: pick([0x3b3f55, 0x24468f, 0x4a3a6a]), hat: kid ? 0xffd21f : undefined, h: kid ? 0.7 : 1, arms: pick(["up", "down", "push"] as const), lite: true }), ry); };
const post = (s: Sculpt, x: number, z: number, h: number, c = 0x8a6a45): void => { s.cyl(x, 0, z, 0.05, h, c, { seg: 5, ink: 0.8 }); };

const DRAW: Record<DecorKey, (s: Sculpt, a: SignArt, k: number) => void> = {
  school(s, a) {
    for (const z of [-6, -20]) line(s, z, 8.2, 1.0, 15, (x, y, i) => s.face([x - 0.02, y - 0.62, z], [x + 0.02, y - 0.62, z], [x + 0.34, y, z], [x - 0.34, y, z], [0xe4322b, 0xffd23f, 0x2fb8a0, 0x3a6ec2, 0xffffff][i % 5], { ink: 0.7 })); // 運動會的三角旗
    each(1.5, [2.2, 3.6], (z, i) => folk(s, LX, z, Math.PI / 2, i % 2 === 0)); each(2, [4, 6], (z) => { folk(s, RX, z, -Math.PI / 2); folk(s, RX + 0.1, z - 0.6, -Math.PI / 2, true); });
    for (const z of [-9, -23]) { post(s, ROAD.oppRight + 0.2, z, 2.9, 0xdfe3e6); s.box(ROAD.oppRight + 0.2, 1.8, z + 0.06, 0.86, 1.0, 0.06, 0xffd21f, { faces: { pz: a.misc.slow }, ink: 1.1 }); }
  },
  market(s, a) {
    const tarp = (x0: number, x1: number, y0: number, y1: number, z: number, d: number, c: number): void => { for (let i = 0; i < 6; i++) { const u = z - (i * d) / 6, v = z - ((i + 1) * d) / 6, col = i % 2 ? 0xffffff : c; s.face([x0, y0, u], [x1, y1, u], [x1, y1, v], [x0, y0, v], col); s.face([x1, y1 - 0.02, u], [x0, y0 - 0.02, u], [x0, y0 - 0.02, v], [x1, y1 - 0.02, v], col); } s.box((x0 + x1) / 2, Math.min(y0, y1) - 0.04, z, Math.abs(x1 - x0), 0.05, 0.05, DARK, { ink: 0 }); };
    each(0.6, [4.4, 5.2], (z, i) => { const c = [0xe4322b, 0x3a6ec2, 0x17904d, 0xff8a1f][i % 4]; tarp(ROAD.left, ROAD.left + 0.95, 3.5, 2.95, z, 3.9, c); tarp(ROAD.right - 2.3, ROAD.right, 2.7, 3.4, z - 0.8, 3.9, [0x3a6ec2, 0xff8a1f, 0xe4322b][i % 3]); for (const q of [0.4, 1.7, 3]) { s.box(ROAD.left + 0.7, 2.55, z - q, 0.03, 0.4, 0.03, DARK, { ink: 0 }); s.ball(ROAD.left + 0.7, 2.5, z - q, 0.13, 0.15, 0.13, 0xfff3b0, { glow: 1, seg: 7 }); } s.box(ROAD.right - 2.2, 0, z - 0.9, 0.06, 2.7, 0.06, 0xdfe3e6, { ink: 0.7 }); });
    each(0.8, [1.6, 2.2], (z) => MARKET.crate(s, RX - 0.35, z, pick([[0x7cc64a, 0xb6e06a], [0xff8a1f, 0xffc72e], [0xe4322b, 0xff6a5c], [0x8a5ad0, 0xb06ad1]]))); each(2, [3, 5], (z) => folk(s, RX + 0.6, z, -Math.PI / 2));
    each(3, [7, 9], (z) => { s.at(ROAD.right - 2.35, 1.5, z, () => s.panel(0, 0, 0.02, 1.1, 0.58, pick([a.misc.cheap, a.misc.fresh]), { ink: 1 }), -0.5); });
    line(s, -14, 8.0, 0.9, 11, (x, y) => s.ball(x, y - 0.24, -14, 0.17, 0.2, 0.17, 0xfff3b0, { glow: 1, seg: 7 }));
  },
  fair(s, a) {
    for (const z of [-3, -12, -21]) line(s, z, 8.1, 1.1, 9, (x, y, i) => { s.ball(x, y - 0.5, z, 0.34, 0.4, 0.34, i % 3 ? 0xe4322b : 0xffb000, { glow: 1, seg: 7 }); s.box(x, y - 1.2, z, 0.08, 0.34, 0.08, 0xffc53a, { ink: 0.5 }); });
    each(2, [4.6, 5.4], (z) => { for (const x of [ROAD.left + 0.02, ROAD.oppRight + 0.2]) { post(s, x, z, 3.4, 0xb51a22); s.box(x + 0.32, 2.3, z, 0.62, 0.86, 0.04, 0xffcf3f, { faces: { pz: a.misc.ling, nz: a.misc.ling }, ink: 1 }); } });
    each(1, [1.8, 3], (z) => folk(s, LX, z, Math.PI / 2)); each(1.5, [1.8, 3], (z) => folk(s, RX, z, -Math.PI / 2));
    for (let i = 0; i < 130; i++) { const x = R(ROAD.left + 0.2, 7.6), z = -R(0, CHUNK), q = R(0.05, 0.13), t = R(0, 3); const p = (u: number): [number, number, number] => [x + Math.cos(t + u) * q, 0.014, z - Math.sin(t + u) * q]; s.face(p(0), p(1.4), p(3.1), p(4.6), i % 6 ? 0xd3262c : 0xffcf3f); } // 滿地炮屑
  },
  rail(s, a) {
    each(1, [6, 8], (z) => { post(s, ROAD.oppRight + 0.2, z, 2.6, 0xffc31f); s.box(ROAD.oppRight + 0.2, 1.7, z + 0.06, 1.3, 0.5, 0.05, 0xffffff, { faces: { pz: a.misc.stopLook }, glow: 0.6 }); });
    for (let z = 0; z < CHUNK; z += 2) { s.box(ROAD.right - 0.15, 0, -z, 0.12, 1.1, 0.12, 0x8d8577, { ink: 0.8 }); } for (const y of [0.45, 0.9]) s.box(ROAD.right - 0.15, y, -CHUNK / 2, 0.05, 0.1, CHUNK, 0xffc31f, { ink: 0.6 });
  },
  storm(s, a) {
    each(1.5, [3.4, 5], (z, i) => { s.at(i % 2 ? RX - 0.2 : ROAD.left - 0.7, 0, z, () => STORM.low[i % 3](s, a), R(-0.6, 0.6)); });
    for (const z of [-7, -19]) { s.at(ROAD.right - 1.7, 0, z, () => { s.cyl(0, 0, 0, 0.16, 5.4, 0x7a5a3a, { r2: 0.1, seg: 7 }); for (let i = 0; i < 9; i++) s.ball(R(-0.9, 0.9), 5.2 + R(-0.5, 0.9), R(-0.9, 0.9), 0.8, 0.55, 0.8, pick([0x3f8c4e, 0x5aa84a, 0x2f7a4a]), { seg: 7 }); }, 0, 0, 0.5); } // 被吹彎的路樹
    for (const z of [-3, -16]) { s.box(ROAD.left - 0.4, 4.4, z, 0.06, 1.4, 0.06, DARK, { ink: 0 }); s.at(ROAD.left + 0.1, 3.9, z, () => s.box(0, 0, 0, 1.5, 0.5, 0.14, 0x3b3946, { faces: { pz: pick(a.shops).h, nz: pick(a.shops).h }, glow: 0.8 }), 0, 0, -0.5); } // 掛在半空的招牌
  },
  flood(s, a) {
    each(0.6, [2.4, 3.2], (z) => { for (const [dz, y] of [[-0.5, 0.2], [0, 0.2], [0.5, 0.2], [-0.25, 0.48], [0.25, 0.48]] as const) s.ball(ROAD.left - 0.12, y, z + dz, 0.24, 0.18, 0.34, pick([0xd9b98a, 0xc9a470]), { seg: 7 }); });
    for (const [x, z, ry] of [[ROAD.left + 0.06, -8, Math.PI / 2], [ROAD.right - 0.06, -20, -Math.PI / 2]] as const) s.at(x, 0, z, () => { s.panel(0, 3.7, 0, 2.6, 1.3, a.misc.help, { ink: 1.2 }); }, ry);
    each(1.4, [3, 4.4], (z, i) => { const x = RX + R(-0.5, 0.3); if (i % 3 === 0) { s.ball(x, 0.5, z, 0.42, 0.3, 0.5, 0xffd21f, { seg: 9 }); s.ball(x, 0.92, z + 0.26, 0.27, 0.26, 0.26, 0xffd21f, { seg: 9 }); s.box(x, 0.84, z + 0.52, 0.22, 0.08, 0.2, 0xff8a1f); for (const m of [-1, 1]) s.ball(x + m * 0.12, 0.98, z + 0.48, 0.04, 0.05, 0.03, DARK, { seg: 5, ink: 0 }); } else if (i % 3 === 1) s.at(x, 0.12, z, () => s.box(0, 0, 0, 0.8, 0.6, 0.7, 0xc98f5e), R(0, 1), 0.2, 0.15); else s.at(x, 0.1, z, () => s.cyl(0, 0, 0, 0.42, 0.24, DARK, { seg: 11 }), 0, 0.2, 0.2); }); // 小鴨、紙箱、輪胎
  },
  dark(s, a) {
    each(1, [1.5, 2.6], (z, i) => { const l = i % 2 === 0, x = l ? ROAD.left + 0.03 : ROAD.right - 0.03, y = R(4, 9.5); s.box(x, y, z, 0.05, 0.34, 0.24, 0xffb84a, { glow: 1, ink: 0 }); s.box(x, y + 0.34, z, 0.05, 0.14, 0.09, 0xfff3b0, { glow: 1, ink: 0 }); }); // 窗邊的蠟燭
    each(2, [4, 6], (z, i) => { const x = i % 2 ? RX : LX; for (const m of [-0.08, 0.08]) s.ball(x, R(0.3, 0.36), z + m, 0.045, 0.05, 0.045, 0xb6ff4a, { glow: 1, seg: 6, ink: 0 }); }); // 貓的眼睛
    for (const z of [-10, -24]) { post(s, ROAD.left + 0.08, z, 2.2); s.box(ROAD.left + 0.08, 1.2, z + 0.06, 0.9, 0.7, 0.04, 0xffffff, { faces: { pz: a.misc.outage } }); }
  },
  trash(s, a) {
    each(0.6, [1.0, 1.7], (z) => { for (const x of [ROAD.left - 0.35, RX, RX - 0.7]) s.at(x + R(-0.2, 0.2), 0, z, () => bag(s, pick([0x3aa0e0, 0xff8fb8, 0x17904d, 0x2a2633, 0xffd23f]), true), R(0, 6), 0, 0, R(0.8, 1.4)); if (Math.random() < 0.4) s.at(RX, 0.6, z, () => bag(s, 0x3aa0e0, true), 0, 0.2, 0.2); });
    for (const z of [-7, -21]) { post(s, ROAD.oppRight - 0.1, z, 2.8); s.box(ROAD.oppRight - 0.1, 1.8, z + 0.06, 2.0, 0.5, 0.05, 0xffffff, { faces: { pz: a.misc.noTrash }, glow: 1 }); } s.at(RX, 0, -14, () => LOW[4](s, a), 0.6);
  },
};
export const buildDecor = (a: SignArt, k: DecorKey, v: number): THREE.BufferGeometry => { const s = new Sculpt(); DRAW[k](s, a, v); return s.build(); };
