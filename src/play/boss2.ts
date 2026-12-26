// 魔王二：索命垃圾車。放著〈給愛麗絲〉在你背後追，從頭頂丟垃圾；衝過頭停在你前面時，把垃圾丟進它嘴裡，三袋收工。
// 一輪：追著丟垃圾 → 瞄準（地上紅框）→ 衝撞 → 停在前面開口 → 開走，繞一圈再從後面來。
import * as THREE from "three";
import type { Library } from "../art/library";
import { shadowMat, toon } from "../gfx/toon";
import { LANES, TUNING } from "../tuning";
import type { BossEvent, BossLike } from "./boss";
import type { Hazards } from "./hazards";

type Phase = "chase" | "aim" | "lunge" | "open" | "away";
const B = TUNING.garbage;
export class GarbageBoss implements BossLike {
  readonly root = new THREE.Group(); readonly kind = 1; readonly maxHp = 3;
  state: "off" | "arrive" | "fight" | "towed" = "off";
  hp = 3; exposed = 0; phase: Phase = "chase";
  aim: [number, number] = [1, 2]; // 這次要衝哪兩條道
  private t = 0; private clock = 0; private thrown = 0; private open = [0, 1, 2, 3]; private lastD = 0; private hurt = 0; private x = 0;
  private readonly body = new THREE.Group(); private readonly mark: THREE.Mesh; private readonly fly: THREE.Mesh; private readonly band: THREE.Mesh; private flyT = -1; private readonly flyFrom = new THREE.Vector3();
  constructor(lib: Library, band: THREE.Mesh) {
    const g = lib.models.garbage[0], a = new THREE.Mesh(g, toon), b = new THREE.Mesh(g, shadowMat); b.renderOrder = 1; this.mark = new THREE.Mesh(lib.models.dump[0], toon); this.fly = new THREE.Mesh(lib.models.bag[0], toon); this.band = band;
    a.rotation.y = b.rotation.y = Math.PI; // 車頭朝前跑的方向，嘴巴朝著玩家
    for (const m of [a, b, this.mark]) { m.frustumCulled = false; this.body.add(m); } this.fly.frustumCulled = false; this.fly.visible = false; this.band.visible = false;
    this.root.add(this.body, this.fly, this.band); this.root.visible = false;
  }
  start(): void { this.state = "arrive"; this.phase = "chase"; this.t = this.clock = this.thrown = 0; this.hp = this.maxHp; this.exposed = this.hurt = 0; this.flyT = -1; this.open = [0, 1, 2, 3]; this.x = 0; this.root.visible = true; this.body.position.set(0, 0, 60); this.body.rotation.set(0, 0, 0); this.mark.visible = this.fly.visible = this.band.visible = false; }
  stop(): void { this.state = "off"; this.root.visible = false; }
  // 丟中一袋
  hit(from: THREE.Vector3): boolean { this.exposed = 0; this.hurt = 0.7; this.hp--; this.flyT = 0; this.flyFrom.copy(from); this.fly.visible = true; this.t = Math.max(this.t, B.openTime - 0.9); if (this.hp <= 0) { this.state = "towed"; this.t = 0; } return this.hp <= 0; }
  // 衝撞那一瞬間有沒有輾到人
  rams(x: number): boolean { return this.state === "fight" && this.phase === "lunge" && Math.abs(this.body.position.z) < 4 && Math.abs(x - this.x) < B.halfWidth; }
  get behind(): boolean { return this.state === "arrive" || (this.state === "fight" && (this.phase === "chase" || this.phase === "aim" || this.phase === "away")); }
  private go(p: Phase): void { this.phase = p; this.t = 0; }

  update(dt: number, dist: number, hz: Hazards, paused: boolean, lane: number): BossEvent {
    if (this.state === "off") return null; this.t += dt; this.clock += dt; const P = this.body.position, rage = this.maxHp - this.hp, c = this.clock; let ev: BossEvent = null;
    this.hurt = Math.max(0, this.hurt - dt); this.body.rotation.z = Math.sin(c * 5) * 0.014 + (this.hurt > 0 ? Math.sin(c * 46) * 0.08 : 0); P.y = Math.abs(Math.sin(c * 8)) * 0.06;
    if (this.flyT >= 0) { this.flyT += dt / 0.4; const u = Math.min(1, this.flyT); this.fly.position.lerpVectors(this.flyFrom, V.set(P.x, 1.7, P.z + 3.4), u); this.fly.position.y += Math.sin(u * Math.PI) * 2.2; this.fly.rotation.x = u * 9; if (u >= 1) { this.flyT = -1; this.fly.visible = false; } }
    if (this.state === "towed") { // 三袋收齊：心滿意足地往前開走，飛上天
      this.mark.visible = this.band.visible = false; const u = Math.max(0, this.t - 0.9); P.z = -B.front - u * u * 9; P.y += u * u * 2.4; this.body.rotation.x = Math.min(0.5, u * 0.35); if (this.t > 3.4) { this.stop(); return "gone"; } return null;
    }
    if (this.state === "arrive") { P.z = B.behind + Math.max(0, 1 - this.t / B.arriveTime) ** 2 * 46; P.x = this.x = 0; if (this.t > B.arriveTime) { this.state = "fight"; this.go("chase"); } return null; }
    this.mark.visible = false;
    if (paused && this.phase !== "lunge") { this.t -= dt; return null; } // 你倒地的時候它等你
    if (this.phase === "chase") {
      P.z += (B.behind - P.z) * (1 - Math.exp(-dt * 5)); this.x += (LANES[lane] * 0.4 - this.x) * (1 - Math.exp(-dt * 1.6)); const every = B.throwEvery - rage * 0.12;
      if (this.thrown < B.volleys + rage && this.t > every * (this.thrown + 0.6)) { this.thrown++; this.volley(dist, hz, rage, lane); ev = "throw"; }
      if (this.thrown >= B.volleys + rage && dist > this.lastD + 2) { // 最後一波垃圾過去了才瞄準，不然會被夾在中間
         this.thrown = 0; this.open = [0, 1, 2, 3]; const a = lane === 0 ? 0 : lane === 3 ? 2 : Math.random() < 0.5 ? lane - 1 : lane; this.aim = [a, a + 1]; this.go("aim"); return "aim"; }
    } else if (this.phase === "aim") {
      const to = (LANES[this.aim[0]] + LANES[this.aim[1]]) / 2; this.x += (to - this.x) * (1 - Math.exp(-dt * 7)); P.z = B.behind + Math.sin(c * 40) * 0.12; this.band.visible = Math.floor(c * 9) % 3 !== 0; this.band.position.set(to, 0.06, -5); this.band.scale.set(4.2, 1, 26);
      if (this.t > B.aimTime - rage * 0.12) { this.x = to; this.go("lunge"); return "lunge"; }
    } else if (this.phase === "lunge") {
      const u = Math.min(1, this.t / B.lungeTime), k = u * u * (3 - 2 * u); P.z = B.behind + (-B.front - B.behind) * k; this.band.visible = u < 0.6; if (u >= 1) { this.band.visible = false; this.exposed = B.openTime; this.go("open"); return "expose"; }
    } else if (this.phase === "open") { // 停在前面，嘴巴開開
      this.exposed = Math.max(0, this.exposed - dt); P.z = -B.front + Math.sin(c * 2.2) * 0.3; this.x += (0 - this.x) * (1 - Math.exp(-dt * 0.7)); this.mark.visible = this.exposed > 0 && Math.floor(c * 9) % 5 !== 0; this.mark.position.set(0, 4.5 + Math.sin(c * 6) * 0.16, 0.6); this.mark.scale.setScalar(2.4);
      if (this.t > B.openTime) { this.exposed = 0; this.go("away"); for (let k = 0; k < 10; k++) hz.coins.push({ lane: k < 5 ? 1 : 2, d: dist + 12 + k * 1.6, y: 0, got: false }); } // 喘口氣：撿一排幣
    } else { const u = this.t / B.awayTime; P.z = -B.front - u * u * 90; if (u >= 1) { P.z = 58; this.go("chase"); this.t = -0.5; } }
    P.x = this.x; return ev;
  }
  // 一次丟兩三袋。規則跟賽道一樣：上一波每一道站得了人的地方，這一波都要有一步以內的出口；優先砸你站的那道
  private volley(dist: number, hz: Hazards, rage: number, lane: number): void {
    this.lastD = dist + B.ahead; const all = [0, 1, 2, 3], fits = (hit: number[]): boolean => this.open.every((l) => all.some((o) => !hit.includes(o) && Math.abs(o - l) <= 1));
    const two = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]].filter(fits), three = all.map((o) => all.filter((l) => l !== o)).filter(fits);
    const from = three.length && (rage > 0 || Math.random() < 0.4) ? three : two, aimed = from.filter((h) => h.includes(lane)), pool = aimed.length ? aimed : from, hit = pool[Math.floor(Math.random() * pool.length)];
    this.open = all.filter((l) => !hit.includes(l)); const at = new THREE.Vector3(this.x, 4.5, 9); for (const l of hit) hz.toss(l, dist + B.ahead + Math.random() * 1.5, at, "bag");
    const free = this.open[0]; for (let k = 0; k < 3; k++) hz.coins.push({ lane: free, d: dist + B.ahead + k * 1.5, y: 0, got: false });
  }
}
const V = new THREE.Vector3();
