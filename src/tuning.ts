// 全部可調參數都在這裡。調手感＝改這個檔案，存檔後瀏覽器會自動重新載入。
// 單位：公尺、秒。玩家固定在 z=0，世界往 +Z 捲。

// ── 街道橫斷面（x 座標，左 → 右）──
// 0 紅磚人行道｜1 標線型人行道｜2 機車道｜3 車道｜雙黃線｜對向（純背景）｜右側路肩
export const ROAD = {
  left: -4.6, lane0Right: -2.2, lane1Right: 0, lane2Right: 2.2, center: 4.5, oppRight: 7.8, right: 9.9,
  zebraNear: 2.6, zebraFar: 11.4, // 路口裡兩條斑馬線的位置（離路口起點幾公尺）
  railArm: 2, railTrack: 14, // 平交道裡柵欄和鐵軌的位置
};
export const LANES = [-3.3, -1.1, 1.1, 3.3] as const;
export const LANE_COUNT = LANES.length;

export const TUNING = {
  // ── 鏡頭 ──
  camera: {
    height: 4.3, distance: 6.6, lookAhead: 11, lookHeight: 0.9, fov: 58,
    follow: 0.72, // 鏡頭橫向跟人的比例（1＝完全跟）
    smooth: 0.11, // 鏡頭大約落後幾秒（越小越緊）
    fovSpeed: 0.55, // 每快 1 m/s 視野多開幾度
    portrait: { height: 6.0, distance: 8.6, lookAhead: 9, fov: 68, follow: 0.9 }, // 手機直拿
  },
  bend: { y: 0.0011, xMax: 0.0009, xPeriod: 210 }, // 世界彎曲：往下沉、左右蜿蜒

  // ── 速度 ──（每一趟的起跑速度和加速在下面的 TRIPS）
  speedPerLoop: 2.2, // 十八層全部走完再來一輪，每輪快多少
  speedMax: 20,
  startRamp: 1.2, // 起跑加速時間

  // ── 動作 ──
  laneSnap: 33, // 換道多快就位（越大越快越硬；33 大約 0.12 秒到位）
  laneKick: 14, // 按下去那一瞬間先給的橫向速度：太小會覺得慢半拍，太大會覺得用瞬移的
  edgeNudge: 5, // 已經在最旁邊還按：身體頂一下再彈回來，讓人知道有按到
  laneLean: 0.016, laneTurn: 0.02, // 換道時身體往旁邊倒、轉頭多少（乘橫向速度）
  fastFall: 17, // 空中按滑：往下墜的速度
  squash: 0.16, // 起跳和落地時身體壓扁拉長多少
  swipe: { first: 18, chain: 30, back: 56, window: 140, tap: 350 }, // 手勢（px、ms）：第一下要滑多遠、手指不離開接下一招要多遠、反方向要多遠（避免手指回彈誤觸）、只看最近幾毫秒、多短算點一下
  jumpHeight: 1.75, jumpTime: 0.68,
  slideTime: 0.62,
  inputBuffer: 0.2, // 提早按也算的容許時間
  hitbox: { w: 0.5, d: 0.5, h: 1.5, slideH: 0.72 }, // 比外觀小：寧可讓玩家覺得「閃過了」

  // ── 命與失誤 ──
  lives: 3, healAt: [5, 14], // 三炷香。跑到第幾關（0 開始數）時，少香的人固定補一炷：每一趟的中間點
  invincibleAfterHit: 2.2,
  stumbleTime: 0.7, stumbleSpeed: 0.45, // 絆到：速度剩幾成、多久恢復
  stumbleWindow: 5, // 幾秒內再絆一次就算跌倒扣香
  slowmo: { near: 0.72, recover: 3.4 }, // 貼身閃過的慢動作：時間剩幾成、多快恢復（換道不受影響）
  deathFly: 1.5, // 被撞飛演多久

  // ── 路線 ──（每一趟多長、多密在下面的 TRIPS）
  gateClear: 26, // 牌樓前後淨空
  // 每關開頭：read 秒內完全沒有障礙（看關名和提示），card 橫幅停幾秒、tip 幾秒後跳提示；接著 time 秒東西少一點（剩 ease 成），看新的街景和花樣
  intro: { read: 4, card: 3.4, tip: 1.1, time: 6, ease: 0.7 },
  bossRoom: 150, // 每一趟最後幾公尺留給魔王
  rowGapTimeMin: 0.66, // 障礙排與排之間最少隔幾秒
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
    meter: 4, meterPerfect: 6.5,
  },

  // ── 路權覺醒（變成巨大小綠人）──
  // 集到 need 才能變身，目標是一趟 2～3 次（兩分半到三分鐘一次）；想更少就把 need 調大、想更常就調小
  // start：出門時先給的（讓第一次早點來）；coin 撿幣、near 貼身閃過、boss 打中魔王、bless 鑽神轎；stumble 絆倒扣多少。檢舉給多少在上面的 report
  fever: { need: 230, start: 60, coin: 0.55, near: 2.5, boss: 10, bless: 8, stumble: 6, time: 7.5, scale: 2.0, speed: 1.35, camUp: 2.3, camBack: 2.4 },
  boba: { time: 3.2, speed: 1.7 }, // 珍奶衝刺
  // ── 道具 ──
  pickupEvery: 300, charmShare: 0.6, // 保命的（平安符、線香）：平均幾公尺一個、平安符佔幾成
  powerEvery: 680, // 威力大的（珍奶、相機輪流出現）：平均幾公尺一個，大約一分鐘。覺得太簡單就調大
  autoCam: { time: 7, range: 17 }, // 檢舉達人：幾秒、自動拍幾公尺內的
  teach: { time: 2.6, slow: 0.05 }, // 第一次拿到某種道具：停幾秒讓人看說明、這段時間世界剩幾成速度

  // ── 車速（相對世界，m/s）──
  car: 9, scooter: 11, bus: 8, rear: 8.5, cross: 7.5,
  turn: { chance: 0.75, from: 3.3, size: 4.2, roll: 0.06 }, // 路口的車：多常是轉彎的、從哪個 x 轉進來、彎多大（公尺）、過彎車身往外傾多少
  doorTrigger: 11, doorTime: 0.28, // 門殺：離多遠開門、開門動作幾秒

  // ── 魔王一：閻王砂石車（在前面倒車）──
  boss: { hp: 3, ahead: 19, throwEvery: 1.05, exposeEvery: 5.6, exposeTime: 2.6 },
  // ── 魔王二：垃圾車（在後面追你）──
  garbage: {
    behind: 13, front: 10.5, // 追在後面幾公尺、衝過頭之後停在前面幾公尺
    volleys: 3, throwEvery: 1.0, ahead: 27, // 每一輪丟幾次垃圾、隔幾秒、落在前方幾公尺
    aimTime: 1.15, lungeTime: 0.5, openTime: 3.1, awayTime: 1.5, // 瞄準、衝撞、開口、繞一圈回來各幾秒
    arriveTime: 2.2, // 登場幾秒
    score: 1500, // 每丟進一袋的功德
    halfWidth: 1.75, // 撞到人的半寬（車身比兩條道窄一點）
    mirror: { fov: 48, height: 3.7, from: -5.2, look: 1.7, size: 0.3, sizeTall: 0.42, top: 0.12, topTall: 0.2 }, // 反射鏡：鏡頭高度與位置、佔畫面多大、離上緣多遠（Tall＝手機直拿）
  },

  // ── 第二趟的新花樣 ──
  slideFar: 27, slideNear: 8, // 菜籃車／攤車：離你幾公尺開始橫移、幾公尺前一定移完
  pullFar: 22, pullNear: 6.5, // 並排的車：幾公尺開始切出來、幾公尺前切完
  fallFar: 24, fallNear: 9, fallHeight: 11, // 颱風掉招牌
  parade: 2.2, boat: 5, // 遶境隊伍、橡皮艇的速度
  sedanBless: 300, // 鑽轎底的功德
  gust: { warn: 1.15, at: 0.36, room: 1.4 }, // 強風：幾秒前預告、吹在兩排障礙之間的哪裡、那一格要拉長幾倍
  train: { speed: 17, clear: 2.1, length: 34 }, // 火車：車速、離你幾公尺以內一定讓出活路、車長
  pitSee: 27, // 淹水的坑洞：幾公尺內才看得到漩渦
  splashTime: 1.1, // 被水噴到，畫面花多久
  dark: { near: 6, far: 34, spread: 0.36, ambient: 0.13, beam: 24, spark: 4.6 }, // 停電：手電筒全亮到幾公尺、照到幾公尺、張角、最暗多暗、車燈照多遠、幾秒爆一次火花

  audio: { master: 0.55, music: 0.42, sfx: 0.8 },
  quality: { maxRatio: 2, minRatio: 0.7, step: 0.84, window: 45, slowMs: 19.5 }, // 自動畫質：每幾格算一次平均，超過幾毫秒就把解析度降一級
};

// 兩趟：第一趟是人間十殿，第二趟往下走到第十八層
export interface Trip {
  first: number; last: number; // 從第幾關到第幾關（0 開始數）
  speed: number; speedStep: number; // 第一關的跑速、每過一關快多少
  time: number; // 每關跑幾秒（最後一關是到魔王出現為止）。用秒數定，後面的關跑得快也不會變短
  gap: number; gapStep: number; // 障礙排與排之間隔幾秒（乘跑速＝距離；越小越密）、每過一關縮短幾秒
  spice: number; spiceStep: number; // 活路上也要跳／滑的機率
}
export const TRIPS: Trip[] = [
  { first: 0, last: 9, speed: 9.4, speedStep: 0.47, time: 42, gap: 0.93, gapStep: 0.012, spice: 0.2, spiceStep: 0.028 },
  { first: 10, last: 17, speed: 11.8, speedStep: 0.36, time: 44, gap: 0.89, gapStep: 0.013, spice: 0.26, spiceStep: 0.024 },
];
export const tripOf = (court: number): number => (court >= TRIPS[1].first ? 1 : 0);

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
  // ── 第二趟才有的 ──
  pit: number; // 靜物權重：水底的坑（跟矮的一樣，要跳或繞）
  pull: number; // 會開門的車，改成直接切出來的機率
  slide: number; // 靜物會自己橫移一條道的機率
  fall: number; // 靜物是從天上掉下來的機率
  parade: number; // 來車道每一排出現陣頭的機率
  sedan: number; // 每一排出現神轎（佔兩條道）的機率
  rails: number; // 幾個平交道
  gust: number; // 每一排之後颳強風的機率
}
const M = (o: Partial<CourtMix>): CourtMix => ({
  statics: [0, 1], traffic: [2, 3], low: 1, high: 0, block: 1, park: 1, scooters: 1, door: 0,
  car: 0.3, scooter: 0.2, bus: 0, rear: 0, crossings: 1, crossers: 1, density: 0.6, pit: 0, pull: 0, slide: 0, fall: 0, parade: 0, sedan: 0, rails: 0, gust: 0, ...o,
});
export const COURT_MIX: CourtMix[] = [
  M({ low: 2.4, high: 0.5, park: 0, scooters: 1.4, car: 0.3, scooter: 0.18, crossings: 2, crossers: 0, density: 0.66 }),
  M({ statics: [0, 1, 2], traffic: [3], low: 1, high: 0.4, park: 3.2, scooters: 1.4, car: 0.45, crossings: 2, density: 0.76 }),
  M({ low: 1.2, high: 0.6, park: 1.4, car: 0.45, crossings: 6, crossers: 1, density: 0.7 }),
  M({ low: 1, high: 0.5, park: 0.8, car: 0.15, scooter: 0.8, crossings: 3, crossers: 1, density: 0.7 }),
  M({ statics: [0, 1, 2], traffic: [3], low: 0.7, high: 0.4, park: 3.6, door: 0.75, car: 0.45, crossings: 2, density: 0.7 }),
  M({ statics: [0, 1, 2], traffic: [3], low: 1.4, high: 2, block: 2.2, park: 0.4, scooters: 1, car: 0.25, scooter: 0.4, crossings: 2, density: 0.82 }),
  M({ statics: [0, 1, 2, 3], traffic: [], low: 2.2, high: 2.2, block: 1.6, park: 0.6, scooters: 0.3, car: 0, scooter: 0, crossings: 2, density: 0.8 }),
  M({ low: 1, high: 0.8, park: 1, car: 0.35, scooter: 0.45, rear: 0.6, crossings: 3, crossers: 2, density: 0.68 }),
  M({ low: 1, high: 0.6, park: 1, door: 0.4, car: 0.15, scooter: 0.2, bus: 0.6, crossings: 3, crossers: 2, density: 0.78 }),
  M({ low: 1.2, high: 1, park: 1.4, door: 0.5, car: 0.4, scooter: 0.4, bus: 0.2, rear: 0.25, crossings: 2, crossers: 2, density: 0.78 }),
  // ── 第二趟 ──
  M({ statics: [0, 1, 2], traffic: [3], low: 1, high: 0.7, block: 0.5, park: 3.4, scooters: 0.8, door: 1, pull: 0.55, car: 0.2, scooter: 0.45, crossings: 2, density: 0.74 }), // 接送
  M({ statics: [0, 1, 2, 3], traffic: [], low: 1.5, high: 1.1, block: 2.2, park: 0.3, scooters: 0.5, slide: 0.62, car: 0, scooter: 0, crossings: 2, density: 0.72 }), // 市場
  M({ low: 1.8, high: 0.8, block: 1, park: 0.3, scooters: 0.4, parade: 0.42, sedan: 0.3, car: 0, scooter: 0.12, crossings: 2, crossers: 0, density: 0.7 }), // 廟會
  M({ low: 1.2, high: 0.8, park: 1.2, scooters: 0.8, door: 0.4, car: 0.4, scooter: 0.3, crossings: 0, rails: 4, density: 0.7 }), // 平交道
  M({ statics: [0, 1, 2], traffic: [3], low: 1.6, high: 1, block: 1.7, park: 0.5, scooters: 0.7, fall: 0.6, gust: 0.34, car: 0.35, scooter: 0.12, crossings: 2, density: 0.72 }), // 颱風
  M({ low: 0.6, high: 0.5, block: 1, park: 0.7, scooters: 0.5, pit: 2.8, car: 0.42, scooter: 0.36, crossings: 2, density: 0.76 }), // 淹水
  M({ low: 1.4, high: 0.9, block: 1.2, park: 1.1, scooters: 0.8, door: 0.3, car: 0.55, scooter: 0.22, rear: 0.22, crossings: 3, crossers: 1, density: 0.68 }), // 停電
  M({ low: 1.6, high: 0.9, block: 1.3, park: 0.9, scooters: 0.4, door: 0.5, pull: 0.4, slide: 0.25, fall: 0.2, sedan: 0, car: 0.35, scooter: 0.3, bus: 0.15, rear: 0.2, crossings: 2, crossers: 2, density: 0.74 }), // 第十八層
];
