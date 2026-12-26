// 道具圖示：粗墨線＋平塗，跟場景裡的道具長一樣。畫在 160×160 的畫布上
export type Power = "boba" | "camera" | "charm" | "incense";
const INK = "#1c1420";
export function drawPower(cv: HTMLCanvasElement, kind: Power): void {
  const c = cv.getContext("2d")!; c.clearRect(0, 0, 160, 160); c.lineJoin = c.lineCap = "round"; c.strokeStyle = INK; c.lineWidth = 8;
  const path = (p: [number, number][], fill: string): void => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = fill; c.fill(); c.stroke(); };
  const dot = (x: number, y: number, r: number, fill: string, ink = true): void => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); if (ink) c.stroke(); };
  if (kind === "boba") {
    path([[88, 44], [104, 6], [118, 11], [102, 48]], "#ff4f8b"); path([[36, 50], [124, 50], [111, 152], [49, 152]], "#e7b98a"); path([[30, 36], [130, 36], [130, 54], [30, 54]], "#fff6dc");
    for (const [x, y] of [[60, 138], [78, 141], [97, 137], [68, 122], [88, 123], [104, 120]]) dot(x, y, 8, INK, false); c.fillStyle = "#fffdf0"; c.fillRect(48, 66, 9, 40);
  } else if (kind === "camera") {
    path([[52, 36], [62, 18], [98, 18], [108, 36]], "#3b3946"); path([[12, 36], [148, 36], [148, 132], [12, 132]], "#3b3946"); path([[12, 62], [148, 62], [148, 74], [12, 74]], "#ff4f8b");
    dot(80, 86, 36, "#fff6dc"); dot(80, 86, 24, "#53b7ff"); dot(72, 78, 7, "#ffffff", false); dot(130, 50, 5, "#fff24a", false);
  } else if (kind === "charm") {
    path([[62, 26], [80, 6], [98, 26]], "#ffcf3f"); path([[38, 26], [122, 26], [122, 152], [38, 152]], "#d3161c"); c.lineWidth = 4; c.strokeStyle = "#ffcf3f"; c.strokeRect(50, 38, 60, 102);
    c.fillStyle = "#ffdf6b"; c.font = '36px "PH Ming", serif'; c.textAlign = "center"; c.fillText("平", 80, 82); c.fillText("安", 80, 124);
  } else {
    for (const x of [54, 80, 106]) { path([[x - 5, 26], [x + 5, 26], [x + 5, 100], [x - 5, 100]], "#e0222a"); dot(x, 22, 8, "#ff9a1f"); } path([[22, 92], [138, 92], [124, 148], [36, 148]], "#ffcf3f"); path([[14, 84], [146, 84], [146, 102], [14, 102]], "#ffcf3f");
  }
}
