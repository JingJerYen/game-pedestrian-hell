// 標題字：「行人」是斑馬線，「地獄」長角冒火。全部向量畫，不用圖檔。
import { FONT } from "../gfx/fonts";
import { INK } from "../gfx/atlas";
import { walkman } from "../art/signs";

export function drawLogo(cv: HTMLCanvasElement): void {
  const c = cv.getContext("2d")!, W = cv.width, H = cv.height; c.clearRect(0, 0, W, H);
  c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
  const glyph = (ch: string, x: number, y: number, size: number, sx: number, sy: number, rot: number, fill: (c: CanvasRenderingContext2D) => void): void => {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx, sy); c.font = `${size}px ${FONT.title}`;
    c.translate(22, 26); c.strokeStyle = c.fillStyle = INK; c.lineWidth = 64; c.strokeText(ch, 0, 0); c.translate(-22, -26); // 硬邊影
    c.lineWidth = 64; c.strokeText(ch, 0, 0); c.strokeStyle = "#fff"; c.lineWidth = 34; c.strokeText(ch, 0, 0); c.strokeStyle = INK; c.lineWidth = 16; c.strokeText(ch, 0, 0);
    // 字裡面的圖案：畫在暫存 canvas 再用字形裁
    const t = document.createElement("canvas"); t.width = t.height = Math.ceil(size * 1.4); const q = t.getContext("2d")!; q.font = c.font; q.textAlign = "center"; q.textBaseline = "alphabetic"; q.translate(size * 0.7, size * 1.1); q.fillText(ch, 0, 0); q.globalCompositeOperation = "source-atop"; fill(q);
    c.drawImage(t, -size * 0.7, -size * 1.1); c.restore();
  };
  const zebra = (q: CanvasRenderingContext2D): void => { q.fillStyle = "#fff"; q.fillRect(-900, -900, 1800, 1800); q.fillStyle = "#6a6975"; for (let i = -12; i < 12; i++) { q.beginPath(); q.moveTo(i * 58, 200); q.lineTo(i * 58 + 25, 200); q.lineTo(i * 58 + 105, -500); q.lineTo(i * 58 + 80, -500); q.fill(); } };
  const hell = (q: CanvasRenderingContext2D): void => { q.fillStyle = "#e0222a"; q.fillRect(-900, -900, 1800, 1800); q.fillStyle = "#ff8a1f"; q.beginPath(); q.moveTo(-400, 300); for (let x = -400; x <= 400; x += 50) { q.lineTo(x, -110 - ((x / 50) & 1 ? 95 : 0)); } q.lineTo(400, 300); q.fill(); q.fillStyle = "#ffe14d"; q.beginPath(); q.moveTo(-400, 300); for (let x = -400; x <= 400; x += 40) q.lineTo(x, -20 - ((x / 40) & 1 ? 62 : 0)); q.lineTo(400, 300); q.fill(); };
  // 小綠人號誌牌
  c.save(); c.translate(1180, 262); c.rotate(0.07); c.fillStyle = INK; c.beginPath(); c.roundRect(-128, -170, 300, 350, 30); c.fill(); c.fillStyle = "#24212b"; c.strokeStyle = "#fff"; c.lineWidth = 12; c.beginPath(); c.roundRect(-150, -192, 300, 350, 30); c.fill(); c.stroke(); walkman(c, -8, 40, 148, "#2dff9b"); c.restore();
  glyph("行", 270, 400, 400, 1, 0.98, -0.05, zebra); glyph("人", 700, 390, 400, 1, 0.98, 0.04, zebra);
  // 角
  for (const [x, m] of [[930, -1], [1350, 1]] as const) { c.save(); c.translate(x, 500); c.scale(m, 1); c.beginPath(); c.moveTo(-60, 60); c.quadraticCurveTo(10, -10, 60, -150); c.quadraticCurveTo(110, 0, 40, 90); c.closePath(); c.fillStyle = "#ffe9b0"; c.strokeStyle = INK; c.lineWidth = 46; c.stroke(); c.strokeStyle = "#fff"; c.lineWidth = 18; c.stroke(); c.strokeStyle = INK; c.lineWidth = 8; c.stroke(); c.fill(); c.restore(); }
  glyph("地", 440, 850, 440, 1.12, 0.98, -0.03, hell); glyph("獄", 1010, 860, 480, 1.14, 0.98, 0.03, hell);
  // 副標條
  c.save(); c.translate(720, 926); c.rotate(-0.02); c.fillStyle = INK; c.fillRect(-520, -46, 1040, 86); c.fillStyle = "#ffe14d"; c.font = `58px ${FONT.black}`; c.textBaseline = "middle"; c.fillText("媽媽說，五分鐘就回來。", 0, 0); c.restore();
}

// HUD 的行人號誌：小綠人從腳往上被「路權」填滿，滿了就跑起來
export function drawSignal(cv: HTMLCanvasElement, fill: number, active: boolean, t: number): void {
  const c = cv.getContext("2d")!, W = cv.width, H = cv.height; c.clearRect(0, 0, W, H);
  c.fillStyle = "#24212b"; c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.roundRect(5, 5, W - 10, H - 10, 14); c.fill(); c.stroke();
  c.fillStyle = "#07130e"; c.fillRect(17, 17, W - 34, 34); c.fillRect(17, 58, W - 34, H - 76);
  c.font = `26px ${FONT.black}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = fill >= 1 ? "#2dff9b" : "#ff9a1f"; c.fillText(active ? "路權" : fill >= 1 ? "覺醒！" : `路權${Math.floor(fill * 100)}`, W / 2, 36);
  const phase = active ? t * 16 : fill >= 1 ? t * 9 : 0.9, y0 = 62, h = H - 84;
  walkman(c, W / 2 - 3, 134, 56, "#1d4a38", phase); c.save(); c.beginPath(); c.rect(0, y0 + h * (1 - fill), W, h * fill + 4); c.clip(); walkman(c, W / 2 - 3, 134, 56, "#2dff9b", phase); c.restore();
}
