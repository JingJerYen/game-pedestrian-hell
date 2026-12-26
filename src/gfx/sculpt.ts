// 幾何捏塑器：用方塊／圓柱／球／側面輪廓擠出，把一個東西的所有零件合成「一個」幾何。
// 每個零件自動附一層反面外殼當墨線，所以一個物件不管多少零件都只要一次繪製。
import * as THREE from "three";

export interface Region { u0: number; v0: number; u1: number; v1: number; page: 1 | 2 }
export interface PartOpts {
  ink?: number; // 墨線粗細倍率，0 = 不畫
  glow?: number; // 夜裡自發光 0~1
  tint?: number; // 貼圖面乘上的顏色
}
type V3 = [number, number, number];
type Face = "px" | "nx" | "py" | "ny" | "pz" | "nz";

const tmpC = new THREE.Color();
const tmpV = new THREE.Vector3();

export class Sculpt {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private uvs: number[] = [];
  private fx: number[] = [];
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];
  private partStart = 0;

  // ── 座標系堆疊：at() 裡面畫的東西都相對那個位置 ──
  at(x: number, y: number, z: number, fn: () => void, ry = 0, rx = 0, rz = 0, s = 1): this {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")),
      new THREE.Vector3(s, s, s),
    );
    this.stack.push(this.top().clone().multiply(m));
    fn();
    this.stack.pop();
    return this;
  }
  private top(): THREE.Matrix4 { return this.stack[this.stack.length - 1]; }

  private vert(p: V3, n: V3, u: number, v: number, page: number, glow: number): void {
    tmpV.set(p[0], p[1], p[2]).applyMatrix4(this.top());
    this.pos.push(tmpV.x, tmpV.y, tmpV.z);
    tmpV.set(n[0], n[1], n[2]).transformDirection(this.top());
    this.nor.push(tmpV.x, tmpV.y, tmpV.z);
    this.col.push(tmpC.r, tmpC.g, tmpC.b);
    this.uvs.push(u, v);
    this.fx.push(page, glow, 0, 0);
  }
  private tri(a: V3, b: V3, c: V3, n?: V3, glow = 0): void {
    const nn = n ?? faceNormal(a, b, c);
    for (const p of [a, b, c]) this.vert(p, nn, 0, 0, 0, glow);
  }
  // 四點逆時針（從外面看）：左下、右下、右上、左上
  private quad4(a: V3, b: V3, c: V3, d: V3, r: Region | null, glow: number): void {
    const n = faceNormal(a, b, c);
    const [u0, v0, u1, v1, pg] = r ? [r.u0, r.v0, r.u1, r.v1, r.page] : [0, 0, 0, 0, 0];
    this.vert(a, n, u0, v0, pg, glow); this.vert(b, n, u1, v0, pg, glow); this.vert(c, n, u1, v1, pg, glow);
    this.vert(a, n, u0, v0, pg, glow); this.vert(c, n, u1, v1, pg, glow); this.vert(d, n, u0, v1, pg, glow);
  }
  private begin(color: number): void {
    tmpC.setHex(color);
    this.partStart = this.pos.length / 3;
  }
  // 收尾：把剛畫的零件複製一份、翻面、改成平均法線 → 墨線外殼
  private end(ink: number): void {
    if (ink <= 0) return;
    const s = this.partStart, e = this.pos.length / 3;
    const sums = new Map<string, V3[]>();
    const key = (i: number) => `${this.pos[i * 3].toFixed(3)},${this.pos[i * 3 + 1].toFixed(3)},${this.pos[i * 3 + 2].toFixed(3)}`;
    for (let i = s; i < e; i++) {
      const n: V3 = [this.nor[i * 3], this.nor[i * 3 + 1], this.nor[i * 3 + 2]];
      const k = key(i);
      const list = sums.get(k);
      if (!list) sums.set(k, [n]);
      else if (!list.some((m) => m[0] * n[0] + m[1] * n[1] + m[2] * n[2] > 0.98)) list.push(n);
    }
    for (let t = s; t < e; t += 3) {
      for (const i of [t, t + 2, t + 1]) {
        const list = sums.get(key(i))!;
        tmpV.set(0, 0, 0);
        for (const n of list) { tmpV.x += n[0]; tmpV.y += n[1]; tmpV.z += n[2]; }
        // 角落推遠一點線寬才一致
        const len = tmpV.length() || 1;
        tmpV.multiplyScalar(1 / len);
        this.pos.push(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]);
        this.nor.push(tmpV.x, tmpV.y, tmpV.z);
        this.col.push(0, 0, 0);
        this.uvs.push(0, 0);
        this.fx.push(0, 0, ink * Math.min(list.length > 1 ? 1.35 : 1, 1.6), 0);
      }
    }
  }

  // 方塊：x,z 是中心，y 是底部。faces 可指定某幾面貼圖；taper 頂面縮小比例
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number,
    o: PartOpts & { faces?: Partial<Record<Face, Region>>; taper?: [number, number]; skip?: Face[] } = {}): this {
    this.begin(color);
    const [tx, tz] = o.taper ?? [1, 1];
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + h;
    const X0 = x - (w / 2) * tx, X1 = x + (w / 2) * tx, Z0 = z - (d / 2) * tz, Z1 = z + (d / 2) * tz;
    const g = o.glow ?? 0;
    const F: Record<Face, [V3, V3, V3, V3]> = {
      pz: [[x0, y, z1], [x1, y, z1], [X1, y1, Z1], [X0, y1, Z1]],
      nz: [[x1, y, z0], [x0, y, z0], [X0, y1, Z0], [X1, y1, Z0]],
      px: [[x1, y, z1], [x1, y, z0], [X1, y1, Z0], [X1, y1, Z1]],
      nx: [[x0, y, z0], [x0, y, z1], [X0, y1, Z1], [X0, y1, Z0]],
      py: [[X0, y1, Z1], [X1, y1, Z1], [X1, y1, Z0], [X0, y1, Z0]],
      ny: [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]],
    };
    for (const f of Object.keys(F) as Face[]) {
      if (o.skip?.includes(f)) continue;
      const r = o.faces?.[f] ?? null;
      if (r) tmpC.setHex(o.tint ?? 0xffffff); else tmpC.setHex(color);
      this.quad4(...F[f], r, r || !o.faces ? g : 0);
    }
    this.end(o.ink ?? 1);
    return this;
  }

  // 圓柱／圓錐：axis 是軸向；y 是底部（axis=y）或中心（axis=x/z）
  cyl(x: number, y: number, z: number, r: number, h: number, color: number,
    o: PartOpts & { r2?: number; seg?: number; axis?: "x" | "y" | "z"; cap?: Region } = {}): this {
    this.begin(color);
    const seg = o.seg ?? 10, r2 = o.r2 ?? r, axis = o.axis ?? "y", g = o.glow ?? 0;
    const P = (a: number, rad: number, t: number): V3 => {
      const c = Math.cos(a) * rad, s = Math.sin(a) * rad;
      if (axis === "y") return [x + c, y + t * h, z + s];
      if (axis === "x") return [x + (t - 0.5) * h, y + c, z - s];
      return [x + s, y + c, z + (t - 0.5) * h];
    };
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const a = P(a0, r, 0), b = P(a1, r, 0), c = P(a1, r2, 1), d = P(a0, r2, 1);
      const n0 = sub(P(a0, 1, 0.5), P(a0, 0, 0.5)), n1 = sub(P(a1, 1, 0.5), P(a1, 0, 0.5));
      tmpC.setHex(color);
      this.vert(b, n1, 0, 0, 0, g); this.vert(a, n0, 0, 0, 0, g); this.vert(d, n0, 0, 0, 0, g);
      if (r2 > 0.001) { this.vert(b, n1, 0, 0, 0, g); this.vert(d, n0, 0, 0, 0, g); this.vert(c, n1, 0, 0, 0, g); }
      const c0 = P(0, 0, 0), c1 = P(0, 0, 1);
      const up = sub(c1, c0), dn: V3 = [-up[0], -up[1], -up[2]];
      const cr = o.cap;
      const uvAt = (ang: number): [number, number] => cr
        ? [cr.u0 + (cr.u1 - cr.u0) * (0.5 + Math.sin(ang) * 0.5), cr.v0 + (cr.v1 - cr.v0) * (0.5 + Math.cos(ang) * 0.5)] : [0, 0];
      if (cr) tmpC.setHex(0xffffff);
      const pg = cr?.page ?? 0;
      const mid: [number, number] = cr ? [(cr.u0 + cr.u1) / 2, (cr.v0 + cr.v1) / 2] : [0, 0];
      if (r2 > 0.001) { this.vert(c1, up, ...mid, pg, g); this.vert(c, up, ...uvAt(a1), pg, g); this.vert(d, up, ...uvAt(a0), pg, g); }
      if (r > 0.001) { this.vert(c0, dn, ...mid, pg, g); this.vert(a, dn, ...uvAt(-a0), pg, g); this.vert(b, dn, ...uvAt(-a1), pg, g); }
    }
    this.end(o.ink ?? 1);
    return this;
  }

  // 橢球；yMin/yMax（-1~1）可只取一截，做頭髮、安全帽
  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, color: number,
    o: PartOpts & { seg?: number; yMin?: number; yMax?: number } = {}): this {
    this.begin(color);
    const seg = o.seg ?? 10, rings = Math.max(4, Math.round(seg * 0.6)), g = o.glow ?? 0;
    const lo = Math.acos(o.yMax ?? 1), hi = Math.acos(o.yMin ?? -1);
    const N = (t: number, a: number): V3 => [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)];
    const P = (n: V3): V3 => [x + n[0] * rx, y + n[1] * ry, z + n[2] * rz];
    for (let j = 0; j < rings; j++) {
      const t0 = lo + ((hi - lo) * j) / rings, t1 = lo + ((hi - lo) * (j + 1)) / rings;
      for (let i = 0; i < seg; i++) {
        const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
        const n00 = N(t0, a0), n01 = N(t0, a1), n10 = N(t1, a0), n11 = N(t1, a1);
        if (t0 > 0.001) { for (const n of [n00, n01, n11]) this.vert(P(n), n, 0, 0, 0, g); }
        if (t1 < Math.PI - 0.001) { for (const n of [n00, n11, n10]) this.vert(P(n), n, 0, 0, 0, g); }
      }
    }
    this.end(o.ink ?? 1);
    return this;
  }

  // 側面輪廓 [z,y]（逆時針，從 +x 看）沿 x 擠出寬 w；車身用。凸多邊形或接近凸的輪廓
  extrude(profile: [number, number][], x: number, w: number, color: number, o: PartOpts & { w2?: number } = {}): this {
    this.begin(color);
    const h0 = Math.min(...profile.map((p) => p[1])), h1 = Math.max(...profile.map((p) => p[1]));
    const half = (yy: number) => (o.w2 === undefined ? w / 2 : THREE.MathUtils.lerp(w / 2, o.w2 / 2, (yy - h0) / (h1 - h0 || 1)));
    const R = profile.map(([z, y]): V3 => [x + half(y), y, z]);
    const L = profile.map(([z, y]): V3 => [x - half(y), y, z]);
    const shape = THREE.ShapeUtils.triangulateShape(profile.map(([z, y]) => new THREE.Vector2(-z, y)), []);
    const g = o.glow ?? 0;
    for (const [a, b, c] of shape) {
      const n = faceNormal(R[a], R[b], R[c]);
      if (n[0] > 0) { this.tri(R[a], R[b], R[c], undefined, g); this.tri(L[a], L[c], L[b], undefined, g); }
      else { this.tri(R[a], R[c], R[b], undefined, g); this.tri(L[a], L[b], L[c], undefined, g); }
    }
    // 輪廓方向：用帶號面積決定側壁朝外
    let area = 0;
    for (let i = 0; i < profile.length; i++) {
      const [z0, y0] = profile[i], [z1, y1] = profile[(i + 1) % profile.length];
      area += z0 * y1 - z1 * y0;
    }
    for (let i = 0; i < profile.length; i++) {
      const j = (i + 1) % profile.length;
      if (area > 0) this.quad4(L[i], R[i], R[j], L[j], null, g);
      else this.quad4(R[i], L[i], L[j], R[j], null, g);
    }
    this.end(o.ink ?? 1);
    return this;
  }

  // 任意四邊形面（貼圖或純色）：給左下、右下、右上、左上
  face(a: V3, b: V3, c: V3, d: V3, color: number, o: PartOpts & { r?: Region } = {}): this {
    this.begin(o.r ? (o.tint ?? 0xffffff) : color);
    this.quad4(a, b, c, d, o.r ?? null, o.glow ?? 0);
    this.end(o.ink ?? 0);
    return this;
  }
  // 正面朝 +z 的貼圖板（x 中心、y 底）
  panel(x: number, y: number, z: number, w: number, h: number, r: Region, o: PartOpts = {}): this {
    return this.face([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], 0xffffff, { ...o, r });
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    const n = this.pos.length / 3, nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), fx = new Uint16Array(n * 4); // 用夠用的精度存：每個頂點 60 → 32 bytes，手機讀得快、也省記憶體
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { nor[i * 4 + k] = Math.round(this.nor[i * 3 + k] * 127); col[i * 4 + k] = Math.round(Math.max(0, Math.min(1, this.col[i * 3 + k])) * 255); }
    for (let i = 0; i < fx.length; i++) fx[i] = THREE.DataUtils.toHalfFloat(this.fx[i]);
    const inside = this.uvs.every((u) => u >= 0 && u <= 1);
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 4, true));
    g.setAttribute("color", new THREE.BufferAttribute(col, 4, true));
    g.setAttribute("uv", inside ? new THREE.BufferAttribute(Uint16Array.from(this.uvs, (u) => Math.round(u * 65535)), 2, true) : new THREE.Float32BufferAttribute(this.uvs, 2));
    g.setAttribute("fx", new THREE.Float16BufferAttribute(fx, 4));
    return g;
  }
}

function sub(a: V3, b: V3): V3 { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function faceNormal(a: V3, b: V3, c: V3): V3 {
  const u = sub(b, a), v = sub(c, a);
  const n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
}
