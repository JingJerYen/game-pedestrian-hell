// 天空：一整片背板。漸層分色帶、網點太陽、祥雲、遠山與盆地天際線，顏色全部吃 palettes。
import * as THREE from "three";
import { SKY_U } from "./palettes";
import { U } from "./toon";

// 剪影遮罩圖：R 遠山、G 城市、B 雲
function maskTexture(): THREE.CanvasTexture {
  const cv = document.createElement("canvas"); cv.width = 2048; cv.height = 512;
  const c = cv.getContext("2d")!; c.fillStyle = "#000"; c.fillRect(0, 0, 2048, 512); c.globalCompositeOperation = "lighter";
  const rnd = (() => { let s = 77; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  c.fillStyle = "#f00"; c.beginPath(); c.moveTo(0, 512);
  for (let x = 0; x <= 2048; x += 16) c.lineTo(x, 372 - Math.sin(x * 0.0031) * 46 - Math.sin(x * 0.0092 + 1) * 26 - Math.abs(Math.sin(x * 0.021)) * 14); c.lineTo(2048, 512); c.fill();
  c.fillStyle = "#0f0"; for (let x = 0; x < 2048;) { const w = 24 + rnd() * 50, h = 60 + rnd() * 90; c.fillRect(x, 512 - h, w, h); if (rnd() > 0.5) c.fillRect(x + w * 0.3, 512 - h - 14, w * 0.3, 14); if (rnd() > 0.7) c.fillRect(x + w * 0.5, 512 - h - 34, 3, 34); x += w + (rnd() > 0.8 ? 6 : 0); }
  const tx = 1190; for (let i = 0; i < 7; i++) { const y = 420 - i * 27; c.beginPath(); c.moveTo(tx - 15, y); c.lineTo(tx - 21, y - 27); c.lineTo(tx + 21, y - 27); c.lineTo(tx + 15, y); c.fill(); } c.fillRect(tx - 25, 410, 50, 110); c.fillRect(tx - 8, 212, 16, 24); c.fillRect(tx - 2, 170, 4, 46); // 竹節大樓
  c.fillStyle = "#00f"; const cloud = (x: number, y: number, s: number): void => { // 祥雲：一團卷雲＋拖尾
    c.beginPath(); c.arc(x, y, 26 * s, 0, 7); c.arc(x + 34 * s, y - 12 * s, 32 * s, 0, 7); c.arc(x + 74 * s, y, 26 * s, 0, 7); c.arc(x + 100 * s, y + 8 * s, 17 * s, 0, 7); c.fill(); c.beginPath(); c.roundRect(x - 90 * s, y + 6 * s, 220 * s, 18 * s, 9 * s); c.fill(); c.beginPath(); c.roundRect(x - 30 * s, y + 30 * s, 210 * s, 12 * s, 6 * s); c.fill();
  };
  for (const [x, y, s] of [[180, 120, 1.1], [560, 210, 0.7], [860, 70, 0.9], [1400, 150, 1.2], [1720, 230, 0.7], [1900, 80, 0.9]] as const) cloud(x, y, s);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}

export class Sky {
  readonly mesh: THREE.Mesh;
  private readonly offset = { value: 0 };
  constructor() {
    const mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { ...SKY_U, uMask: { value: maskTexture() }, uOff: this.offset, uAspect: { value: 1.6 }, uFog: U.uFog, uHorizon: { value: 0.6 }, uTime: U.uTime, uDot: U.uDot, uNight: U.uNight },
      vertexShader: `varying vec2 vP; void main() { vP = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vP; uniform vec3 uTop, uLow, uSunC, uCloud, uMount, uCity, uFog; uniform sampler2D uMask; uniform float uOff, uAspect, uHorizon, uSunY, uTime, uDot, uNight;
        float dots(float a) { vec2 q = fract(mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / (uDot * 1.7)) - 0.5; return step(length(q), sqrt(clamp(a, 0.0, 1.0)) * 0.72); }
        void main() {
          float h = (vP.y - uHorizon) / (1.0 - uHorizon + 0.0001); // 0 地平線 → 1 頂
          float g = clamp(h, 0.0, 1.0) * 5.0; float b = floor(g); float t = (b + dots(fract(g))) / 5.0; // 色帶之間用網點過渡
          vec3 col = mix(uLow, uTop, clamp(t, 0.0, 1.0));
          vec2 sp = vec2((vP.x - 0.5) * uAspect + 0.12, h * 0.42 - uSunY * 0.42 + 0.02); float r = length(sp);
          col = mix(col, mix(uSunC, uLow, 0.35), dots((0.24 - r) * 4.0) * 0.8 * step(r, 0.24)); col = mix(col, uSunC, step(r, 0.115));
          vec2 uvc = vec2(vP.x * 0.5 * uAspect * 0.62 + uOff * 0.5 + uTime * 0.0016, h * 0.95 + 0.12);
          float cl = h > 0.0 && uvc.y < 1.0 ? texture2D(uMask, uvc).b : 0.0; col = mix(col, uCloud, step(0.5, cl) * 0.92);
          vec2 uvm = vec2(vP.x * 0.5 * uAspect * 0.62 + uOff, clamp(h * 1.15, 0.0, 1.0)); vec4 m = texture2D(uMask, uvm);
          col = mix(col, uMount, step(0.5, m.r)); vec2 uvt = vec2(uvm.x * 1.0, clamp(h * 1.5, 0.0, 1.0)); col = mix(col, uCity, step(0.5, texture2D(uMask, uvt).g));
          col = mix(col, uFog, 1.0 - smoothstep(-0.02, 0.1, h)); gl_FragColor = vec4(col, 1.0);
        }`,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -10;
  }
  update(aspect: number, horizon: number, bendX: number): void {
    const u = (this.mesh.material as THREE.ShaderMaterial).uniforms;
    u.uAspect.value = aspect; u.uHorizon.value = horizon; this.offset.value = 0.18 - bendX * 60;
  }
}
