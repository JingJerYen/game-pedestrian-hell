// 賽道產生器：決定每一段路長什麼樣、每一排放什麼。
// 核心保證：每排先決定一條「活路」，再把其他道塞滿——所以永遠過得去，死了都是自己的錯（才怪）。
import { COURT_MIX, LANES, ROAD, TRIPS, TUNING, tripOf, type CourtMix, type Trip } from "../tuning";
import { CHUNK, CROSS, RAIL } from "../art/buildings";
import { LOOKS } from "./skins";

export type SegType = "street" | "cross" | "rail";
export interface Segment { type: SegType; start: number; len: number; court: number; hell: boolean; variant: number }
export type Spawn =
  // from：從哪條道橫移過來（菜籃車）；fall：從天上掉下來；pull：door 那一側不是開門，是整台車切出來
  | { t: "static"; kind: "low" | "high" | "block" | "park" | "scooters" | "pit"; lane: number; d: number; door: number; court: number; from?: number; fall?: boolean; pull?: boolean }
  | { t: "move"; kind: "car" | "scooter" | "bus" | "rear" | "bike" | "parade"; lane: number; d: number; court: number }
  | { t: "wide"; kind: "sedan" | "arm"; lane: number; lanes: [number, number]; d: number; court: number } // 一次佔兩條道，底下滑得過去
  | { t: "train"; d: number; free: [number, number]; dir: number; tail: boolean; court: number }
  | { t: "cross"; x: number; d: number; dir: number; turn: boolean; court: number; lanes: [number, number] }
  | { t: "gust"; d: number; dir: number }
  | { t: "coin"; lane: number; d: number; y: number }
  | { t: "item"; kind: "charm" | "boba" | "incense" | "camera"; lane: number; d: number };
export interface CourtSpan { start: number; end: number }
type Cell = Extract<Spawn, { t: "static" | "move" | "wide" }> | null;
type Pair = [number, number];

const rnd = Math.random;
const chance = (p: number): boolean => rnd() < p;
const LEN: Record<SegType, number> = { street: CHUNK, cross: CROSS, rail: RAIL };

export class Course {
  segments: Segment[] = [];
  courts: CourtSpan[] = [];
  spawns: Spawn[] = []; // 依 d 排序吐出去，hazards 用完就丟
  gates: { d: number; court: number }[] = [];
  bossAt = Infinity;
  finishAt = Infinity;
  readonly trip: Trip;
  private end = 0; private nextCourt = 0; private safe = 1; private itemAt = 0; private powerAt = TUNING.powerEvery * 0.5; private power: "boba" | "camera" = rnd() < 0.5 ? "boba" : "camera"; private variant = 0;

  constructor(readonly from: number, readonly loop: number, private readonly caps: { jump: boolean; slide: boolean }, private readonly speedAt: (court: number) => number) {
    this.trip = TRIPS[tripOf(from)]; this.end = -CHUNK; this.nextCourt = from;
    this.push("street", from, LOOKS[from].hell(0)); this.itemAt = 60;
  }
  private push(type: SegType, court: number, hell: boolean): Segment {
    const s: Segment = { type, start: this.end, len: LEN[type], court, hell, variant: this.variant++ };
    this.segments.push(s); this.end += s.len; return s;
  }
  // 確保前方 d 公尺以內都鋪好了
  ensure(d: number): void {
    while (this.end < d) {
      if (this.nextCourt <= this.trip.last) this.layCourt(this.nextCourt++);
      else this.push("street", this.trip.last, true); // 魔王戰：路一直長，打贏才有終點
    }
  }
  setFinish(d: number): void { this.finishAt = d; }

  private layCourt(c: number): void {
    const mix = COURT_MIX[c], look = LOOKS[c], T = this.trip, start = this.end, final = c === T.last;
    const want = T.time * this.speedAt(c) + (final ? TUNING.bossRoom : 0), breaks = mix.crossings + mix.rails;
    const streets = Math.max(4, Math.round((want - mix.crossings * CROSS - mix.rails * RAIL) / CHUNK));
    const cuts = new Map<number, SegType>(); for (let i = 1; i <= breaks; i++) cuts.set(Math.round((i * streets) / (breaks + 1)), i <= mix.rails ? "rail" : "cross");
    const cut: Segment[] = [];
    for (let i = 0; i < streets; i++) {
      const k = cuts.get(i); if (k) cut.push(this.push(k, c, look.crossHell));
      this.push("street", c, look.hell(i));
    }
    this.gates.push({ d: start, court: c });
    this.courts[c] = { start, end: this.end };
    if (final) this.bossAt = this.end - TUNING.bossRoom;
    const read = TUNING.intro.read * this.speedAt(c); // 看關名的這一段沒有障礙，只有路權幣
    for (const at of [0.5, 0.8]) for (let k = 0; k < 4; k++) this.add({ t: "coin", lane: this.safe, d: start + read * at + k * 1.5, y: 0 });
    this.fill(c, mix, start + read, (final ? this.bossAt : this.end) - TUNING.gateClear * 0.6, cut, final);
  }

  private quiet = [0, 0, 0, 0]; // 每一道連續淨空了幾排
  private open = [0, 1, 2, 3]; // 上一排哪幾道站得了人
  private fill(c: number, mix: CourtMix, a: number, b: number, cut: Segment[], final: boolean): void {
    const T = this.trip, n = c - T.first, next = final ? mix : COURT_MIX[c + 1];
    const gap0 = Math.max(TUNING.rowGapTimeMin, T.gap - n * T.gapStep - this.loop * 0.05) * this.speedAt(c);
    const loopBoost = 1 + this.loop * 0.12, spice = T.spice + n * T.spiceStep;
    for (let d = a; d < b;) {
      const ease = c === this.from && d < a + 60 ? 0.6 : d < a + TUNING.intro.time * this.speedAt(c) ? TUNING.intro.ease : 1; // 開頭先暖身
      const brk = cut.find((s) => d > s.start - 9 && d < s.start + s.len + 5);
      if (brk) { if (brk.type === "rail") this.rail(c, brk.start, cut.indexOf(brk)); else { this.crossing(c, mix, brk.start); this.open = [0, 1, 2, 3]; } d = brk.start + brk.len + 9; continue; }
      const prev = this.safe;
      // 不准躺平：一條道連續淨空太多排，活路就得搬家，原本那條道也會長出東西
      const limit = ease < 1 ? TUNING.quietRows + 1 : TUNING.quietRows, stale = (l: number): boolean => this.quiet[l] >= limit;
      if (stale(this.safe) || chance(0.62)) { const step = this.safe === 0 ? 1 : this.safe === 3 ? -1 : chance(0.5) ? 1 : -1; this.safe += step; }
      const s = this.safe, used = new Set<number>([s]);
      const lateTraffic = b - d < 48 ? next.statics : [];
      const row: Cell[] = [null, null, null, null];
      if (chance(mix.sedan * ease)) { // 神轎：佔活路以外相鄰的兩條道
        const p = ([[0, 1], [1, 2], [2, 3]] as Pair[]).filter((q) => !q.includes(s)), lanes = p[Math.floor(rnd() * p.length)];
        if (lanes) row[lanes[0]] = row[lanes[1]] = { t: "wide", kind: "sedan", lane: lanes[0], lanes, d, court: c };
      }
      for (let l = 0; l < 4; l++) {
        if (l === s || row[l]) continue;
        if (mix.traffic.includes(l) && !lateTraffic.includes(l)) {
          const r = stale(l) ? rnd() * Math.max(0.01, mix.car + mix.scooter + mix.parade + (l === 3 ? mix.bus : 0)) : rnd() / (ease * loopBoost);
          if (r < mix.car) row[l] = { t: "move", kind: "car", lane: l, d, court: c };
          else if (r < mix.car + mix.scooter) row[l] = { t: "move", kind: "scooter", lane: l, d: d + (rnd() - 0.5) * 3, court: c };
          else if (r < mix.car + mix.scooter + mix.parade) row[l] = { t: "move", kind: "parade", lane: l, d, court: c };
          else if (r < mix.car + mix.scooter + mix.parade + mix.bus && l === 3) row[l] = { t: "move", kind: "bus", lane: l, d, court: c };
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
      const clear = (l: number): boolean => {
        const q = row[l]; if (!q) return true; if (q.t === "wide") return this.caps.slide;
        return ((q.kind === "low" || q.kind === "pit") && this.caps.jump) || (q.kind === "high" && this.caps.slide);
      };
      const pass = (l: number): boolean => l >= 0 && l < 4 && doorOn(l) < 0 && clear(l);
      for (const l of this.open) if (!pass(l - 1) && !pass(l) && !pass(l + 1)) { const g = row[doorOn(l)]; if (g?.t === "static") g.door = 0; if (!pass(l)) { const q = row[l]; for (let k = 0; k < 4; k++) if (row[k] === q) row[k] = null; } }
      this.open = [0, 1, 2, 3].filter(clear); // 門邊那條也算站得了人：貨車和廂型車其實不開門，人可能真的在那裡
      // 活路上也不能太無聊：偶爾要跳、要滑
      let coinY = 0, extra: Cell = null;
      if (mix.statics.includes(s) && prev === s && (this.quiet[s] > 0 || chance(spice * ease))) {
        const lows = mix.low + mix.pit, low = this.caps.jump && lows > 0, high = this.caps.slide && mix.high > 0;
        if (low && (!high || chance(lows / (lows + mix.high)))) { extra = { t: "static", kind: chance(mix.pit / lows) ? "pit" : "low", lane: s, d, door: 0, court: c }; coinY = 1.5; }
        else if (high) { extra = { t: "static", kind: "high", lane: s, d, door: 0, court: c }; coinY = -1; }
      }
      this.animate(row, mix, !!extra, s);
      for (const q of new Set(row)) if (q) this.add(q);
      row.forEach((q, l) => { if (q) used.add(l); }); if (extra) this.add(extra);
      for (let l = 0; l < 4; l++) this.quiet[l] = row[l] || (l === s && extra) ? 0 : this.quiet[l] + 1;
      if (coinY > 0) for (let k = -2; k <= 2; k++) this.add({ t: "coin", lane: s, d: d + k * 1.25, y: 1.5 - k * k * 0.22 });
      else if (coinY === 0 && chance(0.72)) for (let k = -2; k <= 2; k++) this.add({ t: "coin", lane: s, d: d + k * 1.5, y: 0 });
      // 誘餌：危險的車道上放整排路權幣
      const bait = [3, 2].find((l) => !used.has(l));
      if (bait !== undefined && chance(0.3)) for (let k = -2; k <= 2; k++) this.add({ t: "coin", lane: bait, d: d + k * 1.5, y: 0 });
      if (d > this.powerAt) { // 威力大的兩種輪流來，不會連續拿到同一種
        this.add({ t: "item", kind: this.power, lane: s, d: d + gap0 * 0.5 }); this.power = this.power === "boba" ? "camera" : "boba"; this.powerAt = d + TUNING.powerEvery * (0.75 + rnd() * 0.5);
      } else if (d > this.itemAt) {
        this.add({ t: "item", kind: chance(TUNING.charmShare) ? "charm" : "incense", lane: s, d: d + gap0 * 0.5 });
        this.itemAt = d + TUNING.pickupEvery * (0.75 + rnd() * 0.5);
      }
      let gap = gap0 * (0.88 + rnd() * 0.34) / (ease < 1 ? 0.85 : 1);
      if (chance(mix.gust) && !cut.some((q) => q.start > d && q.start < d + gap0 * 3)) gap = this.gust(d, gap0);
      d += gap;
    }
    this.spawns.sort((p, q) => p.d - q.d);
  }
  // 第二趟的靜物會動：橫移、切出來、從天上掉。交會的那一刻都已經定位，所以活路的算法完全不用變
  private animate(row: Cell[], m: CourtMix, spiced: boolean, s: number): void {
    const taken = new Set<number>(); // 已經有人從那條道出發了
    for (const q of row) {
      if (q?.t !== "static") continue;
      if (q.kind === "park" && q.door && !row[q.lane + q.door] && chance(m.pull)) q.pull = true;
      if (q.kind !== "low" && q.kind !== "block") continue;
      if (chance(m.fall)) { q.fall = true; continue; }
      const from = [q.lane - 1, q.lane + 1].filter((l) => l >= 0 && l < 4 && !row[l] && !taken.has(l) && !(spiced && l === s));
      if (from.length && chance(m.slide)) { q.from = from[Math.floor(rnd() * from.length)]; taken.add(q.from); }
    }
  }
  // 強風：把人吹偏一道。沒被吹走（蹲下滑）的人也要有路，所以兩種站位都算進 open
  private gust(d: number, gap0: number): number {
    const G = TUNING.gust, dir = this.safe === 0 ? 1 : this.safe === 3 ? -1 : chance(0.5) ? 1 : -1, blow = (l: number): number => Math.max(0, Math.min(3, l + dir)), gap = gap0 * G.room;
    this.add({ t: "gust", d: d + gap * G.at, dir }); this.open = [...new Set([...this.open, ...this.open.map(blow)])]; this.safe = blow(this.safe); return gap;
  }
  private pickStatic(m: CourtMix): "low" | "high" | "block" | "park" | "scooters" | "pit" {
    let r = rnd() * (m.low + m.high + m.block + m.park + m.scooters + m.pit);
    for (const k of ["low", "high", "block", "park", "pit"] as const) { r -= m[k]; if (r < 0) return k; } return "scooters";
  }
  // 路口：車從側邊切過斑馬線。每台車吃掉兩條道，活路一定在另外兩條
  private crossing(c: number, mix: CourtMix, start: number): void {
    const n = mix.crossers + (chance(0.35 + this.loop * 0.2) && mix.crossers > 0 ? 1 : 0);
    const lines = n >= 2 ? [ROAD.zebraNear, ROAD.zebraFar] : n === 1 ? [chance(0.5) ? ROAD.zebraNear : ROAD.zebraFar] : [];
    let prev: Pair | null = null;
    for (const z of lines) { // 擋最右邊兩道的車一律直行：轉彎車就是從那條道來的，沒有空間在碰到你之前轉正
      // 一定切過你原本那條活路，逼你換道；第二條線的空檔一定離第一條的空檔一步以內（只有 8.8 m 可以反應）
      const old = this.safe, was: readonly number[] = prev ?? [], free: number[] = prev ? [0, 1, 2, 3].filter((l) => !was.includes(l)) : [];
      const pairs: Pair[] = ([[0, 1], [1, 2], [2, 3]] as Pair[]).filter((p) => free.every((l) => [l - 1, l, l + 1].some((m) => m >= 0 && m < 4 && !p.includes(m))));
      const mean = pairs.filter((p) => p.includes(old)), from = mean.length ? mean : pairs, lanes: Pair = from[Math.floor(rnd() * from.length)];
      const exits = [0, 1, 2, 3].filter((l) => !lanes.includes(l)).sort((a, b) => Math.abs(a - old) - Math.abs(b - old) || rnd() - 0.5), s = exits[0]; this.safe = s;
      prev = lanes; for (const l of lanes) this.quiet[l] = 0;
      this.add({ t: "cross", x: (LANES[lanes[0]] + LANES[lanes[1]]) / 2, d: start + z, dir: chance(0.5) ? 1 : -1, turn: chance(TUNING.turn.chance) && lanes[1] < 3, court: c, lanes });
      for (let k = -1; k <= 1; k++) this.add({ t: "coin", lane: s, d: start + z + k * 1.5, y: 0 });
    }
    if (!lines.length) for (let k = 0; k < 7; k++) this.add({ t: "coin", lane: this.safe, d: start + 2 + k * 1.6, y: 0 });
  }
  // 平交道：先是半邊柵欄，再來火車佔掉半條路——不是車尾剛走，就是車頭快到
  private rail(c: number, start: number, i: number): void {
    const half = (l: number): Pair => (l < 2 ? [0, 1] : [2, 3]), other = (p: Pair): Pair => (p[0] === 0 ? [2, 3] : [0, 1]), near = (p: Pair): number => (p[0] === 0 ? 1 : 2);
    const shut = half(this.safe), stay = other(shut); this.safe = near(stay);
    this.add({ t: "wide", kind: "arm", lane: shut[0], lanes: shut, d: start + ROAD.railArm, court: c });
    const free = chance(0.5) ? stay : shut, d = start + ROAD.railTrack; if (free === shut) this.safe = near(shut);
    this.add({ t: "train", d, free, dir: chance(0.5) ? 1 : -1, tail: i % 2 === 0, court: c });
    for (let k = -3; k <= 2; k++) this.add({ t: "coin", lane: this.safe, d: d + k * 1.5, y: 0 });
    this.open = [...free]; for (let l = 0; l < 4; l++) this.quiet[l] = free.includes(l) ? this.quiet[l] + 1 : 0;
  }
  private add(s: Spawn): void { this.spawns.push(s); }
}
