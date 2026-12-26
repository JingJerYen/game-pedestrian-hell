// 街道捲動：把 course 排好的路段放到畫面上，過了鏡頭就回收重用。
import * as THREE from "three";
import type { Library } from "../art/library";
import { DAY_GROUND, groundTexture, HELL_GROUND } from "../art/ground";
import { makeGroundMat, shadowMat, toon, U } from "../gfx/toon";
import { CHUNK, CROSS, RAIL } from "../art/buildings";
import { Water } from "../gfx/water";
import { ROAD, TUNING } from "../tuning";
import type { Course, Segment } from "./course";
import { LOOKS } from "./skins";

function pair(): { a: THREE.Mesh; b: THREE.Mesh } {
  const a = new THREE.Mesh(undefined, toon), b = new THREE.Mesh(undefined, shadowMat); b.renderOrder = 1; a.frustumCulled = b.frustumCulled = false; return { a, b };
}
class Slot {
  readonly root = new THREE.Group(); seg: Segment | null = null;
  private readonly l = pair(); private readonly r = pair();
  private readonly ground = new THREE.Mesh(); private readonly decor = new THREE.Mesh(undefined, toon); // decor：第二趟才有的佈置
  constructor() { this.root.add(this.l.a, this.l.b, this.r.a, this.ground, this.decor); this.ground.frustumCulled = this.decor.frustumCulled = false; }
  set(seg: Segment, lib: Library, g: Grounds): void {
    this.seg = seg; const k = seg.hell ? "hell" : "mortal", look = LOOKS[seg.court], hot = look.ground === "hell", street = seg.type === "street", D = street && look.decor ? lib.decor[look.decor] : null;
    this.r.a.visible = this.l.b.visible = street; this.decor.visible = !!D; if (D) this.decor.geometry = D[seg.variant % D.length];
    if (street) {
      const L = lib.streets.left[k], R = lib.streets.right[k];
      this.l.a.geometry = this.l.b.geometry = L[seg.variant % L.length]; this.r.a.geometry = R[(seg.variant * 3 + 1) % R.length];
      this.ground.geometry = g.street; this.ground.material = hot ? g.mats.hell : g.mats.day;
    } else if (seg.type === "rail") { this.l.a.geometry = lib.railway; this.ground.geometry = g.rail; this.ground.material = g.mats.day; }
    else { this.l.a.geometry = this.l.b.geometry = lib.crossings[k]; this.l.b.visible = true; this.ground.geometry = g.cross; this.ground.material = hot ? g.mats.hellX : g.mats.dayX; }
    this.root.visible = true;
  }
}
interface Grounds { street: THREE.BufferGeometry; cross: THREE.BufferGeometry; rail: THREE.BufferGeometry; mats: Record<"day" | "dayX" | "hell" | "hellX", THREE.ShaderMaterial> }

export class World {
  readonly root = new THREE.Group();
  private readonly slots: Slot[] = []; private readonly grounds: Grounds;
  private readonly gate = pair(); private gateD = -999; private gateIdx = -1;
  private readonly shop = pair();
  private readonly water = new Water(TUNING.viewDistance + 24);
  back = 12; // 身後留幾公尺的街景（後照鏡要看得到東西時會拉長）
  private readonly traffic: { p: ReturnType<typeof pair>; z: number; v: number }[] = [];
  constructor(private readonly lib: Library) {
    const plane = (len: number): THREE.BufferGeometry => { const g = new THREE.PlaneGeometry(ROAD.right - ROAD.left, len, 1, Math.round(len / 2)); g.rotateX(-Math.PI / 2); g.translate((ROAD.left + ROAD.right) / 2, 0, -len / 2); return g; };
    this.grounds = { street: plane(CHUNK), cross: plane(CROSS), rail: plane(RAIL), mats: { day: makeGroundMat(groundTexture(DAY_GROUND, CHUNK, false)), dayX: makeGroundMat(groundTexture(DAY_GROUND, CROSS, true)), hell: makeGroundMat(groundTexture(HELL_GROUND, CHUNK, false)), hellX: makeGroundMat(groundTexture(HELL_GROUND, CROSS, true)) } };
    for (let i = 0; i < 11; i++) { const s = new Slot(); this.slots.push(s); this.root.add(s.root); }
    this.root.add(this.water.mesh); this.root.add(this.gate.a, this.gate.b, this.shop.a, this.shop.b);
    this.shop.a.geometry = this.shop.b.geometry = lib.models.grocery[0]; this.shop.a.visible = this.shop.b.visible = false;
    // 對向車道的背景車流（撞不到，純熱鬧）
    const M = lib.models, pool = [M.car[0], M.taxi[0], M.scooterFood[0], M.van[0], M.car[3], M.scooterLady[0], M.bus[0], M.truck[2]];
    pool.forEach((g, i) => { const p = pair(); p.a.geometry = p.b.geometry = g; p.a.rotation.y = p.b.rotation.y = Math.PI; this.root.add(p.a, p.b); this.traffic.push({ p, z: -i * 19 - 6, v: 3.2 }); });
  }
  prewarm(r: THREE.WebGLRenderer): void { for (const m of Object.values(this.grounds.mats)) r.initTexture(m.uniforms.uMap.value as THREE.Texture); }

  update(course: Course, dist: number, dt: number, speed: number): void {
    course.ensure(dist + TUNING.viewDistance + 30);
    while (course.segments.length && course.segments[0].start + course.segments[0].len < dist - this.back) { const old = course.segments.shift()!; const s = this.slots.find((q) => q.seg === old); if (s) { s.seg = null; s.root.visible = false; } }
    for (const seg of course.segments) {
      if (seg.start > dist + TUNING.viewDistance + 10) break;
      let s = this.slots.find((q) => q.seg === seg);
      if (!s) { s = this.slots.find((q) => !q.seg); if (!s) break; s.set(seg, this.lib, this.grounds); }
      s.root.position.z = dist - seg.start;
    }
    // 牌樓：只會有一座在畫面裡
    const g = course.gates.find((q) => q.d > dist - 9);
    if (g && (g.d !== this.gateD || g.court !== this.gateIdx)) { this.gateD = g.d; this.gateIdx = g.court; this.gate.a.geometry = this.gate.b.geometry = this.lib.gates[g.court]; }
    this.gate.a.visible = this.gate.b.visible = !!g && this.gateD - dist < TUNING.viewDistance;
    this.gate.a.position.z = this.gate.b.position.z = dist - this.gateD;
    const f = course.finishAt; this.shop.a.visible = this.shop.b.visible = Number.isFinite(f) && f - dist < TUNING.viewDistance;
    for (const m of [this.shop.a, this.shop.b]) { m.position.set(-1.1, 0, dist - f - 5); }
    for (const t of this.traffic) {
      t.z -= (t.v + 4 - (speed - 9) * 0.3 - 4) * dt; if (t.z < -140) t.z += 150; if (t.z > 14) t.z -= 150;
      for (const m of [t.p.a, t.p.b]) m.position.set(6.25, 0, t.z);
    }
    this.water.update(dt, dist, !!LOOKS[this.courtAt(course, dist)].water);
    const bend = Math.sin((dist / TUNING.bend.xPeriod) * Math.PI * 2) * TUNING.bend.xMax;
    U.uBend.value.set(bend, TUNING.bend.y);
  }
  private courtAt(course: Course, dist: number): number { return course.segments.find((q) => q.start + q.len > dist)?.court ?? course.from; }
  // 畫後照鏡時只留身後的街景，省一半的力氣
  behindOnly(on: boolean): void { for (const s of this.slots) s.root.visible = !!s.seg && (on ? s.root.position.z > -2 : s.root.position.z - s.seg.len < 9); // 沒在照鏡子時，整段都在鏡頭後面的也不用畫
    for (const t of this.traffic) t.p.a.visible = t.p.b.visible = !on || t.z > -4; }
  reset(): void { for (const s of this.slots) { s.seg = null; s.root.visible = false; } this.gateD = -999; this.gateIdx = -1; }
}
