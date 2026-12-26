// 招牌產生器：台灣街景的靈魂。每家店一張橫招、一張直招，全部程式排版。
import { Atlas, INK, fitText, inkRect, rr, vertText } from "../gfx/atlas";
import { FONT } from "../gfx/fonts";
import type { Region } from "../gfx/sculpt";
import { BANNERS, COURTS, ELECTION, HELL_SHOPS, PLATES, SHOPS, type Shop } from "../content";

export interface SignSet { shop: Shop; h: Region; v: Region }
export interface SignArt {
  shops: SignSet[]; hell: SignSet[];
  plates: Region[]; banners: Region[]; election: Region[]; courts: Region[];
  misc: Record<MiscKey, Region>;
}
export type MiscKey =
  | "coin" | "violation" | "ticket" | "borrow" | "delivery" | "transformer" | "work" | "detour" | "charm" | "boba" | "incense"
  | "camera" | "grocery" | "groceryV" | "busface" | "truckBoard" | "noPark" | "greenman" | "redman" | "kaso" | "school" | "gate" | "bossFace" | "bossTail" | "taxi" | "private" | "cloth" | "gravel" | "recycle"
  | "kinder" | "slow" | "guard" | "cheap" | "fresh" | "clothes" | "fairBanner" | "ling" | "deity" | "stopLook" | "trainFace" | "trainSide" | "outage" | "help" | "pump" | "tape" | "trashSide" | "elise" | "dump" | "noTrash" | "swirl" | "festoon";

let seed = 7;
const rnd = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const tel = (): string => `2${Math.floor(rnd() * 900 + 100)}-${Math.floor(rnd() * 9000 + 1000)}`;

function horizontal(c: CanvasRenderingContext2D, w: number, h: number, s: Shop, i: number): void {
  const f = FONT[s.font], style = i % 4;
  inkRect(c, 0, 0, w, h, s.bg, 0);
  const textO = { stroke: s.edge, sw: 12, squeeze: true };
  if (style === 0) { // 左圓標＋店名＋右電話
    c.fillStyle = s.accent; c.fillRect(0, h - 14, w, 14);
    c.beginPath(); c.arc(h * 0.52, h * 0.46, h * 0.36, 0, 7); c.fillStyle = s.accent; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
    fitText(c, [...s.name][0], h * 0.22, h * 0.14, h * 0.6, h * 0.62, f, s.bg);
    fitText(c, s.name, h * 1.02, 6, w - h * 2.1, h - 26, f, s.fg, textO);
    fitText(c, s.sub, w - h * 1.0, 10, h * 0.92, h * 0.34, FONT.black, s.fg);
    fitText(c, tel(), w - h * 1.0, h * 0.46, h * 0.92, h * 0.3, FONT.black, s.fg);
  } else if (style === 1) { // 左邊色塊直排小字
    c.fillStyle = s.accent; c.fillRect(0, 0, h * 0.72, h);
    const sub = [...s.sub].slice(0, 4).join("");
    fitText(c, sub.slice(0, 2), 6, 6, h * 0.6, h * 0.42, FONT.black, s.bg);
    fitText(c, sub.slice(2), 6, h * 0.5, h * 0.6, h * 0.42, FONT.black, s.bg);
    fitText(c, s.name, h * 0.82, 6, w - h * 0.95, h - 12, f, s.fg, textO);
  } else if (style === 2) { // 上下滾邊
    c.fillStyle = s.fg; c.fillRect(0, 0, w, 9); c.fillRect(0, h - 9, w, 9);
    c.fillStyle = s.accent; c.fillRect(0, 9, w, 5); c.fillRect(0, h - 14, w, 5);
    fitText(c, s.name, 16, 14, w * 0.74, h - 28, f, s.fg, textO);
    rr(c, w * 0.79, h * 0.22, w * 0.18, h * 0.56, 12); c.fillStyle = s.accent; c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
    fitText(c, s.sub, w * 0.8, h * 0.26, w * 0.16, h * 0.5, FONT.black, s.bg);
  } else { // 一字一燈箱
    const chars = [...s.name], n = chars.length, cw = (w - 16) / n;
    chars.forEach((ch, k) => {
      inkRect(c, 8 + k * cw + 4, 8, cw - 8, h - 16, k % 2 ? s.accent : s.bg, 5);
      fitText(c, ch, 8 + k * cw + 10, 12, cw - 20, h - 24, f, k % 2 ? s.bg : s.fg, { squeeze: true, stroke: k % 2 ? undefined : s.edge, sw: 8 });
    });
  }
  c.strokeStyle = INK; c.lineWidth = 7; c.strokeRect(0, 0, w, h);
}

function vertical(c: CanvasRenderingContext2D, w: number, h: number, s: Shop, i: number): void {
  const f = FONT[s.font], style = i % 3, o = { stroke: s.edge, sw: 9 };
  inkRect(c, 0, 0, w, h, s.bg, 0);
  if (style === 0) {
    c.beginPath(); c.arc(w / 2, w * 0.46, w * 0.34, 0, 7); c.fillStyle = s.accent; c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
    fitText(c, [...s.v][0], w * 0.24, w * 0.2, w * 0.52, w * 0.52, f, s.bg);
    vertText(c, s.v, w * 0.1, w * 0.92, w * 0.8, h - w * 1.34, f, s.fg, o);
    c.fillStyle = s.accent; c.fillRect(0, h - w * 0.36, w, w * 0.36);
    fitText(c, tel(), 6, h - w * 0.34, w - 12, w * 0.3, FONT.black, s.bg);
  } else if (style === 1) {
    c.fillStyle = s.accent; c.fillRect(0, 0, 9, h); c.fillRect(w - 9, 0, 9, h);
    vertText(c, s.v, w * 0.12, 10, w * 0.76, h - w * 0.62, f, s.fg, o);
    rr(c, 14, h - w * 0.54, w - 28, w * 0.44, 8); c.fillStyle = s.fg; c.fill();
    fitText(c, rnd() > 0.5 ? "2F ↑" : "← 10m", 18, h - w * 0.52, w - 36, w * 0.4, FONT.black, s.bg);
  } else {
    c.fillStyle = s.fg; c.fillRect(0, 0, w, w * 0.34); c.fillRect(0, h - w * 0.2, w, w * 0.2);
    fitText(c, s.sub.slice(0, 4), 8, 4, w - 16, w * 0.28, FONT.black, s.bg);
    vertText(c, s.v, w * 0.08, w * 0.42, w * 0.84, h - w * 0.68, f, s.fg, o);
  }
  c.strokeStyle = INK; c.lineWidth = 7; c.strokeRect(0, 0, w, h);
}

// 小綠人（側面行走剪影），標題、代幣、號誌都用同一個造型
export function walkman(c: CanvasRenderingContext2D, x: number, y: number, s: number, color: string, phase = 0.9): void {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.strokeStyle = c.fillStyle = color; c.lineCap = "round"; c.lineJoin = "round";
  c.beginPath(); c.arc(0.06, -0.8, 0.15, 0, 7); c.fill();
  c.fillRect(-0.12, -0.99, 0.36, 0.07); c.fillRect(-0.05, -1.06, 0.22, 0.1); // 帽子
  const a = Math.sin(phase) * 0.62;
  c.lineWidth = 0.24; c.beginPath(); c.moveTo(0.02, -0.52); c.lineTo(-0.03, -0.14); c.stroke();
  c.lineWidth = 0.15;
  const limb = (x0: number, y0: number, a1: number, l1: number, a2: number, l2: number): void => {
    const x1 = x0 + Math.sin(a1) * l1, y1 = y0 + Math.cos(a1) * l1;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x1 + Math.sin(a2) * l2, y1 + Math.cos(a2) * l2); c.stroke();
  };
  limb(-0.02, -0.12, a, 0.36, a - 0.25, 0.36); limb(-0.02, -0.12, -a, 0.36, -a - 0.6, 0.34);
  c.lineWidth = 0.12;
  limb(0.02, -0.54, -a * 1.1, 0.24, -a * 1.1 + 0.9, 0.24); limb(0.02, -0.54, a * 1.1, 0.24, a * 1.1 + 0.9, 0.24);
  c.restore();
}

const hazard = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, a = "#ffd21f", b = INK, step = 30): void => {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = a; c.fillRect(x, y, w, h); c.fillStyle = b;
  for (let i = -h; i < w + h; i += step * 2) { c.beginPath(); c.moveTo(x + i, y + h); c.lineTo(x + i + step, y + h); c.lineTo(x + i + step + h, y); c.lineTo(x + i + h, y); c.fill(); }
  c.restore();
};

export function buildSigns(a: Atlas): SignArt {
  const set = (list: Shop[]): SignSet[] => {
    const hs = list.map((s, i) => a.add(496, 104, (c, w, h) => horizontal(c, w, h, s, i)));
    return list.map((shop, i) => ({ shop, h: hs[i], v: null as unknown as Region }));
  };
  const shops = set(SHOPS), hell = set(HELL_SHOPS);
  for (const [i, s] of [...shops, ...hell].entries()) s.v = a.add(92, 330, (c, w, h) => vertical(c, w, h, s.shop, i));

  const courts = COURTS.map((ct) => a.add(500, 92, (c, w, h) => {
    inkRect(c, 0, 0, w, h, "#8f1016", 0);
    c.strokeStyle = "#ffcf3f"; c.lineWidth = 5; c.strokeRect(8, 8, w - 16, h - 16);
    fitText(c, ct.name, 24, 12, w - 48, h - 24, FONT.title, "#ffdf6b", { stroke: "#2a0204", sw: 9, squeeze: true });
  }));
  const banners = BANNERS.map((t, i) => a.add(420, 96, (c, w, h) => {
    inkRect(c, 0, 0, w, h, ["#d3161c", "#ffe14d", "#ff7a1a", "#17479e"][i % 4], 5);
    fitText(c, t, 14, 12, w - 28, h - 24, FONT.black, i % 4 === 1 ? "#d3161c" : "#fff", { squeeze: true });
  }));
  const election = ELECTION.map((e, i) => a.add(200, 260, (c, w, h) => {
    const bg = ["#ffd23f", "#8fd9ff", "#ff9fc4"][i];
    inkRect(c, 0, 0, w, h, bg, 0);
    c.fillStyle = "rgba(255,255,255,.55)"; for (let k = 0; k < 12; k++) { c.beginPath(); c.moveTo(w / 2, h * 0.42); c.arc(w / 2, h * 0.42, 300, k * 0.5236, k * 0.5236 + 0.24); c.fill(); }
    // 候選人：招牌微笑＋握拳
    c.lineWidth = 5; c.strokeStyle = INK;
    c.fillStyle = "#26324d"; c.beginPath(); c.moveTo(24, h * 0.72); c.quadraticCurveTo(w / 2, h * 0.38, w - 24, h * 0.72); c.fill(); c.stroke();
    c.fillStyle = "#ffd9b8"; c.beginPath(); c.ellipse(w / 2, h * 0.34, 40, 48, 0, 0, 7); c.fill(); c.stroke();
    c.fillStyle = INK; c.beginPath(); c.ellipse(w / 2, h * 0.2, 42, 22, 0, Math.PI, 0); c.fill();
    c.beginPath(); c.arc(w / 2 - 15, h * 0.33, 4, 0, 7); c.arc(w / 2 + 15, h * 0.33, 4, 0, 7); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(w / 2, h * 0.39, 17, 0, Math.PI); c.fill(); c.stroke();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(34, 36, 26, 0, 7); c.fill(); c.stroke();
    fitText(c, e.no, 14, 16, 40, 40, FONT.title, "#d3161c");
    c.fillStyle = "#d3161c"; c.fillRect(0, h * 0.68, w, h * 0.32);
    fitText(c, e.name, 10, h * 0.69, w - 20, h * 0.19, FONT.black, "#fff", { squeeze: true });
    fitText(c, e.line, 8, h * 0.88, w - 16, h * 0.1, FONT.black, "#ffe14d");
    c.lineWidth = 7; c.strokeRect(0, 0, w, h);
  }));
  const plates = PLATES.map((t) => a.add(120, 44, (c, w, h) => { inkRect(c, 0, 0, w, h, "#fff", 5); fitText(c, t, 8, 5, w - 16, h - 10, FONT.black, INK, { squeeze: true }); }));

  const M: Record<MiscKey, [number, number, (c: CanvasRenderingContext2D, w: number, h: number) => void]> = {
    coin: [128, 128, (c, w, h) => { c.fillStyle = "#0b3d2a"; c.fillRect(0, 0, w, h); c.beginPath(); c.arc(64, 64, 58, 0, 7); c.fillStyle = "#13c47a"; c.fill(); c.lineWidth = 8; c.strokeStyle = "#d9ffe9"; c.stroke(); walkman(c, 62, 86, 56, "#fff"); }],
    violation: [128, 128, (c, w, h) => { c.fillStyle = "#e01b22"; c.fillRect(0, 0, w, h); c.strokeStyle = "#fff"; c.lineWidth = 8; c.strokeRect(9, 9, w - 18, h - 18); fitText(c, "違", 14, 14, 100, 100, FONT.black, "#fff"); }],
    ticket: [120, 180, (c, w, h) => { inkRect(c, 0, 0, w, h, "#ffb3c4", 7); fitText(c, "罰單", 10, 12, 100, 46, FONT.black, INK); c.fillStyle = INK; for (let i = 0; i < 4; i++) c.fillRect(16, 70 + i * 18, 88 - (i % 2) * 26, 6); c.save(); c.translate(76, 142); c.rotate(-0.25); c.strokeStyle = "#d3161c"; c.lineWidth = 6; c.strokeRect(-34, -17, 68, 34); fitText(c, "舉發", -30, -14, 60, 28, FONT.black, "#d3161c"); c.restore(); }],
    borrow: [150, 110, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); fitText(c, "借過", 6, 4, w - 12, h - 8, FONT.title, "#d3161c", { squeeze: true }); }],
    delivery: [140, 140, (c, w, h) => { c.fillStyle = "#ff4f8b"; c.fillRect(0, 0, w, h); fitText(c, "外送", 8, 24, w - 16, 66, FONT.title, "#fff", { stroke: "#7a0f38", sw: 9, squeeze: true }); fitText(c, "趕時間", 12, 96, w - 24, 30, FONT.black, "#ffe14d"); }],
    transformer: [220, 220, (c, w, h) => { // 變電箱彩繪：山、太陽、鷺鷥
      c.fillStyle = "#bfe6d8"; c.fillRect(0, 0, w, h); c.fillStyle = "#ff9a5c"; c.beginPath(); c.arc(160, 56, 26, 0, 7); c.fill();
      c.fillStyle = "#5fae7b"; c.beginPath(); c.moveTo(0, 130); c.lineTo(64, 60); c.lineTo(110, 112); c.lineTo(156, 76); c.lineTo(w, 134); c.lineTo(w, h); c.lineTo(0, h); c.fill();
      c.fillStyle = "#e9d26b"; c.fillRect(0, 158, w, h); c.strokeStyle = "#8a7a2c"; c.lineWidth = 3; for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(i * 17, 158); c.lineTo(i * 17 + 5, h); c.stroke(); }
      c.fillStyle = "#fff"; c.beginPath(); c.ellipse(70, 146, 20, 11, -0.3, 0, 7); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 6; c.beginPath(); c.moveTo(84, 140); c.quadraticCurveTo(100, 126, 90, 112); c.stroke();
      inkRect(c, 124, 166, 84, 44, "#ffe100", 4); fitText(c, "高壓危險", 128, 172, 76, 32, FONT.black, "#d3161c", { squeeze: true }); c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(w / 2 - 1, 0, 2, h);
    }],
    work: [300, 90, (c, w, h) => { hazard(c, 0, 0, w, h, "#ff7a1a", "#fff", 34); inkRect(c, 74, 14, 152, 62, "#fff", 5); fitText(c, "施工中", 82, 20, 136, 50, FONT.title, "#d3161c", { squeeze: true }); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(0, 0, w, h); }],
    detour: [180, 180, (c, w, h) => { inkRect(c, 0, 0, w, h, "#ff8a1f", 8); fitText(c, "行人", 14, 16, w - 28, 62, FONT.black, INK, { squeeze: true }); fitText(c, "改道 →", 14, 88, w - 28, 62, FONT.black, INK, { squeeze: true }); }],
    charm: [120, 160, (c, w, h) => { inkRect(c, 0, 0, w, h, "#d3161c", 6); c.strokeStyle = "#ffcf3f"; c.lineWidth = 5; c.strokeRect(12, 12, w - 24, h - 24); vertText(c, "平安", 26, 18, 68, 124, FONT.brush, "#ffdf6b"); }],
    boba: [120, 160, (c, w, h) => { c.fillStyle = "#e7b98a"; c.fillRect(0, 0, w, h); c.fillStyle = "#3b1d12"; for (let i = 0; i < 16; i++) { c.beginPath(); c.arc(14 + (i % 5) * 23 + (i % 2) * 6, 118 + Math.floor(i / 5) * 15, 9, 0, 7); c.fill(); } inkRect(c, 18, 26, 84, 66, "#fff", 4); fitText(c, "珍奶", 22, 32, 76, 54, FONT.round, "#c9551b", { squeeze: true }); }],
    incense: [100, 100, (c, w, h) => { c.fillStyle = "#ffcf3f"; c.fillRect(0, 0, w, h); fitText(c, "香", 10, 10, 80, 80, FONT.brush, "#8f1016"); }],
    camera: [110, 110, (c, w, h) => { c.fillStyle = "#22232d"; c.fillRect(0, 0, w, h); c.beginPath(); c.arc(55, 55, 38, 0, 7); c.fillStyle = "#53b7ff"; c.fill(); c.lineWidth = 8; c.strokeStyle = "#fff"; c.stroke(); }],
    grocery: [620, 130, (c, w, h) => { inkRect(c, 0, 0, w, h, "#ffe9b0", 0); c.fillStyle = "#d3161c"; c.fillRect(0, 0, w, 14); c.fillRect(0, h - 14, w, 14); fitText(c, "巷口柑仔店", 20, 16, 430, h - 32, FONT.retro, "#d3161c", { squeeze: true }); inkRect(c, 470, 26, 130, 78, "#1c8a3a", 5); fitText(c, "有賣醬油", 478, 34, 114, 62, FONT.black, "#fff", { squeeze: true }); c.strokeStyle = INK; c.lineWidth = 7; c.strokeRect(0, 0, w, h); }],
    groceryV: [100, 300, (c, w, h) => { inkRect(c, 0, 0, w, h, "#d3161c", 8); vertText(c, "柑仔店", 12, 12, w - 24, h - 24, FONT.retro, "#ffe14d"); }],
    busface: [240, 60, (c, w, h) => { c.fillStyle = "#120f1a"; c.fillRect(0, 0, w, h); fitText(c, "307 往 天堂", 8, 6, w - 16, h - 12, FONT.black, "#ffb000", { squeeze: true }); }],
    truckBoard: [260, 90, (c, w, h) => { inkRect(c, 0, 0, w, h, "#fff", 5); fitText(c, "修理紗窗 紗門", 10, 6, w - 20, 44, FONT.black, "#17479e", { squeeze: true }); fitText(c, "換玻璃", 10, 50, w - 20, 34, FONT.black, "#d3161c"); }],
    noPark: [140, 170, (c, w, h) => { inkRect(c, 0, 0, w, h, "#fff", 6); c.beginPath(); c.arc(70, 62, 44, 0, 7); c.lineWidth = 13; c.strokeStyle = "#d3161c"; c.stroke(); c.beginPath(); c.moveTo(40, 32); c.lineTo(100, 92); c.stroke(); fitText(c, "請勿停車", 8, 116, 124, 40, FONT.black, "#d3161c", { squeeze: true }); }],
    greenman: [120, 120, (c, w, h) => { c.fillStyle = "#07130e"; c.fillRect(0, 0, w, h); walkman(c, 58, 84, 62, "#2dff9b"); }],
    redman: [120, 120, (c, w, h) => { c.fillStyle = "#1a0709"; c.fillRect(0, 0, w, h); fitText(c, "88", 8, 14, w - 16, h - 28, FONT.title, "#ff5a3c", { squeeze: true }); }],
    kaso: [120, 120, (c, w, h) => { // 茄芷袋：紅藍綠直條
      const cols = ["#d8262c", "#fff", "#1f57b5", "#fff", "#17904d", "#fff", "#d8262c", "#fff", "#1f57b5", "#fff", "#17904d", "#fff"];
      cols.forEach((k, i) => { c.fillStyle = k; c.fillRect(i * 10, 0, 10, h); });
      c.fillStyle = "rgba(28,20,32,.16)"; for (let y = 0; y < h; y += 8) c.fillRect(0, y, w, 3);
    }],
    school: [120, 120, (c, w, h) => { c.fillStyle = "#e4322b"; c.fillRect(0, 0, w, h); inkRect(c, 14, 52, 92, 54, "#ff6a5c", 5); fitText(c, "上學", 16, 6, 88, 42, FONT.round, "#fff"); c.fillStyle = "#ffe14d"; c.fillRect(50, 46, 20, 16); }],
    gate: [700, 150, (c, w, h) => { inkRect(c, 0, 0, w, h, "#8f1016", 0); c.strokeStyle = "#ffcf3f"; c.lineWidth = 8; c.strokeRect(12, 12, w - 24, h - 24); fitText(c, "行人地獄", 40, 18, w - 80, h - 36, FONT.title, "#ffdf6b", { stroke: "#2a0204", sw: 14, squeeze: true }); }],
    bossFace: [420, 120, (c, w, h) => { inkRect(c, 0, 0, w, h, "#5a0409", 8); fitText(c, "閻王砂石", 16, 10, w - 32, h - 20, FONT.title, "#ffcf3f", { stroke: "#1d0002", sw: 12, squeeze: true }); }],
    bossTail: [420, 90, (c, w, h) => { hazard(c, 0, 0, w, h, "#ffd21f", "#d3161c", 26); inkRect(c, 50, 12, w - 100, h - 24, "#fff", 5); fitText(c, "倒車請注意", 60, 16, w - 120, h - 32, FONT.black, "#d3161c", { squeeze: true }); }],
    taxi: [130, 50, (c, w, h) => { inkRect(c, 0, 0, w, h, "#fff6c9", 5); fitText(c, "TAXI", 10, 6, w - 20, h - 12, FONT.black, "#c9151b", { squeeze: true }); }],
    private: [200, 80, (c, w, h) => { inkRect(c, 0, 0, w, h, "#f3ead2", 5); fitText(c, "私人車位", 8, 6, w - 16, 42, FONT.brush, "#c9151b", { squeeze: true }); fitText(c, "後果自負", 24, 48, w - 48, 26, FONT.brush, INK); }],
    cloth: [240, 170, (c, w, h) => { // 阿嬤的紅花布
      c.fillStyle = "#d8262c"; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) { const x = 30 + (i % 3) * 88 + (Math.floor(i / 3) % 2) * 34, y = 28 + Math.floor(i / 3) * 58; c.fillStyle = "#1c8a4a"; c.beginPath(); c.ellipse(x + 24, y + 12, 18, 8, 0.6, 0, 7); c.ellipse(x - 24, y - 8, 18, 8, 0.6, 0, 7); c.fill(); for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? "#ffb7cf" : "#fff"; c.beginPath(); c.arc(x + Math.cos(k * 1.047) * 13, y + Math.sin(k * 1.047) * 13, 11, 0, 7); c.fill(); } c.fillStyle = "#ffd23f"; c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); }
    }],
    gravel: [100, 100, (c, w, h) => { c.fillStyle = "#8d8577"; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.fillStyle = ["#6f675b", "#b0a797", "#4d463e"][i % 3]; c.beginPath(); c.arc(rnd() * w, rnd() * h, 4 + rnd() * 5, 0, 7); c.fill(); } }],
    // ── 第二趟 ──
    kinder: [300, 70, (c, w, h) => { inkRect(c, 0, 0, w, h, "#fff", 5); fitText(c, "小天使幼兒園", 10, 8, w - 20, h - 16, FONT.round, "#e4322b", { squeeze: true }); }],
    slow: [130, 150, (c, w, h) => { inkRect(c, 0, 0, w, h, "#ffd21f", 7); fitText(c, "慢", 14, 6, w - 28, 92, FONT.black, INK); fitText(c, "學童", 16, 98, w - 32, 42, FONT.black, "#d3161c", { squeeze: true }); }],
    guard: [260, 90, (c, w, h) => { inkRect(c, 0, 0, w, h, "#ffd21f", 6); c.fillStyle = "#d3161c"; c.fillRect(0, h * 0.72, w, h * 0.16); fitText(c, "導護　停", 12, 6, w - 24, 56, FONT.black, "#17479e", { squeeze: true }); }],
    cheap: [170, 90, (c, w, h) => { inkRect(c, 0, 0, w, h, "#e9c98a", 5); fitText(c, "全部10元", 8, 10, w - 16, h - 20, FONT.brush, "#d3161c", { squeeze: true }); }],
    fresh: [170, 90, (c, w, h) => { inkRect(c, 0, 0, w, h, "#0d6fb8", 5); fitText(c, "現撈仔", 8, 8, w - 16, h - 16, FONT.title, "#fff24a", { squeeze: true }); }],
    clothes: [260, 150, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); ["#ff5a4d", "#2fb8a0", "#ffd23f", "#8a5ad0", "#ff8fb8"].forEach((k, i) => { const x = i * 52; c.fillStyle = k; c.beginPath(); c.moveTo(x + 4, 12); c.lineTo(x + 48, 12); c.lineTo(x + 52, 54); c.lineTo(x + 42, 56); c.lineTo(x + 42, h); c.lineTo(x + 10, h); c.lineTo(x + 10, 56); c.lineTo(x, 54); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); }); inkRect(c, 70, 62, 120, 52, "#fff24a", 5); fitText(c, "一件100", 76, 68, 108, 40, FONT.black, "#d3161c", { squeeze: true }); }],
    fairBanner: [420, 96, (c, w, h) => { inkRect(c, 0, 0, w, h, "#d3161c", 6); c.strokeStyle = "#ffcf3f"; c.lineWidth = 5; c.strokeRect(12, 12, w - 24, h - 24); fitText(c, "閤境平安", 30, 14, w - 60, h - 28, FONT.brush, "#ffdf6b", { squeeze: true }); }],
    ling: [100, 120, (c, w, h) => { inkRect(c, 0, 0, w, h, "#ffcf3f", 6); fitText(c, "令", 12, 16, w - 24, h - 32, FONT.brush, "#8f1016"); }],
    deity: [220, 100, (c, w, h) => { inkRect(c, 0, 0, w, h, "#8f1016", 6); c.strokeStyle = "#ffcf3f"; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20); fitText(c, "南天宮", 20, 16, w - 40, h - 32, FONT.brush, "#ffdf6b", { squeeze: true }); }],
    stopLook: [240, 90, (c, w, h) => { hazard(c, 0, 0, w, h, "#ffd21f", INK, 20); inkRect(c, 20, 12, w - 40, h - 24, "#fff", 5); fitText(c, "停看聽", 28, 16, w - 56, h - 32, FONT.black, "#d3161c", { squeeze: true }); }],
    trainFace: [260, 70, (c, w, h) => { c.fillStyle = "#120f1a"; c.fillRect(0, 0, w, h); fitText(c, "區間　往投胎", 10, 8, w - 20, h - 16, FONT.black, "#ffb000", { squeeze: true }); }],
    trainSide: [520, 150, (c, w, h) => { // 車窗：一排被擠扁的通勤臉
      c.fillStyle = "#e9edf0"; c.fillRect(0, 0, w, h); c.fillStyle = "#1f57b5"; c.fillRect(0, 112, w, 38); c.fillStyle = "#ffcf3f"; c.fillRect(0, 104, w, 8);
      for (let i = 0; i < 4; i++) { const x = 14 + i * 128; inkRect(c, x, 14, 104, 74, "#ffe9b0", 6); for (let k = 0; k < 4; k++) { const px = x + 16 + k * 24, py = 54 + (k % 2) * 10; c.fillStyle = ["#3b3f55", "#e4322b", "#2fa38f", "#8a5ad0"][(i + k) % 4]; c.fillRect(px - 11, py + 14, 22, 30); c.fillStyle = "#ffd3ac"; c.beginPath(); c.arc(px, py, 14, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.fillStyle = INK; c.fillRect(px - 8, py - 3, 5, 3); c.fillRect(px + 3, py - 3, 5, 3); } c.lineWidth = 6; c.strokeStyle = INK; c.strokeRect(x, 14, 104, 74); }
    }],
    outage: [200, 150, (c, w, h) => { inkRect(c, 0, 0, w, h, "#fff", 6); c.fillStyle = "#17479e"; c.fillRect(0, 0, w, 44); fitText(c, "停電公告", 10, 4, w - 20, 38, FONT.black, "#fff", { squeeze: true }); fitText(c, "何時復電", 14, 54, w - 28, 38, FONT.black, INK, { squeeze: true }); fitText(c, "看緣分", 14, 98, w - 28, 42, FONT.brush, "#d3161c", { squeeze: true }); }],
    help: [240, 120, (c, w, h) => { inkRect(c, 0, 0, w, h, "#fffdf2", 5); fitText(c, "救命", 16, 6, w - 32, 78, FONT.brush, "#d3161c", { squeeze: true }); fitText(c, "還要上班", 40, 84, w - 80, 30, FONT.brush, INK, { squeeze: true }); }],
    pump: [320, 90, (c, w, h) => { inkRect(c, 0, 0, w, h, "#ffe14d", 6); fitText(c, "抽水中 勿催", 14, 12, w - 28, h - 24, FONT.black, "#17479e", { squeeze: true }); }],
    tape: [420, 60, (c, w, h) => { hazard(c, 0, 0, w, h, "#ffd21f", INK, 24); inkRect(c, 90, 6, 240, h - 12, "#ffd21f", 4); fitText(c, "禁止通行", 100, 8, 220, h - 16, FONT.black, "#d3161c", { squeeze: true }); }],
    trashSide: [500, 120, (c, w, h) => { inkRect(c, 0, 0, w, h, "#ffe14d", 0); c.fillStyle = "#17904d"; c.fillRect(0, h - 18, w, 18); fitText(c, "垃圾不落地", 18, 8, w - 36, h - 34, FONT.title, "#d3161c", { stroke: "#fff", sw: 10, squeeze: true }); }],
    elise: [300, 80, (c, w, h) => { c.fillStyle = "#120f1a"; c.fillRect(0, 0, w, h); fitText(c, "給愛麗絲", 12, 8, w - 24, h - 16, FONT.black, "#8dff3a", { squeeze: true }); }],
    dump: [128, 128, (c, w, h) => { c.fillStyle = "#17904d"; c.fillRect(0, 0, w, h); c.strokeStyle = "#fff"; c.lineWidth = 8; c.strokeRect(9, 9, w - 18, h - 18); fitText(c, "丟", 14, 14, 100, 100, FONT.black, "#fff"); }],
    noTrash: [420, 96, (c, w, h) => { inkRect(c, 0, 0, w, h, "#17904d", 6); fitText(c, "今日不收 明日請早", 14, 14, w - 28, h - 28, FONT.black, "#fff24a", { squeeze: true }); }],
    swirl: [160, 160, (c, w, h) => { c.fillStyle = "#3a3222"; c.fillRect(0, 0, w, h); c.lineCap = "round"; for (const [r0, col, lw] of [[0, "#8f8460", 15], [2.1, "#fffdf0", 8], [4.2, "#8f8460", 11]] as const) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let i = 0; i <= 60; i++) { const a = r0 + i * 0.16, r = 6 + i * 1.15; const x = 80 + Math.cos(a) * r, y = 80 + Math.sin(a) * r; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); } }],
    festoon: [420, 70, (c, w, h) => { c.fillStyle = "#d3161c"; c.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? "#ffcf3f" : "#ff8a1f"; c.beginPath(); c.moveTo(i * 60, h); c.lineTo(i * 60 + 30, 22); c.lineTo(i * 60 + 60, h); c.fill(); } c.fillStyle = "#ffdf6b"; c.fillRect(0, 0, w, 10); }],
    recycle: [160, 120, (c, w, h) => { inkRect(c, 0, 0, w, h, "#17904d", 5); fitText(c, "資源回收", 10, 12, w - 20, 52, FONT.black, "#fff", { squeeze: true }); fitText(c, "舊衣 紙類", 14, 70, w - 28, 34, FONT.black, "#ffe14d"); }],
  };
  const misc = {} as Record<MiscKey, Region>;
  const keys = (Object.keys(M) as MiscKey[]).sort((p, q) => M[q][1] - M[p][1]);
  for (const k of keys) misc[k] = a.add(M[k][0], M[k][1], M[k][2]);
  return { shops, hell, plates, banners, election, courts, misc };
}
