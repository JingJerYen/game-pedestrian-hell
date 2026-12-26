// 場上的一切會擋人／撞人／被撿的東西。
// 關鍵設計：每個物件的位置是「玩家跑了多遠」的函數，不是時間的函數——
//   z = -(d0 - dist) × (1 + k)，k = 車速 ÷ 跑速（靜物 k=0，後方來車 k<-1）
// 所以車一定在排好的那一點跟你交會，絆倒變慢也不會變成不公平的必死局面。
import * as THREE from "three";
import type { Library, ModelKey } from "../art/library";
import { Sculpt } from "../gfx/sculpt";
import { glowMat, shadowMat, toon } from "../gfx/toon";
import { LANES, TUNING } from "../tuning";
import type { DeathKind } from "../content";
import type { Spawn } from "./course";
import { LOOKS } from "./skins";

export type HState = "live" | "towed" | "smashed";
export interface Hazard {
  root: THREE.Group; a: THREE.Mesh; b: THREE.Mesh; door: THREE.Group; mark: THREE.Mesh; ticket: THREE.Mesh; hook: THREE.Mesh; band: THREE.Mesh;
  used: boolean; state: HState; t: number;
  d0: number; k: number; x: number; lane: number; lanes: number[]; hw: number; hl: number; y0: number; y1: number;
  death: DeathKind | null; // null = 靜物，撞到只會絆倒
  fine: "park" | "scooter" | "yield" | null; passed: boolean; horned: boolean; bumped: boolean;
  cross: { dir: number; turn: boolean; k: number } | null; doorSide: number; doorT: number; tossT: number; tossFrom: THREE.Vector3; ry: number;
  vx: number; vy: number; vz: number;
  from: number | null; pull: number; fall: boolean; flat: boolean; bob: number; off: number; // 從哪個 x 橫移過來、往哪邊切出來、從天上掉、水底的坑、浮在水上的幅度、轉彎車離交會點還有幾公尺（被拖吊要從原地吊走）
  train: { dir: number; tail: boolean; edge: number; k: number } | null; model: ModelKey | null;
}
interface Size { hw: number; hl: number; y0: number; y1: number }
const S = (hw: number, hl: number, y1: number, y0 = 0): Size => ({ hw, hl, y0, y1 });
const SIZES: Partial<Record<ModelKey, Size>> = {
  car: S(0.84, 1.85, 1.4), carH: S(0.84, 1.85, 1.4), taxi: S(0.84, 1.85, 1.4), van: S(0.86, 2.0, 1.95), truck: S(0.84, 2.15, 1.85), bus: S(1.0, 3.6, 2.9), busH: S(1.0, 3.6, 2.9),
  scooterFood: S(0.34, 0.85, 1.7), scooterUncle: S(0.34, 0.85, 1.7), scooterLady: S(0.34, 0.85, 1.7), scooterH: S(0.34, 0.85, 1.7), bicycle: S(0.3, 0.8, 1.6), scooterRow: S(0.86, 1.35, 1.05),
  low: S(0.85, 0.24, 0.55), lowWork: S(0.85, 0.24, 0.55), high: S(0.95, 0.14, 2.2, 0.95), highWork: S(0.95, 0.22, 2.2, 0.95), highNight: S(0.95, 0.4, 2.2, 0.95), block: S(0.72, 0.34, 3), stall: S(0.86, 0.5, 2.4), gravelPile: S(0.8, 0.6, 0.6),
  // 第二趟
  kinder: S(0.86, 2.0, 1.95), scooterMom: S(0.34, 0.85, 1.7), lowSchool: S(0.85, 0.24, 0.55), highSchool: S(0.95, 0.14, 2.2, 0.95), blockSchool: S(0.6, 0.4, 2),
  basket: S(0.6, 0.4, 0.6), lowMarket: S(0.85, 0.4, 0.55), highMarket: S(0.95, 0.2, 2.2, 0.95), cartGranny: S(0.55, 0.8, 1.7),
  cracker: S(0.85, 0.5, 0.45), highFair: S(0.95, 0.14, 2.4, 0.95), blockFair: S(0.7, 0.5, 2.4), dancer: S(0.62, 0.45, 3.2), sedan: S(1.75, 1.0, 3.2, 0.95),
  arm: S(2.1, 0.12, 1.25, 0.95), train: S(TUNING.train.length / 2, 1.35, 3.6),
  lowStorm: S(0.9, 0.3, 0.55), highStorm: S(0.95, 0.24, 2.2, 0.95), blockStorm: S(0.85, 0.4, 1.8),
  pit: S(0.8, 0.45, 0.35), sandbag: S(0.9, 0.3, 0.6), highFlood: S(0.95, 0.14, 2.2, 0.95), blockFlood: S(0.75, 0.6, 1.6), boat: S(0.7, 1.4, 1.7),
  lowDark: S(0.85, 0.24, 0.55), highDark: S(0.95, 0.14, 2.2, 0.95), blockDark: S(0.75, 0.45, 1.8),
  lowTrash: S(0.85, 0.4, 0.55), highTrash: S(0.95, 0.14, 2.2, 0.95), blockTrash: S(0.85, 0.7, 1.9), bag: S(0.75, 0.45, 0.6),
};
const PULL_HW = 1.62, PULL_X = 1.18; // 切出來的車停在兩道中間，兩條道都擋
const soft = (u: number): number => u * u * (3 - 2 * u);
// 轉彎的路線：方向盤慢慢打、慢慢回，車頭才不會突然一折。x／z 是彎道長 1 公尺時，從終點往回數的位置
const BEND = ((n: number) => { const x = [0], z = [0]; for (let i = 0; i < n; i++) { const a = (Math.PI / 2) * soft((i + 0.5) / n); x.push(x[i] + Math.cos(a) / n); z.push(z[i] + Math.sin(a) / n); } return { n, x, z, c: x[n] }; })(48);
const ease = (left: number, far: number, near: number): number => { const u = Math.max(0, Math.min(1, (far - left) / (far - near))); return soft(u); };
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

function bandGeo(): THREE.BufferGeometry { // 地上的紅色警示斜紋
  const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(12).map((_, i) => [1, 0.12, 0.1][i % 3]), 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(8).fill(0.25), 2)); return g;
}

export const makeBand = (): THREE.Mesh => { const m = new THREE.Mesh(bandGeo(), glowMat); m.frustumCulled = false; m.renderOrder = 2; return m; };

export class Hazards {
  readonly root = new THREE.Group();
  readonly list: Hazard[] = [];
  coins: { lane: number; d: number; y: number; got: boolean }[] = [];
  items: { kind: "charm" | "boba" | "incense" | "camera"; lane: number; d: number; mesh: THREE.Mesh }[] = [];
  private readonly coinMesh: THREE.InstancedMesh; private readonly itemPool: THREE.Mesh[] = [];
  private readonly doorGeo: THREE.BufferGeometry; private time = 0;
  constructor(private readonly lib: Library) {
    this.coinMesh = new THREE.InstancedMesh(lib.models.coin[0], toon, 110); this.coinMesh.frustumCulled = false; this.root.add(this.coinMesh);
    const s = new Sculpt(); s.box(0, 0.32, -0.55, 0.09, 1.0, 1.1, 0xf4f1ea); s.box(0.0, 1.0, -0.5, 0.1, 0.34, 0.9, 0x34506b, { ink: 0.8 }); s.box(0, 0.74, -0.95, 0.12, 0.06, 0.2, 0x2a2633); this.doorGeo = s.build();
    const band = bandGeo();
    for (let i = 0; i < 46; i++) {
      const root = new THREE.Group(), mk = (g: THREE.BufferGeometry | undefined, mat: THREE.Material): THREE.Mesh => { const m = new THREE.Mesh(g, mat); m.frustumCulled = false; root.add(m); return m; };
      const a = mk(undefined, toon), b = mk(undefined, shadowMat); b.renderOrder = 1;
      const door = new THREE.Group(); { const m = new THREE.Mesh(this.doorGeo, toon); m.frustumCulled = false; door.add(m); root.add(door); }
      const mark = mk(lib.models.violation[0], toon), ticket = mk(lib.models.ticket[0], toon), hook = mk(lib.models.hook[0], toon);
      const bd = new THREE.Mesh(band, glowMat); bd.frustumCulled = false; bd.renderOrder = 2; this.root.add(bd); bd.visible = false;
      root.visible = false; this.root.add(root);
      this.list.push({ root, a, b, door, mark, ticket, hook, band: bd, used: false, state: "live", t: 0, d0: 0, k: 0, x: 0, lane: 0, lanes: [], hw: 0, hl: 0, y0: 0, y1: 0, death: null, fine: null, passed: false, horned: false, bumped: false, cross: null, doorSide: 0, doorT: 0, tossT: 0, tossFrom: new THREE.Vector3(), ry: 0, vx: 0, vy: 0, vz: 0, from: null, pull: 0, fall: false, flat: false, bob: 0, off: 0, train: null, model: null });
    }
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(undefined, toon); m.frustumCulled = false; m.visible = false; this.root.add(m); this.itemPool.push(m); }
  }
  clear(): void { for (const h of this.list) this.free(h); this.coins = []; for (const i of this.items) i.mesh.visible = false; this.itemPool.push(...this.items.map((i) => i.mesh)); this.items = []; }
  // 還陽時把眼前清空，不要一睜眼又被撞
  clearAhead(dist: number, range: number): void { for (const h of this.list) if (h.used && h.d0 > dist - 6 && h.d0 < dist + range) this.free(h); }
  private free(h: Hazard): void { h.used = false; h.root.visible = false; h.band.visible = false; }

  private take(model: ModelKey, d: number, lane: number, k: number): Hazard | null {
    const h = this.list.find((q) => !q.used); if (!h) return null;
    const g = pick(this.lib.models[model]); h.a.geometry = h.b.geometry = g;
    Object.assign(h, { used: true, state: "live", t: 0, d0: d, k, x: LANES[lane], lane, lanes: [lane], death: null, fine: null, passed: false, horned: false, bumped: false, cross: null, doorSide: 0, doorT: 0, tossT: 0, ry: 0, from: null, pull: 0, fall: false, flat: model === "pit", bob: 0, off: 0, train: null, model, ...SIZES[model]! });
    h.root.visible = true; h.root.rotation.set(0, 0, 0); h.a.rotation.set(0, 0, 0); h.b.rotation.set(0, 0, 0); h.root.scale.setScalar(1); h.a.position.set(0, 0, 0); h.b.visible = true; h.door.visible = h.mark.visible = h.ticket.visible = h.hook.visible = h.band.visible = false; return h;
  }
  spawn(s: Spawn, speed: number): void {
    if (s.t === "coin") { this.coins.push({ lane: s.lane, d: s.d, y: s.y, got: false }); return; }
    if (s.t === "item") { const m = this.itemPool.pop(); if (!m) return; m.geometry = this.lib.models[s.kind][0]; m.visible = true; this.items.push({ kind: s.kind, lane: s.lane, d: s.d, mesh: m }); return; }
    if (s.t === "gust") return; // 強風歸 elements.ts 管
    const T = TUNING, look = LOOKS[s.court], K = look.skin;
    if (s.t === "static") {
      const model = s.kind === "pit" ? "pit" : pick(K[s.kind]), h = this.take(model, s.d, s.lane, 0); if (!h) return;
      if (s.kind === "scooters") h.fine = "park";
      if (s.kind === "park") {
        h.fine = "park"; h.ry = s.pull || Math.random() < 0.5 ? Math.PI : 0; h.a.rotation.y = h.b.rotation.y = h.ry;
        if (s.pull) { h.pull = s.door; h.lanes = [s.lane, s.lane + s.door]; h.death = "pull"; }
        else if (s.door && !["truck", "van", "kinder"].includes(model)) { h.doorSide = s.door; h.door.visible = true; }
      }
      if (s.from !== undefined) h.from = LANES[s.from]; h.fall = !!s.fall; if (look.water && s.kind === "block") h.bob = 0.12; return;
    }
    if (s.t === "wide") { const h = this.take(s.kind, s.d, s.lane, s.kind === "sedan" ? T.parade / speed : 0); if (h) { h.x = (LANES[s.lanes[0]] + LANES[s.lanes[1]]) / 2; h.lanes = [...s.lanes]; if (s.kind === "sedan") h.death = "parade"; else h.a.rotation.y = h.b.rotation.y = s.lanes[0] === 0 ? 0 : Math.PI; } return; }
    if (s.t === "train") { // 車身蓋住 edge 的一側；tail＝車尾剛好讓開，否則是車頭快要壓過來
      const h = this.take("train", s.d, s.free[0] === 0 ? 2 : 0, 0); if (!h) return; const left = s.free[0] === 0; // 活路在左半邊
      h.lanes = left ? [2, 3] : [0, 1]; h.death = "train"; h.a.rotation.y = h.b.rotation.y = 0;
      h.train = { dir: s.tail ? (left ? 1 : -1) : left ? -1 : 1, tail: s.tail, edge: 0, k: T.train.speed / speed }; return;
    }
    if (s.t === "move") {
      const v = s.kind === "car" ? T.car : s.kind === "bus" ? T.bus : s.kind === "rear" ? T.rear : s.kind === "parade" ? T.parade : T.scooter;
      const model: ModelKey = s.kind === "parade" ? "dancer" : s.kind === "bike" ? "bicycle" : pick(K[s.kind]), rear = s.kind === "rear", V = model === "boat" ? T.boat : v;
      const h = this.take(model, s.d, s.lane, rear ? -1 - V / speed : V / speed); if (!h) return;
      h.a.rotation.y = h.b.rotation.y = rear ? Math.PI : 0; h.death = model === "boat" ? "boat" : s.kind === "bike" ? "scooter" : s.kind; if (rear) h.fine = "scooter"; if (model === "boat") h.bob = 0.09; return;
    }
    const h = this.take(pick(K.cross), s.d, s.lanes[0], 0); if (!h) return;
    h.x = s.x; h.lanes = [...s.lanes]; h.cross = { dir: s.turn ? -1 : s.dir, turn: s.turn, k: T.cross / speed }; h.death = "turn"; h.fine = "yield"; [h.hw, h.hl] = [h.hl, h.hw];
  }
  toss(lane: number, d: number, from: THREE.Vector3, model: ModelKey = Math.random() < 0.7 ? "gravelPile" : "lowWork"): Hazard | null { const h = this.take(model, d, lane, 0); if (!h) return null; h.tossT = 0.6; h.tossFrom.copy(from); h.death = null; h.a.rotation.y = h.b.rotation.y = 0; return h; }

  // 目前位置：z（玩家座標系）
  zOf(h: Hazard, dist: number): number { return -(h.d0 - dist) * (1 + h.k); }

  update(dist: number, dt: number, onHorn: (h: Hazard) => void): void {
    this.time += dt; const blink = Math.floor(this.time * 7) % 2 === 0;
    for (const h of this.list) {
      if (!h.used) continue; const left = h.d0 - dist, r = h.root; h.t += dt;
      if (h.state === "towed") { const u = h.t / TUNING.report.towTime; h.hook.visible = true; if (u < 0.35) { h.hook.position.set(0, h.y1 + 1.2 + (1 - u / 0.35) * 9, 0); } else { const w = (u - 0.35) / 0.65; r.position.y = w * w * 26; r.rotation.z = Math.sin(h.t * 9) * 0.16; r.rotation.y += dt * 2.5; h.b.visible = false; } r.position.z = -left * (1 + h.k * 0.25) + h.off; if (u > 1.05) this.free(h); continue; }
      if (h.state === "smashed") { r.position.x += h.vx * dt; r.position.y += h.vy * dt; r.position.z += h.vz * dt; h.vy -= 16 * dt; r.rotation.x += dt * 7; r.rotation.z += dt * 5 * Math.sign(h.vx); h.b.visible = false; if (h.t > 1.5) this.free(h); continue; }
      let z = this.zOf(h, dist);
      if (h.cross) { // 切過斑馬線：直線穿越，或從車道轉進來。一路等速開走，不停；碰得到你的那一小段已經轉正，所以不會掃到旁邊的活路
        const c = h.cross, s = -left * c.k; z = -left; let x = h.x + c.dir * s, ry = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2, roll = 0;
        if (c.turn) { const T = TUNING.turn, len = T.size / BEND.c, end = T.from - T.size, back = h.x - end - s; // back：離彎道終點還有幾公尺
          if (back > 0) { const w = Math.min(1, back / len), i = w * BEND.n, j = Math.min(BEND.n - 1, Math.floor(i)), f = i - j; x = end + len * (BEND.x[j] + (BEND.x[j + 1] - BEND.x[j]) * f); z -= len * (BEND.z[j] + (BEND.z[j + 1] - BEND.z[j]) * f) + Math.max(0, back - len); ry += (Math.PI / 2) * soft(w); roll = -T.roll * 4 * w * (1 - w); } }
        h.off = z + left; r.rotation.z = roll;
        r.position.set(x, 0, z); r.rotation.y = ry;
        h.band.visible = left > -1 && left < 34; h.band.position.set(h.x, 0.05, -left); const p = 0.55 + 0.45 * Math.sin(this.time * 13); h.band.scale.set(4.6, 1, 2.0 * p + 0.5);
      } else {
        let x = h.x; if (h.k < -1 && left < 0) x += Math.min(1, -left / 9) * (2.2 - h.x); // 後方機車超過你之後鑽回車陣
        if (h.from !== null) { // 菜籃車／攤車：從隔壁道橫移過來，紅框標出它要停的地方
          const u = ease(left, TUNING.slideFar, TUNING.slideNear); x = h.from + (h.x - h.from) * u; r.rotation.y = (h.x > h.from ? 1 : -1) * Math.sin(u * Math.PI) * 0.7; r.rotation.z = u > 0 && u < 1 ? Math.sin(this.time * 22) * 0.04 : 0;
          this.frame(h, left, TUNING.slideFar + 5, h.x, 1.9);
        }
        if (h.pull) { // 並排的車切出來：先閃方向燈，再斜著插進隔壁道
          const u = ease(left, TUNING.pullFar, TUNING.pullNear), wait = left < TUNING.pullFar + 9 && u <= 0 && blink; x += h.pull * PULL_X * u + (wait ? h.pull * 0.1 : 0); r.rotation.y = h.pull * -0.5 * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.72); h.hw = 0.84 + (PULL_HW - 0.84) * u;
          this.frame(h, left, TUNING.pullFar + 9, h.x + h.pull * 2.2, 1.9); if (u <= 0 && !blink) h.band.visible = false;
        }
        r.position.set(x, h.bob ? Math.sin(this.time * 2.4 + h.d0) * h.bob : 0, z);
        if (h.fall) { const u = ease(left, TUNING.fallFar, TUNING.fallNear); r.position.y = (1 - u * u) * TUNING.fallHeight; r.rotation.set((1 - u) * 5, 0, (1 - u) * 3); h.b.visible = u > 0; this.frame(h, left, TUNING.fallFar + 8, h.x, 1.2 + u * 0.8); }
        if (h.flat) { r.rotation.y = this.time * 1.6; const k = ease(left, TUNING.pitSee, TUNING.pitSee * 0.7); r.scale.set(k, 1, k); }
        if (h.model === "dancer") { r.rotation.z = Math.sin(this.time * 7 + h.d0) * 0.1; r.position.y = Math.abs(Math.sin(this.time * 7 + h.d0)) * 0.16; } else if (h.model === "sedan") { r.rotation.z = Math.sin(this.time * 6) * 0.05; r.position.y = Math.abs(Math.sin(this.time * 6)) * 0.1; }
        if (h.train) this.railroad(h, h.train, left);
        if (h.tossT > 0) { h.tossT -= dt; const u = 1 - Math.max(0, h.tossT) / 0.6; r.position.x = h.tossFrom.x + (h.x - h.tossFrom.x) * u; r.position.y = (1 - u) * h.tossFrom.y + Math.sin(u * Math.PI) * 3; r.rotation.x = (1 - u) * 6; h.band.visible = true; h.band.position.set(h.x, 0.05, z); h.band.scale.set(1.9, 1, 1.9); } else if (h.band.visible && !h.train && h.from === null && !h.pull && !h.fall) { h.band.position.z = z; if (left < 4) h.band.visible = false; }
        if (h.doorSide) { // 門殺：先閃黃燈，再甩開
          if (left < TUNING.doorTrigger) h.doorT = Math.min(1, h.doorT + dt / TUNING.doorTime); const crack = left < 26 && blink ? 0.12 : 0; const o = Math.max(h.doorT, crack) * 1.35, sd = h.doorSide; h.door.position.set(sd * 0.88, 0, 0.55); h.door.rotation.y = -sd * o; h.door.scale.x = sd;
          h.band.visible = left < 26 && left > -1 && (blink || h.doorT > 0); h.band.position.set(h.x + sd * 1.7, 0.05, -left - 0.2); h.band.scale.set(1.5, 1, 1.9);
        }
        if (h.death === "scooter" || h.k < -1) r.rotation.z = Math.sin(this.time * 6 + h.d0) * 0.07;
      }
      if (h.death && !h.horned && left > 0 && !h.pull && (h.k < -1 ? left < 15 : -z < 34)) { h.horned = true; onHorn(h); }
      const near = -z < TUNING.report.range && z < 0.5; h.mark.visible = !!h.fine && (near || h.k < -1); if (h.mark.visible) { h.mark.position.set(0, h.y1 + 0.62 + Math.sin(this.time * 5) * 0.08, 0); h.mark.rotation.y = -r.rotation.y; h.mark.scale.setScalar(1.15); }
      if (z > 13 || (h.k < -1 && z < -60)) this.free(h);
      else r.visible = z > -TUNING.viewDistance && (!h.cross || Math.abs(r.position.x) < 34) && (!h.train || Math.abs(r.position.x) < 62) && (!h.flat || left < TUNING.pitSee);
    }
    // 路權幣
    let n = 0; const spin = this.time * 3.2;
    while (this.coins.length && this.coins[0].d < dist - 9) this.coins.shift();
    for (const c of this.coins) { if (c.got || n >= 110 || c.d > dist + 85) continue; M4.makeRotationY(spin + c.d * 0.3); M4.setPosition(LANES[c.lane], 0.72 + c.y, dist - c.d); this.coinMesh.setMatrixAt(n++, M4); }
    this.coinMesh.count = n; this.coinMesh.instanceMatrix.needsUpdate = true;
    this.items = this.items.filter((i) => { i.mesh.position.set(LANES[i.lane], 0.75 + Math.sin(this.time * 4) * 0.12, dist - i.d); i.mesh.rotation.y = Math.sin(this.time * 2) * 0.8; if (i.d < dist - 8) { i.mesh.visible = false; this.itemPool.push(i.mesh); return false; } return true; });
  }
  // 地上的紅框：這裡等一下會有東西
  private frame(h: Hazard, left: number, far: number, x: number, w: number): void { h.band.visible = left < far && left > -0.5; h.band.position.set(x, 0.05, -left); const p = 0.5 + 0.5 * Math.sin(this.time * 12); h.band.scale.set(w, 1, 1.6 + p * 0.6); }
  // 火車：整台車的位置也只看「離鐵軌多遠」。clear 公尺以內，活路那半邊一定是空的
  private railroad(h: Hazard, t: NonNullable<Hazard["train"]>, left: number): void {
    const C = TUNING.train, half = C.length / 2, x = t.tail ? t.edge + t.dir * (t.k * (C.clear - left) + half) : t.edge + t.dir * (t.k * (-left - C.clear) - half);
    h.root.position.x = x; h.root.rotation.y = t.dir > 0 ? Math.PI / 2 : -Math.PI / 2; [h.hw, h.hl] = [half, 1.35];
    h.band.visible = left > 0 && left < 60 && Math.floor(this.time * 5) % 3 !== 0; h.band.position.set(h.lanes[0] === 0 ? -2.4 : 2.2, 0.06, -left); h.band.scale.set(4.4, 1, 3.4);
  }
  takeItem(i: Hazards["items"][number]): void { i.mesh.visible = false; this.itemPool.push(i.mesh); this.items = this.items.filter((q) => q !== i); }
  tow(h: Hazard): void { h.state = "towed"; h.t = 0; h.mark.visible = h.band.visible = false; h.ticket.visible = true; h.ticket.position.set(0, h.y1 * 0.45, (h.cross ? h.hw : h.hl) + 0.12); h.ticket.scale.setScalar(1.2); h.hook.position.set(0, 12, 0); }
  smash(h: Hazard, dir: number): void { h.state = "smashed"; h.t = 0; h.mark.visible = h.band.visible = h.door.visible = false; h.vx = dir * (6 + Math.random() * 7); h.vy = 9 + Math.random() * 6; h.vz = -16 - Math.random() * 14; }
  get count(): number { return this.list.filter((h) => h.used).length; }
}
const M4 = new THREE.Matrix4();
