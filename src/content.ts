// 全部文案集中在這裡：十殿、店家、死因、判決、媽媽的訊息。改笑話 = 改這個檔案。
// 改完有新字的話要跑 `npm run fonts`（字型只收錄有用到的字）。

export type FrontKind =
  | "cvs" | "eatery" | "tea" | "moto" | "betel" | "claw" | "clinic" | "office"
  | "shutter" | "hardware" | "temple" | "fruit";

export interface Shop {
  name: string; sub: string; v: string; // 橫招、小字、直招
  bg: string; fg: string; edge: string; accent: string; // 底色、字色、字外框、點綴
  font: "title" | "retro" | "round" | "black" | "ming" | "brush";
  front: FrontKind;
}

// 人間的店：真的會在台灣街上看到的那種
export const SHOPS: Shop[] = [
  { name: "阿福超商", sub: "24H", v: "阿福超商", bg: "#fff6dc", fg: "#e4572e", edge: "#fff6dc", accent: "#13a89e", font: "title", front: "cvs" },
  { name: "阿水伯滷肉飯", sub: "魯蛋加點", v: "滷肉飯", bg: "#d8232a", fg: "#ffe14d", edge: "#5c0b10", accent: "#ffffff", font: "title", front: "eatery" },
  { name: "厚茶奶", sub: "手搖飲", v: "珍珠奶茶", bg: "#1f5fbf", fg: "#ffffff", edge: "#12336e", accent: "#ffd23f", font: "round", front: "tea" },
  { name: "永順機車行", sub: "換機油", v: "機車行", bg: "#ffd21f", fg: "#d3161c", edge: "#ffffff", accent: "#15458f", font: "black", front: "moto" },
  { name: "多多檳榔", sub: "冷飲", v: "檳榔", bg: "#0f8a4b", fg: "#fff24a", edge: "#06401f", accent: "#ff4fa0", font: "title", front: "betel" },
  { name: "夾到賺", sub: "選物販賣", v: "娃娃機", bg: "#ff5fa2", fg: "#ffffff", edge: "#8d1450", accent: "#ffe14d", font: "title", front: "claw" },
  { name: "健安藥局", sub: "處方箋", v: "藥局", bg: "#ffffff", fg: "#0b8f55", edge: "#ffffff", accent: "#e4322b", font: "black", front: "clinic" },
  { name: "鐵牛國術館", sub: "推拿接骨", v: "國術館", bg: "#ffffff", fg: "#c9151b", edge: "#ffffff", accent: "#1b1b1b", font: "brush", front: "office" },
  { name: "狀元文理補習班", sub: "全數考上", v: "補習班", bg: "#17479e", fg: "#ffffff", edge: "#0b2350", accent: "#ff3b30", font: "black", front: "office" },
  { name: "大同當舖", sub: "免留車", v: "當舖", bg: "#fdf3d0", fg: "#c9151b", edge: "#fdf3d0", accent: "#c9151b", font: "ming", front: "shutter" },
  { name: "光明五金行", sub: "水電材料", v: "五金行", bg: "#0d6fb8", fg: "#ffe14d", edge: "#083a63", accent: "#ffffff", font: "retro", front: "hardware" },
  { name: "南天宮", sub: "有求必應", v: "神壇", bg: "#8f1016", fg: "#ffd45e", edge: "#3d0407", accent: "#ffd45e", font: "brush", front: "temple" },
  { name: "美而香早餐", sub: "蛋餅", v: "早餐店", bg: "#ff8a1f", fg: "#ffffff", edge: "#8a3300", accent: "#fff24a", font: "round", front: "eatery" },
  { name: "鎖印行", sub: "24H開鎖", v: "鎖印", bg: "#ffe100", fg: "#d3161c", edge: "#ffffff", accent: "#1b1b1b", font: "title", front: "hardware" },
  { name: "微笑牙醫", sub: "植牙矯正", v: "牙醫", bg: "#e9f7fb", fg: "#0a7fb0", edge: "#ffffff", accent: "#ff7a59", font: "round", front: "clinic" },
  { name: "金旺水果行", sub: "包甜", v: "水果", bg: "#ffef9e", fg: "#1c8a3a", edge: "#ffffff", accent: "#e4322b", font: "retro", front: "fruit" },
  { name: "吉屋招租", sub: "屋主自租", v: "招租", bg: "#e9e2d2", fg: "#c9151b", edge: "#e9e2d2", accent: "#1b1b1b", font: "brush", front: "shutter" },
  { name: "大發彩券", sub: "下一個就是你", v: "彩券", bg: "#c4141b", fg: "#ffe14d", edge: "#4f0408", accent: "#ffffff", font: "title", front: "claw" },
];

// 陰間的店：同一條街，越走越不對勁
export const HELL_SHOPS: Shop[] = [
  { name: "孟婆手搖飲", sub: "喝了就忘", v: "孟婆湯", bg: "#3a1259", fg: "#8dffcf", edge: "#160426", accent: "#ff4fa0", font: "title", front: "tea" },
  { name: "牛頭機車行", sub: "馬面烤漆", v: "牛頭機車", bg: "#2a0608", fg: "#ffb000", edge: "#000000", accent: "#ff3b30", font: "title", front: "moto" },
  { name: "閻王當舖", sub: "陽壽可押", v: "陽壽當舖", bg: "#ffcf3f", fg: "#7a0610", edge: "#ffe9a8", accent: "#7a0610", font: "ming", front: "shutter" },
  { name: "奈何橋駕訓班", sub: "免學禮讓", v: "駕訓班", bg: "#0f2f4f", fg: "#ffffff", edge: "#04111f", accent: "#ff3b30", font: "black", front: "office" },
  { name: "十八層補習班", sub: "再下一層", v: "補習班", bg: "#111018", fg: "#ff4438", edge: "#350806", accent: "#ffd45e", font: "black", front: "office" },
  { name: "油鍋鹹酥雞", sub: "現炸現報", v: "鹹酥雞", bg: "#d3161c", fg: "#fff24a", edge: "#3d0407", accent: "#ff9a1f", font: "title", front: "eatery" },
  { name: "往生超商", sub: "永遠24H", v: "往生超商", bg: "#e8e4f2", fg: "#4b1f7a", edge: "#ffffff", accent: "#1fae8a", font: "title", front: "cvs" },
  { name: "判官代書", sub: "生死簿過戶", v: "生死代書", bg: "#ffffff", fg: "#111111", edge: "#ffffff", accent: "#c9151b", font: "brush", front: "office" },
  { name: "投胎仲介", sub: "搖號中", v: "投胎仲介", bg: "#0c5a45", fg: "#ffe14d", edge: "#03251c", accent: "#ff7a59", font: "retro", front: "clinic" },
  { name: "閻羅殿", sub: "隨到隨審", v: "閻羅殿", bg: "#5a0409", fg: "#ffcf3f", edge: "#1d0002", accent: "#ffcf3f", font: "brush", front: "temple" },
  { name: "刀山五金行", sub: "磨刀", v: "刀山五金", bg: "#40464f", fg: "#ff5a36", edge: "#0e1013", accent: "#ffffff", font: "retro", front: "hardware" },
  { name: "夾你魂娃娃機", sub: "保證夾到", v: "夾魂", bg: "#0a0a12", fg: "#ff4fa0", edge: "#3b0a2b", accent: "#53f0ff", font: "title", front: "claw" },
];

export interface Court { no: string; name: string; line: string; tip?: string; touch?: string }
// 十殿：name 是地獄名，line 是牌樓下的一句話
export const COURTS: Court[] = [
  { no: "第一殿", name: "騎樓地獄", line: "人行道？那是停車場。", tip: "← → 換道　↑ 跳過矮的　↓ 滑過高的", touch: "左右滑＝換道　往上滑＝跳　往下滑＝滑過去" },
  { no: "第二殿", name: "違停地獄", line: "停一下而已。停了三年。", tip: "看到「違」字：按空白鍵檢舉拖走！", touch: "看到「違」字：點一下螢幕檢舉拖走！" },
  { no: "第三殿", name: "右轉地獄", line: "綠燈是給你的，路是給他的。", tip: "路口有車會切進斑馬線，看地上紅線" },
  { no: "第四殿", name: "外送地獄", line: "您的餐點正在撞向您。", tip: "貼著車閃過有加分！" },
  { no: "第五殿", name: "門殺地獄", line: "開門前看一下，是傳說中的技能。", tip: "停著的車閃黃燈＝要開門了" },
  { no: "第六殿", name: "夜市地獄", line: "借過，借過，借過，借過。" },
  { no: "第七殿", name: "施工地獄", line: "行人請改道。改到哪？不知道。" },
  { no: "第八殿", name: "逆襲地獄", line: "騎上人行道，是因為趕時間。", tip: "小心後面！有機車騎上人行道" },
  { no: "第九殿", name: "大車地獄", line: "視線死角，是你死的那個角。" },
  { no: "第十殿", name: "閻王路口", line: "倒車請注意。倒車請注意。", tip: "看到「違」字就檢舉，三次吊銷他！" },
];

export interface CharText { name: string; tag: string; desc: string }
export const CHAR_TEXT: Record<string, CharText> = {
  boy: { name: "阿弟仔", tag: "藍白拖・吊嘎", desc: "被叫去買醬油的人。能力普通，運氣也普通。" },
  granny: { name: "買菜阿嬤", tag: "茄芷袋・火氣大", desc: "檢舉罰鍰多三成。講道理沒用，她講氣勢。" },
  kid: { name: "小學生", tag: "黃帽・書包", desc: "個頭小跳得高。老師說過馬路要舉手，沒說舉手沒用。" },
  stroller: { name: "推嬰兒車的人", tag: "不能滑", desc: "嬰兒車推不過去就是推不過去。功德 1.5 倍。" },
  wheelchair: { name: "輪椅族", tag: "不能跳・不能滑", desc: "這不是遊戲難度，是現實。功德 2 倍。" },
};

// 罰單：都是真的罰則名目（金額寫進 tuning）
export const TICKETS = {
  park: ["違規停車", "人行道停車", "併排停車", "占用人行道"],
  scooter: ["機車騎上人行道", "人行道行駛"],
  yield: ["未停讓行人", "轉彎未禮讓", "闖越斑馬線"],
  boss: ["超載", "闖紅燈", "未停讓行人"],
};

export type DeathKind = "car" | "turn" | "scooter" | "rear" | "door" | "bus" | "trip" | "boss";
// 死因欄
export const DEATH_CAUSE: Record<DeathKind, string[]> = {
  car: ["與直行車輛發生「互動」", "行走於車道（因人行道已滿）"],
  turn: ["於斑馬線上行走", "綠燈時過馬路"],
  scooter: ["遭外送餐點以外之物送達", "未替趕時間的機車讓路"],
  rear: ["於人行道上行走，遭機車自後方行駛", "背後未長眼睛"],
  door: ["以身體測試車門強度", "經過一台「停一下而已」的車"],
  bus: ["位於大型車之視線死角", "未向公車揮手致意"],
  trip: ["連續絆倒於人行道障礙物", "人行道上有路"],
  boss: ["未注意「倒車請注意」", "擋到閻王倒車"],
};
export const DRIVER_SAYS = [
  "「我沒看到。」", "「他自己衝出來的。」", "「我只是停一下。」", "「我有打方向燈啊。」", "「陽光太刺眼。」",
  "「我以為他會讓我。」", "「行車紀錄器剛好壞了。」", "「我趕時間。」", "「A 柱擋到。」", "「斑馬線又不是保命符。」",
];
export const BLAME = [
  "行人 30%（穿著深色衣物）", "行人 40%（走太慢）", "行人 40%（走太快）", "行人 20%（未與駕駛眼神接觸）",
  "行人 30%（未舉手）", "行人 50%（不該出門）", "行人 30%（擋到車）", "行人 20%（沒有開車）",
];
export const VERDICTS = [
  "駕駛已道歉，本案結案。", "罰鍰 500 元，可分期。", "請行人加強自我保護觀念。", "已於該路口增設「小心行人」告示牌一面。",
  "本局將持續加強宣導。", "建請行人改搭計程車。", "該路段為易肇事路段，請行人繞道。", "陽壽未盡，發回人間重走。",
];
export const STUMBLE = ["哎喲", "絆到", "卡住", "擦撞", "誰放的"];
export const NEAR = ["閃過！", "差一點！", "好險！", "擦邊！", "命大！"];
export const REPORT_OK = ["檢舉成功", "已受理", "逕行舉發", "拖吊！"];
export const REPORT_PERFECT = "罪證確鑿";
export const REPORT_MISS = ["查無違規", "照片模糊", "不予舉發"];
export const SMASH = ["碰！", "啪！", "飛啊！", "讓開！", "路權！"];

export const MOM_START = ["幫我去巷口買醬油", "五分鐘就回來", "走路小心"];
export const MOM_END = ["怎麼去那麼久", "你買這個是醬油", "我要的是醬油膏", "再去一趟"];
export const LOOP_NAME = (n: number): string => (n <= 0 ? "" : `第 ${n + 1} 趟`);

// 路上的布條、看板、告示
export const BANNERS = ["賀 本里榮獲行人友善社區", "歡迎光臨 請走車道", "人行道施工 請改走馬路", "慶祝 斑馬線重新粉刷"];
export const ELECTION = [
  { name: "王大明", no: "3", line: "行人優先（選後再說）" },
  { name: "林好運", no: "7", line: "懇請賜票 多蓋停車場" },
  { name: "陳添丁", no: "1", line: "騎樓整平 從明年開始" },
];
export const PLATES = ["BOS-5888", "NO-4-讓", "777-GO", "AAA-168", "我-趕-時間", "不-0000"];

// ── 安裝到電腦／手機 ──
export type InstallWay = "ios" | "android" | "mac" | "desktop" | "firefox" | "inapp";
export const INSTALL: { computer: string; phone: string; done: string; how: Record<InstallWay, { title: string; steps: string[] }> } = {
  computer: "安裝到電腦", phone: "安裝到手機", done: "裝好了，沒網路也能被撞",
  how: {
    ios: { title: "裝到主畫面", steps: ["按瀏覽器的「分享」鈕（方框加向上箭頭，有時收在「⋯」裡）", "往下找「加入主畫面」", "按「加入」"] },
    android: { title: "裝到手機", steps: ["打開瀏覽器右上角的選單", "選「安裝應用程式」或「加到主畫面」", "已經裝過的話，桌面上就有"] },
    mac: { title: "裝到 Mac", steps: ["按螢幕最上面選單的「檔案」", "選「加入 Dock」", "按「加入」"] },
    desktop: { title: "裝到電腦", steps: ["看網址列右邊，有螢幕加箭頭的圖示就按它", "沒有的話，打開右上角選單找「安裝」", "已經裝過的話，從桌面或開始選單打開"] },
    firefox: { title: "換個瀏覽器裝", steps: ["用 Chrome 或 Edge 打開這個網址", "再按一次「安裝到電腦」"] },
    inapp: { title: "這裡不能裝", steps: ["按選單，選「用瀏覽器開啟」", "在瀏覽器裡再按一次安裝"] },
  },
};
