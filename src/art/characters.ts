// 主角們：頭大身小的公仔比例，每個人由頭／身／手／大腿／小腿幾塊組成，動作全用程式擺。
// 角色面向 -z（跑的方向），所以鏡頭平常看到的是「背面」——背後的字和配件才是重點。
import * as THREE from "three";
import { Sculpt } from "../gfx/sculpt";
import { makeToon, shadowMat, type ToonMat } from "../gfx/toon";
import { haloMat } from "../gfx/halo";
import type { SignArt } from "./signs";

const SKIN = 0xffcfa3, DARK = 0x2a2633, WHITE = 0xffffff;
type Part = (s: Sculpt, m: number) => void;
interface Spec { head: Part; torso: Part; arm: Part; thigh: Part; shin: Part; extra?: Part; seated?: boolean; push?: boolean }

const face = (s: Sculpt): void => { // 正面（-z）：標題畫面轉過來時看得到
  for (const m of [-1, 1]) { s.ball(m * 0.13, 0.3, -0.31, 0.045, 0.065, 0.03, DARK, { seg: 7, ink: 0 }); s.ball(m * 0.21, 0.2, -0.27, 0.05, 0.03, 0.02, 0xff9a8a, { seg: 6, ink: 0 }); s.ball(m * 0.34, 0.28, 0, 0.06, 0.08, 0.06, SKIN, { seg: 6 }); s.box(m * 0.13, 0.41, -0.32, 0.11, 0.03, 0.03, DARK, { ink: 0 }); }
  s.box(0, 0.14, -0.325, 0.1, 0.035, 0.02, 0xb5402c, { ink: 0 });
};
const skull = (s: Sculpt, c = SKIN): void => { s.ball(0, 0.28, 0, 0.35, 0.34, 0.33, c, { seg: 14 }); s.cyl(0, -0.1, 0, 0.1, 0.14, c, { seg: 7, ink: 0 }); };
const limbArm = (sleeve: number, skin = SKIN, len = 0.13): Part => (s) => { s.box(0, -len - 0.04, 0, 0.16, len + 0.07, 0.17, sleeve); s.box(0, -0.3, 0, 0.115, 0.2, 0.12, skin, { ink: 0.9 }); s.at(0, -0.29, 0, () => { s.box(0, -0.04, -0.13, 0.11, 0.11, 0.3, skin, { ink: 0.9 }); s.ball(0, 0.01, -0.3, 0.085, 0.085, 0.085, skin, { seg: 8 }); }); };
const slipper: Part = (s) => { s.box(0, -0.29, 0, 0.12, 0.27, 0.12, SKIN); s.box(0, -0.36, -0.07, 0.17, 0.065, 0.36, WHITE); s.box(0, -0.3, -0.13, 0.18, 0.07, 0.12, 0x2468d8); }; // 藍白拖
const shoe = (c: number, pants: number): Part => (s) => { s.box(0, -0.28, 0, 0.14, 0.27, 0.14, pants); s.box(0, -0.37, -0.06, 0.17, 0.12, 0.34, c); };
const kaso = (a: SignArt, s: Sculpt, x: number): void => { s.at(x, -0.36, -0.28, () => { s.box(0, -0.52, 0, 0.13, 0.42, 0.44, WHITE, { faces: { px: a.misc.kaso, nx: a.misc.kaso, pz: a.misc.kaso, nz: a.misc.kaso } }); s.box(0, -0.12, 0, 0.03, 0.16, 0.24, 0x1f57b5, { ink: 0.7 }); }); };

function specs(a: SignArt): Record<string, Spec> {
  return {
    boy: {
      head: (s) => { skull(s); face(s); s.ball(0, 0.33, 0.03, 0.375, 0.36, 0.36, 0x2b2230, { yMin: 0.02, seg: 14 }); s.ball(0, 0.3, 0.13, 0.35, 0.3, 0.27, 0x2b2230, { seg: 12 }); for (const [x, z, r] of [[-0.1, -0.05, -0.4], [0.05, 0.05, 0.2], [0.14, 0.12, 0.6]] as const) s.at(x, 0.62, z, () => s.cyl(0, 0, 0, 0.07, 0.2, 0x2b2230, { r2: 0.005, seg: 5 }), 0, 0.2, -r); },
      torso: (s) => { s.box(0, -0.02, 0, 0.5, 0.52, 0.29, WHITE, { taper: [0.86, 0.9] }); s.panel(0, 0.12, 0.158, 0.38, 0.27, a.misc.borrow); s.box(0, -0.12, 0, 0.5, 0.17, 0.31, 0x2f6fc4); for (const m of [-1, 1]) s.ball(m * 0.2, 0.44, 0, 0.11, 0.1, 0.12, SKIN, { seg: 7 }); },
      arm: (s, m) => { limbArm(SKIN)(s, m); if (m > 0) kaso(a, s, 0.08); }, thigh: (s) => s.box(0, -0.29, 0, 0.21, 0.32, 0.23, 0x2f6fc4), shin: slipper,
    },
    granny: {
      head: (s) => { skull(s, 0xf4c09a); face(s); for (let i = 0; i < 15; i++) { const t = i * 2.4, y = 0.62 - (i / 15) * 0.42, r = 0.13 + Math.sqrt(1 - ((y - 0.28) / 0.38) ** 2 || 0) * 0.22; const z = Math.sin(t) * r + 0.06; if (z > -0.2 || y > 0.5) s.ball(Math.cos(t) * r, y, z, 0.14, 0.13, 0.14, i % 3 ? 0x8a5fa8 : 0xa67cc0, { seg: 7 }); } s.box(0, 0.27, -0.33, 0.4, 0.03, 0.02, 0xe4322b, { ink: 0 }); },
      torso: (s) => { s.box(0, -0.04, 0, 0.56, 0.54, 0.36, WHITE, { taper: [0.82, 0.86], faces: { pz: a.misc.cloth, nz: a.misc.cloth, px: a.misc.cloth, nx: a.misc.cloth } }); s.box(0, -0.13, 0, 0.54, 0.16, 0.35, 0x4a3a6a); },
      arm: (s, m) => { limbArm(0xd8262c, 0xf4c09a, 0.16)(s, m); kaso(a, s, m * 0.08); }, thigh: (s) => s.box(0, -0.29, 0, 0.21, 0.32, 0.22, 0x4a3a6a), shin: shoe(DARK, 0x4a3a6a),
    },
    kid: {
      head: (s) => { skull(s); face(s); s.ball(0, 0.36, 0.02, 0.39, 0.34, 0.38, 0xffd21f, { yMin: 0.05, seg: 14 }); s.cyl(0, 0.36, 0.0, 0.5, 0.05, 0xffd21f, { seg: 16 }); s.ball(0, 0.24, 0.1, 0.34, 0.2, 0.26, 0x2b2230, { seg: 10 }); s.ball(0, 0.71, 0.02, 0.05, 0.04, 0.05, 0xff8a1f, { seg: 6 }); },
      torso: (s) => { s.box(0, -0.02, 0, 0.46, 0.5, 0.28, WHITE, { taper: [0.86, 0.9] }); s.box(0, -0.12, 0, 0.46, 0.17, 0.3, 0x24468f); s.box(0, 0.0, 0.27, 0.5, 0.52, 0.26, 0xe4322b, { faces: { pz: a.misc.school }, taper: [0.92, 0.9] }); for (const m of [-1, 1]) s.box(m * 0.17, 0.06, -0.15, 0.07, 0.42, 0.03, 0xe4322b, { ink: 0.7 }); },
      arm: (s, m) => limbArm(WHITE)(s, m), thigh: (s) => { s.box(0, -0.2, 0, 0.2, 0.22, 0.22, 0x24468f); s.box(0, -0.3, 0, 0.12, 0.12, 0.12, SKIN, { ink: 0.8 }); }, shin: (s) => { s.box(0, -0.2, 0, 0.12, 0.19, 0.12, SKIN); s.box(0, -0.3, 0, 0.13, 0.12, 0.13, WHITE); s.box(0, -0.38, -0.05, 0.17, 0.11, 0.33, 0x2fa38f); },
    },
    stroller: {
      push: true,
      head: (s) => { skull(s); face(s); s.ball(0, 0.33, 0.04, 0.385, 0.37, 0.37, 0x6a3a22, { yMin: -0.05, seg: 14 }); s.ball(0, 0.26, 0.14, 0.35, 0.34, 0.26, 0x6a3a22, { seg: 12 }); s.ball(0, 0.5, 0.4, 0.13, 0.13, 0.12, 0xffd23f, { seg: 8 }); s.ball(0, 0.28, 0.52, 0.13, 0.28, 0.13, 0x6a3a22, { seg: 8 }); },
      torso: (s) => { s.box(0, -0.02, 0, 0.48, 0.52, 0.28, 0xff7a59, { taper: [0.86, 0.9] }); s.box(0, 0.12, 0.146, 0.36, 0.09, 0.01, WHITE, { ink: 0 }); s.box(0, 0.28, 0.14, 0.36, 0.09, 0.012, WHITE, { ink: 0 }); s.box(0, -0.12, 0, 0.48, 0.16, 0.3, 0x3b5a8f); },
      arm: limbArm(0xff7a59), thigh: (s) => s.box(0, -0.29, 0, 0.19, 0.32, 0.21, 0x3b5a8f), shin: shoe(WHITE, 0x3b5a8f),
      extra: (s) => s.at(0, 0, -1.05, () => { // 嬰兒車
        for (const x of [-0.27, 0.27]) for (const z of [-0.32, 0.28]) s.cyl(x, 0.14, z, 0.14, 0.09, DARK, { axis: "x", seg: 9 });
        s.box(0, 0.3, 0, 0.52, 0.34, 0.8, 0x2fa38f, { taper: [1.1, 1.06] }); s.ball(0, 0.64, -0.12, 0.34, 0.4, 0.42, 0xffd23f, { yMin: 0.02, seg: 12 }); s.ball(0, 0.72, 0.2, 0.17, 0.17, 0.17, SKIN, { seg: 9 }); s.ball(0, 0.79, 0.22, 0.18, 0.13, 0.17, 0xff8fb8, { yMin: 0, seg: 9 });
        for (const x of [-0.24, 0.24]) s.at(x, 0.5, 0.34, () => s.box(0, 0, 0, 0.05, 0.62, 0.05, 0x8f9aa0), 0, 0.62); s.cyl(0, 1.0, 0.72, 0.035, 0.56, DARK, { axis: "x", seg: 6 });
      }),
    },
    wheelchair: {
      seated: true,
      head: (s) => { skull(s, 0xe8b48a); face(s); s.ball(0, 0.34, 0.03, 0.37, 0.35, 0.36, 0x3a2a22, { yMin: 0.05, seg: 14 }); s.ball(0, 0.32, 0.12, 0.34, 0.26, 0.26, 0x3a2a22, { seg: 12 }); s.cyl(0, 0.3, 0, 0.39, 0.09, 0xe4322b, { axis: "x", seg: 14, r2: 0.39, ink: 0 }); for (const m of [-1, 1]) s.cyl(m * 0.37, 0.28, 0, 0.13, 0.09, 0xe4322b, { axis: "x", seg: 10 }); },
      torso: (s) => { s.box(0, -0.02, 0, 0.5, 0.52, 0.3, 0x17904d, { taper: [0.88, 0.9] }); s.box(0, 0.42, 0.12, 0.34, 0.14, 0.16, 0x127a40); },
      arm: limbArm(0x17904d, 0xe8b48a, 0.18), thigh: (s) => s.box(0, -0.32, 0, 0.19, 0.34, 0.2, 0x3b3f55), shin: shoe(0xf2a03d, 0x3b3f55),
      extra: (s) => { s.box(0, 0.44, 0.04, 0.56, 0.09, 0.56, DARK); s.box(0, 0.52, 0.33, 0.56, 0.56, 0.07, 0x24212b, { faces: { pz: a.misc.borrow } }); for (const m of [-1, 1]) { s.box(m * 0.26, 0.98, 0.42, 0.06, 0.06, 0.24, DARK); s.box(m * 0.29, 0.66, 0.02, 0.07, 0.06, 0.5, 0x8f9aa0); s.cyl(m * 0.24, 0.1, -0.52, 0.1, 0.07, DARK, { axis: "x", seg: 8 }); s.box(m * 0.12, 0.12, -0.56, 0.2, 0.05, 0.22, 0x8f9aa0); } },
    },
    greenman: (() => { const G = 0x2dff9b, o = { glow: 1 }; return {
      head: (s: Sculpt) => { s.ball(0, 0.28, 0, 0.31, 0.31, 0.31, G, { seg: 12, ...o }); s.cyl(0, 0.44, 0, 0.5, 0.07, 0x9dffd2, { seg: 16, ...o }); s.cyl(0, 0.5, 0, 0.31, 0.26, G, { r2: 0.27, seg: 14, ...o }); s.cyl(0, 0.5, 0, 0.32, 0.08, 0x0b7a4a, { r2: 0.31, seg: 14, ink: 0 }); },
      torso: (s: Sculpt) => s.box(0, -0.12, 0, 0.5, 0.64, 0.32, G, { taper: [0.86, 0.9], ...o }), arm: (s: Sculpt) => { s.box(0, -0.3, 0, 0.17, 0.36, 0.18, G, o); s.box(0, -0.34, -0.14, 0.16, 0.16, 0.38, G, o); s.ball(0, -0.26, -0.34, 0.13, 0.13, 0.13, 0x9dffd2, { seg: 8, ...o }); },
      thigh: (s: Sculpt) => s.box(0, -0.3, 0, 0.23, 0.34, 0.24, G, o), shin: (s: Sculpt) => { s.box(0, -0.3, 0, 0.18, 0.3, 0.19, G, o); s.box(0, -0.38, -0.08, 0.24, 0.14, 0.42, 0x9dffd2, o); },
    }; })(),
  };
}

export type Pose = "run" | "jump" | "slide" | "idle" | "fly" | "wave";
export class Rig {
  readonly root = new THREE.Group();
  readonly mat: ToonMat = makeToon();
  private readonly body = new THREE.Group();
  private readonly head: THREE.Group; private readonly torso: THREE.Group;
  private readonly arms: THREE.Group[] = []; private readonly thighs: THREE.Group[] = []; private readonly shins: THREE.Group[] = [];
  private wheels: THREE.Group[] = [];
  private phase = 0;
  private readonly sp: Spec;
  constructor(id: string, art: SignArt) {
    const sp = this.sp = specs(art)[id];
    const part = (f: Part, m: number, x: number, y: number, z: number, parent: THREE.Object3D): THREE.Group => {
      const s = new Sculpt(); f(s, m); const g = s.build(), grp = new THREE.Group(); grp.position.set(x, y, z);
      const a = new THREE.Mesh(g, this.mat), b = new THREE.Mesh(g, shadowMat), c = new THREE.Mesh(g, haloMat); b.renderOrder = 1; c.renderOrder = -1;
      for (const o of [a, b, c]) { o.frustumCulled = false; grp.add(o); }
      parent.add(grp); return grp;
    };
    this.root.add(this.body);
    const hip = 0.68;
    this.torso = part(sp.torso, 0, 0, hip, 0, this.body); this.head = part(sp.head, 0, 0, 0.55, 0, this.torso);
    for (const m of [-1, 1]) {
      this.arms.push(part(sp.arm, m, m * 0.3, 0.45, 0, this.torso));
      const th = part(sp.thigh, m, m * 0.13, hip - 0.02, 0, this.body); this.thighs.push(th); this.shins.push(part(sp.shin, m, 0, -0.29, 0, th));
    }
    if (sp.extra) part(sp.extra, 0, 0, 0, 0, this.body);
    if (sp.seated) for (const m of [-1, 1]) this.wheels.push(part((s) => { s.cyl(0, 0, 0, 0.42, 0.08, DARK, { axis: "x", seg: 16 }); s.cyl(m * 0.01, 0, 0, 0.35, 0.085, 0xdfe3e6, { axis: "x", seg: 14, ink: 0.7 }); for (let i = 0; i < 3; i++) s.at(0, 0, 0, () => s.box(m * 0.03, -0.34, 0, 0.05, 0.68, 0.04, 0x6b7078, { ink: 0 }), 0, i * 1.047); }, m, m * 0.36, 0.42, 0.05, this.body));
  }
  // speed 影響步頻；k 是動作進度 0~1
  pose(mode: Pose, dt: number, speed: number, k = 0): void {
    this.phase += dt * (mode === "idle" || mode === "wave" ? 2.2 : 5.5 + speed * 0.72);
    const p = this.phase, s = Math.sin(p), c = Math.cos(p), T = this.thighs, S = this.shins, A = this.arms;
    const lerp = 1 - Math.exp(-dt * 22);
    const set = (o: THREE.Object3D, x: number, y = 0, z = 0): void => { o.rotation.x += (x - o.rotation.x) * lerp; o.rotation.y += (y - o.rotation.y) * lerp; o.rotation.z += (z - o.rotation.z) * lerp; };
    let bodyX = 0, bodyY = 0;
    if (this.sp.seated) {
      set(T[0], 1.45); set(T[1], 1.45); set(S[0], -1.25); set(S[1], -1.25); bodyY = -0.12; this.torso.position.y = 0.68; for (const th of T) th.position.y = 0.66;
      if (mode === "run") { set(A[0], 0.2 + s * 0.75, 0, -0.25); set(A[1], 0.2 + s * 0.75, 0, 0.25); set(this.torso, -0.16 - s * 0.12); set(this.head, 0.12); } else { set(A[0], 0.6, 0, -0.1); set(A[1], mode === "wave" ? 2.7 : 0.6, 0, mode === "wave" ? 0.3 + s * 0.3 : 0.1); set(this.torso, 0); set(this.head, 0); }
      for (const w of this.wheels) w.rotation.x -= (mode === "run" ? speed : 0) * dt * 2.2;
      this.body.children.forEach((g) => { if (this.wheels.includes(g as THREE.Group)) g.position.y = 0.42 + 0.12; });
    } else if (mode === "run") {
      set(T[0], s * 1.05 + 0.18); set(T[1], -s * 1.05 + 0.18); set(S[0], -0.35 - Math.max(0, -c) * 1.35); set(S[1], -0.35 - Math.max(0, c) * 1.35);
      if (this.sp.push) { set(A[0], 1.05, 0, 0.12); set(A[1], 1.05, 0, -0.12); } else { set(A[0], -s * 1.0, 0, -0.18); set(A[1], s * 1.0, 0, 0.18); }
      set(this.torso, -0.17, s * 0.16); set(this.head, 0.12, -s * 0.14, 0); bodyY = Math.abs(c) * 0.1 - 0.02;
    } else if (mode === "jump") {
      set(T[0], 1.5); set(T[1], 0.5); set(S[0], -1.7); set(S[1], -1.2); set(A[0], this.sp.push ? 1.05 : 2.5, 0, -0.5); set(A[1], this.sp.push ? 1.05 : 2.5, 0, 0.5); set(this.torso, -0.25); set(this.head, 0.3);
    } else if (mode === "slide") {
      set(T[0], 1.25); set(T[1], 0.95); set(S[0], -0.1); set(S[1], -0.9); set(A[0], -0.9, 0, -0.5); set(A[1], 1.0, 0, 0.7); set(this.torso, 0.75); set(this.head, -0.45); bodyY = -0.5; bodyX = 0.12;
    } else if (mode === "fly") {
      set(T[0], 1.2 + s, 0, -0.5); set(T[1], -0.6 - s, 0, 0.5); set(S[0], -1); set(S[1], -0.4); set(A[0], 2.6 + s, 0, -0.9); set(A[1], 2.2 - s, 0, 0.9); set(this.torso, 0.3); set(this.head, -0.4);
    } else {
      set(T[0], 0.02); set(T[1], -0.02); set(S[0], -0.04); set(S[1], -0.04); set(A[0], this.sp.push ? 1.05 : 0.1 + s * 0.05, 0, -0.12); set(A[1], mode === "wave" ? 2.8 : this.sp.push ? 1.05 : 0.1, 0, mode === "wave" ? 0.35 + Math.sin(p * 3) * 0.35 : 0.12); set(this.torso, 0, 0, 0); set(this.head, 0, 0, s * 0.05); bodyY = Math.abs(s) * 0.015;
    }
    void k; this.body.rotation.x += (bodyX - this.body.rotation.x) * lerp; this.body.position.y += (bodyY - this.body.position.y) * lerp;
  }
  halo(color: number): void { (haloMat.uniforms.uHalo.value as THREE.Color).setHex(color); }
}
