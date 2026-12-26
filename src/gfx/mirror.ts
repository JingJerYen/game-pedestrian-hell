// 路口反射鏡：台灣巷口那種橘色圓鏡。打垃圾車的時候掛在畫面上方，讓你看到背後。
// 做法：用一台往後看的鏡頭把身後畫進小貼圖，再貼到畫面上的圓片（邊緣往外鼓，像真的凸面鏡）。
import * as THREE from "three";
import { TUNING as T } from "../tuning";

export class Mirror {
  readonly cam = new THREE.PerspectiveCamera(T.garbage.mirror.fov, 1, 0.1, 90);
  private readonly target = new THREE.WebGLRenderTarget(384, 384, { stencilBuffer: true, samples: 2 });
  private readonly scene = new THREE.Scene(); private readonly ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private readonly mesh: THREE.Mesh;
  private show = 0; // 0 收起來 → 1 掛出來
  constructor() {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, uniforms: { uMap: { value: this.target.texture } },
      vertexShader: `varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vP; uniform sampler2D uMap;
        void main() {
          vec2 q = vP; float r = length(q); vec3 ink = vec3(0.11, 0.08, 0.125);
          if (q.y > 0.0) { float hood = length(q - vec2(0.0, 0.07)); if (hood < 1.0 && r > 0.9) { gl_FragColor = vec4(hood > 0.955 ? ink : vec3(1.0, 0.42, 0.1), 1.0); return; } } // 遮陽罩
          if (r > 0.93) discard;
          if (r > 0.885) { gl_FragColor = vec4(ink, 1.0); return; }
          if (r > 0.78) { gl_FragColor = vec4(r < 0.81 ? ink : vec3(1.0, 0.48, 0.12), 1.0); return; }
          vec2 p = q / 0.78; float k = 0.62 + 0.38 * dot(p, p); // 凸面鏡：中間放大、邊緣擠在一起
          vec3 c = texture2D(uMap, vec2(-p.x, p.y) * k * 0.5 + 0.5).rgb; c = mix(c, vec3(1.0), 0.16 * smoothstep(0.5, 0.45, abs(p.x * 0.8 + p.y - 0.7) * 2.0)); // 鏡面反光
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), mat); this.scene.add(this.mesh);
  }
  get stage(): [THREE.Scene, THREE.Camera] { return [this.scene, this.ortho]; } // 熱身用
  get on(): boolean { return this.show > 0.01; }
  // before/after：畫鏡子前後，把用不到的東西先藏起來再放回去
  draw(r: THREE.WebGLRenderer, scene: THREE.Scene, dt: number, want: boolean, x: number, before: () => void, after: () => void): void {
    this.show += ((want ? 1 : 0) - this.show) * (1 - Math.exp(-dt * 6)); if (!this.on) return;
    const M = T.garbage.mirror; this.cam.position.set(x * 0.5, M.height, M.from); this.cam.lookAt(x * 0.3, M.look, 14);
    before(); r.setRenderTarget(this.target); r.clear(); r.render(scene, this.cam); r.setRenderTarget(null); after();
    const w = innerWidth, h = innerHeight, tall = h > w, px = (tall ? M.sizeTall * w : M.size * h) / 2, k = 1 - (1 - this.show) ** 2;
    this.mesh.scale.set((px / w) * 2, (px / h) * 2, 1); this.mesh.position.set(0, 1 - ((tall ? M.topTall : M.top) * h + px) / h * 2 + (1 - k) * 1.2, 0);
    r.autoClear = false; r.clearDepth(); r.render(this.scene, this.ortho); r.autoClear = true;
  }
}
