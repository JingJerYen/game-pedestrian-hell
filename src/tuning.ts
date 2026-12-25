// 全部可調參數都在這裡。調手感＝改這個檔案，存檔後瀏覽器會自動重新載入。
// 單位：公尺、秒。玩家固定在 z=0，世界往 +Z 捲。

// ── 街道橫斷面（x 座標，左 → 右）──
// 0 紅磚人行道｜1 標線型人行道｜2 機車道｜3 車道｜雙黃線｜對向（純背景）｜右側路肩
export const ROAD = {
  left: -4.6, lane0Right: -2.2, lane1Right: 0, lane2Right: 2.2, center: 4.5, oppRight: 7.8, right: 9.9,
  zebraNear: 2.6, zebraFar: 11.4, // 路口裡兩條斑馬線的位置（離路口起點幾公尺）
};
export const LANES = [-3.3, -1.1, 1.1, 3.3] as const;
export const LANE_COUNT = LANES.length;

export const TUNING = {
  // ── 鏡頭 ──
  camera: {
    height: 4.3, distance: 6.6, lookAhead: 11, lookHeight: 0.9, fov: 58,
    follow: 0.72, // 鏡頭橫向跟人的比例（1＝完全跟）
    damp: 7,
    fovSpeed: 0.55, // 每快 1 m/s 視野多開幾度
    portrait: { height: 6.0, distance: 8.6, lookAhead: 9, fov: 68, follow: 0.9 }, // 手機直拿
  },
  bend: { y: 0.0011, xMax: 0.0009, xPeriod: 210 }, // 世界彎曲：往下沉、左右蜿蜒

  // ── 速度 ──
  speedBase: 9.6, // 第一殿的跑速
  speedPerCourt: 0.62, // 每過一殿快多少
  speedPerLoop: 2.2, // 每多跑一趟（二周目以後）快多少
  speedMax: 20,
  startRamp: 1.2, // 起跑加速時間

  // ── 動作 ──
  laneTime: 0.15, // 換一條道要幾秒
  jumpHeight: 1.75, jumpTime: 0.68,
  slideTime: 0.62,
  inputBuffer: 0.18, // 提早按也算的容許時間
  hitbox: { w: 0.5, d: 0.5, h: 1.5, slideH: 0.72 }, // 比外觀小：寧可讓玩家覺得「閃過了」

  // ── 命與失誤 ──
  lives: 3, // 三炷香
  invincibleAfterHit: 2.2,
  stumbleTime: 0.7, stumbleSpeed: 0.45, // 絆到：速度剩幾成、多久恢復
  stumbleWindow: 5, // 幾秒內再絆一次就算跌倒扣香
  deathFly: 1.5, // 被撞飛演多久

  // ── 十殿 ──
  courtLength: 270, // 每殿長度
  finalLength: 420, // 第十殿（含魔王）
  gateClear: 26, // 牌樓前後淨空
  rowGapTime: 0.92, // 障礙排與排之間隔幾秒（乘跑速＝距離）；越小越密
  rowGapPerCourt: 0.015, // 每過一殿，間隔再縮短幾秒
  rowGapTimeMin: 0.66,
  quietRows: 2, // 同一條道最多連續幾排沒東西（越小越忙；太大玩家站著就能過）
  viewDistance: 118,

  // ── 功德（分數）──
  score: {
    perMeter: 1, coin: 10, near: 30, smash: 150, gate: 300,
    comboStep: 5, // 每幾次連擊倍率 +1
    comboMax: 8, comboTime: 4.5,
  },
  nearMiss: 0.95, // 移動車輛側面離你多近算「閃過」

  // ── 檢舉 ──
  report: {
    shots: 3, recharge: 1.9, range: 30, perfectRange: 11,
    towTime: 0.75, missPenalty: 0.6,
    fines: { park: 1200, scooter: 600, yield: 6000, boss: 9000 }, // 新臺幣
    meter: 16, meterPerfect: 26,
  },

  // ── 路權覺醒（變成巨大小綠人）──
  fever: { need: 100, coin: 2.2, near: 5, time: 7.5, scale: 2.0, speed: 1.35, camUp: 2.3, camBack: 2.4 },
  boba: { time: 3.2, speed: 1.7 }, // 珍奶衝刺
  pickupEvery: 95, // 平均幾公尺一個道具

  // ── 車速（相對世界，m/s）──
  car: 9, scooter: 11, bus: 8, rear: 8.5, cross: 7.5,
  crossStop: 0.5, // 轉彎車跟你交會後再滑幾公尺才煞住（太大會掃到旁邊的活路）
  doorTrigger: 11, doorTime: 0.28, // 門殺：離多遠開門、開門動作幾秒

  // ── 魔王 ──
  boss: { hp: 3, ahead: 19, throwEvery: 1.05, exposeEvery: 5.6, exposeTime: 2.6 },

  audio: { master: 0.55, music: 0.42, sfx: 0.8 },
  maxPixelRatio: 2,
};

export interface CharStat { jump: number; canJump: boolean; canSlide: boolean; score: number; fine: number; size: number }
export const CHARS: Record<string, CharStat> = {
  boy: { jump: 1, canJump: true, canSlide: true, score: 1, fine: 1, size: 1 },
  granny: { jump: 0.95, canJump: true, canSlide: true, score: 1, fine: 1.3, size: 1 },
  kid: { jump: 1.15, canJump: true, canSlide: true, score: 1, fine: 1, size: 0.86 },
  stroller: { jump: 0.92, canJump: true, canSlide: false, score: 1.5, fine: 1, size: 1 },
  wheelchair: { jump: 0, canJump: false, canSlide: false, score: 2, fine: 1, size: 1 },
};

// 每一殿的配方：statics＝可放靜物的道、traffic＝有來車的道；weights＝靜物種類權重
export interface CourtMix {
  statics: number[]; traffic: number[];
  low: number; high: number; block: number; park: number; scooters: number; // 靜物權重
  door: number; // 停著的車會開門的機率
  car: number; scooter: number; bus: number; rear: number; // 每一排出現的機率
  crossings: number; // 這殿有幾個路口
  crossers: number; // 每條斑馬線幾台車切過
  density: number; // 靜物密度 0~1
}
const M = (o: Partial<CourtMix>): CourtMix => ({
  statics: [0, 1], traffic: [2, 3], low: 1, high: 0, block: 1, park: 1, scooters: 1, door: 0,
  car: 0.3, scooter: 0.2, bus: 0, rear: 0, crossings: 1, crossers: 1, density: 0.6, ...o,
});
export const COURT_MIX: CourtMix[] = [
  M({ low: 2.4, high: 0.5, park: 0, scooters: 1.4, car: 0.3, scooter: 0.18, crossings: 1, crossers: 0, density: 0.66 }),
  M({ statics: [0, 1, 2], traffic: [3], low: 1, high: 0.4, park: 3.2, scooters: 1.4, car: 0.45, crossings: 1, density: 0.76 }),
  M({ low: 1.2, high: 0.6, park: 1.4, car: 0.45, crossings: 4, crossers: 1, density: 0.7 }),
  M({ low: 1, high: 0.5, park: 0.8, car: 0.15, scooter: 0.8, crossings: 2, crossers: 1, density: 0.7 }),
  M({ statics: [0, 1, 2], traffic: [3], low: 0.7, high: 0.4, park: 3.6, door: 0.75, car: 0.45, crossings: 1, density: 0.7 }),
  M({ statics: [0, 1, 2], traffic: [3], low: 1.4, high: 2, block: 2.2, park: 0.4, scooters: 1, car: 0.25, scooter: 0.4, crossings: 1, density: 0.82 }),
  M({ statics: [0, 1, 2, 3], traffic: [], low: 2.2, high: 2.2, block: 1.6, park: 0.6, scooters: 0.3, car: 0, scooter: 0, crossings: 1, density: 0.8 }),
  M({ low: 1, high: 0.8, park: 1, car: 0.35, scooter: 0.45, rear: 0.6, crossings: 2, crossers: 2, density: 0.68 }),
  M({ low: 1, high: 0.6, park: 1, door: 0.4, car: 0.15, scooter: 0.2, bus: 0.6, crossings: 2, crossers: 2, density: 0.78 }),
  M({ low: 1.2, high: 1, park: 1.4, door: 0.5, car: 0.4, scooter: 0.4, bus: 0.2, rear: 0.25, crossings: 1, crossers: 2, density: 0.78 }),
];
