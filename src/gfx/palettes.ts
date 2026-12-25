// 十殿的天色：清晨 → 正午 → 黃昏 → 夜市 → 血月。換殿時整組顏色慢慢過渡。
import * as THREE from "three";
import { U } from "./toon";

export interface Palette {
  skyTop: number; skyLow: number; sun: number; cloud: number; mountain: number; city: number;
  lit: number; shade: number; fog: number; ink: number; shadow: number; shadowA: number; night: number; sunY: number;
}
export const PALETTES: Palette[] = [
  { skyTop: 0x4fb8d9, skyLow: 0xffeec2, sun: 0xfff7d6, cloud: 0xffffff, mountain: 0x8fc4c0, city: 0xb9d8cf, lit: 0xfffaf0, shade: 0x9d92bd, fog: 0xf6ebcb, ink: 0x2a1d33, shadow: 0x4b3a78, shadowA: 0.42, night: 0, sunY: 0.36 },
  { skyTop: 0x1f8fe0, skyLow: 0xbdeaf7, sun: 0xffffff, cloud: 0xffffff, mountain: 0x6fb0b8, city: 0xa8d3df, lit: 0xffffff, shade: 0x8f8fc0, fog: 0xcfeaf0, ink: 0x221a36, shadow: 0x3a3478, shadowA: 0.45, night: 0, sunY: 0.62 },
  { skyTop: 0x12a5b8, skyLow: 0xfff3a6, sun: 0xffffff, cloud: 0xfffbe0, mountain: 0x7fc29a, city: 0xd7e29a, lit: 0xfffbe2, shade: 0xa08aa8, fog: 0xf5f0b4, ink: 0x2c1d24, shadow: 0x5a3560, shadowA: 0.5, night: 0, sunY: 0.8 },
  { skyTop: 0xff7a4d, skyLow: 0xffe08a, sun: 0xfff2b8, cloud: 0xffb27a, mountain: 0xc9607a, city: 0xf09a6a, lit: 0xffe6bd, shade: 0xa8709a, fog: 0xffcf8f, ink: 0x3a1430, shadow: 0x6a2a68, shadowA: 0.46, night: 0.25, sunY: 0.24 },
  { skyTop: 0x5a2f8f, skyLow: 0xff8f7a, sun: 0xffc27a, cloud: 0xd96a9a, mountain: 0x6a3a80, city: 0xa85a8a, lit: 0xf5c4c4, shade: 0x7d5aa0, fog: 0xe88a8f, ink: 0x25103a, shadow: 0x3a1a68, shadowA: 0.45, night: 0.6, sunY: 0.14 },
  { skyTop: 0x141440, skyLow: 0x5a3a9a, sun: 0xfff0b0, cloud: 0x3a3a86, mountain: 0x1f1f55, city: 0x33307a, lit: 0x8f8fd0, shade: 0x4a4690, fog: 0x3d3482, ink: 0x0d0a24, shadow: 0x06041c, shadowA: 0.42, night: 1, sunY: 0.66 },
  { skyTop: 0x2a1a2f, skyLow: 0xc96a2a, sun: 0xffd28a, cloud: 0x6a3a3a, mountain: 0x3a2030, city: 0x7a4030, lit: 0xd9a070, shade: 0x6a4668, fog: 0x8a4a34, ink: 0x1a0a14, shadow: 0x140616, shadowA: 0.45, night: 0.9, sunY: 0.5 },
  { skyTop: 0x1b3a45, skyLow: 0x7fb0a4, sun: 0xd9f0e0, cloud: 0x3d666a, mountain: 0x274d55, city: 0x47777a, lit: 0xa9c9c4, shade: 0x4f6f88, fog: 0x5d8f8c, ink: 0x0c1a24, shadow: 0x08141f, shadowA: 0.42, night: 0.85, sunY: 0.7 },
  { skyTop: 0x2a0a2a, skyLow: 0xd9364a, sun: 0xffd0a0, cloud: 0x7a1a3f, mountain: 0x3f0f30, city: 0x7a1f3f, lit: 0xe0909a, shade: 0x6a3a74, fog: 0x9a2a48, ink: 0x16040f, shadow: 0x12020f, shadowA: 0.45, night: 0.95, sunY: 0.44 },
  { skyTop: 0x12040a, skyLow: 0xff5a1f, sun: 0xffe14d, cloud: 0x7a0f14, mountain: 0x2a060c, city: 0x6a1010, lit: 0xf0a080, shade: 0x74344a, fog: 0xa8301c, ink: 0x100206, shadow: 0x0c0106, shadowA: 0.5, night: 1, sunY: 0.4 },
];

export const SKY_U = {
  uTop: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uCloud: { value: new THREE.Color() },
  uMount: { value: new THREE.Color() }, uCity: { value: new THREE.Color() }, uSunY: { value: 0.4 },
};
type ColorKey = "skyTop" | "skyLow" | "sun" | "cloud" | "mountain" | "city" | "lit" | "shade" | "fog" | "ink" | "shadow";
const TARGET: Record<ColorKey, { value: THREE.Color }> = {
  skyTop: SKY_U.uTop, skyLow: SKY_U.uLow, sun: SKY_U.uSunC, cloud: SKY_U.uCloud, mountain: SKY_U.uMount, city: SKY_U.uCity,
  lit: U.uLit, shade: U.uShade, fog: U.uFog, ink: U.uInkColor, shadow: U.uShadowColor,
};
const c = new THREE.Color();
let current = 0;
export function setPalette(i: number): void { current = i % PALETTES.length; updatePalette(1000); }
export function targetPalette(i: number): void { current = i % PALETTES.length; }
export function updatePalette(dt: number): void {
  const p = PALETTES[current], k = 1 - Math.exp(-dt * 1.6);
  for (const key of Object.keys(TARGET) as ColorKey[]) TARGET[key].value.lerp(c.setHex(p[key]), k);
  U.uNight.value += (p.night - U.uNight.value) * k;
  U.uShadowAlpha.value += (p.shadowA - U.uShadowAlpha.value) * k;
  SKY_U.uSunY.value += (p.sunY - SKY_U.uSunY.value) * k;
}
