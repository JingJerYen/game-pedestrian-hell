// 淹水：一整片會流動的混濁水面。花紋黏在馬路上（跟著世界捲動），畫法跟其他東西一樣是色塊加白線。
import * as THREE from "three";
import { LAMP, U } from "./toon";
import { ROAD } from "../tuning";

export const WATER_Y = 0.27;
export class Water {
  readonly mesh: THREE.Mesh; private readonly scroll = { value: 0 }; private readonly level = { value: 0 };
  constructor(length: number) {
    const g = new THREE.PlaneGeometry(ROAD.right - ROAD.left + 26, length, 8, 70); g.rotateX(-Math.PI / 2); g.translate((ROAD.left + ROAD.right) / 2, 0, -length / 2 + 14);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...U, uScroll: this.scroll, uLevel: this.level },
      vertexShader: /* glsl */ `
        varying vec2 vW; varying float vDist; uniform vec2 uBend; uniform float uLevel;
        void main() { vec4 w = modelMatrix * vec4(position, 1.0); w.y = uLevel; vW = w.xz; vDist = distance(cameraPosition, w.xyz); float d = max(cameraPosition.z - w.z, 0.0); w.y -= d * d * uBend.y; w.x += d * d * uBend.x; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */ `
        varying vec2 vW; varying float vDist; uniform float uScroll, uTime, uLevel; uniform vec3 uFog, uLit; uniform vec2 uFogRange;
        ${LAMP}
        void main() {
          vec2 p = vec2(vW.x, vW.y - uScroll); float t = uTime;
          float v = sin(p.x * 1.5 + sin(p.y * 0.8 + t * 1.3) * 1.3) + sin(p.y * 1.15 + sin(p.x * 0.9 - t) * 1.5);
          float cut = step(0.1, sin(p.x * 0.7 + p.y * 0.43 + t * 0.4) + 0.35); // 白線斷斷續續才像水
          float line = (1.0 - smoothstep(0.05, 0.11, abs(v - 0.4))) * cut * (1.0 - smoothstep(18.0, 46.0, vDist));
          vec3 col = mix(vec3(0.42, 0.36, 0.24), uFog, 0.42) * uLit; col = mix(col, col * 0.82, step(0.9, v)); col = mix(col, vec3(1.0, 0.99, 0.92), line * 0.85); col *= lampAt(vW);
          float f = clamp((vDist - uFogRange.x) / (uFogRange.y - uFogRange.x), 0.0, 1.0);
          gl_FragColor = vec4(mix(col, uFog, f * 0.94), min(1.0, uLevel * 4.0) * mix(0.74, 0.95, line));
        }`,
    });
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1.5; this.mesh.visible = false;
  }
  update(dt: number, dist: number, on: boolean): void {
    this.level.value += ((on ? WATER_Y : -0.08) - this.level.value) * (1 - Math.exp(-dt * 1.4)); this.scroll.value = dist; this.mesh.visible = this.level.value > 0.01;
  }
}
