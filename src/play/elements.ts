// 天災：強風、停電的火花、淹水的水花。跟「路上的東西」分開，因為它們不擋路，只干擾你。
// 強風吹在哪裡是 course.ts 事先排好的（那裡保證被吹偏之後還有路）。
import * as THREE from "three";
import { U } from "../gfx/toon";
import { LANES, TUNING as T } from "../tuning";
import type { Hazards } from "./hazards";

export interface GustView { dir: number; k: number } // k：0 剛預告 → 1 吹下來
export class Elements {
  dark = false; water = false;
  gust: GustView | null = null;
  private readonly gusts: { d: number; dir: number }[] = [];
  private blow = 0; private spark = T.dark.spark; private flash = 0;
  private readonly wet = new WeakMap<object, number>(); // 這台車（這次出場）已經噴過水了

  reset(): void { this.gusts.length = 0; this.gust = null; this.blow = this.flash = 0; this.spark = T.dark.spark; }
  add(d: number, dir: number): void { this.gusts.push({ d, dir }); }
  // 回傳這一刻發生的事：開始預告、吹下來、爆火花
  update(dt: number, dist: number, speed: number): { ev: "warn" | "blow" | "spark"; dir: number } | null {
    this.blow = Math.max(0, this.blow - dt * 1.6); let out: { ev: "warn" | "blow" | "spark"; dir: number } | null = null;
    const g = this.gusts[0], far = T.gust.warn * Math.max(8, speed);
    if (g && dist > g.d - far) {
      if (!this.gust) { this.gust = { dir: g.dir, k: 0 }; out = { ev: "warn", dir: g.dir }; }
      this.gust.k = 1 - Math.max(0, g.d - dist) / far;
      if (dist >= g.d) { this.gusts.shift(); this.gust = null; this.blow = 1; this.lastDir = g.dir; out = { ev: "blow", dir: g.dir }; }
    }
    if (this.dark) { this.flash = Math.max(0, this.flash - dt * 2.2); this.spark -= dt; if (this.spark <= 0) { this.spark = T.dark.spark * (0.7 + Math.random() * 0.6); this.flash = 1; out ??= { ev: "spark", dir: 0 }; } } else this.flash = 0;
    U.uSpark.value = this.flash * 0.7;
    return out;
  }
  private lastDir = 1;
  // 風有多大（給雨絲傾斜、招牌晃動用），-1~1
  get wind(): number { return this.gust ? this.gust.dir * this.gust.k * 0.55 : this.lastDir * this.blow; }

  // 停電：把最近幾台車的車燈位置交給著色器
  lamps(hz: Hazards, px: number): void {
    U.uMe.value = px; const L = U.uLamps.value; let n = 0;
    if (U.uDark.value > 0.01) for (const h of hz.list) { if (n >= L.length) break; if (!h.used || h.state !== "live" || (!h.cross && h.k === 0) || h.root.position.z < -80 || h.root.position.z > 8) continue; L[n++].set(h.root.position.x, h.root.position.z, h.k < -1 ? -1 : 1, h.cross ? h.root.rotation.y : 0); }
    for (; n < L.length; n++) L[n].set(0, 9999, 1, 0);
  }
  // 淹水：車子從隔壁道開過去會噴你一身
  splash(hz: Hazards, lane: number, airborne: boolean): THREE.Vector3 | null {
    if (!this.water) return null;
    for (const h of hz.list) {
      if (!h.used || h.state !== "live" || h.k <= 0 || !h.death || Math.abs(h.root.position.z) > 1.2 || this.wet.get(h) === h.d0) continue;
      this.wet.set(h, h.d0); if (Math.abs(h.lane - lane) === 1 && !airborne) return V.set((h.x + LANES[lane]) / 2, 0.3, -0.6);
    }
    return null;
  }
}
const V = new THREE.Vector3();
