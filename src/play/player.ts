// 玩家：換道、跳、滑。位置固定在 z=0，只有 x、y 會動。
import * as THREE from "three";
import { CHARS, LANES, LANE_COUNT, TUNING } from "../tuning";
import type { SignArt } from "../art/signs";
import { Rig } from "../art/characters";
import { bag } from "../art/heavy";
import { Sculpt } from "../gfx/sculpt";
import { toon } from "../gfx/toon";

export type Action = "left" | "right" | "jump" | "slide";
const HOLD = [[0.52, 0.98, 0.12], [-0.52, 0.98, 0.12], [0.62, 0.86, 0.42]] as const; // 三袋垃圾提在哪裡
export class Player {
  readonly root = new THREE.Group();
  id = "boy";
  lane = 1; x: number = LANES[1]; y = 0;
  jumpT = -1; slideT = -1; // <0 = 沒在做
  lastLane = 1; leftAt = -9; // 剛離開哪一道、什麼時候（算「閃過」用）
  invincible = 0; stumbleT = 0; giant = 0; // giant 0~1 變身程度
  fly: { t: number; vx: number; spin: number } | null = null;
  private vx = 0; private vy = 0; private squash = 0; private low = 0; // 橫向／垂直速度、壓扁程度、蹲低程度（垃圾袋用）
  yaw = 0; // 換道時身體轉向（鏡頭那邊會用）
  private buffered: { a: Action; t: number } | null = null;
  private rigs = new Map<string, Rig>();
  private readonly green: Rig;
  private time = 0;
  bags = 0; private readonly bagMesh: THREE.Mesh[] = []; private readonly hands = new THREE.Group(); // 第二趟提著的垃圾
  constructor(private readonly art: SignArt) { for (const c of [0x3aa0e0, 0xff8fb8, 0x2fae5a]) { const s = new Sculpt(); s.at(0, -0.62, 0, () => bag(s, c), 0, 0, 0, 0.62); const m = new THREE.Mesh(s.build(), toon); m.frustumCulled = false; this.bagMesh.push(m); this.hands.add(m); } this.root.add(this.hands); this.green = new Rig("greenman", art); this.green.root.visible = false; this.root.add(this.green.root); this.setChar("boy"); }
  // 生效中的道具浮在肩膀旁邊，一眼看得出現在是什麼狀態；快用完時閃爍
  private readonly item = new THREE.Mesh(undefined, toon);
  carry(geo: THREE.BufferGeometry | null | undefined, left: number): void {
    const m = this.item; m.visible = !!geo && !this.fly && this.giant < 0.02 && !(left < 0.3 && Math.floor(this.time * 9) % 2 === 0); if (!geo) return; if (!m.parent) { m.frustumCulled = false; this.root.add(m); }
    m.geometry = geo; m.scale.setScalar(0.62); m.position.set(0.86, this.y + 1.55 + Math.sin(this.time * 5) * 0.08, 0.1); m.rotation.y = Math.sin(this.time * 2.4) * 0.5;
  }
  get stat() { return CHARS[this.id]; }
  get rig(): Rig { return this.rigs.get(this.id)!; }
  setChar(id: string): void {
    this.id = CHARS[id] ? id : "boy";
    if (!this.rigs.has(this.id)) { const r = new Rig(this.id, this.art); this.rigs.set(this.id, r); this.root.add(r.root); }
    for (const [k, r] of this.rigs) r.root.visible = k === this.id;
  }
  reset(): void {
    this.lane = this.lastLane = 1; this.x = LANES[1]; this.y = 0; this.vx = this.vy = this.squash = this.low = this.yaw = 0; this.jumpT = this.slideT = -1; this.fly = null; this.invincible = 0; this.stumbleT = 0; this.giant = 0; this.buffered = null;
    this.rig.root.rotation.set(0, 0, 0); this.rig.root.position.set(0, 0, 0);
  }
  get clock(): number { return this.time; }
  get airborne(): boolean { return this.jumpT >= 0; }
  get sliding(): boolean { return this.slideT >= 0; }
  // 回傳實際發生的動作（給音效用）；做不到就先記著，落地馬上做
  act(a: Action): Action | null {
    if (this.fly) return null;
    if (a === "left" || a === "right") {
      const n = this.lane + (a === "left" ? -1 : 1);
      const dir = a === "left" ? -1 : 1; if (n < 0 || n >= LANE_COUNT) { this.vx += dir * TUNING.edgeNudge; return null; }
      this.lastLane = this.lane; this.leftAt = this.time; this.lane = n; this.vx = dir * Math.max(TUNING.laneKick, this.vx * dir); return a;
    }
    if (a === "jump") {
      if (!this.stat.canJump) return null;
      if (this.airborne) { this.buffered = { a, t: TUNING.inputBuffer }; return null; }
      this.slideT = -1; this.jumpT = 0; this.vy = (4 * TUNING.jumpHeight * this.stat.jump) / TUNING.jumpTime; this.squash = -TUNING.squash; return a;
    }
    if (!this.stat.canSlide) return null;
    if (this.airborne) { this.vy = Math.min(this.vy, -TUNING.fastFall); this.buffered = { a, t: 0.4 }; return null; } // 空中按滑＝快速落地
    this.slideT = 0; return a;
  }
  walkTo(lane: number): void { if (lane === this.lane) return; this.lane = lane; }
  bounceBack(): void { this.lane = this.lastLane; this.vx *= -0.4; this.leftAt = -9; }
  launch(dir: number): void { this.fly = { t: 0, vx: dir, spin: 7 + Math.random() * 5 }; this.jumpT = this.slideT = -1; }

  // side：換道用的時間。慢動作時世界變慢，換道照正常速度，手感才不會黏
  update(dt: number, speed: number, running: boolean, side = dt): Action | null {
    this.time += dt;
    let done: Action | null = null;
    this.invincible = Math.max(0, this.invincible - dt); this.stumbleT = Math.max(0, this.stumbleT - dt);
    if (this.buffered) { this.buffered.t -= dt; if (this.buffered.t <= 0) this.buffered = null; else if (!this.airborne && running) { const a = this.buffered.a; this.buffered = null; done = this.act(a); } }
    { // 換道：臨界阻尼彈簧，速度是連續的，所以連按、反悔都接得上，不會一頓一頓
      const w = TUNING.laneSnap, to = LANES[this.lane], e = this.x - to, k = (this.vx + w * e) * side, d = Math.exp(-w * side); this.vx = (this.vx - w * k) * d; this.x = to + (e + k) * d;
    }
    if (this.jumpT >= 0) { // 重力固定，空中按滑只是改往下的速度，所以不會瞬移
      const G = (8 * TUNING.jumpHeight * this.stat.jump) / TUNING.jumpTime ** 2; this.jumpT += dt; this.y += this.vy * dt - 0.5 * G * dt * dt; this.vy -= G * dt;
      if (this.y <= 0) { this.y = this.vy = 0; this.jumpT = -1; this.squash = TUNING.squash; }
    } else this.y = 0;
    this.squash *= Math.exp(-dt * 13); this.low += ((this.sliding ? 1 : 0) - this.low) * (1 - Math.exp(-dt * 22)); this.yaw = -this.vx * TUNING.laneTurn;
    if (this.slideT >= 0) { this.slideT += dt; if (this.slideT > TUNING.slideTime) this.slideT = -1; }

    const rig = this.rig, r = rig.root, g = this.green.root;
    const lean = -this.vx * TUNING.laneLean, sq = this.fly ? 0 : this.squash;
    this.root.position.set(this.x, 0, 0);
    if (this.fly) { // 被撞飛：往鏡頭翻滾
      const f = this.fly; f.t += dt; const u = f.t; r.position.set(f.vx * u * 2.4, Math.max(0, 8.5 * u - 8.2 * u * u) + 0.1, 2.2 * u); r.rotation.set(f.spin * u * 0.8, f.spin * u * 0.5, f.spin * u * 0.35); rig.pose("fly", dt, 10);
      if (r.position.y <= 0.1 && u > 0.5) { r.rotation.set(-Math.PI / 2, 0.4, 0); r.position.y = 0.2; }
    } else {
      r.position.set(0, this.y, 0); r.rotation.set(this.stumbleT > 0 ? -Math.sin((this.stumbleT / TUNING.stumbleTime) * Math.PI) * 0.75 : 0, 0, lean);
      rig.pose(!running ? "idle" : this.airborne ? "jump" : this.sliding ? "slide" : "run", dt, speed);
    }
    { const z = this.stat.size * (1 + this.giant * 0.4); r.scale.set(z * (1 + sq * 0.6), z * (1 - sq), z * (1 + sq * 0.6)); }
    this.hands.position.y = this.y; this.hands.rotation.set(r.rotation.x, this.yaw, lean); this.hands.scale.copy(r.scale); // 跟著身體一起傾斜
    this.bagMesh.forEach((m, i) => { m.visible = i < this.bags && !this.fly && this.giant < 0.02 && !(this.invincible > 0 && Math.floor(this.time * 14) % 2 === 0); if (!m.visible) return; const [x, y, z] = HOLD[i], sw = Math.sin(this.time * 11 + i * 2) * 0.09; m.position.set(x, y - this.low * 0.3, z); m.rotation.set(sw * 2, 0, x > 0 ? 0.1 + sw : -0.1 + sw); });
    const big = this.giant > 0.02; g.visible = big; r.visible = !big && !(this.invincible > 0 && !this.fly && Math.floor(this.time * 14) % 2 === 0);
    if (big) { g.scale.setScalar(1 + (TUNING.fever.scale - 1) * this.giant); g.position.y = this.y; g.rotation.z = lean; this.green.pose(running ? (this.airborne ? "jump" : "run") : "idle", dt, speed * 0.55); }
    return done;
  }
  showcase(dt: number, wave: boolean): void { this.root.position.set(this.x, 0, 0); this.rig.root.visible = true; this.green.root.visible = false; for (const m of this.bagMesh) m.visible = false; this.item.visible = false; this.rig.pose(wave ? "wave" : "idle", dt, 0); }
}
