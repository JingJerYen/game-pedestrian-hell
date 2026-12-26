// 造型庫：開場時把所有貼圖與模型一次做好，遊戲中只重複使用（不在跑的時候配置記憶體）。
import type * as THREE from "three";
import { Atlas } from "../gfx/atlas";
import { Sculpt } from "../gfx/sculpt";
import { U } from "../gfx/toon";
import { buildSigns, type SignArt } from "./signs";
import { buildWalls, type WallArt } from "./fronts";
import * as V from "./vehicles";
import * as P from "./props";
import * as Q from "./props2";
import * as H from "./heavy";
import { buildDecor, type DecorKey } from "./decor";
import { crossing, railway, streetSide } from "./buildings";
import { COURTS } from "../content";

export type ModelKey =
  | "car" | "carH" | "taxi" | "van" | "truck" | "bus" | "busH" | "scooterFood" | "scooterUncle" | "scooterLady" | "scooterH" | "bicycle" | "scooterRow"
  | "low" | "lowWork" | "high" | "highWork" | "highNight" | "block" | "stall" | "boss" | "grocery" | "gravelPile"
  | "kinder" | "scooterMom" | "lowSchool" | "highSchool" | "blockSchool" | "basket" | "lowMarket" | "highMarket" | "cartGranny" | "cracker" | "highFair" | "blockFair" | "dancer" | "sedan" | "arm" | "train"
  | "lowStorm" | "highStorm" | "blockStorm" | "pit" | "sandbag" | "highFlood" | "blockFlood" | "boat" | "lowDark" | "highDark" | "blockDark" | "lowTrash" | "highTrash" | "blockTrash" | "bag" | "garbage" | "dump"
  | "coin" | "charm" | "boba" | "incense" | "camera" | "violation" | "ticket" | "hook";

export class Library {
  readonly signs: SignArt;
  readonly walls: WallArt;
  readonly atlases: [Atlas, Atlas];
  readonly models = {} as Record<ModelKey, THREE.BufferGeometry[]>;
  streets: Record<"left" | "right", { mortal: THREE.BufferGeometry[]; hell: THREE.BufferGeometry[] }> = { left: { mortal: [], hell: [] }, right: { mortal: [], hell: [] } };
  crossings: Record<"mortal" | "hell", THREE.BufferGeometry> = {} as never;
  // 全部幾何，開機時先送進顯示卡用
  all(): THREE.BufferGeometry[] { const S = this.streets; return [...Object.values(this.models).flat(), ...S.left.mortal, ...S.left.hell, ...S.right.mortal, ...S.right.hell, ...Object.values(this.crossings), this.railway, ...Object.values(this.decor).flat(), ...this.gates]; }
  gates: THREE.BufferGeometry[] = [];
  railway!: THREE.BufferGeometry;
  decor = {} as Record<DecorKey, THREE.BufferGeometry[]>;

  constructor() {
    const a = new Atlas(1, 2048, 4096), b = new Atlas(2);
    this.atlases = [a, b];
    this.signs = buildSigns(a); this.walls = buildWalls(b);
    U.uSigns.value = a.texture; U.uWalls.value = b.texture;
  }
  // 分批做，讓載入條動得起來
  *build(): Generator<number> {
    const A = this.signs, W = this.walls;
    const mk = (f: (s: Sculpt) => void): THREE.BufferGeometry => { const s = new Sculpt(); f(s); return s.build(); };
    const M = this.models;
    M.car = V.CAR_COLORS.map((color) => mk((s) => V.car(s, A, { color })));
    M.carH = [0x9c1219, 0x2a2633, 0xf2a03d].map((color) => mk((s) => V.car(s, A, { color, horns: true })));
    M.taxi = [mk((s) => V.car(s, A, { taxi: true }))];
    M.van = [mk((s) => V.van(s, A)), mk((s) => V.van(s, A, { color: 0xf4f1ea }))];
    M.truck = (["board", "gas", "sofa"] as const).map((l) => mk((s) => V.blueTruck(s, A, l)));
    M.bus = [0x3aa655, 0x3a6ec2].map((color) => mk((s) => V.bus(s, A, { color })));
    M.busH = [mk((s) => V.bus(s, A, { color: 0x9c1219, horns: true }))];
    yield 0.15;
    M.scooterFood = [mk((s) => V.scooter(s, A, { rider: "food" }))];
    M.scooterUncle = [0x3b3946, 0x3a6ec2].map((color) => mk((s) => V.scooter(s, A, { rider: "uncle", color })));
    M.scooterLady = [0xf4f1ea, 0x9ed0c0].map((color) => mk((s) => V.scooter(s, A, { rider: "lady", color })));
    M.scooterH = [mk((s) => V.scooter(s, A, { rider: "uncle", color: 0x9c1219, horns: true })), mk((s) => V.scooter(s, A, { rider: "food", horns: true }))];
    M.bicycle = [mk((s) => V.bicycle(s, A))];
    M.scooterRow = [0, 1, 2].map(() => mk((s) => P.scooterRow(s, A)));
    M.low = P.LOW.map((f) => mk((s) => f(s, A))); M.lowWork = P.LOW_WORK.map((f) => mk((s) => f(s, A)));
    M.high = [...P.HIGH, P.HIGH[0], P.HIGH[0]].map((f) => mk((s) => f(s, A))); M.highWork = P.HIGH_WORK.map((f) => mk((s) => f(s, A))); M.highNight = [P.HIGH_NIGHT[0], P.HIGH_NIGHT[0], P.HIGH_NIGHT[1]].map((f) => mk((s) => f(s, A)));
    M.block = [P.BLOCK[0], P.BLOCK[1], P.BLOCK[2], P.BLOCK[2]].map((f) => mk((s) => f(s, A))); M.stall = P.STALL.map((f) => mk((s) => f(s, A)));
    M.boss = [mk((s) => V.gravelTruck(s, A))]; M.grocery = [mk((s) => P.grocery(s, A, W.fronts.hardware))];
    M.gravelPile = [mk((s) => { s.cyl(0, 0, 0, 0.95, 0.62, 0x8d8577, { r2: 0.28, seg: 9 }); for (let i = 0; i < 9; i++) s.box(Math.cos(i * 0.7) * 0.6, 0.05 + (i % 3) * 0.16, Math.sin(i * 0.7) * 0.6, 0.32, 0.24, 0.3, [0x6f675b, 0xb0a797][i % 2], { taper: [0.7, 0.7] }); })];
    yield 0.24;
    // 第二趟
    const all = (fs: ((s: Sculpt, a: SignArt) => void)[]): THREE.BufferGeometry[] => fs.map((f) => mk((s) => f(s, A)));
    M.kinder = [mk((s) => H.kinderBus(s, A))]; M.scooterMom = [0xe4483c, 0x9ed0c0].map((color) => mk((s) => V.scooter(s, A, { rider: "lady", color, kid: true }))); M.lowSchool = all(Q.SCHOOL.low); M.highSchool = all(Q.SCHOOL.high); M.blockSchool = all(Q.SCHOOL.block);
    M.basket = all(Q.MARKET.basket); M.lowMarket = all(Q.MARKET.low); M.highMarket = all(Q.MARKET.high); M.cartGranny = all(Q.MARKET.granny);
    M.cracker = all(Q.FAIR.cracker); M.highFair = all(Q.FAIR.high); M.blockFair = all(Q.FAIR.block); M.sedan = [mk((s) => H.sedan(s, A))];
    M.dancer = ([[0xe4322b, 0xffd9b8, false], [0x1f57b5, 0xff9a7a, false], [0xf4f1ea, 0xfff6e0, true], [0x2a2633, 0x6a5a5a, true]] as const).map(([c, k, tall]) => mk((s) => H.dancer(s, A, c, k, tall)));
    M.arm = [mk((s) => Q.ARM(s, A))]; M.train = [mk((s) => H.train(s, A))]; yield 0.28;
    M.lowStorm = all(Q.STORM.low); M.highStorm = all(Q.STORM.high); M.blockStorm = all(Q.STORM.sign);
    M.pit = all(Q.FLOOD.pit); M.sandbag = all(Q.FLOOD.sandbag); M.highFlood = all(Q.FLOOD.high); M.blockFlood = all(Q.FLOOD.block); M.boat = [mk((s) => H.boat(s, A))];
    M.lowDark = all(Q.BLACKOUT.low); M.highDark = all(Q.BLACKOUT.high); M.blockDark = all(Q.BLACKOUT.block);
    M.lowTrash = all(Q.TRASH.low); M.highTrash = all(Q.TRASH.high); M.blockTrash = all([...Q.TRASH.block, ...Q.TRASH.block]);
    M.bag = [0x3aa0e0, 0xff8fb8, 0x2fae5a].map((c) => mk((s) => s.at(0, 0, 0, () => H.bag(s, c), 0, 0, 0, 1.45))); M.garbage = [mk((s) => H.garbageTruck(s, A))];
    M.dump = [mk((s) => { s.box(0, 0, 0, 0.72, 0.72, 0.1, 0x17904d, { faces: { pz: A.misc.dump, nz: A.misc.dump }, glow: 1, ink: 1.4 }); s.cyl(0, -0.3, 0, 0.001, 0.26, 0x17904d, { r2: 0.2, seg: 4, glow: 1 }); })];
    yield 0.32;
    M.coin = [mk((s) => s.cyl(0, 0, 0, 0.36, 0.11, 0xffd23f, { axis: "z", seg: 14, cap: A.misc.coin, glow: 1 }))];
    M.charm = [mk((s) => { s.box(0, 0, 0, 0.62, 0.82, 0.14, 0xd3161c, { faces: { pz: A.misc.charm, nz: A.misc.charm }, glow: 1 }); s.box(0, 0.82, 0, 0.3, 0.16, 0.1, 0xffcf3f, { glow: 1 }); s.box(0, -0.3, 0, 0.12, 0.3, 0.06, 0xffcf3f, { glow: 1 }); })];
    M.boba = [mk((s) => { s.cyl(0, 0, 0, 0.27, 0.72, 0xe7b98a, { r2: 0.36, seg: 12, glow: 1 }); s.box(0, 0.16, 0.24, 0.42, 0.44, 0.16, 0xe7b98a, { faces: { pz: A.misc.boba }, glow: 1, ink: 0.6 }); s.box(0, 0.16, -0.24, 0.42, 0.44, 0.16, 0xe7b98a, { faces: { nz: A.misc.boba }, glow: 1, ink: 0.6 }); for (let i = 0; i < 7; i++) s.ball(Math.cos(i * 0.9) * 0.24, 0.06, Math.sin(i * 0.9) * 0.24, 0.07, 0.07, 0.07, 0x3b1d12, { seg: 5, ink: 0 }); s.cyl(0, 0.72, 0, 0.38, 0.07, 0xffffff, { seg: 12, glow: 1 }); s.at(0.08, 0.7, 0, () => s.cyl(0, 0, 0, 0.055, 0.55, 0xff4fa0, { seg: 6, glow: 1 }), 0, 0, -0.2); })];
    M.incense = [mk((s) => { s.cyl(0, 0, 0, 0.3, 0.34, 0xb8862c, { r2: 0.38, seg: 10, glow: 1 }); for (const x of [-0.13, 0, 0.13]) { s.cyl(x, 0.34, 0, 0.03, 0.62, 0xd3161c, { seg: 5, glow: 1 }); s.ball(x, 1.0, 0, 0.06, 0.06, 0.06, 0xff8a1f, { seg: 6, glow: 1 }); } })];
    M.camera = [mk((s) => { s.box(0, 0, 0, 0.78, 0.5, 0.3, 0x22232d); s.cyl(0, 0.25, 0.2, 0.2, 0.16, 0x53b7ff, { axis: "z", seg: 12, cap: A.misc.camera, glow: 1 }); s.box(0.22, 0.5, 0, 0.2, 0.12, 0.2, 0xe4322b, { glow: 1 }); })];
    M.violation = [mk((s) => { s.box(0, 0, 0, 0.72, 0.72, 0.1, 0xe01b22, { faces: { pz: A.misc.violation, nz: A.misc.violation }, glow: 1, ink: 1.4 }); s.cyl(0, -0.3, 0, 0.001, 0.26, 0xe01b22, { r2: 0.2, seg: 4, glow: 1 }); })];
    M.ticket = [mk((s) => s.box(0, 0, 0, 0.8, 1.2, 0.03, 0xffb3c4, { faces: { pz: A.misc.ticket, nz: A.misc.ticket }, glow: 1 }))];
    M.hook = [mk((s) => { s.box(0, 1, 0, 0.09, 40, 0.09, 0x2a2633, { ink: 0 }); s.box(0, 0.3, 0, 0.6, 0.7, 0.4, 0xffc31f); s.box(0, 0, 0, 2.2, 0.16, 0.16, 0x2a2633); for (const m of [-1, 1]) s.box(m * 1.05, -0.9, 0, 0.09, 0.95, 0.09, 0x2a2633); })];
    yield 0.36;
    for (let i = 0; i < 4; i++) { this.streets.left.mortal.push(streetSide(A, W, "left", false, i)); yield 0.36 + i * 0.06; this.streets.right.mortal.push(streetSide(A, W, "right", false, i + 2)); yield 0.39 + i * 0.06; }
    for (let i = 0; i < 3; i++) { this.streets.left.hell.push(streetSide(A, W, "left", true, i)); yield 0.62 + i * 0.08; this.streets.right.hell.push(streetSide(A, W, "right", true, i + 1)); yield 0.66 + i * 0.08; }
    this.crossings = { mortal: crossing(A, W, false, P.trafficSignal), hell: crossing(A, W, true, P.trafficSignal) };
    this.railway = railway(A, W); yield 0.92;
    for (const k of ["school", "market", "fair", "rail", "storm", "flood", "dark", "trash"] as const) { this.decor[k] = [0, 1].map((v) => buildDecor(A, k, v)); yield 0.94; }
    this.gates = COURTS.map((_, i) => mk((s) => P.gate(s, A, i)));
    yield 1;
  }
}
