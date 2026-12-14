// 벙커 연대기 — 상태·공용 도구
import { CHARS, RES_ICON, RES_LABEL, type CharId, type Res, type ResKey, type SkillId, type ZoneId } from "./data";
import type { Expr } from "./portrait";

export type Stage = "unknown" | "stranger" | "trader" | "ally" | "member" | "enemy" | "gone" | "dead";
export const STAGE_LABEL: Record<Stage, string> = {
  unknown: "모르는 사람", stranger: "낯선 사람", trader: "거래 상대", ally: "동맹", member: "공동체 구성원", enemy: "적", gone: "떠남", dead: "사망",
};

export interface Person {
  id: CharId;
  hp: number;
  starve: number;
  thirst: number;
  infected: number; // -1 없음, 0~ 감염 후 지난 날
  injured: number; // 0 없음, 남은 회복 날
  skills: Partial<Record<SkillId, number>>;
  trust: number; affection: number; fear: number;
  stage: Stage;
  stock: Res;
  hungry: number;
  threshold: number;
  debt: number;
  offer: number;
  clues: string[];
  met: boolean;
  wants?: ResKey;
}

export type ActKind = "explore" | "craft" | "tend" | "visit" | "teach" | "fortify" | "rest" | "watch" | "radio" | "scout";
export type VisitSub = "talk" | "trade" | "share" | "info" | "pact" | "recruit" | "threaten" | "betray";
export interface Plan {
  kind: ActKind;
  zone?: ZoneId;
  recipe?: string;
  target?: CharId;
  sub?: VisitSub;
  skill?: SkillId;
  give?: [ResKey, number];
  get?: [ResKey, number];
}

export type Phase = "morning" | "day" | "night" | "over";

export interface G {
  v: 1;
  seed: number;
  day: number;
  phase: Phase;
  player: CharId;
  people: Record<CharId, Person>;
  res: Res;
  filterLife: number;
  morale: number;
  defense: number;
  weapon: number;
  masks: number;
  smoke: number;
  built: Record<string, number>;
  hydroAge: number;
  rep: number;
  flags: Record<string, number>;
  plan: Partial<Record<CharId, Plan[]>>;
  ration: Partial<Record<CharId, number>>;
  sneak: boolean;
  treat: CharId[];
  night: { guards: CharId[]; door: "lock" | "open"; act: "sleep" | "steal" | "watch"; target?: CharId };
  log: { d: number; t: string }[];
  ledger: { d: number; who?: CharId; t: string; due?: number; done?: boolean; kind?: string }[];
  stats: Record<string, number>;
  noise: number;
  cap: number;
  over?: { kind: "death" | "infection" | "clear" | "collapse"; title: string; text: string };
  endless?: boolean;
}

/* ---------- 웹툰 컷 ---------- */
export type Bg = "bunker" | "dark" | "red" | "door" | "city" | "lab" | "factory" | "farm" | "armory" | "port" | "night" | "spore" | "warm" | "radio" | "white" | "pink";
export type SceneKind = "door" | "horde" | "spore" | "city" | "raid" | "radio" | "storage" | "vent" | "generator" | "lab" | "factory" | "farm" | "armory" | "port" | "moon" | "table" | "key";
export type Panel =
  | { k: "title"; text: string; sub?: string }
  | { k: "narr"; text: string; bg?: Bg }
  | { k: "talk"; who: CharId; ex?: Expr; text: string; bg?: Bg; think?: boolean; big?: boolean }
  | { k: "duo"; a: CharId; ea?: Expr; b: CharId; eb?: Expr; text?: string; who?: "a" | "b"; bg?: Bg }
  | { k: "sfx"; text: string; bg?: Bg; sub?: string }
  | { k: "scene"; scene: SceneKind; text?: string }
  | { k: "stat"; lines: string[]; tone?: "good" | "bad" | "info" };

export interface Choice { label: string; sub?: string; off?: string; need?: Partial<Res>; run: (g: G) => Panel[] }
/** 고를 때의 상태로 다시 따짐 (앞 사건이 물자를 바꿨을 수 있음) */
export const choiceOff = (g: G, c: Choice): string | undefined => c.off || (c.need && !has(g, c.need) ? "물자가 모자람" : undefined);
export interface Episode { key: string; title: string; tag?: string; panels: Panel[]; choices?: Choice[] }

export const T = (who: CharId, text: string, ex?: Expr, bg?: Bg): Panel => ({ k: "talk", who, text, ex, bg });
export const TH = (who: CharId, text: string, ex?: Expr, bg?: Bg): Panel => ({ k: "talk", who, text, ex, bg, think: true });
export const N = (text: string, bg?: Bg): Panel => ({ k: "narr", text, bg });
export const X = (text: string, bg?: Bg, sub?: string): Panel => ({ k: "sfx", text, bg, sub });
export const SC = (scene: SceneKind, text?: string): Panel => ({ k: "scene", scene, text });
export const ST = (lines: string[], tone: "good" | "bad" | "info" = "info"): Panel => ({ k: "stat", lines, tone });

/* ---------- 난수 (저장 가능한 시드) ---------- */
export function rnd(g: G): number {
  let t = (g.seed = (g.seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const ri = (g: G, a: number, b: number) => a + Math.floor(rnd(g) * (b - a + 1));
export const chance = (g: G, p: number) => rnd(g) < p;
export function pick<T>(g: G, a: T[]): T { return a[Math.floor(rnd(g) * a.length)]; }
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/* ---------- 사람 ---------- */
export const nm = (id: CharId) => CHARS[id].name;
export const first = (id: CharId) => {
  const n = CHARS[id].name;
  if (id === "marco") return "마르코";
  if (id === "malsun") return "말순 할머니";
  if (id === "namgung") return "남궁현";
  return n.length === 3 ? n.slice(1) : n;
};
/** 조사: 은/는, 이/가, 을/를, 과/와 */
export function j(word: string, pair: "은는" | "이가" | "을를" | "과와" | "으로로"): string {
  const c = word.charCodeAt(word.length - 1);
  const has = c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0;
  const map = { 은는: ["은", "는"], 이가: ["이", "가"], 을를: ["을", "를"], 과와: ["과", "와"], 으로로: ["으로", "로"] }[pair];
  if (pair === "으로로" && has && (c - 0xac00) % 28 === 8) return word + "로";
  return word + (has ? map[0] : map[1]);
}

export const P = (g: G, id: CharId) => g.people[id];
export function members(g: G): CharId[] {
  const out: CharId[] = [g.player];
  for (const id of Object.keys(g.people) as CharId[]) {
    if (id !== g.player && g.people[id].stage === "member") out.push(id);
  }
  return out;
}
export const alive = (g: G, id: CharId) => g.people[id] && g.people[id].stage !== "dead";
export const isMember = (g: G, id: CharId) => id === g.player || g.people[id].stage === "member";

export function skillLv(g: G, id: CharId, sk: SkillId): number { return g.people[id].skills[sk] || 0; }
export function bestSkill(g: G, sk: SkillId, who?: CharId[]): number {
  let b = 0;
  for (const id of who || members(g)) b = Math.max(b, skillLv(g, id, sk));
  return b;
}
export function stat(id: CharId, k: "str" | "int" | "cha" | "wil") { return CHARS[id][k]; }

export function relAdd(g: G, id: CharId, d: { trust?: number; affection?: number; fear?: number }) {
  const p = g.people[id];
  if (!p) return;
  if (d.trust) p.trust = clamp(p.trust + d.trust, -100, 100);
  if (d.affection) p.affection = clamp(p.affection + d.affection, 0, 100);
  if (d.fear) p.fear = clamp(p.fear + d.fear, 0, 100);
  if (p.stage !== "dead" && p.stage !== "gone" && p.stage !== "member" && p.trust < -50) p.stage = "enemy";
}

export function fmtRes(d: Partial<Res>): string[] {
  const out: string[] = [];
  for (const k of Object.keys(d) as ResKey[]) {
    const v = d[k] || 0;
    if (!v) continue;
    out.push(`${RES_ICON[k]} ${RES_LABEL[k]} ${v > 0 ? "+" : ""}${fmtN(v)}`);
  }
  return out;
}
export const fmtN = (v: number) => (Math.round(v * 10) / 10).toString();

/** 벙커 물자 더하기 (음수 가능, 0 밑으로 안 내려감) → 컷에 쓸 줄 */
export function gain(g: G, d: Partial<Res>): string[] {
  const real: Partial<Res> = {};
  for (const k of Object.keys(d) as ResKey[]) {
    const v = d[k] || 0;
    const before = g.res[k];
    g.res[k] = Math.max(0, before + v);
    real[k] = g.res[k] - before;
  }
  return fmtRes(real);
}
export function has(g: G, d: Partial<Res>): boolean {
  return (Object.keys(d) as ResKey[]).every((k) => g.res[k] >= (d[k] || 0));
}
export function log(g: G, t: string) { g.log.push({ d: g.day, t }); if (g.log.length > 160) g.log.shift(); }
export function bump(g: G, k: string, n = 1) { g.stats[k] = (g.stats[k] || 0) + n; }
export function moraleAdd(g: G, n: number) { g.morale = clamp(g.morale + n, 0, 100); }

/** 숨은 배신 압력 (플레이어는 못 봄) */
export function pressure(g: G, id: CharId): number {
  const p = g.people[id];
  const c = CHARS[id];
  let v = 22 + p.debt * 9 + p.offer * 12;
  if (g.morale < 40) v += (40 - g.morale) * 0.8;
  if (p.fear > 55 && p.affection < 35) v += 18;
  if (g.res.food < members(g).length) v += 10;
  // 내가 필요 없는 사람일까 하는 두려움 (모든 지식이 다른 사람과 겹침)
  const mine = Object.keys(p.skills) as SkillId[];
  if (mine.length && mine.every((sk) => members(g).some((o) => o !== id && skillLv(g, o, sk) >= (p.skills[sk] || 0)))) v += 8;
  if (c.motive === "opportunist" && (g.flags.raidWon || 0) === 0 && g.day > 9) v += 10;
  if (c.motive === "control" && members(g).length >= 3 && g.morale < 45) v += 12;
  if (c.motive === "cover" && g.flags.seraSuspect) v += 20;
  if (c.motive === "fair" && p.debt > 0) v += 10;
  v -= p.affection * 0.35 + p.trust * 0.25;
  return v;
}
export function pressureBand(g: G, id: CharId): "평온" | "불안" | "위험" {
  const p = g.people[id];
  const x = pressure(g, id);
  if (x > p.threshold - 6) return "위험";
  if (x > p.threshold - 22) return "불안";
  return "평온";
}

export function zoneOpen(g: G, z: ZoneId): boolean {
  if (z === "port") return (g.flags.portOpen || 0) > 0;
  return true;
}
