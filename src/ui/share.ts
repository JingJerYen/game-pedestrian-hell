// 分享：把聯單畫成一張圖，手機走系統分享面板，電腦下載圖片＋複製文字。
import { FONT } from "../gfx/fonts";
import { fitText, INK } from "../gfx/atlas";
import { drawLogo } from "./logo";
import type { VerdictData } from "./ui";

export const shareUrl = (score: number): string => `${location.origin}${location.pathname}?challenge=${Math.floor(score)}`;
export const challenge = (): number => { const v = Number(new URLSearchParams(location.search).get("challenge")); return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0; };

export async function shareVerdict(d: VerdictData): Promise<string> {
  const cv = document.createElement("canvas"); cv.width = 1080; cv.height = 1350; const c = cv.getContext("2d")!;
  c.fillStyle = "#e0222a"; c.fillRect(0, 0, 1080, 1350); c.fillStyle = "#8f1016"; for (let y = 0; y < 1350; y += 26) for (let x = (y / 26) % 2 ? 13 : 0; x < 1080; x += 26) { c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); }
  const lg = document.createElement("canvas"); lg.width = 1500; lg.height = 980; drawLogo(lg); c.drawImage(lg, 200, 20, 680, 444);
  c.fillStyle = INK; c.fillRect(84, 494, 940, 790); c.fillStyle = "#ffe3ea"; c.fillRect(66, 474, 940, 790); c.strokeStyle = INK; c.lineWidth = 8; c.strokeRect(66, 474, 940, 790);
  fitText(c, "道路交通事故當事人登記聯單", 110, 498, 850, 62, FONT.ming, "#e0222a", { squeeze: true });
  const R = 84; d.rows.forEach(([k, v], i) => { const y = 580 + i * R; c.strokeStyle = "#e0222a"; c.lineWidth = 3; c.strokeRect(100, y, 872, R); c.fillStyle = "#ffd0dc"; c.fillRect(102, y + 2, 168, R - 4); fitText(c, k, 112, y + 24, 148, 38, FONT.ming, "#e0222a"); const px = Math.min(38, (670 / v.length) * 1.0); c.font = `${px}px ${FONT.round}`; c.fillStyle = INK; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(v, 288, y + R / 2 + 1); });
  const y0 = 580 + d.rows.length * R + 34; fitText(c, `總功德 ${d.score.toLocaleString()}`, 100, y0, 600, 96, FONT.title, INK, { align: "left" });
  c.save(); c.translate(850, y0 + 40); c.rotate(-0.24); c.strokeStyle = "#e0222a"; c.lineWidth = 9; c.strokeRect(-120, -48, 240, 96); fitText(c, d.stamp, -106, -34, 212, 68, FONT.ming, "#e0222a", { squeeze: true }); c.restore();
  fitText(c, "你也來走走看", 340, 1286, 400, 46, FONT.black, "#fff");
  const text = `我在《行人地獄》走出 ${d.score.toLocaleString()} 功德。${d.rows[1] ? `死因：${d.rows[1][1]}` : ""}`, url = shareUrl(d.score);
  const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, "image/png")); const file = blob && new File([blob], "pedestrian-hell.png", { type: "image/png" });
  try {
    if (file && navigator.canShare?.({ files: [file] }) && matchMedia("(hover: none)").matches) { await navigator.share({ files: [file], text: `${text}\n${url}` }); return "已分享"; }
    if (blob) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "行人地獄-聯單.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
    await navigator.clipboard.writeText(`${text}\n${url}`); return "圖已存、文字已複製";
  } catch (e) { return (e as Error).name === "AbortError" ? "分享聯單" : "圖已存"; }
}
