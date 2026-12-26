// 魔王：閻王砂石車。一路倒車對著你丟砂石，偶爾露出「違」字破綻——檢舉三次，吊銷駕照。
import * as THREE from "three";
import type { Library } from "../art/library";
import { shadowMat, toon } from "../gfx/toon";
import { LANES, TUNING } from "../tuning";
import type { Hazards } from "./hazards";

// 兩隻魔王共用的樣子，game.ts 只認這個
export type BossEvent = "beep" | "throw" | "expose" | "gone" | "aim" | "lunge" | null;
export interface BossLike {
  readonly root: THREE.Group; readonly kind: number; readonly maxHp: number; state: "off" | "arrive" | "fight" | "towed"; hp: number; exposed: number; readonly behind: boolean;
  start(lane: number): void; stop(): void; hit(from: THREE.Vector3): boolean; rams(x: number): boolean;
  update(dt: number, dist: number, hz: Hazards, paused: boolean, lane: number): BossEvent;
}
export class Boss implements BossLike {
  readonly root = new THREE.Group(); readonly kind = 0; readonly maxHp = TUNING.boss.hp; readonly behind = false;
  readonly mark: THREE.Mesh; private readonly hook: THREE.Mesh; private readonly body: THREE.Group;
  state: "off" | "arrive" | "fight" | "towed" = "off";
  hp = TUNING.boss.hp; exposed = 0;
  private t = 0; private throwT = 0; private exposeT = 0; private targetX = 0; private safe = 1; private beepT = 0; private hurt = 0;
  constructor(lib: Library) {
    this.body = new THREE.Group(); const g = lib.models.boss[0], a = new THREE.Mesh(g, toon), b = new THREE.Mesh(g, shadowMat); b.renderOrder = 1;
    this.mark = new THREE.Mesh(lib.models.violation[0], toon); this.hook = new THREE.Mesh(lib.models.hook[0], toon);
    for (const m of [a, b, this.mark, this.hook]) { m.frustumCulled = false; this.body.add(m); }
    this.root.add(this.body); this.root.visible = false;
  }
  start(): void { this.state = "arrive"; this.t = 0; this.hp = TUNING.boss.hp; this.exposed = 0; this.exposeT = TUNING.boss.exposeEvery * 0.75; this.throwT = 1.4; this.root.visible = true; this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0); this.hook.visible = this.mark.visible = false; this.targetX = 0; }
  stop(): void { this.state = "off"; this.root.visible = false; }
  hit(): boolean { this.exposed = 0; this.hurt = 0.6; this.hp--; this.exposeT = 0; if (this.hp <= 0) { this.state = "towed"; this.t = 0; } return this.hp <= 0; }
  // 回傳這一刻該發的聲音
  rams(): boolean { return false; }
  update(dt: number, dist: number, hz: Hazards, paused: boolean): BossEvent {
    if (this.state === "off") return null;
    this.t += dt; let ev: BossEvent = null; const B = TUNING.boss, time = this.t;
    if (this.state === "towed") {
      this.hook.visible = true; this.mark.visible = false; const u = this.t;
      this.hook.position.set(0, 5 + Math.max(0, 1 - u / 0.8) * 22, 0); this.hook.scale.setScalar(2.2);
      if (u > 0.9) { const w = u - 0.9; this.body.position.y = w * w * 9; this.body.rotation.z = Math.sin(u * 7) * 0.12; this.body.rotation.y += dt * 1.4; }
      if (u > 3.2) { this.stop(); return "gone"; } return null;
    }
    const z = this.state === "arrive" ? -B.ahead - Math.max(0, 1 - this.t / 2.2) ** 2 * 80 : -B.ahead;
    if (this.state === "arrive" && this.t > 2.3) { this.state = "fight"; this.t = 0; }
    this.root.position.z = z; this.root.position.x += (this.targetX - this.root.position.x) * (1 - Math.exp(-dt * 1.8));
    this.body.position.y = Math.abs(Math.sin(time * 9)) * 0.07; this.hurt = Math.max(0, this.hurt - dt);
    this.body.rotation.z = Math.sin(time * 5) * 0.012 + (this.hurt > 0 ? Math.sin(time * 50) * 0.09 : 0); this.body.rotation.x = this.hurt * 0.2;
    this.beepT -= dt; if (this.beepT <= 0) { this.beepT = 0.9; ev = "beep"; }
    this.exposed = Math.max(0, this.exposed - dt); this.mark.visible = this.exposed > 0 && Math.floor(time * 9) % 5 !== 0; this.mark.position.set(0, 6.6 + Math.sin(time * 6) * 0.2, 3.4); this.mark.scale.setScalar(3.4);
    if (this.state !== "fight" || paused) return ev;
    this.exposeT += dt; if (this.exposeT > B.exposeEvery) { this.exposeT = 0; this.exposed = B.exposeTime; return "expose"; }
    this.throwT -= dt;
    if (this.throwT <= 0) {
      const rage = B.hp - this.hp; this.throwT = B.throwEvery - rage * 0.14; this.safe = Math.max(0, Math.min(3, this.safe + Math.floor(Math.random() * 3) - 1));
      const n = 1 + rage + (Math.random() < 0.4 ? 1 : 0), lanes = [0, 1, 2, 3].filter((l) => l !== this.safe).sort(() => Math.random() - 0.5).slice(0, Math.min(3, n));
      const from = new THREE.Vector3(this.root.position.x, 4.6, z + 3); for (const l of lanes) hz.toss(l, dist + B.ahead - 1 + Math.random() * 1.5, from);
      for (let k = 0; k < 3; k++) hz.coins.push({ lane: this.safe, d: dist + B.ahead + k * 1.5, y: 0, got: false });
      this.targetX = LANES[lanes[0]] * 0.35; ev = "throw";
    }
    return ev;
  }
}
