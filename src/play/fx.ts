// 特效：彩紙碎片、灰塵、雨、火星。全部用一個 InstancedMesh，不在跑的時候配置記憶體。
import * as THREE from "three";
import { Sculpt } from "../gfx/sculpt";
import { toon, glowMat } from "../gfx/toon";

const N = 220, W = 170;
interface P { on: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; vr: number; s: number; life: number; max: number; g: number }
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
export type Weather = "none" | "rain" | "ember" | "petal";

export class Fx {
  readonly root = new THREE.Group();
  private readonly mesh: THREE.InstancedMesh; private readonly ps: P[] = []; private cur = 0;
  private readonly sky: THREE.InstancedMesh; private readonly ws: { x: number; y: number; z: number; k: number }[] = [];
  weather: Weather = "none";
  shake = 0;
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
    if (w === this.weather) return; this.weather = w; this.sky.visible = w !== "none";
    for (let i = 0; i < W; i++) this.sky.setColorAt(i, w === "rain" ? col.setHex(0x9fd9e0) : w === "petal" ? col.setHex(0xffb0c8) : col.setHex(i % 3 ? 0xff7a2a : 0xffd23f)); this.sky.instanceColor!.needsUpdate = true;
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
      const rain = this.weather === "rain"; q.setFromEuler(e.set(rain ? 0.35 : 0, 0, rain ? 0.1 : 0));
      for (let i = 0; i < W; i++) {
        const w = this.ws[i]; w.y += dt * (rain ? -(1.5 + w.k) : this.weather === "petal" ? -0.12 : 0.1 + w.k * 0.12); w.z += dt * speed * 0.03; w.x += rain ? 0 : Math.sin(w.k * 40 + w.y * 9) * dt * 0.05;
        w.y -= Math.floor(w.y); w.z -= Math.floor(w.z);
        const s = rain ? 0.035 : 0.09 + w.k * 0.1; this.sky.setMatrixAt(i, m4.compose(v.set(camX + (w.x - 0.5) * 24, w.y * 11, 4 - w.z * 30), q, sc.set(s, rain ? 1.1 : s, 1)));
      }
      this.sky.instanceMatrix.needsUpdate = true;
    }
  }
}
