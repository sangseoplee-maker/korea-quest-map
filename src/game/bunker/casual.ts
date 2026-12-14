// 벙커 연대기 — 캐주얼 흐름: 아침은 자동, 낮은 퍼즐 탐사 한 판, 저녁은 웹툰 사건, 밤은 보초·문만 고름
import { BOOK_NAME, NEAR, RECIPES, SKILL_LABEL, ZONES, type CharId, type ResKey, type SkillId, type ZoneId } from "./data";
import { finishMorning, meet, radio, recipeOk, resolveDay, simpleAct, visit, zoneStory } from "./engine";
import { CRATE_LOOT, RATE, type Kind, type Setup } from "./puzzle";
import {
  N, SC, ST, alive, bump, chance, clamp, first, gain, log, members, moraleAdd, pick, skillLv,
  type Episode, type G, type Panel, type Plan, type SceneKind,
} from "./state";

/** 아침: 모두 정량(모자라면 엔진이 있는 만큼), 다치거나 감염된 사람은 약이 있으면 치료 */
export function autoMorning(g: G): string[] {
  const ms = members(g);
  for (const id of ms) g.ration[id] = 1;
  const sick = ms.filter((id) => g.people[id].infected >= 0).concat(ms.filter((id) => g.people[id].infected < 0 && g.people[id].injured > 0));
  g.treat = sick.slice(0, Math.floor(g.res.meds));
  const panels = finishMorning(g);
  const lines: string[] = [];
  for (const p of panels) if (p.k === "stat") lines.push(...p.lines);
  g.phase = "day";
  return lines;
}

export const exploredToday = (g: G) => g.flags.exDay === g.day;

/** 퍼즐 판 설정 */
export function puzzleSetup(g: G, z: ZoneId): Setup & { moves: number; voidChance: number; spreadEvery: number; spreadN: number } {
  const zd = ZONES[z];
  const d = g.day;
  return {
    zone: z,
    voids: 2 + Math.round(zd.threat / 6) + Math.floor(d / 6),
    armored: d >= 12 ? Math.floor((d - 6) / 6) : 0,
    crates: 2 + (g.flags["stash_" + z] === 1 ? 2 : 0),
    moves: 12 + Math.min(3, g.weapon),
    voidChance: 0.006 + d * 0.0007,
    spreadEvery: 3,
    spreadN: d > 18 ? 2 : 1,
  };
}

export interface CrateLoot { r?: Partial<Record<ResKey, number>>; book?: boolean }
export function rollCrate(z: ZoneId): CrateLoot {
  const pool = CRATE_LOOT[z];
  const s = pool.reduce((a, b) => a + b.w, 0);
  let x = Math.random() * s;
  for (const p of pool) { x -= p.w; if (x <= 0) return { r: p.r, book: p.book }; }
  return pool[0];
}

export interface PuzzleOut {
  tiles: Partial<Record<Kind, number>>;
  crates: CrateLoot[];
  voidsLeft: number;
  voidsKilled: number;
  movesLeft: number;
  ammoUsed: number;
}

const SCENE: Record<ZoneId, [SceneKind, string]> = {
  downtown: ["city", "무너진 백화점 간판 아래로 바람이 분다."],
  bio: ["lab", "회색 포자가 안개처럼 깔려 있다."],
  industry: ["factory", "멀리서 중장비 소리가 들린다."],
  farm: ["farm", "찢어진 비닐하우스가 펄럭인다."],
  armory: ["armory", "철조망 너머 경고등이 깜빡인다."],
  port: ["port", "녹슨 크레인이 하늘을 가른다."],
};

/** 퍼즐 결과를 게임에 반영하고 탐사 컷을 만든다 */
export function applyExplore(g: G, z: ZoneId, o: PuzzleOut): Episode {
  const zd = ZONES[z];
  const who = g.player;
  const p = g.people[who];
  const panels: Panel[] = [SC(SCENE[z][0], `${zd.name}. ${SCENE[z][1]}`)];
  g.flags.exDay = g.day;
  bump(g, "explores");
  bump(g, "ex_" + z);
  if (g.flags["stash_" + z]) delete g.flags["stash_" + z];
  // 물자
  const loot: Partial<Record<ResKey, number>> = {};
  for (const k of Object.keys(o.tiles) as Kind[]) {
    const n = Math.floor((o.tiles[k] || 0) / RATE[k]);
    if (n > 0) loot[k] = (loot[k] || 0) + n;
  }
  let books = 0;
  for (const c of o.crates) {
    if (c.book) books++;
    for (const [k, v] of Object.entries(c.r || {})) loot[k as ResKey] = (loot[k as ResKey] || 0) + (v as number);
  }
  if (o.ammoUsed) g.res.ammo = Math.max(0, g.res.ammo - o.ammoUsed);
  const lines = gain(g, loot);
  panels.push(ST(lines.length ? ["🎒 가져온 것", ...lines] : ["빈손으로 돌아왔다"], lines.length ? "good" : "info"));
  // 책
  for (let i = 0; i < books; i++) {
    const sk = pick(g, zd.books) as SkillId;
    const learner = [who, ...members(g).filter((m) => m !== who)].find((m) => skillLv(g, m, sk) < 1);
    if (learner) {
      g.people[learner].skills[sk] = 1;
      panels.push(SC("storage", `먼지 쌓인 『${BOOK_NAME[sk] || SKILL_LABEL[sk]}』을 찾았다.`), ST([`📘 ${first(learner)}: ${SKILL_LABEL[sk]} 초급 카드 획득`], "good"));
    } else panels.push(ST([`📘 『${BOOK_NAME[sk] || SKILL_LABEL[sk]}』 — 이미 아는 내용이라 불쏘시개로`, ...gain(g, { fuel: 1 })]));
  }
  // 남은 공허체 = 쫓겨 오며 다침
  const v = o.voidsLeft;
  if (v === 0) {
    moraleAdd(g, 3);
    panels.push(ST([`👾 공허체 ${o.voidsKilled}마리를 모두 따돌렸다 · 사기 +3`], "good"));
  } else if (g.smoke > 0 && v >= 3) {
    g.smoke -= 1;
    panels.push(N("푸슉— 연막탄을 터뜨리고 빠져나왔다.", "dark"), ST([`💨 연막탄 −1 · 공허체 ${v}마리를 피함`]));
  } else {
    const dmg = Math.min(45, v * 6, Math.max(0, p.hp - 8));
    p.hp = clamp(p.hp - dmg, 0, 100);
    const ls = [`🩸 공허체 ${v}마리에게 쫓기다 다침 · 체력 −${dmg}`];
    if (v >= 3) p.injured = 2;
    let inf = Math.min(0.5, v * 0.07);
    if (g.masks > 0) { inf /= 2; if (chance(g, 0.15)) { g.masks -= 1; ls.push("😷 마스크가 찢어졌다 (−1)"); } }
    if (p.infected < 0 && chance(g, inf)) { p.infected = 0; ls.push("☣️ 물렸다… 감염! (사흘 안에 약으로 치료)"); }
    panels.push(N(v >= 4 ? "그르르르— 놈들이 문 앞까지 쫓아왔다." : "등 뒤에서 발소리가 따라붙었다.", "red"), ST(ls, "bad"));
    if (p.hp <= 10) panels.push(N("겨우 문 안으로 굴러 들어왔다. 내일은 쉬어야 한다.", "dark"));
  }
  // 포자
  if (zd.spore > 0.1 && p.infected < 0) {
    if (g.masks > 0) panels.push(ST(["😷 마스크 덕에 포자를 막았다"]));
    else if (chance(g, zd.spore * 0.7)) { p.infected = 0; panels.push(SC("spore", "회색 가루를 들이마셨다. 목이 따끔거린다."), ST(["☣️ 포자 감염! (사흘 안에 약으로 치료)"], "bad")); }
  }
  g.noise += 2;
  // 이웃·이야기
  panels.push(...zoneStory(g, who, z));
  const cand = NEAR.filter((c) => g.people[c].stage === "unknown" && c !== g.player);
  if (cand.length && chance(g, 0.25)) panels.push(...meet(g, pick(g, cand)));
  log(g, `${zd.name} 탐사.`);
  return { key: "ex", title: `${zd.name} 탐사`, tag: first(who), panels };
}

/** 탐사 대신 벙커에서 쉼 */
export function restDay(g: G): Episode {
  const out: Panel[] = [SC("table", "오늘은 문을 닫고 벙커에서 쉬었다.")];
  const ls: string[] = [];
  for (const id of members(g)) {
    if (!alive(g, id)) continue;
    const p = g.people[id];
    p.hp = clamp(p.hp + 15, 0, 100);
    if (p.injured > 0) p.injured -= 1;
  }
  ls.push("🛏️ 모두 체력 +15");
  if (g.built.hydro && g.hydroAge >= 4) ls.push(...gain(g, { food: 1 }));
  if (g.built.purifier) ls.push(...gain(g, { water: 1 }));
  moraleAdd(g, 2);
  ls.push("사기 +2");
  g.flags.exDay = g.day;
  return { key: "rest", title: `${g.day}일째 낮`, tag: "휴식", panels: [...out, ST(ls)] };
}

/** 저녁 사건 (낮 계획은 비움) */
export function evening(g: G): Episode[] {
  g.plan = {};
  return resolveDay(g);
}

/** 바로 만들기 */
export function craftNow(g: G, rid: string): Panel[] {
  const r = RECIPES.find((x) => x.id === rid);
  if (!r || !recipeOk(g, r).ok) return [];
  return simpleAct(g, g.player, { kind: "craft", recipe: rid });
}

/** 이웃 찾아가기 (하루 한 번) */
export const visitedToday = (g: G) => g.flags.visitDay === g.day;
export function visitNow(g: G, a: Plan): Episode {
  g.flags.visitDay = g.day;
  return visit(g, g.player, a);
}
export const radioedToday = (g: G) => g.flags.radioDay === g.day;
export function radioNow(g: G, target?: CharId): Episode {
  g.flags.radioDay = g.day;
  return { key: "radio", title: "무전", panels: radio(g, g.player, target) };
}
