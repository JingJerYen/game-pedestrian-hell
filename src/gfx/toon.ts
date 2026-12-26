// 全遊戲唯一的一套著色器：平塗色塊＋兩段明暗＋墨線＋分層霧＋世界彎曲。
// 街屋、車、人、道具全部用同一個 material，所以畫風一定一致——這是重做的核心決定。
import * as THREE from "three";
import { TUNING } from "../tuning";

// 所有 material 共用同一組 uniform 物件，換殿（換天色）只要改這裡一次
export const U = {
  uTime: { value: 0 },
  uSun: { value: new THREE.Vector3(-0.36, 0.8, 0.42).normalize() },
  uLit: { value: new THREE.Color(1, 1, 1) },
  uShade: { value: new THREE.Color(0.6, 0.6, 0.8) },
  uInkColor: { value: new THREE.Color(0.1, 0.07, 0.12) },
  uFog: { value: new THREE.Color(0.9, 0.9, 0.9) },
  uFogRange: { value: new THREE.Vector2(34, 118) },
  uNight: { value: 0 }, // 0 白天 → 1 夜晚：發光面（招牌、窗、車燈）不受光影變暗
  uBend: { value: new THREE.Vector2(0, 0.0011) }, // 世界彎曲：x 左右蜿蜒、y 往下沉
  uShadowColor: { value: new THREE.Color(0.12, 0.08, 0.25) },
  uShadowAlpha: { value: 0.36 },
  uInk: { value: 1 },
  uDot: { value: 5 }, // 網點大小（螢幕像素，隨 pixelRatio 調）
  uSigns: { value: null as THREE.Texture | null },
  uWalls: { value: null as THREE.Texture | null },
  // 停電：只有手電筒、車燈、火花照得到的地方看得見
  uDark: { value: 0 }, uSpark: { value: 0 }, uMe: { value: 0 }, // 有多暗、火花多亮、主角的 x
  uTorch: { value: new THREE.Vector4(TUNING.dark.near, TUNING.dark.far, TUNING.dark.spread, TUNING.dark.ambient) }, uBeam: { value: TUNING.dark.beam },
  uLamps: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 9999, 1, 0)) }, // 車燈：x、z、朝哪邊（±1）、車頭角度
};
// 某個位置有多亮（0~1）。w 是世界座標的 xz；沒停電時一律 1
export const LAMP = /* glsl */ `
  uniform float uDark, uSpark, uMe, uBeam; uniform vec4 uTorch; uniform vec4 uLamps[4];
  float lampAt(vec2 w) {
    if (uDark < 0.01) return 1.0;
    float f = -w.y, l = step(-1.5, f) * (1.0 - smoothstep(uTorch.x, uTorch.y, f)) * (1.0 - smoothstep(0.0, 1.8, abs(w.x - uMe * 0.7) - 1.5 - f * uTorch.z));
    l = max(l, 1.0 - smoothstep(1.8, 4.2, length(w - vec2(uMe, 0.0))));
    for (int i = 0; i < 4; i++) {
      vec4 q = uLamps[i]; vec2 d = w - q.xy, h = vec2(sin(q.w), cos(q.w)) * q.z; float a = dot(d, h), b = abs(d.x * h.y - d.y * h.x);
      l = max(l, step(-2.4, a) * (1.0 - smoothstep(4.0, uBeam, a)) * (1.0 - smoothstep(0.0, 1.1, b - 1.1 - max(a, 0.0) * 0.13)));
    }
    l = max(mix(l, floor(l * 3.0 + 0.5) / 3.0, 0.6), uSpark);
    return mix(1.0, mix(uTorch.w, 1.0, l), uDark);
  }
`;

const COMMON = /* glsl */ `
  uniform vec2 uBend;
  vec4 bendWorld(vec4 w) {
    float d = max(cameraPosition.z - w.z, 0.0);
    w.y -= d * d * uBend.y;
    w.x += d * d * uBend.x;
    return w;
  }
`;

const VERT = /* glsl */ `
  attribute vec3 color;
  attribute vec4 fx; // x 貼圖頁(0 無/1 招牌/2 牆面) y 發光 z 墨線粗細(0=正常面)
  varying vec3 vColor; varying vec2 vUv; varying vec3 vN; varying float vPage; varying float vGlow; varying float vInk; varying float vDist; varying vec2 vW;
  uniform float uInk;
  ${COMMON}
  void main() {
    vColor = color; vUv = uv; vPage = fx.x; vGlow = fx.y; vInk = fx.z;
    mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
      m = modelMatrix * instanceMatrix;
    #endif
    #ifdef USE_INSTANCING_COLOR
      vColor *= instanceColor;
    #endif
    vN = normalize(mat3(m) * normal);
    vec4 w = m * vec4(position, 1.0);
    float dist = distance(cameraPosition, w.xyz);
    if (fx.z > 0.0) {
      // 墨線：反面外殼沿平均法線推出去；遠處按距離加粗才看得到，太遠淡出
      float t = clamp(dist * 0.0021, 0.012, 0.055) * fx.z * uInk;
      w.xyz += vN * t;
    }
    vDist = dist; vW = w.xz;
    gl_Position = projectionMatrix * viewMatrix * bendWorld(w);
  }
`;

const FRAG = /* glsl */ `
  varying vec3 vColor; varying vec2 vUv; varying vec3 vN; varying float vPage; varying float vGlow; varying float vInk; varying float vDist; varying vec2 vW;
  ${LAMP}
  uniform vec3 uSun, uLit, uShade, uInkColor, uFog, uFlash;
  uniform vec2 uFogRange;
  uniform float uNight, uDot, uFlashAmt;
  uniform sampler2D uSigns, uWalls;
  float dots(float amt) { // 45 度網點：amt 0→1 = 點由小到滿
    vec2 p = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / uDot;
    vec2 q = fract(p) - 0.5;
    return step(length(q), sqrt(clamp(amt, 0.0, 1.0)) * 0.72);
  }
  void main() {
    vec3 base = vColor;
    if (vPage > 1.5) base *= texture2D(uWalls, vUv).rgb;
    else if (vPage > 0.5) base *= texture2D(uSigns, vUv).rgb;
    vec3 col;
    if (vInk > 0.0) {
      col = uInkColor;
    } else {
      float l = dot(normalize(vN), uSun);
      float shade = 1.0 - smoothstep(0.02, 0.06, l);
      // 明暗交界一圈網點（近處才有，遠處會糊成雜訊）
      float mid = (1.0 - smoothstep(0.06, 0.42, l)) * (1.0 - smoothstep(14.0, 30.0, vDist));
      float lamp = step(0.9, vGlow); // 燈箱類：不打網點、陰影減半，字才讀得清楚
      shade = max(shade, dots(mid * 0.5)) ;
      shade *= 1.0 - lamp * 0.62; if (lamp > 0.5) shade = 0.38 * (1.0 - smoothstep(0.02, 0.06, l));
      col = mix(base * uLit, base * uShade, shade);
      col = mix(col, min(base * 1.06, vec3(1.0)), vGlow * uNight);
    }
    col *= mix(lampAt(vW), 1.0, step(0.5, vGlow) * step(vPage, 0.5)); // 停電：招牌也沒電，只剩真正的燈
    // 霧分四層，像套色印刷的遠近分版
    float f = clamp((vDist - uFogRange.x) / (uFogRange.y - uFogRange.x), 0.0, 1.0);
    float fb = floor(f * 5.0 + 0.5) / 5.0;
    f = mix(f, fb, 0.65);
    f *= 1.0 - vGlow * uNight * 0.45;
    col = mix(col, uFog, f * 0.94);
    col = mix(col, uFlash, uFlashAmt);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export interface ToonMat extends THREE.ShaderMaterial {
  uniforms: typeof U & { uFlash: { value: THREE.Color }; uFlashAmt: { value: number } };
}

// 需要單獨閃光（被撞、變身）的東西自己拿一份；其他共用 toon
export function makeToon(): ToonMat {
  return new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: { ...U, uFlash: { value: new THREE.Color(1, 1, 1) }, uFlashAmt: { value: 0 } },
  }) as unknown as ToonMat;
}
export const toon = makeToon();

// 影子：同一份幾何壓扁投影到地面，用 stencil 避免重疊處變兩倍黑 → 乾淨的剪影
export const shadowMat = new THREE.ShaderMaterial({
  vertexShader: /* glsl */ `
    attribute vec4 fx;
    uniform vec3 uSun;
    ${COMMON}
    void main() {
      mat4 m = modelMatrix;
      #ifdef USE_INSTANCING
        m = modelMatrix * instanceMatrix;
      #endif
      vec4 w = m * vec4(position, 1.0);
      float y = max(w.y, 0.0);
      w.xz -= uSun.xz / uSun.y * y;
      w.y = 0.03;
      gl_Position = projectionMatrix * viewMatrix * bendWorld(w);
      if (fx.z > 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // 墨線外殼不投影
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uShadowColor; uniform float uShadowAlpha;
    void main() { gl_FragColor = vec4(uShadowColor, uShadowAlpha); }`,
  uniforms: U,
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  stencilWrite: true,
  stencilRef: 1,
  stencilFunc: THREE.NotEqualStencilFunc,
  stencilZPass: THREE.ReplaceStencilOp,
});

// 地面：自己的貼圖，吃光影色與霧，不畫墨線
export function makeGroundMat(map: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying float vDist; varying vec2 vW;
      ${COMMON}
      void main() {
        vUv = uv;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vDist = distance(cameraPosition, w.xyz); vW = w.xz;
        gl_Position = projectionMatrix * viewMatrix * bendWorld(w);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; varying float vDist; varying vec2 vW;
      ${LAMP}
      uniform sampler2D uMap; uniform vec3 uLit, uShade, uFog; uniform vec2 uFogRange; uniform float uNight;
      void main() {
        vec3 c = texture2D(uMap, vUv).rgb;
        vec3 col = c * mix(uLit, uShade, uNight * 0.35) * lampAt(vW);
        float f = clamp((vDist - uFogRange.x) / (uFogRange.y - uFogRange.x), 0.0, 1.0);
        gl_FragColor = vec4(mix(col, uFog, f * 0.94), 1.0);
      }`,
    uniforms: { ...U, uMap: { value: map } },
  });
}

// 半透明發光片（車燈、警示區、光環）：顏色吃頂點色，加法混色
export const glowMat = new THREE.ShaderMaterial({
  vertexShader: /* glsl */ `
    attribute vec3 color; varying vec3 vC; varying vec2 vUv;
    ${COMMON}
    void main() {
      vC = color; vUv = uv;
      mat4 m = modelMatrix;
      #ifdef USE_INSTANCING
        m = modelMatrix * instanceMatrix;
      #endif
      #ifdef USE_INSTANCING_COLOR
        vC *= instanceColor;
      #endif
      gl_Position = projectionMatrix * viewMatrix * bendWorld(m * vec4(position, 1.0));
    }`,
  fragmentShader: /* glsl */ `
    varying vec3 vC; varying vec2 vUv;
    void main() { float a = 1.0 - vUv.y; gl_FragColor = vec4(vC * a, a); }`,
  uniforms: U,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
});
