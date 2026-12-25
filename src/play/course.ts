// 賽道產生器：決定每一段路長什麼樣、每一排放什麼。
// 核心保證：每排先決定一條「活路」，再把其他道塞滿——所以永遠過得去，死了都是自己的錯（才怪）。
import { COURT_MIX, LANES, ROAD, TUNING, type CourtMix } from "../tuning";
import { CHUNK, CROSS } from "../art/buildings";

export interface Segment { type: "street" | "cross"; start: number; len: number; court: number; hell: boolean; variant: number }
export type Spawn =
  | { t: "static"; kind: "low" | "high" | "block" | "park" | "scooters"; lane: number; d: number; door: number; court: number }
  | { t: "move"; kind: "car" | "scooter" | "bus" | "rear" | "bike"; lane: number; d: number; court: number }
  | { t: "cross"; x: number; d: number; dir: number; turn: boolean; court: number; lanes: [number, number] }
  | { t: "coin"; lane: number; d: number; y: number }
  | { t: "item"; kind: "charm" | "boba" | "incense" | "camera"; lane: number; d: number };
export interface CourtSpan { start: number; end: number }

const rnd = Math.random;
const chance = (p: number): boolean => rnd() < p;

export class Course {
  segments: Segment[] = [];
  courts: CourtSpan[] = [];
  spawns: Spawn[] = []; // 依 d 排序吐出去，hazards 用完就丟
  gates: { d: number; court: number }[] = [];
  bossAt = Infinity;
  finishAt = Infinity;
  private end = 0; private nextCourt = 0; private safe = 1; private itemAt = 0; private variant = 0;

  constructor(readonly from: number, readonly loop: number, private readonly caps: { jump: boolean; slide: boolean }, private readonly speedAt: (court: number) => number) {
    this.end = -CHUNK; this.nextCourt = from;
    this.push("street", from, false); this.itemAt = 60;
  }
  private push(type: "street" | "cross", court: number, hell: boolean): Segment {
    const s: Segment = { type, start: this.end, len: type === "street" ? CHUNK : CROSS, court, hell, variant: this.variant++ };
    this.segments.push(s); this.end += s.len; return s;
  }
  // 確保前方 d 公尺以內都鋪好了
  ensure(d: number): void {
    while (this.end < d) {
      if (this.nextCourt < 10) this.layCourt(this.nextCourt++);
      else this.push("street", 9, true); // 魔王戰：路一直長，打贏才有終點
    }
  }
  setFinish(d: number): void { this.finishAt = d; }

  private layCourt(c: number): void {
    const mix = COURT_MIX[c], start = this.end, final = c === 9;
    const want = final ? TUNING.finalLength : TUNING.courtLength;
    const streets = Math.max(4, Math.round((want - mix.crossings * CROSS) / CHUNK));
    const cuts = new Set<number>(); for (let i = 1; i <= mix.crossings; i++) cuts.add(Math.round((i * streets) / (mix.crossings + 1)));
    const crosses: number[] = [];
    for (let i = 0; i < streets; i++) {
      if (cuts.has(i)) crosses.push(this.push("cross", c, c >= 6).start);
      this.push("street", c, c >= 7 || (c >= 5 && i % 2 === 1));
    }
    this.gates.push({ d: start, court: c });
    this.courts[c] = { start, end: this.end };
    if (final) this.bossAt = this.end - 150;
    this.fill(c, mix, start + TUNING.gateClear * (c === this.from ? 1.4 : 0.8), (final ? this.bossAt : this.end) - TUNING.gateClear * 0.6, crosses);
  }

  private quiet = [0, 0, 0, 0]; // 每一道連續淨空了幾排
  private open = [0, 1, 2, 3]; // 上一排哪幾道站得了人
  private fill(c: number, mix: CourtMix, a: number, b: number, crosses: number[]): void {
    const speed = this.speedAt(c), next = COURT_MIX[Math.min(9, c + 1)];
    const gap0 = Math.max(TUNING.rowGapTimeMin, TUNING.rowGapTime - c * TUNING.rowGapPerCourt - this.loop * 0.05) * speed;
    const loopBoost = 1 + this.loop * 0.12;
    let i = 0;
    for (let d = a; d < b; i++) {
      const ease = c === this.from && d < a + 60 ? 0.6 : 1; // 開頭先暖身
      const inCross = crosses.find((x) => d > x - 9 && d < x + CROSS + 5);
      if (inCross !== undefined) { this.crossing(c, mix, inCross); this.open = [0, 1, 2, 3]; d = inCross + CROSS + 9; continue; }
      const prev = this.safe;
      // 不准躺平：一條道連續淨空太多排，活路就得搬家，原本那條道也會長出東西
      const limit = ease < 1 ? TUNING.quietRows + 1 : TUNING.quietRows, stale = (l: number): boolean => this.quiet[l] >= limit;
      if (stale(this.safe) || chance(0.62)) { const step = this.safe === 0 ? 1 : this.safe === 3 ? -1 : chance(0.5) ? 1 : -1; this.safe += step; }
      const s = this.safe, used = new Set<number>([s]);
      const lateTraffic = b - d < 48 ? next.statics : [];
      const row: (Extract<Spawn, { t: "static" | "move" }> | null)[] = [null, null, null, null];
      for (let l = 0; l < 4; l++) {
        if (l === s) continue;
        if (mix.traffic.includes(l) && !lateTraffic.includes(l)) {
          const T = mix, r = stale(l) ? rnd() * Math.max(0.01, T.car + T.scooter + (l === 3 ? T.bus : 0)) : rnd() / (ease * loopBoost);
          if (r < T.car) row[l] = { t: "move", kind: "car", lane: l, d, court: c };
          else if (r < T.car + T.scooter) row[l] = { t: "move", kind: "scooter", lane: l, d: d + (rnd() - 0.5) * 3, court: c };
          else if (r < T.car + T.scooter + T.bus && l === 3) row[l] = { t: "move", kind: "bus", lane: l, d, court: c };
        } else if (mix.statics.includes(l)) {
          if (mix.rear && l < 2 && chance(mix.rear * 0.5)) row[l] = { t: "move", kind: "rear", lane: l, d, court: c };
          else if (stale(l) || chance(mix.density * ease * loopBoost)) {
            const kind = this.pickStatic(mix);
            let door = 0;
            if (kind === "park" && chance(mix.door)) { // 門往「不是活路」的那一側開
              const right = l + 1, left = l - 1;
              if (right !== s && right < 4) door = 1; else if (left !== s && left >= 0) door = -1;
            }
            row[l] = { t: "static", kind, lane: l, d, door, court: c };
          }
        }
      }
      // 不只活路：上一排能站人的每一道，這一排都要有一步以內的出口，沒有就先收門、再抽掉正面那個障礙
      const doorOn = (l: number): number => row.findIndex((q, i) => q?.t === "static" && q.door !== 0 && i + q.door === l);
      const pass = (l: number): boolean => { const q = row[l]; return l >= 0 && l < 4 && doorOn(l) < 0 && (!q || (q.kind === "low" && this.caps.jump) || (q.kind === "high" && this.caps.slide)); };
      for (const l of this.open) if (!pass(l - 1) && !pass(l) && !pass(l + 1)) { const g = row[doorOn(l)]; if (g?.t === "static") g.door = 0; if (!pass(l)) row[l] = null; }
      this.open = [0, 1, 2, 3].filter(pass);
      for (const q of row) if (q) { this.add(q); used.add(q.lane); }
      // 活路上也不能太無聊：偶爾要跳、要滑
      const spice = 0.2 + c * 0.028;
      let coinY = 0;
      if (mix.statics.includes(s) && prev === s && (this.quiet[s] > 0 || chance(spice * ease))) {
        const low = this.caps.jump && mix.low > 0, high = this.caps.slide && mix.high > 0;
        if (low && (!high || chance(mix.low / (mix.low + mix.high)))) { this.add({ t: "static", kind: "low", lane: s, d, door: 0, court: c }); coinY = 1.5; }
        else if (high) { this.add({ t: "static", kind: "high", lane: s, d, door: 0, court: c }); coinY = -1; }
      }
      for (let l = 0; l < 4; l++) this.quiet[l] = row[l] || (l === s && coinY !== 0) ? 0 : this.quiet[l] + 1;
      if (coinY > 0) for (let k = -2; k <= 2; k++) this.add({ t: "coin", lane: s, d: d + k * 1.25, y: 1.5 - k * k * 0.22 });
      else if (coinY === 0 && chance(0.72)) for (let k = -2; k <= 2; k++) this.add({ t: "coin", lane: s, d: d + k * 1.5, y: 0 });
      // 誘餌：危險的車道上放整排路權幣
      const bait = [3, 2].find((l) => !used.has(l));
      if (bait !== undefined && chance(0.3)) for (let k = -2; k <= 2; k++) this.add({ t: "coin", lane: bait, d: d + k * 1.5, y: 0 });
      if (d > this.itemAt) {
        const r = rnd(); this.add({ t: "item", kind: r < 0.32 ? "charm" : r < 0.6 ? "boba" : r < 0.82 ? "camera" : "incense", lane: s, d: d + gap0 * 0.5 });
        this.itemAt = d + TUNING.pickupEvery * (0.75 + rnd() * 0.5);
      }
      d += gap0 * (0.88 + rnd() * 0.34) / (ease < 1 ? 0.85 : 1);
    }
    this.spawns.sort((p, q) => p.d - q.d);
  }
  private pickStatic(m: CourtMix): "low" | "high" | "block" | "park" | "scooters" {
    let r = rnd() * (m.low + m.high + m.block + m.park + m.scooters);
    for (const k of ["low", "high", "block", "park"] as const) { r -= m[k]; if (r < 0) return k; } return "scooters";
  }
  // 路口：車從側邊切過斑馬線。每台車吃掉兩條道，活路一定在另外兩條
  private crossing(c: number, mix: CourtMix, start: number): void {
    const n = mix.crossers + (chance(0.35 + this.loop * 0.2) && mix.crossers > 0 ? 1 : 0);
    const lines = n >= 2 ? [ROAD.zebraNear, ROAD.zebraFar] : n === 1 ? [chance(0.5) ? ROAD.zebraNear : ROAD.zebraFar] : [];
    let prev: [number, number] | null = null;
    for (const z of lines) {
      // 一定切過你原本那條活路，逼你換道；第二條線的空檔一定離第一條的空檔一步以內（只有 8.8 m 可以反應）
      const old = this.safe, was: readonly number[] = prev ?? [], free: number[] = prev ? [0, 1, 2, 3].filter((l) => !was.includes(l)) : [];
      const pairs: [number, number][] = ([[0, 1], [1, 2], [2, 3]] as [number, number][]).filter((p) => free.every((l) => [l - 1, l, l + 1].some((m) => m >= 0 && m < 4 && !p.includes(m))));
      const mean = pairs.filter((p) => p.includes(old)), from = mean.length ? mean : pairs, lanes: [number, number] = from[Math.floor(rnd() * from.length)];
      const exits = [0, 1, 2, 3].filter((l) => !lanes.includes(l)).sort((a, b) => Math.abs(a - old) - Math.abs(b - old) || rnd() - 0.5), s = exits[0]; this.safe = s;
      prev = lanes; for (const l of lanes) this.quiet[l] = 0;
      this.add({ t: "cross", x: (LANES[lanes[0]] + LANES[lanes[1]]) / 2, d: start + z, dir: chance(0.5) ? 1 : -1, turn: chance(0.6), court: c, lanes });
      for (let k = -1; k <= 1; k++) this.add({ t: "coin", lane: s, d: start + z + k * 1.5, y: 0 });
    }
    if (!lines.length) for (let k = 0; k < 7; k++) this.add({ t: "coin", lane: this.safe, d: start + 2 + k * 1.6, y: 0 });
  }
  private add(s: Spawn): void { this.spawns.push(s); }
}
