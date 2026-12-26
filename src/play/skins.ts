// 每一關「長什麼樣」：同一種障礙（矮的、高的、停著的車…）在不同關卡換上不同造型，還有街景、地面、天氣。
// 「多常出現」在 tuning.ts 的 COURT_MIX，「怎麼擺」在 course.ts。
import type { ModelKey } from "../art/library";
import type { DecorKey } from "../art/decor";
import type { Weather } from "./fx";

export interface Skin {
  low: ModelKey[]; high: ModelKey[]; block: ModelKey[]; park: ModelKey[]; scooters: ModelKey[];
  car: ModelKey[]; scooter: ModelKey[]; bus: ModelKey[]; rear: ModelKey[]; cross: ModelKey[];
}
export interface Look {
  skin: Skin;
  hell: (i: number) => boolean; // 第 i 段街屋用不用陰間版
  crossHell: boolean; ground: "day" | "hell"; weather: Weather;
  decor?: DecorKey; // 路上額外的佈置（第二趟才有）
  water?: boolean; dark?: boolean;
}
const S = (o: Partial<Skin> = {}): Skin => ({
  low: ["low"], high: ["high"], block: ["block"], park: ["car", "car", "van", "truck", "taxi"], scooters: ["scooterRow"],
  car: ["car", "car", "taxi", "van", "truck"], scooter: ["scooterFood", "scooterUncle", "scooterLady", "bicycle"], bus: ["bus"], rear: ["scooterUncle", "scooterFood"], cross: ["car", "taxi", "van", "truck"], ...o,
});
const HELL: Partial<Skin> = { park: ["carH", "van", "truck"], car: ["carH", "carH", "taxi"], scooter: ["scooterH", "scooterFood"], bus: ["busH"], rear: ["scooterH"], cross: ["carH", "truck"] };
const L = (o: Partial<Look> = {}): Look => ({ skin: S(), hell: () => false, crossHell: false, ground: "day", weather: "none", ...o });

export const LOOKS: Look[] = [
  L(), L(), L(),
  L({ skin: S({ scooter: ["scooterFood", "scooterFood", "scooterUncle"] }) }),
  L({ weather: "petal" }),
  L({ skin: S({ high: ["highNight"], block: ["stall"] }), hell: (i) => i % 2 === 1 }),
  L({ skin: S({ low: ["lowWork"], high: ["highWork"] }), hell: (i) => i % 2 === 1, crossHell: true }),
  L({ skin: S(HELL), hell: () => true, crossHell: true, weather: "rain" }),
  L({ skin: S({ ...HELL, cross: ["carH", "carH", "truck"] }), hell: () => true, crossHell: true, ground: "hell", weather: "ember" }),
  L({ skin: S({ ...HELL, cross: ["carH", "carH", "truck"] }), hell: () => true, crossHell: true, ground: "hell", weather: "ember" }),
  // ── 第二趟 ──
  L({ skin: S({ low: ["lowSchool", "lowSchool", "low"], high: ["highSchool"], block: ["blockSchool", "block"], park: ["kinder", "car", "van", "taxi", "car"], scooter: ["scooterMom", "scooterMom", "scooterLady"], cross: ["kinder", "van", "car"] }), decor: "school" }),
  L({ skin: S({ low: ["basket", "lowMarket"], high: ["highMarket"], block: ["stall", "cartGranny", "cartGranny"], park: ["truck"], cross: ["truck", "van"] }), decor: "market" }),
  L({ skin: S({ low: ["cracker"], high: ["highFair"], block: ["blockFair", "stall"], park: ["truck"], scooter: ["scooterUncle"] }), decor: "fair", weather: "paper" }),
  L({ decor: "rail" }),
  L({ skin: S({ low: ["lowStorm"], high: ["highStorm"], block: ["blockStorm"] }), decor: "storm", weather: "storm" }),
  L({ skin: S({ low: ["sandbag"], high: ["highFlood"], block: ["blockFlood"], scooter: ["boat"] }), decor: "flood", weather: "rain", water: true }),
  L({ skin: S({ low: ["lowDark"], high: ["highDark"], block: ["blockDark", "block"], park: ["car", "van"], car: ["car", "taxi"] }), decor: "dark", dark: true }),
  L({ skin: S({ ...HELL, low: ["lowTrash"], high: ["highTrash"], block: ["blockTrash"], cross: ["carH", "carH", "truck"] }), hell: () => true, crossHell: true, ground: "hell", weather: "fly", decor: "trash" }),
];
