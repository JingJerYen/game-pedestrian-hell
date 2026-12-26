# taiwan-ped

台灣行人地獄主題的 3D 跑酷動作遊戲《行人地獄》：媽媽叫你去巷口買醬油，一路跑過「人間十殿」。設計決策與里程碑見 DESIGN.md——動工前先讀它。

## 指令

- `npm run dev` — 開發伺服器（Vite）
- `npm run build` — 型別檢查（tsc --noEmit）+ 產出正式版
- `npm run fonts` — 重裁字型。**改過任何畫面文字之後要跑**，不然新字會變成系統字型（需要 `pip install fonttools brotli`）
- 沒有測試框架；驗證方式是實際玩。開發模式下瀏覽器 console 有 `game` / `ui` / `step` 可以直接操作（例：`game.start(6)` 從第七殿開始）

## 架構原則（不可違反）

- **玩家固定在 Z=0，世界往 +Z 捲動。** 任何「讓玩家往前移動」的寫法都是錯的。
- **所有魔術數字進 `src/tuning.ts`**，不准散落在各模組。調手感 = 改 tuning.ts。
- **所有文案進 `src/content.ts`**（招牌、殿名、罰單、判決、媽媽的訊息）。
- 碰撞只用 AABB，不引入物理引擎。runtime 依賴只有 `three`。
- **車的位置是「玩家跑了多遠」的函數，不是時間的函數**（`hazards.ts` 開頭有說明）：車一定在排好的那一點交會，減速或慢動作都不會變成不公平的必死。
- **每一排障礙都先選一條「活路」再放東西**（`course.ts`），同一條道也不能連續太多排沒東西。加新障礙時，輪椅（不能跳、不能滑）也要過得去。
- **美術全部用程式畫，不掛外部圖片或模型。** 顏色走 `toon.ts` 同一個材質（墨線＋平塗＋網點），貼圖畫進 `atlas.ts` 的圖集。混進照片或別人的模型就會回到「風格不搭」的老問題。

## 模組職責

| 檔案 | 職責 |
|---|---|
| `src/main.ts` | 開機、鏡頭、主迴圈、存檔、debug overlay（` 鍵） |
| `src/tuning.ts` | 全部可調參數＋角色能力 `CHARS`＋每一殿的障礙配方 `COURT_MIX` |
| `src/content.ts` | 全部文案 |
| **`src/play/`** | **玩法** |
| `game.ts` | 規則與狀態機：碰撞、檢舉、連擊、路權覺醒、命、換殿、結局 |
| `course.ts` | 產生路線：先選活路，再擺障礙、車、金幣、道具、路口 |
| `hazards.ts` | 場上所有會擋人／撞人／能撿的東西：移動、開門、轉彎、被拖吊、被踩飛 |
| `player.ts` | 換道、跳、滑、被撞飛 |
| `boss.ts` | 第十殿的閻王砂石車 |
| `world.ts` | 街景分段的生成與回收 |
| `fx.ts` / `input.ts` | 紙片粒子與天氣／鍵盤與觸控 |
| **`src/art/`** | **畫東西**：`signs`（招牌）、`fronts`（店面）、`buildings`（街屋與路口）、`ground`（路面）、`vehicles`、`props`（路障）、`characters`（人物與動作）、`library`（開機時一次建好） |
| **`src/gfx/`** | **畫風**：`toon`（材質）、`sculpt`（用程式捏模型的工具）、`atlas`（圖集與字）、`palettes`（十殿配色）、`sky`、`halo`（主角白邊）、`fonts` |
| **`src/audio/`** | `synth`（音效，全部合成）、`music`（配樂） |
| **`src/ui/`** | `ui`（HUD、字卡、標題、聯單、結局）、`logo`、`share`（分享圖與 `?challenge=`）、`install`（安裝按鈕：能直接裝就跳視窗，不能就教玩家按哪裡）、`style.css`；版面在 index.html |
| `src/sw.js` | 離線用的背景程式。檔案清單和版本號由 `vite.config.ts` 在 build 時填入，只有正式版會啟用 |
| `public/manifest.webmanifest` | 安裝後的名稱、圖示、視窗樣式 |
| `scripts/icons.mjs` | 產生 `public/pwa/icon-*.png` |
| `scripts/fonts.py` | 把六套開源字型裁到只剩遊戲用到的字 |

## 與使用者合作方式

使用者是程式全新手。用繁體中文溝通；大設計決定先問再做；先交付可玩成果，他問哪段再解釋哪段。

改動做完一律直接合併進 master 並推上去（推了就會自動部署），不用開 PR、不用先問；除非使用者另外說要留在分支。
