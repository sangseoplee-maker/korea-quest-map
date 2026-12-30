import * as THREE from "three";
import { pickedSeason, season, type Season } from "@/lib/season";

export { pickSeason, pickedSeason, season, seasonFxOn, snowFalling, snowLying, type Season } from "@/lib/season";

/** 시간 모드: 자동은 지금 서울 시각 */
export type TimeMode = "auto" | "morning" | "day" | "sunset" | "night";
export type Weather = "clear" | "cloudy" | "rain" | "snow";
export type Style = "anime" | "real" | "game" | "toon";

export interface EnvState {
  time: TimeMode;
  weather: Weather;
  dust: number; // 미세먼지 0 좋음 · 1 보통 · 2 나쁨 · 3 매우나쁨
  style: Style;
  quality: "high" | "low";
  /** 화면 효과: 끔 · 은은한 빛 */
  fx?: "off" | "glow";
  /** 고른 계절 (없으면 오늘 날짜의 계절) */
  season?: Season | null;
  /** 계절 효과: 벚꽃·반딧불이·낙엽·눈 내리기 */
  seasonFx?: boolean;
}

export const DEFAULT_ENV: EnvState = { time: "auto", weather: "clear", dust: 1, style: "anime", quality: "high" };

const SEOUL = { lat: 37.5665, lon: 126.978 };
const rad = Math.PI / 180;

/** 고른 계절의 대표 날짜 (월, 일): 벚꽃 · 한여름 · 단풍 · 한겨울 */
const SEASON_DATE: Record<Season, [number, number]> = { spring: [3, 10], summer: [6, 20], autumn: [9, 28], winter: [0, 12] };

/** 표시할 시각: 자동이면 지금, 아니면 오늘 날짜의 대표 시각(KST). 계절을 고르면 그 계절의 대표 날짜로 (해 높이·해 지는 때가 달라짐) */
export function envDate(mode: TimeMode, now = new Date()): Date {
  if (mode === "auto" && !pickedSeason()) return now;
  const kst = new Date(now.getTime() + 9 * 3600e3);
  const ps = pickedSeason(), [mo, da] = ps ? SEASON_DATE[ps] : [kst.getUTCMonth(), kst.getUTCDate()];
  const mid = Date.UTC(kst.getUTCFullYear(), mo, da) - 9 * 3600e3, at = (h: number) => new Date(mid + h * 3600e3);
  if (mode === "auto") return at(kst.getUTCHours() + kst.getUTCMinutes() / 60 + kst.getUTCSeconds() / 3600);
  if (mode === "sunset") {
    // 해가 지평선 가까이 내려온 때 (겨울 17시쯤, 여름 19시 반쯤)
    let h = 16;
    while (h < 20.5 && sunPosition(at(h)).el > 2.6) h += 0.1;
    return at(h);
  }
  return at({ morning: 8.3, day: 13, night: 21.5 }[mode]);
}

/** 서울에서 본 해의 고도(도)와 방향(world 좌표: x=동, y=위, z=남) */
export function sunPosition(date: Date) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const day = (date.getTime() - start) / 864e5;
  const g = (2 * Math.PI / 365) * (day - 1);
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g);
  const eot = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const minutes = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
  const solar = minutes + eot + 4 * SEOUL.lon; // 분
  const ha = (solar / 4 - 180) * rad; // 시간각
  const lat = SEOUL.lat * rad;
  const sinEl = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(ha);
  const el = Math.asin(sinEl);
  // 남쪽 기준 방위(서쪽이 +)
  const az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(lat) - Math.tan(decl) * Math.cos(lat));
  const dir = new THREE.Vector3(-Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
  return { el: el / rad, dir };
}

const sm = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const C = (h: string) => new THREE.Color(h);
const mix = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));

export interface EnvLook {
  dayF: number; // 0 밤 … 1 낮 (불빛·가로등 켜기 기준)
  lit: number; // 지도 밝기 (dayF에 하한을 둔 값)
  sunDir: THREE.Vector3;
  sunColor: THREE.Color;
  sunI: number;
  moon: boolean;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiI: number;
  envI: number;
  exposure: number;
  skyTop: THREE.Color;
  horizon: THREE.Color;
  fogK: number; // 클수록 맑음 (화면 높이 배수)
  label: string;
}

const SKY: Record<Season, [string, string, number]> = {
  spring: ["#7fb6e4", "#f3e3ea", 0.34],
  summer: ["#2a7bd0", "#c3e4f6", 0.42],
  autumn: ["#3277c6", "#efe6d6", 0.38],
  winter: ["#6b9cc9", "#dfe9f1", 0.22],
};

/** 시간·날씨·미세먼지 → 빛·하늘·안개 */
export function envLook(state: EnvState, now = new Date()): EnvLook {
  const date = envDate(state.time, now);
  const { el, dir } = sunPosition(date);
  const dayF = sm(-7, 8, el);
  // 지도 밝기 하한: 해 질 녘·흐린 날에도 핀처럼 또렷하게 (하늘색으로만 시간 분위기를 냄)
  //   밤은 도시 불빛이 환한 야경 — 해가 지고 나면(-4° → -14°) 0.85에서 내려가되, 화면 밝기가 낮의 절반을 넘게 (예전 0.2는 너무 어두워 잘 안 보였음)
  const NIGHT = 0.33;
  const floor = state.time === "night" ? NIGHT : 0.85 - (0.85 - NIGHT) * (1 - sm(-14, -4, el));
  const lit = Math.max(dayF, floor);
  const skyF = Math.max(dayF, floor * 0.55);
  const golden = 1 - sm(2, 22, el); // 해가 낮을수록 노을빛
  const cloud = state.weather === "clear" ? 0 : state.weather === "cloudy" ? 0.75 : 1;
  const cloudL = cloud * 0.35; // 빛을 깎는 정도는 약하게 (지도가 칙칙해지지 않게)
  const dust = Math.min(3, Math.max(0, state.dust)) / 3;

  // 하늘
  let top = mix(C("#0a1026"), C("#4c8ed2"), skyF);
  let hor = mix(C("#1e2648"), C("#cde3f3"), skyF);
  // 계절 하늘: 봄은 부옇고 연하게, 여름은 짙게, 가을은 높고 파랗게, 겨울은 옅고 차갑게
  const [st, sh, sk] = SKY[season(now)];
  top = mix(top, C(st), sk * skyF);
  hor = mix(hor, C(sh), sk * skyF);
  const glow = golden * sm(-6, 2, el) * dayF;
  hor = mix(hor, C("#f4a675"), glow * 0.85);
  top = mix(top, C("#5b6fa6"), glow * 0.4);
  top = mix(top, mix(C("#141820"), C("#8a96a3"), skyF), cloud * 0.7);
  hor = mix(hor, mix(C("#262a33"), C("#c4c8cc"), skyF), cloud * 0.65);
  hor = mix(hor, mix(C("#3a3426"), C("#cbbb8f"), skyF), dust * 0.6);
  top = mix(top, mix(C("#2a2722"), C("#b4ae95"), skyF), dust * 0.35);

  const moon = el < -4;
  // 해가 낮거나 졌을 때도 위에서 비추는 보조광으로 지도를 밝게 유지 (색은 시간대에 맞춰 살짝 물듦)
  const sunColor = moon ? C("#e6e8ff") : mix(C("#ffd9b0"), C("#fff5e6"), sm(4, 32, el));
  sunColor.lerp(C("#e8d8a8"), dust * 0.3);
  const realSun = moon ? 0 : 3.1 * sm(-2, 12, el);
  const sunI = Math.max(realSun, 2.4 * lit) * (1 - cloudL) * (1 - dust * 0.15);
  const sunDir = moon ? new THREE.Vector3(-0.35, 0.8, -0.5).normalize() : dir.clone().setY(Math.max(lit > dayF ? 0.45 : 0.06, dir.y)).normalize();

  // 만화풍: 하늘을 쨍한 원색으로, 빛은 더 밝고 고르게
  const toon = state.style === "toon" || state.style === "anime";
  if (state.style === "toon") {
    // 동화풍: 손으로 칠한 듯 깊은 하늘색, 지평선은 옅은 물빛 / 밤은 푸른 남색
    top = mix(top, mix(C("#1d2a5e"), C("#2f86d6"), dayF), 0.8 * (1 - cloud * 0.5));
    hor = mix(hor, mix(C("#4a4f86"), C("#d6ecf3"), dayF), 0.72 * (1 - cloud * 0.5));
  } else if (toon) {
    // 애니풍: 맑고 부드러운 하늘색, 지평선은 연한 크림빛 / 밤은 보랏빛 남색
    top = mix(top, mix(C("#2a2a6e"), C("#5ab4f0"), dayF), 0.75 * (1 - cloud * 0.5));
    hor = mix(hor, mix(C("#6a4f9a"), C("#fdf1d6"), dayF), 0.7 * (1 - cloud * 0.5));
  }

  const fogK = Math.max(0.55, 3.4 - dust * 2.3 - cloud * 0.5 - (state.weather === "rain" ? 0.7 : 0) - (state.weather === "snow" ? 0.6 : 0));

  // 밤엔 달빛처럼 살짝 푸르스름하게 — 너무 파라면 붉은 기둥·벽돌·핀 색이 검게 죽으니 조금만
  const blue = (1 - sm(-12, -2, el)) * 0.5;
  return {
    dayF,
    lit,
    sunDir,
    sunColor: sunColor.lerp(C("#b9c4ff"), blue * 0.45),
    sunI,
    moon,
    // 노을 무렵엔 따뜻한 빛, 밤엔 달빛처럼 푸르스름하게
    hemiSky: mix(mix(mix(C("#26305a"), mix(C("#cfe0f5"), C("#d9dde2"), cloud), lit), C("#ffd0a6"), glow * 0.45 * (1 - cloud * 0.6)), C("#9fb0ec"), blue * 0.5),
    hemiGround: mix(C("#141220"), C("#8f8472"), lit),
    hemiI: (0.1 + 0.95 * lit + cloud * 0.35 * lit) * (toon ? 1.25 + 0.35 * (1 - lit) : 1), // 낮(lit 1)은 예전과 같고 밤은 달빛만큼 어둡게
    envI: 0.04 + 0.58 * lit,
    exposure: 1.0 + 0.15 * (1 - lit),
    skyTop: top,
    horizon: hor,
    fogK: toon ? fogK * 1.6 : fogK,
    label: `${date.getHours()}`,
  };
}

/** 스타일별 색 */
export function palette(style: Style, s: Season) {
  const grass = { spring: "#8fbf6a", summer: "#6fa356", autumn: "#a8a060", winter: "#a7a27f" }[s];
  /** 만화풍 녹지·산: 가을엔 단풍 빛 */
  const by = (warm: string, cold: string, usual: string) => (s === "autumn" ? warm : s === "winter" ? cold : usual);
  if (style === "anime") {
    // 애니풍 동네: 연둣빛 땅, 크림색 길, 파스텔 벽, 알록달록 지붕
    return {
      ground: s === "winter" ? "#eef0e2" : "#e6efc8", side: "#c9b28a", road: "#fbf6ea", roadMajor: "#fffdf6", water: "#62c6e8",
      green: by("#e2cf7c", "#c9dfae", "#a9d97a"), hill: by("#e0a75e", "#b6d39a", "#8ccf6a"),
      walls: ["#fff4e0", "#fde2cf", "#fbe9a9", "#dcefff", "#e4f6dc", "#fde0ea", "#efe4ff", "#fff8ee", "#d9f2ee", "#ffe8c2"],
      glass: ["#cfe8ff", "#e1f3ff"],
      tradWall: "#fff6e6", tradRoof: "#6f82a8", windows: 0.18, desk: "#e8cf9f",
    };
  }
  if (style === "toon") {
    // 동화풍 유럽 거리: 풀빛 땅, 돌길, 깊은 바다색 물, 크림·황토·살구빛 회벽 (지붕 색은 addTaleHouses)
    return {
      ground: s === "winter" ? "#e4e2d2" : "#d3d9a8", side: "#a07a52", road: "#efe5cf", roadMajor: "#f6eedb", water: "#3c9ac4",
      green: by("#bfa653", "#a9bf8a", "#86b25e"), hill: by("#b97b3a", "#97b07a", "#6f9f4e"),
      walls: ["#f3e6c8", "#ecd5a8", "#f1d9c0", "#ece4d2", "#dcc9a3", "#e9c9a6", "#d3dcc4", "#cfd9df", "#efd2c6", "#f7f0e2"],
      glass: ["#b9d4e2", "#cfe0ea"],
      tradWall: "#f6eedf", tradRoof: "#4f5d78", windows: 0.22, desk: "#d9c49a",
    };
  }
  if (style === "game") {
    return {
      ground: "#f1ead6", side: "#c9b48c", road: "#fdfbf6", roadMajor: "#ffeac2", water: "#7cc4ea",
      green: by("#e3cf86", "#c2d8b4", "#a9dc9c"), hill: by("#e0a873", "#aecba6", "#8fcf8a"),
      walls: ["#f7d6c4", "#f9e7b5", "#cfe3f2", "#d8d1f0", "#f2c9d4", "#cdebd7", "#f4dfcf", "#ebe6dc"],
      glass: ["#cfe3f2", "#d8d1f0"],
      tradWall: "#f3eee2", tradRoof: "#4b5563", windows: 0.25, desk: "#d8c39e",
    };
  }
  return {
    ground: "#cdc8bd", side: "#8a7f6c", road: "#6f747c", roadMajor: "#5c6169", water: "#3d6b8e",
    green: grass, hill: { spring: "#64904e", summer: "#467239", autumn: "#a4763a", winter: "#6f7356" }[s],
    walls: ["#d9d5cc", "#c9c3b8", "#e7e2d8", "#bdb7ac", "#d3c9b6", "#ad9f8f", "#e0dbd2", "#c3ae96", "#b8a28a", "#9e9890"],
    glass: ["#8ea5b8", "#7d97ad", "#a7b8c6", "#6f8699"],
    tradWall: "#e8e1d2", tradRoof: "#3c434e", windows: 0.62, desk: "#a8957a",
  };
}
