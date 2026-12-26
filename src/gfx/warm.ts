// 熱身：開場時把全部模型送進顯示卡、每一種材質都先畫過一次。
// 不先做的話，跑到新街景的那一瞬間才上傳（一次好幾 MB），手機就會頓一下。
import * as THREE from "three";
import { toon } from "./toon";

export async function warm(r: THREE.WebGLRenderer, geos: THREE.BufferGeometry[], scenes: [THREE.Scene, THREE.Camera][], tick: (p: number) => Promise<void>): Promise<void> {
  const target = new THREE.WebGLRenderTarget(4, 4, { stencilBuffer: true }), stage = new THREE.Scene(), mesh = new THREE.Mesh(undefined, toon); mesh.frustumCulled = false; stage.add(mesh);
  for (let i = 0; i < geos.length; i++) { mesh.geometry = geos[i]; r.setRenderTarget(target); r.render(stage, scenes[0][1]); if (i % 12 === 11) { r.setRenderTarget(null); await tick(i / geos.length); } }
  for (const [scene, cam] of scenes) { // 全部打開畫一次，再還原
    const was: [THREE.Object3D, boolean, boolean][] = []; scene.traverse((o) => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    r.setRenderTarget(target); r.render(scene, cam); for (const [o, v, f] of was) { o.visible = v; o.frustumCulled = f; }
  }
  r.setRenderTarget(null); target.dispose();
}
