// 主角專用的白色貼紙邊：再套一層更大的外殼，在滿街招牌裡一眼找得到自己。
import * as THREE from "three";
import { U } from "./toon";
export const haloMat = new THREE.ShaderMaterial({
  vertexShader: /* glsl */ `
    attribute vec4 fx; uniform vec2 uBend;
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.0);
      if (fx.z > 0.0) w.xyz += normalize(mat3(modelMatrix) * normal) * clamp(distance(cameraPosition, w.xyz) * 0.0021, 0.012, 0.055) * (fx.z + 2.4);
      float d = max(cameraPosition.z - w.z, 0.0); w.y -= d * d * uBend.y; w.x += d * d * uBend.x;
      gl_Position = projectionMatrix * viewMatrix * w;
      gl_Position.z += 0.004 * gl_Position.w;
      if (fx.z <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`,
  fragmentShader: `uniform vec3 uHalo; void main() { gl_FragColor = vec4(uHalo, 1.0); }`,
  uniforms: { ...U, uHalo: { value: new THREE.Color(1, 1, 1) } },
});
