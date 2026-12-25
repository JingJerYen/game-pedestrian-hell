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

export type HState = "live" | "towed" | "smashed";
export interface Hazard {
  root: THREE.Group; a: THREE.Mesh; b: THREE.Mesh; door: THREE.Group; mark: THREE.Mesh; ticket: THREE.Mesh; hook: THREE.Mesh; band: THREE.Mesh;
  used: boolean; state: HState; t: number;
  d0: number; k: number; x: number; lane: number; lanes: number[]; hw: number; hl: number; y0: number; y1: number;
  death: DeathKind | null; // null = 靜物，撞到只會絆倒
  fine: "park" | "scooter" | "yield" | null; passed: boolean; horned: boolean; bumped: boolean;
  cross: { dir: number; turn: boolean; k: number } | null; doorSide: number; doorT: number; tossT: number; tossFrom: THREE.Vector3; ry: number;
  vx: number; vy: number; vz: number;
}
interface Size { hw: number; hl: number; y0: number; y1: number }
const S = (hw: number, hl: number, y1: number, y0 = 0): Size => ({ hw, hl, y0, y1 });
const SIZES: Partial<Record<ModelKey, Size>> = {
  car: S(0.84, 1.85, 1.4), carH: S(0.84, 1.85, 1.4), taxi: S(0.84, 1.85, 1.4), van: S(0.86, 2.0, 1.95), truck: S(0.84, 2.15, 1.85), bus: S(1.0, 3.6, 2.9), busH: S(1.0, 3.6, 2.9),
  scooterFood: S(0.34, 0.85, 1.7), scooterUncle: S(0.34, 0.85, 1.7), scooterLady: S(0.34, 0.85, 1.7), scooterH: S(0.34, 0.85, 1.7), bicycle: S(0.3, 0.8, 1.6), scooterRow: S(0.86, 1.35, 1.05),
  low: S(0.85, 0.24, 0.55), lowWork: S(0.85, 0.24, 0.55), high: S(0.95, 0.14, 2.2, 0.95), highWork: S(0.95, 0.22, 2.2, 0.95), highNight: S(0.95, 0.4, 2.2, 0.95), block: S(0.72, 0.34, 3), stall: S(0.86, 0.5, 2.4), gravelPile: S(0.8, 0.6, 0.6),
};
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

function bandGeo(): THREE.BufferGeometry { // 地上的紅色警示斜紋
  const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(12).map((_, i) => [1, 0.12, 0.1][i % 3]), 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(8).fill(0.25), 2)); return g;
}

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
      this.list.push({ root, a, b, door, mark, ticket, hook, band: bd, used: false, state: "live", t: 0, d0: 0, k: 0, x: 0, lane: 0, lanes: [], hw: 0, hl: 0, y0: 0, y1: 0, death: null, fine: null, passed: false, horned: false, bumped: false, cross: null, doorSide: 0, doorT: 0, tossT: 0, tossFrom: new THREE.Vector3(), ry: 0, vx: 0, vy: 0, vz: 0 });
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
    Object.assign(h, { used: true, state: "live", t: 0, d0: d, k, x: LANES[lane], lane, lanes: [lane], death: null, fine: null, passed: false, horned: false, bumped: false, cross: null, doorSide: 0, doorT: 0, tossT: 0, ry: 0, ...SIZES[model]! });
    h.root.visible = true; h.root.rotation.set(0, 0, 0); h.root.scale.setScalar(1); h.a.position.set(0, 0, 0); h.b.visible = true; h.door.visible = h.mark.visible = h.ticket.visible = h.hook.visible = h.band.visible = false; return h;
  }
  spawn(s: Spawn, speed: number): void {
    const hell = "court" in s && s.court >= 7;
    if (s.t === "coin") { this.coins.push({ lane: s.lane, d: s.d, y: s.y, got: false }); return; }
    if (s.t === "item") { const m = this.itemPool.pop(); if (!m) return; m.geometry = this.lib.models[s.kind][0]; m.visible = true; this.items.push({ kind: s.kind, lane: s.lane, d: s.d, mesh: m }); return; }
    if (s.t === "static") {
      const c = s.court, model: ModelKey = s.kind === "low" ? (c === 6 ? "lowWork" : "low") : s.kind === "high" ? (c === 6 ? "highWork" : c === 5 ? "highNight" : "high") : s.kind === "block" ? (c === 5 ? "stall" : "block") : s.kind === "scooters" ? "scooterRow" : pick(hell ? ["carH", "van", "truck"] : ["car", "car", "van", "truck", "taxi"] as ModelKey[]);
      const h = this.take(model, s.d, s.lane, 0); if (!h) return;
      if (s.kind === "park") { h.fine = "park"; h.ry = Math.random() < 0.5 ? Math.PI : 0; h.a.rotation.y = h.b.rotation.y = h.ry; if (s.door && !["truck", "van"].includes(model)) { h.doorSide = s.door; h.door.visible = true; } } else { h.a.rotation.y = h.b.rotation.y = 0; if (s.kind === "scooters") h.fine = "park"; }
      return;
    }
    if (s.t === "move") {
      const T = TUNING, v = s.kind === "car" ? T.car : s.kind === "bus" ? T.bus : s.kind === "rear" ? T.rear : T.scooter;
      const model: ModelKey = s.kind === "car" ? pick(hell ? ["carH", "carH", "taxi"] : ["car", "car", "taxi", "van", "truck"] as ModelKey[]) : s.kind === "bus" ? (hell ? "busH" : "bus") : s.kind === "rear" ? pick(hell ? ["scooterH"] : ["scooterUncle", "scooterFood"] as ModelKey[]) : pick(hell ? ["scooterH", "scooterFood"] : s.court === 3 ? ["scooterFood", "scooterFood", "scooterUncle"] : ["scooterFood", "scooterUncle", "scooterLady", "bicycle"] as ModelKey[]);
      const rear = s.kind === "rear", h = this.take(model, s.d, s.lane, rear ? -1 - v / speed : v / speed); if (!h) return;
      h.a.rotation.y = h.b.rotation.y = rear ? Math.PI : 0; h.death = rear ? "rear" : s.kind === "bus" ? "bus" : s.kind === "car" ? "car" : "scooter"; if (rear) h.fine = "scooter"; return;
    }
    const model: ModelKey = pick(s.court >= 8 ? ["busH", "carH", "truck"] : hell ? ["carH", "truck"] : ["car", "taxi", "van", "truck"] as ModelKey[]);
    const h = this.take(model === "busH" ? "carH" : model, s.d, s.lanes[0], 0); if (!h) return;
    h.x = s.x; h.lanes = [...s.lanes]; h.cross = { dir: s.turn ? -1 : s.dir, turn: s.turn, k: TUNING.cross / speed }; h.death = "turn"; h.fine = "yield"; [h.hw, h.hl] = [h.hl, h.hw]; h.a.rotation.y = h.b.rotation.y = 0;
  }
  toss(lane: number, d: number, from: THREE.Vector3): Hazard | null { const h = this.take(Math.random() < 0.7 ? "gravelPile" : "lowWork", d, lane, 0); if (!h) return null; h.tossT = 0.6; h.tossFrom.copy(from); h.death = null; h.a.rotation.y = h.b.rotation.y = 0; return h; }

  // 目前位置：z（玩家座標系）
  zOf(h: Hazard, dist: number): number { return -(h.d0 - dist) * (1 + h.k); }

  update(dist: number, dt: number, onHorn: (h: Hazard) => void): void {
    this.time += dt; const blink = Math.floor(this.time * 7) % 2 === 0;
    for (const h of this.list) {
      if (!h.used) continue; const left = h.d0 - dist, r = h.root; h.t += dt;
      if (h.state === "towed") { const u = h.t / TUNING.report.towTime; h.hook.visible = true; if (u < 0.35) { h.hook.position.set(0, h.y1 + 1.2 + (1 - u / 0.35) * 9, 0); } else { const w = (u - 0.35) / 0.65; r.position.y = w * w * 26; r.rotation.z = Math.sin(h.t * 9) * 0.16; r.rotation.y += dt * 2.5; h.b.visible = false; } r.position.z = -left * (1 + h.k * 0.25); if (u > 1.05) this.free(h); continue; }
      if (h.state === "smashed") { r.position.x += h.vx * dt; r.position.y += h.vy * dt; r.position.z += h.vz * dt; h.vy -= 16 * dt; r.rotation.x += dt * 7; r.rotation.z += dt * 5 * Math.sign(h.vx); h.b.visible = false; if (h.t > 1.5) this.free(h); continue; }
      let z = this.zOf(h, dist);
      if (h.cross) { // 切過斑馬線：直線穿越，或從車道轉進來；交會後煞停，不會再掃到旁邊的活路
        const c = h.cross, raw = -left * c.k, s = raw > 0 ? TUNING.crossStop * (1 - Math.exp(-raw / TUNING.crossStop)) : raw; z = -left; let x = h.x + c.dir * s, ry = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        if (c.turn) { const Rr = 4.2, tx = 3.3, run = tx - Rr - h.x, back = -s - run; // back>0：還在轉彎前／中
          if (back > 0) { const arc = (Rr * Math.PI) / 2; if (back < arc) { const a = back / Rr; x = tx - Rr + Math.sin(a) * Rr; z = -left - (1 - Math.cos(a)) * Rr; ry = -Math.PI / 2 + a; } else { x = tx; z = -left - Rr - (back - arc); ry = 0; } } }
        r.position.set(x, 0, z); r.rotation.y = ry;
        h.band.visible = left > -1 && left < 34; h.band.position.set(h.x, 0.05, -left); const p = 0.55 + 0.45 * Math.sin(this.time * 13); h.band.scale.set(4.6, 1, 2.0 * p + 0.5);
      } else {
        let x = h.x; if (h.k < -1 && left < 0) x += Math.min(1, -left / 9) * (2.2 - h.x); // 後方機車超過你之後鑽回車陣
        r.position.set(x, 0, z);
        if (h.tossT > 0) { h.tossT -= dt; const u = 1 - Math.max(0, h.tossT) / 0.6; r.position.x = h.tossFrom.x + (h.x - h.tossFrom.x) * u; r.position.y = (1 - u) * h.tossFrom.y + Math.sin(u * Math.PI) * 3; r.rotation.x = (1 - u) * 6; h.band.visible = true; h.band.position.set(h.x, 0.05, z); h.band.scale.set(1.9, 1, 1.9); } else if (h.band.visible) { h.band.position.z = z; if (left < 4) h.band.visible = false; }
        if (h.doorSide) { // 門殺：先閃黃燈，再甩開
          if (left < TUNING.doorTrigger) h.doorT = Math.min(1, h.doorT + dt / TUNING.doorTime); const crack = left < 26 && blink ? 0.12 : 0; const o = Math.max(h.doorT, crack) * 1.35, sd = h.doorSide; h.door.position.set(sd * 0.88, 0, 0.55); h.door.rotation.y = -sd * o; h.door.scale.x = sd;
          h.band.visible = left < 26 && left > -1 && (blink || h.doorT > 0); h.band.position.set(h.x + sd * 1.7, 0.05, -left - 0.2); h.band.scale.set(1.5, 1, 1.9);
        }
        if (h.death === "scooter" || h.k < -1) r.rotation.z = Math.sin(this.time * 6 + h.d0) * 0.07;
      }
      if (h.death && !h.horned && left > 0 && (h.k < -1 ? left < 15 : -z < 34)) { h.horned = true; onHorn(h); }
      const near = -z < TUNING.report.range && z < 0.5; h.mark.visible = !!h.fine && (near || h.k < -1); if (h.mark.visible) { h.mark.position.set(0, h.y1 + 0.62 + Math.sin(this.time * 5) * 0.08, 0); h.mark.rotation.y = -r.rotation.y; h.mark.scale.setScalar(1.15); }
      if (z > 13 || (h.k < -1 && z < -60)) this.free(h);
      else r.visible = z > -TUNING.viewDistance && (!h.cross || Math.abs(r.position.x) < 34);
    }
    // 路權幣
    let n = 0; const spin = this.time * 3.2;
    while (this.coins.length && this.coins[0].d < dist - 9) this.coins.shift();
    for (const c of this.coins) { if (c.got || n >= 110 || c.d > dist + 85) continue; M4.makeRotationY(spin + c.d * 0.3); M4.setPosition(LANES[c.lane], 0.72 + c.y, dist - c.d); this.coinMesh.setMatrixAt(n++, M4); }
    this.coinMesh.count = n; this.coinMesh.instanceMatrix.needsUpdate = true;
    this.items = this.items.filter((i) => { i.mesh.position.set(LANES[i.lane], 0.75 + Math.sin(this.time * 4) * 0.12, dist - i.d); i.mesh.rotation.y = Math.sin(this.time * 2) * 0.8; if (i.d < dist - 8) { i.mesh.visible = false; this.itemPool.push(i.mesh); return false; } return true; });
  }
  takeItem(i: Hazards["items"][number]): void { i.mesh.visible = false; this.itemPool.push(i.mesh); this.items = this.items.filter((q) => q !== i); }
  tow(h: Hazard): void { h.state = "towed"; h.t = 0; h.mark.visible = h.band.visible = false; h.ticket.visible = true; h.ticket.position.set(0, h.y1 * 0.45, (h.cross ? h.hw : h.hl) + 0.12); h.ticket.scale.setScalar(1.2); h.hook.position.set(0, 12, 0); }
  smash(h: Hazard, dir: number): void { h.state = "smashed"; h.t = 0; h.mark.visible = h.band.visible = h.door.visible = false; h.vx = dir * (6 + Math.random() * 7); h.vy = 9 + Math.random() * 6; h.vz = -16 - Math.random() * 14; }
  get count(): number { return this.list.filter((h) => h.used).length; }
}
const M4 = new THREE.Matrix4();
