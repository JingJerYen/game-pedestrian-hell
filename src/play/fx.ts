// 特效：彩紙碎片、灰塵、雨、火星。全部用一個 InstancedMesh，不在跑的時候配置記憶體。
import * as THREE from "three";
import { Sculpt } from "../gfx/sculpt";
import { toon, glowMat } from "../gfx/toon";

const N = 220, W = 170;
interface P { on: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; vr: number; s: number; life: number; max: number; g: number }
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
export type Weather = "none" | "rain" | "ember" | "petal" | "storm" | "paper" | "fly";
// 天氣的樣子：顏色、往下掉多快（負＝往上飄）、雨絲還是紙片、大小
const SKY: Record<Exclude<Weather, "none">, { colors: number[]; fall: number; vary: number; streak: number; size: number }> = {
  rain: { colors: [0x9fd9e0], fall: 1.5, vary: 1, streak: 1.1, size: 0.035 }, storm: { colors: [0xb8d8d0, 0xb8d8d0, 0x7fa86a], fall: 1.9, vary: 1.2, streak: 1.5, size: 0.04 },
  ember: { colors: [0xffd23f, 0xff7a2a, 0xff7a2a], fall: -0.1, vary: -0.12, streak: 0, size: 0.09 }, petal: { colors: [0xffb0c8], fall: 0.12, vary: 0, streak: 0, size: 0.09 },
  paper: { colors: [0xff3b30, 0xff3b30, 0xffcf3f], fall: 0.16, vary: 0.1, streak: 0, size: 0.1 }, fly: { colors: [0xb6ff4a, 0x8a5ad0], fall: -0.05, vary: 0.1, streak: 0, size: 0.07 },
};

export class Fx {
  readonly root = new THREE.Group();
  private readonly mesh: THREE.InstancedMesh; private readonly ps: P[] = []; private cur = 0;
  private readonly sky: THREE.InstancedMesh; private readonly ws: { x: number; y: number; z: number; k: number }[] = [];
  weather: Weather = "none";
  shake = 0;
  wind = 0; // -1~1：強風時雨絲整片往旁邊斜
  constructor() {
    const s = new Sculpt(); s.box(0, -0.5, 0, 1, 1, 1, 0xffffff, { glow: 1, ink: 0.8 });
    this.mesh = new THREE.InstancedMesh(s.build(), toon, N); this.mesh.frustumCulled = false; this.root.add(this.mesh);
    for (let i = 0; i < N; i++) { this.ps.push({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, vr: 0, s: 0, life: 0, max: 1, g: 0 }); this.mesh.setMatrixAt(i, m4.makeScale(0, 0, 0)); this.mesh.setColorAt(i, col.setHex(0xffffff)); }
    const w = new THREE.PlaneGeometry(1, 1); const n = w.attributes.position.count; w.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); 
    this.sky = new THREE.InstancedMesh(w, glowMat, W); this.sky.frustumCulled = false; this.sky.renderOrder = 5; this.root.add(this.sky);
    for (let i = 0; i < W; i++) { this.ws.push({ x: Math.random(), y: Math.random(), z: Math.random(), k: Math.random() }); this.sky.setColorAt(i, col.setHex(0xffffff)); }
    this.sky.visible = false;
  }
  burst(x: number, y: number, z: number, colors: number[], n = 14, power = 7, size = 0.2, g = 16): void {
    for (let i = 0; i < n; i++) {
      const p = this.ps[this.cur], a = Math.random() * 6.28, u = 0.35 + Math.random() * 0.65;
      Object.assign(p, { on: true, x, y, z, vx: Math.cos(a) * power * u, vy: (0.4 + Math.random()) * power * 0.8, vz: Math.sin(a) * power * u * 0.8 + 2, r: a, vr: (Math.random() - 0.5) * 16, s: size * (0.5 + Math.random()), life: 0, max: 0.55 + Math.random() * 0.45, g });
      this.mesh.setColorAt(this.cur, col.setHex(colors[i % colors.length])); this.cur = (this.cur + 1) % N;
    }
    this.mesh.instanceColor!.needsUpdate = true;
  }
  dust(x: number, z: number): void { this.burst(x, 0.1, z, [0xfff6e0, 0xe9e2d2], 2, 1.4, 0.09, 2); }
  setWeather(w: Weather): void {
    if (w === this.weather) return; this.weather = w; this.sky.visible = w !== "none"; if (w === "none") return; const C = SKY[w].colors;
    for (let i = 0; i < W; i++) this.sky.setColorAt(i, col.setHex(C[i % C.length])); this.sky.instanceColor!.needsUpdate = true;
  }
  update(dt: number, speed: number, camX: number): void {
    this.shake = Math.max(0, this.shake - dt * 2.4);
    for (let i = 0; i < N; i++) {
      const p = this.ps[i]; if (!p.on) continue; p.life += dt;
      if (p.life > p.max) { p.on = false; this.mesh.setMatrixAt(i, m4.makeScale(0, 0, 0)); continue; }
      p.vy -= p.g * dt; p.x += p.vx * dt; p.y = Math.max(0.05, p.y + p.vy * dt); p.z += (p.vz + speed * 0.5) * dt; p.r += p.vr * dt;
      const s = p.s * (1 - (p.life / p.max) ** 2); this.mesh.setMatrixAt(i, m4.compose(v.set(p.x, p.y, p.z), q.setFromEuler(e.set(p.r, p.r * 0.7, 0)), sc.set(s, s, s * 0.4)));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.weather !== "none") {
      const K = SKY[this.weather], rain = K.streak > 0, slant = 0.1 - this.wind * 0.9; q.setFromEuler(e.set(rain ? 0.35 : 0, 0, rain ? slant : 0));
      for (let i = 0; i < W; i++) {
        const w = this.ws[i]; w.y -= dt * (K.fall + w.k * K.vary); w.z += dt * speed * 0.03; w.x += this.wind * dt * (0.5 + w.k) + (rain ? 0 : Math.sin(w.k * 40 + w.y * 9) * dt * 0.05);
        w.x -= Math.floor(w.x); w.y -= Math.floor(w.y); w.z -= Math.floor(w.z);
        const s = rain ? K.size : K.size * (1 + w.k * 1.1); this.sky.setMatrixAt(i, m4.compose(v.set(camX + (w.x - 0.5) * 24, w.y * 11, 4 - w.z * 30), q, sc.set(s, rain ? K.streak : s, 1)));
      }
      this.sky.instanceMatrix.needsUpdate = true;
    }
  }
}
