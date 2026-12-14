// 벙커 연대기 — 규칙 엔진 (하루 = 한 턴: 아침 회의 → 낮 행동 → 저녁 사건 → 밤)
import {
  BOOK_NAME, CHARS, CLUES, GENERIC_CLUES, NEAR, RECIPES, RES_LABEL, RES_VALUE, SKILL_LABEL, ZONES,
  type CharId, type Recipe, type Res, type ResKey, type SkillId, type ZoneId,
} from "./data";
import {
  N, SC, ST, T, TH, X, alive, bestSkill, bump, chance, clamp, first, fmtRes, gain, has, j, log, members, moraleAdd, nm, pick,
  pressure, pressureBand, relAdd, ri, rnd, skillLv, stat,
  type ActKind, type Episode, type G, type Panel, type Person, type Plan,
} from "./state";
import { eveningEvents } from "./events";

const ZERO = (): Res => ({ food: 0, water: 0, fuel: 0, filter: 0, meds: 0, parts: 0, ammo: 0, gold: 0 });

export function newGame(player: CharId, seed = Date.now() % 2147483647): G {
  const g: G = {
    v: 1, seed, day: 1, phase: "morning", player, people: {} as G["people"],
    res: { food: 7, water: 7, fuel: 30, filter: 1, meds: 2, parts: 2, ammo: 0, gold: 0 },
    filterLife: 10, morale: 60, defense: 1, weapon: 0, masks: 0, smoke: 0, built: {}, hydroAge: 0, rep: 0, flags: {},
    plan: {}, ration: {}, sneak: false, treat: [], night: { guards: [], door: "lock", act: "sleep" },
    log: [], ledger: [], stats: {}, noise: 0, cap: 4,
  };
  for (const id of Object.keys(CHARS) as CharId[]) {
    const c = CHARS[id];
    const p: Person = {
      id, hp: 100, starve: 0, thirst: 0, infected: -1, injured: 0, skills: { ...c.skills },
      trust: 0, affection: 12, fear: 0, stage: id === player ? "member" : "unknown",
      stock: { ...ZERO(), ...c.stock }, hungry: 0, threshold: 100 - c.betray * 0.6 + ri(g, -8, 8), debt: 0, offer: 0, clues: [], met: id === player,
    };
    g.people[id] = p;
  }
  const c = CHARS[player];
  for (const k of Object.keys(c.bonus) as ResKey[]) g.res[k] += c.bonus[k] || 0;
  if (player === "taesan") { g.masks = 1; g.weapon = 1; }
  if (player === "miran") g.flags.radioKit = 1;
  if (player === "malsun") g.flags.seeds = 1;
  g.people[player].stock = ZERO();
  // 주인공이 다른 구역 리더라면 이야기상 딥홈 단지로 피난 온 것
  log(g, `${nm(player)}, 딥홈 B단지 ${player === "jun" ? "빈" : ""} '홈' 벙커에서 첫날을 맞다.`);
  startMorning(g);
  return g;
}

/* ---------- 계획 ---------- */
export function slotsOf(g: G, id: CharId): number {
  const p = g.people[id];
  if (p.injured > 0 || p.infected >= 2 || p.hp < 25) return 1;
  return 2;
}
export function costOf(g: G, a: Plan): number {
  if (a.kind === "explore" || a.kind === "teach") return 2;
  if (a.kind === "visit" && a.target && CHARS[a.target].far && g.people[a.target].stage !== "member") return 2;
  return 1;
}
export function usedSlots(g: G, id: CharId): number {
  return (g.plan[id] || []).reduce((s, a) => s + costOf(g, a), 0);
}

export function recipeCost(g: G, r: Recipe): Partial<Res> {
  if (r.id === "radio" && g.flags.radioKit) return { parts: 2 };
  return r.cost;
}
export function recipeOk(g: G, r: Recipe): { ok: boolean; why?: string } {
  if (r.locked) return { ok: false, why: r.locked };
  if (r.once && g.built[r.id]) return { ok: false, why: "이미 있음" };
  for (const bundle of r.need) {
    const okB = (Object.keys(bundle) as SkillId[]).some((sk) => bestSkill(g, sk) >= (bundle[sk] || 0));
    if (!okB) {
      return { ok: false, why: "필요 지식: " + (Object.keys(bundle) as SkillId[]).map((sk) => `${SKILL_LABEL[sk]} ${bundle[sk]}`).join(" 또는 ") };
    }
  }
  if (r.id === "radio" && g.flags.radioKit) return has(g, recipeCost(g, r)) ? { ok: true } : { ok: false, why: "물자 부족" };
  if (!has(g, recipeCost(g, r))) return { ok: false, why: "물자 부족" };
  return { ok: true };
}

/* ---------- 아침 회의 ---------- */
export function startMorning(g: G) {
  g.phase = "morning";
  g.plan = {};
  g.treat = [];
  g.sneak = false;
  g.ration = {};
  for (const id of members(g)) g.ration[id] = 1;
  g.night = { guards: [], door: "lock", act: "sleep" };
}

export function rationNeed(g: G): number {
  let s = 0;
  for (const id of members(g)) s += g.ration[id] ?? 1;
  return s + (g.sneak ? 1 : 0);
}

export function finishMorning(g: G): Panel[] {
  const out: Panel[] = [];
  const ms = members(g);
  const lines: string[] = [];
  // 치료
  for (const id of g.treat) {
    const p = g.people[id];
    if (g.res.meds < 1) { lines.push(`💊 약이 모자라 ${first(id)} 치료를 못 했다`); continue; }
    g.res.meds -= 1;
    if (p.infected >= 0) {
      const cure = 0.3 + 0.18 * bestSkill(g, "firstaid") + 0.15 * bestSkill(g, "pharma");
      if (chance(g, cure)) { p.infected = -1; lines.push(`💉 ${first(id)}의 감염을 잡았다!`); }
      else { g.flags["supp_" + id] = g.day; lines.push(`💉 ${first(id)}의 감염 진행을 하루 늦췄다`); }
    }
    if (p.injured > 0) { p.injured = 0; p.hp = clamp(p.hp + 20, 0, 100); lines.push(`🩹 ${first(id)}의 상처를 치료했다`); }
  }
  // 식량 배급
  let food = g.res.food;
  const got: Partial<Record<CharId, number>> = {};
  for (const id of ms) {
    const want = g.ration[id] ?? 1;
    const give = Math.min(want, Math.max(0, food));
    got[id] = give;
    food -= give;
  }
  let sneakGot = 0;
  if (g.sneak && food >= 1) { sneakGot = 1; food -= 1; }
  g.res.food = Math.max(0, Math.round(food * 10) / 10);
  // 물 (자동, 주인공은 마지막에)
  let water = g.res.water;
  const order = [...ms.slice(1), ms[0]];
  const wet: Partial<Record<CharId, boolean>> = {};
  for (const id of order) { if (water >= 1) { water -= 1; wet[id] = true; } }
  g.res.water = water;

  const pr = (got[g.player] ?? 0) + sneakGot;
  let minOther = 99;
  for (const id of ms) {
    const p = g.people[id];
    const r = got[id] ?? 0;
    if (id !== g.player) {
      minOther = Math.min(minOther, r);
      if (r < pr) p.debt += pr - r; else p.debt = Math.max(0, p.debt - 0.5);
      if (r === 0) p.debt += 1;
    }
    const eff = id === g.player ? pr : r;
    if (eff >= 1) { p.starve = 0; p.hp = clamp(p.hp + (eff >= 1.5 ? 10 : 5), 0, 100); }
    else if (eff > 0) { p.starve += 0.5; p.hp = clamp(p.hp - 5, 0, 100); }
    else { p.starve += 1; p.hp = clamp(p.hp - 15, 0, 100); lines.push(`😣 ${first(id)} 굶음 (${p.starve}일째)`); }
    if (wet[id]) p.thirst = 0; else { p.thirst += 1; p.hp = clamp(p.hp - 20, 0, 100); lines.push(`🥵 ${first(id)} 물을 못 마심 (${p.thirst}일째)`); }
  }
  // 사기
  const allSame = ms.every((id) => (got[id] ?? 0) === (got[g.player] ?? 0));
  if (ms.length > 1) {
    if (allSame && pr >= 1 && !g.sneak) { moraleAdd(g, 2); }
    if (ms.every((id) => (got[id] ?? 0) >= 1.5)) { moraleAdd(g, 5); lines.push("🍲 넉넉한 아침, 모두의 얼굴이 풀렸다 (사기 +)"); }
    if (minOther < pr) { moraleAdd(g, -5); lines.push("😒 내 몫이 더 많다는 걸 모두 봤다 (사기 −)"); }
  }
  for (const id of ms) if ((got[id] ?? 0) === 0) moraleAdd(g, -4);
  // 몰래 챙기기 들킴
  if (g.sneak && sneakGot) {
    bump(g, "sneak");
    const watchers = ms.filter((id) => id !== g.player);
    const caught = watchers.find((id) => chance(g, 0.1 + stat(id, "int") * 0.02));
    if (caught) {
      for (const id of watchers) relAdd(g, id, { trust: -12, affection: -8 });
      moraleAdd(g, -8);
      lines.push(`👀 ${j(first(caught), "이가")} 내가 몰래 식량을 챙기는 걸 봤다! (신뢰 −)`);
      log(g, `${first(caught)}에게 몰래 식량을 챙기다 들켰다.`);
    }
  }
  // 죽음
  for (const id of ms) {
    const p = g.people[id];
    if (p.starve > 3 || p.thirst > 2 || p.hp <= 0) {
      const why = p.thirst > 2 ? "갈증" : p.starve > 3 ? "굶주림" : "쇠약";
      out.push(...die(g, id, why));
    }
  }
  if (lines.length) out.unshift(ST(lines, lines.some((l) => /😣|🥵|👀|😒/.test(l)) ? "bad" : "info"));
  g.phase = "day";
  return out;
}

/* ---------- 죽음 ---------- */
export function die(g: G, id: CharId, why: string): Panel[] {
  const p = g.people[id];
  if (p.stage === "dead") return [];
  p.stage = "dead";
  p.hp = 0;
  bump(g, "deaths");
  if (id === g.player) {
    g.over = { kind: why === "감염" ? "infection" : "death", title: why === "감염" ? "회색이 되다" : "마지막 날", text: `${nm(id)}, ${g.day}일째 ${why}(으)로 숨지다.` };
    g.phase = "over";
    return [X("…", "dark"), N(`${g.day}일째. ${nm(id)}의 생존 기록은 여기서 끝났다.`, "dark")];
  }
  moraleAdd(g, -18);
  log(g, `${nm(id)} 사망 (${why}).`);
  for (const o of members(g)) if (o !== id) relAdd(g, o, { affection: -2 });
  return [N(`${nm(id)}${why === "감염" ? "" : `, ${why}(으)로`} 끝내 눈을 감았다. 죽음은 돌아오지 않는다.`, "dark"), ST([`🕯️ ${first(id)} 사망 · 사기 −18`], "bad")];
}

/* ---------- 낮 ---------- */
export function resolveDay(g: G): Episode[] {
  const eps: Episode[] = [];
  const day: Panel[] = [];
  const order: ActKind[] = ["craft", "fortify", "tend", "teach", "rest", "watch", "radio", "scout", "visit", "explore"];
  const ms = members(g);
  for (const kind of order) {
    for (const id of ms) {
      if (!alive(g, id)) continue;
      for (const a of g.plan[id] || []) {
        if (a.kind !== kind) continue;
        if (kind === "explore") eps.push(explore(g, id, a.zone || "downtown"));
        else if (kind === "visit") eps.push(visit(g, id, a));
        else day.push(...simpleAct(g, id, a));
        if (g.over) return eps;
      }
    }
  }
  if (day.length) eps.unshift({ key: "day", title: `${g.day}일째 낮`, tag: "벙커 안", panels: day });
  // 약속 기한 확인
  for (const l of g.ledger) {
    if (l.due !== undefined && !l.done && l.due < g.day && l.who) {
      l.done = true;
      relAdd(g, l.who, { trust: -30 });
      g.rep -= 10;
      eps.push({ key: "broken", title: "지키지 못한 약속", panels: [T(l.who, `약속했잖아. "${l.t}"… 잊은 거야?`, "angry"), ST([`${first(l.who)} 신뢰 −30 · 평판 −10`], "bad")] });
    }
  }
  eps.push(...eveningEvents(g));
  g.phase = "night";
  return eps;
}

export function simpleAct(g: G, id: CharId, a: Plan): Panel[] {
  const out: Panel[] = [];
  const p = g.people[id];
  switch (a.kind) {
    case "craft": {
      const r = RECIPES.find((x) => x.id === a.recipe);
      if (!r) break;
      const ok = recipeOk(g, r);
      if (!ok.ok) { out.push(ST([`🔧 ${first(id)}: ${r.name} 실패 — ${ok.why}`], "bad")); break; }
      const lines = gain(g, Object.fromEntries(Object.entries(recipeCost(g, r)).map(([k, v]) => [k, -(v as number)])));
      lines.push(...craftEffect(g, r.id));
      g.noise += r.noise;
      bump(g, "crafts");
      out.push(X(r.noise >= 2 ? "쾅 쾅 쾅" : "끼익… 딸깍", "bunker", `${first(id)} · ${r.name}`));
      out.push(ST([`🔧 ${r.name} 완성!`, ...lines], "good"));
      log(g, `${first(id)}${id === g.player ? "" : "이(가)"} ${r.name}을(를) 만들었다.`);
      break;
    }
    case "fortify": {
      if (g.res.parts < 1) { out.push(ST([`🧱 ${first(id)}: 부품이 없어 보강을 못 했다`], "bad")); break; }
      g.res.parts -= 1;
      const d = 1 + (skillLv(g, id, "mechanic") + skillLv(g, id, "metal") > 0 ? 1 : 0);
      g.defense += d;
      g.noise += 1;
      out.push(ST([`🧱 ${first(id)} 방어 보강 · 방어 +${d} (부품 −1)`], "good"));
      break;
    }
    case "tend": {
      const lines: string[] = [];
      if (g.built.hydro && g.hydroAge >= 4) lines.push(...gain(g, { food: 1 }));
      if (g.built.purifier) lines.push(...gain(g, { water: 1 }));
      if (!lines.length) { moraleAdd(g, 1); out.push(ST([`🧹 ${first(id)} 벙커 청소·정리 (사기 +1)`])); }
      else out.push(ST([`🌱 ${first(id)} 재배실·정화기 돌보기`, ...lines], "good"));
      break;
    }
    case "rest": {
      p.hp = clamp(p.hp + 15, 0, 100);
      if (p.injured > 0) p.injured -= 1;
      moraleAdd(g, 1);
      out.push(ST([`🛏️ ${first(id)} 휴식 · 체력 +15`]));
      break;
    }
    case "teach": {
      const st = a.target;
      const sk = a.skill;
      if (!st || !sk || !alive(g, st)) break;
      const L = skillLv(g, id, sk);
      const cur = skillLv(g, st, sk);
      if (L < 2 || cur >= L - 1) { out.push(ST([`📖 ${first(id)}: 더 가르칠 게 없다`])); break; }
      g.people[st].skills[sk] = L - 1;
      bump(g, "teach");
      if (id === g.player) relAdd(g, st, { affection: 8, trust: 4 });
      else relAdd(g, id, { affection: 3 });
      out.push({ k: "duo", a: id, ea: "smile", b: st, eb: "neutral", text: `${SKILL_LABEL[sk]}, 이렇게 하는 거야.`, who: "a", bg: "warm" });
      out.push(ST([`📖 ${first(st)}: ${SKILL_LABEL[sk]} ${["", "초급", "숙련", "전문"][L - 1]} 카드 획득`], "good"));
      log(g, `${first(id)}이(가) ${first(st)}에게 ${SKILL_LABEL[sk]}을(를) 가르쳤다.`);
      break;
    }
    case "watch": {
      const t = a.target;
      if (!t || !alive(g, t)) break;
      const band = pressureBand(g, t);
      g.flags["watched_" + t] = g.day;
      const msg = band === "위험" ? `${first(t)}의 눈빛이 심상치 않다. 무언가 꾸미고 있다.` : band === "불안" ? `${first(t)}, 요즘 불안해 보인다. 불만이 쌓이는 중.` : `${first(t)}에게서 별다른 낌새는 없었다.`;
      g.people[t].clues.unshift(`[${g.day}일 감시] ${msg}`);
      if (band !== "평온" && chance(g, 0.3)) { relAdd(g, t, { trust: -8 }); out.push(TH(t, "…날 감시하는 건가?", "angry")); }
      out.push(ST([`👁️ ${first(id)} → ${first(t)} 감시: ${band}`, msg], band === "위험" ? "bad" : "info"));
      break;
    }
    case "radio": {
      if (!g.built.radio) { out.push(ST(["📻 무전기가 없다"], "bad")); break; }
      if (g.res.fuel <= 0) { out.push(ST(["📻 전기가 없어 무전기가 먹통이다"], "bad")); break; }
      out.push(...radio(g, id, a.target));
      break;
    }
    case "scout": {
      const cand = NEAR.filter((c) => g.people[c].stage === "unknown" && c !== g.player);
      if (cand.length && chance(g, 0.7)) {
        const c = pick(g, cand);
        out.push(...meet(g, c));
      } else {
        const lines = gain(g, chance(g, 0.5) ? { food: ri(g, 0, 1), parts: ri(g, 0, 1) } : { water: ri(g, 0, 1) });
        out.push(SC("door", `${first(id)}, 딥홈 B단지 복도를 둘러봤다. 빈 벙커 몇 곳.`), ST(lines.length ? lines : ["아무것도 없었다"]));
      }
      break;
    }
    default:
  }
  return out;
}

function craftEffect(g: G, id: string): string[] {
  switch (id) {
    case "bandage": return gain(g, { meds: 1 });
    case "trap": g.defense += 1; g.built.trap = (g.built.trap || 0) + 1; return ["🪤 덫 +1 · 방어 +1"];
    case "mask": g.masks += 1; return ["😷 마스크 +1"];
    case "door": g.defense += 2; return ["🚪 방어 +2"];
    case "filter": return gain(g, { filter: 1 });
    case "fuel": return gain(g, { fuel: 4 });
    case "pills": return gain(g, { meds: 2 });
    case "smoke": g.smoke += 1; return ["💨 연막탄 +1"];
    case "weapon": g.weapon += 1; return ["🗡️ 무기 +1"];
    case "fence": g.built.fence = 1; g.defense += 3; return ["⚡ 전기 울타리 · 방어 +3"];
    case "hydro": g.built.hydro = 1; g.hydroAge = 0; return ["🌱 수경재배 선반 설치 (4일 뒤부터 수확)"];
    default: g.built[id] = 1; return [`🏗️ ${RECIPES.find((r) => r.id === id)?.name} 설치`];
  }
}

/* ---------- 만남 ---------- */
export function meet(g: G, c: CharId): Panel[] {
  const p = g.people[c];
  if (p.stage === "unknown") p.stage = "stranger";
  p.met = true;
  relAdd(g, c, { trust: Math.round(g.rep / 4) });
  log(g, `${nm(c)}(${CHARS[c].job})을(를) 만났다.`);
  const intro: Record<CharId, Panel[]> = {
    taesan: [X("쾅! 쾅!", "door"), T("taesan", "옆 벙커 소방관 강태산입니다. 다친 데 없어요? 필요하면 부르세요.", "neutral")],
    harin: [SC("door", "문 틈으로 은은한 향수 냄새가 났다."), T("harin", "…서하린이에요. 혹시 연구단지 쪽에서 온 사람, 본 적 없어요?", "sad")],
    doyun: [SC("door", "인터폰이 지직거렸다."), T("doyun", "한도윤. 엔지니어입니다. 이 단지 벙커들, 전부 같은 회사 잠금장치 쓰는 거 아세요?", "sly")],
    eunbi: [T("eunbi", "어머, 이웃이다! 차은비예요. 우리 서로 도우면서 살아요~ 물론, 공짜는 없지만?", "smile")],
    jun: [SC("vent", "환기구 쪽에서 덜그럭 소리."), T("jun", "…저 나쁜 애 아니에요. 엄마 찾으러 다니는 거예요.", "sad")],
    sera: [T("sera", "윤세라예요. 의사였어요. 아픈 분 있으면 언제든 오세요. 약은… 조금 있어요.", "smile")],
    malsun: [SC("farm", "비닐하우스 사이로 연기가 피어올랐다."), T("malsun", "어이구, 젊은이. 배고프제? 일단 앉아라. 오말순이다.", "smile")],
    miran: [SC("radio", "무너진 방송국 지하에서 불빛."), T("miran", "기자 장미란입니다. 당신 이야기, 방송에 내도 되죠?", "neutral")],
    marco: [SC("port", "녹슨 화물선 갑판 위."), T("marco", "마르코 실바. 이 배의 선장이었소. 거래라면 공정하게 합시다.", "neutral")],
    mujeok: [T("mujeok", "백무혁이다. 기억해 둬.", "sly")],
    namgung: [T("namgung", "회색은 심판의 색입니다. 형제여.", "smile")],
  };
  return intro[c] || [];
}

/* ---------- 무전 ---------- */
export function radio(g: G, id: CharId, target?: CharId): Panel[] {
  const far: CharId[] = ["miran", "malsun", "marco"].filter((c) => c !== g.player) as CharId[];
  if (!target || !g.people[target]?.met) {
    const c = far.find((x) => !g.people[x].met);
    if (!c) return [ST(["📻 잡히는 주파수가 없다"])];
    const out: Panel[] = [X("치지직…", "radio", "주파수 탐색")];
    out.push(...meet(g, c));
    out.push(ST([`📻 ${first(c)}와(과) 연결됨 — 이제 '무전'으로 연락할 수 있다`], "good"));
    return out;
  }
  const p = g.people[target];
  relAdd(g, target, { affection: 4, trust: 4 });
  const out: Panel[] = [X("치직—", "radio"), T(target, pick(g, RADIO_LINES[target] || ["…들려요?"]), "neutral", "radio")];
  if (target === "marco" && p.trust >= 20 && !g.flags.portOpen) {
    g.flags.portOpen = 1;
    out.push(T("marco", "좋소. 항구 화물창고 문을 열어 두지. 와서 필요한 걸 가져가시오.", "smile", "port"), ST(["⚓ 강변 항구가 열렸다!"], "good"));
  }
  if (target === "malsun" && p.trust >= 15 && !g.flags.malsunGift) {
    g.flags.malsunGift = 1;
    out.push(T("malsun", "씨앗 좀 보내 주꾸마. 키워서 묵어라.", "smile"), ST([...gain(g, { food: 3 }), "🌱 씨앗 (수경재배 수확 +)"], "good"));
    g.flags.seeds = 1;
  }
  if (target === "miran" && p.trust >= 15) { g.rep += 3; out.push(ST(["📡 미란의 방송에 우리 벙커 이야기가 나갔다 · 평판 +3"], "good")); }
  out.push(ST([`${first(target)} 신뢰·호감 +4`]));
  return out;
}
const RADIO_LINES: Partial<Record<CharId, string[]>> = {
  miran: ["오늘도 살아 있으셨군요. 도심 쪽 공허체가 늘었어요.", "철거반 트럭이 산업단지로 들어가는 걸 봤어요.", "정화회라는 사람들, 조심하세요. 사람을 모으고 있어요."],
  malsun: ["밥은 묵었나? 니 목소리 들으니 좋다.", "저수지 물은 아직 깨끗하다. 걱정 마라.", "마을 사람들 다 잘 있다. 니도 버텨라."],
  marco: ["항구는 조용하오. 엔진만 고치면 떠날 수도 있지.", "공정한 거래는 사람을 살리오.", "연료가 귀하오. 낭비 마시오."],
};

/* ---------- 방문 (관계 행동) ---------- */
function npcWant(p: Person): ResKey {
  const ks: ResKey[] = ["food", "water", "meds", "parts", "fuel"];
  return ks.reduce((a, b) => (p.stock[a] <= p.stock[b] ? a : b));
}

export function tradeOdds(g: G, who: CharId, target: CharId, give: [ResKey, number], get: [ResKey, number]): number {
  const p = g.people[target];
  const want = npcWant(p);
  const giveV = RES_VALUE[give[0]] * give[1] * (give[0] === want ? 1.6 : 1);
  const scarce = p.stock[get[0]] <= get[1] * 2 ? 1.4 : 1;
  const getV = RES_VALUE[get[0]] * get[1] * scarce;
  const greed = 1.15 - p.trust / 250 - skillLv(g, who, "negotiate") * 0.08 - (who === "harin" ? 0.06 : 0);
  return giveV / (getV * greed);
}

export function visit(g: G, who: CharId, a: Plan): Episode {
  const t = a.target as CharId;
  const p = g.people[t];
  const c = CHARS[t];
  const bg = c.far ? (c.far === "port" ? "port" : c.far === "farm" ? "farm" : "city") : "door";
  const panels: Panel[] = [];
  const title = `${first(who)} → ${nm(t)}`;
  if (!alive(g, t) || p.stage === "gone") return { key: "v", title, panels: [ST([`${first(t)}의 벙커는 비어 있었다.`])] };
  if (!p.met) panels.push(...meet(g, t));
  if (p.stage === "enemy" && a.sub !== "threaten") {
    panels.push(X("철컥!", "door"), T(t, "꺼져. 다시 오면 가만 안 둬.", "angry"), ST(["문은 열리지 않았다"], "bad"));
    return { key: "v", title, panels };
  }
  const sub = a.sub || "talk";
  switch (sub) {
    case "talk": {
      const aff = 3 + Math.round(stat(who, "cha") / 2);
      relAdd(g, t, { affection: aff, trust: 2 + (g.rep > 20 ? 2 : 0) });
      p.wants = npcWant(p);
      panels.push({ k: "duo", a: who, ea: "smile", b: t, eb: p.affection > 40 ? "smile" : "neutral", text: pick(g, TALK[t] || ["…"]), who: "b", bg });
      panels.push(ST([`${first(t)} 호감 +${aff}`, `요즘 ${RES_LABEL[p.wants]}이(가) 모자라 보인다`]));
      if (p.stage === "stranger" && p.affection >= 25) p.stage = "trader";
      break;
    }
    case "trade": {
      const give = a.give, get = a.get;
      if (!give || !get) break;
      if (g.res[give[0]] < give[1]) { panels.push(ST([`줄 ${RES_LABEL[give[0]]}이(가) 모자랐다`], "bad")); break; }
      if (p.stock[get[0]] < get[1]) { panels.push(T(t, `${RES_LABEL[get[0]]}? 우리도 그만큼은 없어.`, "sad", bg)); break; }
      const odds = tradeOdds(g, who, t, give, get);
      if (odds >= 1) {
        let n2 = get[1];
        const cheat = c.betray >= 45 && p.trust < 25 && chance(g, 0.35);
        if (cheat) n2 = Math.max(0, Math.floor(get[1] / 2));
        g.res[give[0]] -= give[1];
        p.stock[give[0]] += give[1];
        p.stock[get[0]] -= get[1];
        g.res[get[0]] += n2;
        relAdd(g, t, { trust: 4, affection: 2 });
        if (p.stage === "stranger") p.stage = "trader";
        bump(g, "trades");
        panels.push({ k: "duo", a: who, ea: "neutral", b: t, eb: "smile", text: "좋아, 거래 성립.", who: "b", bg });
        panels.push(ST([`${RES_LABEL[give[0]]} −${give[1]} → ${RES_LABEL[get[0]]} +${n2}`], "good"));
        if (cheat) {
          panels.push(X("…?", "dark"), N(`돌아와서 상자를 열어 보니 절반은 돌덩이였다. ${first(t)}에게 속았다.`, "dark"));
          log(g, `${nm(t)}과(와) 거래하다 속았다.`);
          p.clues.unshift(`[${g.day}일] 거래에서 물건을 절반만 줬다.`);
        }
      } else {
        relAdd(g, t, { affection: -1 });
        panels.push(T(t, odds > 0.75 ? "조금만 더 얹어 봐. 그럼 생각해 볼게." : "장난해? 그걸로는 안 되지.", odds > 0.75 ? "sly" : "angry", bg), ST(["거래 실패"], "bad"));
      }
      break;
    }
    case "share": {
      const give = a.give || ["food", 1];
      if (g.res[give[0]] < give[1]) { panels.push(ST(["나눌 물자가 모자랐다"], "bad")); break; }
      g.res[give[0]] -= give[1];
      p.stock[give[0]] += give[1];
      const v = RES_VALUE[give[0]] * give[1];
      const bonus = p.hungry >= 1 ? 10 : 0;
      relAdd(g, t, { affection: 6 + v + bonus, trust: 5 + Math.round(v / 2) });
      g.rep += 3;
      bump(g, "shares");
      if (p.stage === "stranger") p.stage = "trader";
      panels.push({ k: "duo", a: who, ea: "smile", b: t, eb: bonus ? "sad" : "smile", text: bonus ? "고마워요… 정말, 이 은혜 안 잊을게요." : "이걸… 그냥 주는 거예요?", who: "b", bg: "warm" });
      panels.push(ST([`${RES_LABEL[give[0]]} −${give[1]}`, `${first(t)} 호감 +${6 + v + bonus} · 신뢰 +${5 + Math.round(v / 2)} · 평판 +3`], "good"));
      break;
    }
    case "info": {
      if (p.trust < 10) { panels.push(T(t, "그런 걸 왜 당신한테 말해야 하죠?", "sly", bg), ST(["신뢰 10 이상 필요"], "bad")); break; }
      const lie = c.betray >= 50 && p.trust < 30 && chance(g, 0.4);
      const zones: ZoneId[] = ["downtown", "industry", "farm", "bio"];
      const z = pick(g, zones);
      const secretsOf = (Object.keys(CLUES) as CharId[]).filter((x) => x !== t && x !== g.player && g.people[x].met && alive(g, x));
      if (!g.flags.keyRumor && chance(g, 0.4)) {
        g.flags.keyRumor = 1;
        panels.push(T(t, "딥홈 경비팀이 모든 벙커를 여는 마스터키를 갖고 있었대요. 그 사람들… 아직 살아 있어요.", "neutral", bg), ST(["🔑 마스터키 소문을 들었다 (잠금장치 교체를 생각해 보자)"]));
      } else if (secretsOf.length && chance(g, 0.5)) {
        const x = pick(g, secretsOf);
        const s = lie ? `${first(x)}? 그 사람, 철거반한테 우리 위치를 팔았대요.` : SECRET[x] || `${first(x)}, 생각보다 위험한 사람이에요.`;
        panels.push(T(t, s, lie ? "sly" : "neutral", bg));
        g.people[x].clues.unshift(`[${g.day}일 ${first(t)}의 말] ${s}${lie ? "" : ""}`);
        panels.push(ST([`🗂️ ${first(x)}에 대한 정보를 얻었다${lie ? " (사실일까?)" : ""}`]));
      } else {
        g.flags["stash_" + z] = lie ? -1 : 1;
        panels.push(T(t, `${ZONES[z].name}에 아무도 모르는 창고가 있어요. 거기 물자가 꽤 있죠.`, lie ? "sly" : "neutral", bg), ST([`🗺️ ${ZONES[z].name} 숨은 창고 정보 (다음 탐사 때 확인)`]));
      }
      relAdd(g, t, { trust: 2 });
      break;
    }
    case "pact": {
      if (p.stage === "ally") { panels.push(ST(["이미 동맹이다"])); break; }
      if (p.trust < 25 || p.affection < 30) {
        panels.push(T(t, "동맹? 우린 아직 그 정도 사이는 아닌 것 같은데요.", "neutral", bg), ST([`신뢰 25·호감 30 이상 필요 (지금 ${p.trust}·${p.affection})`], "bad"));
        break;
      }
      p.stage = "ally";
      bump(g, "pacts");
      g.ledger.push({ d: g.day, who: t, t: `${nm(t)}과(와) 상호 방위 약속 — 습격 때 서로 돕는다`, kind: "pact" });
      panels.push({ k: "duo", a: who, ea: "neutral", b: t, eb: "smile", text: "좋아요. 위급하면 서로 달려가는 거예요. 장부에 적어 둬요.", who: "b", bg: "warm" }, ST([`🤝 ${first(t)}과(와) 동맹! (습격 때 지원)`], "good"));
      log(g, `${nm(t)}과(와) 동맹을 맺었다.`);
      break;
    }
    case "recruit": {
      if (members(g).length >= g.cap) { panels.push(ST([`벙커가 꽉 찼다 (${g.cap}명)`], "bad")); break; }
      if (c.far) { panels.push(T(t, "내 사람들을 두고 갈 순 없소. 대신 무전으로는 언제든.", "neutral", bg)); break; }
      const ok = p.stage === "ally" || (p.hungry >= 2 && p.trust >= -5) || (p.affection >= 50 && p.trust >= 20) || (t === "jun" && p.trust >= 0);
      if (!ok) { panels.push(T(t, "같이 살자고요? …아직은 내 벙커가 편해요.", "neutral", bg), ST(["동맹이거나, 아주 가까워야 함 (또는 상대가 굶주릴 때)"], "bad")); break; }
      p.stage = "member";
      const brought = fmtRes(p.stock);
      for (const k of Object.keys(p.stock) as ResKey[]) { g.res[k] += p.stock[k]; p.stock[k] = 0; }
      g.ration[t] = 1;
      bump(g, "recruits");
      panels.push(X("철컥", "door", "문이 열렸다"), T(t, RECRUIT_LINE[t] || "잘 부탁해요.", "smile", "warm"), ST([`🏠 ${first(t)}, 공동체 구성원이 되다`, ...(brought.length ? ["가져온 물자:", ...brought] : [])], "good"));
      log(g, `${nm(t)}이(가) 벙커에 합류했다.`);
      break;
    }
    case "threaten": {
      const mine = stat(who, "str") + g.weapon * 2 + members(g).length * 1.5 + ri(g, 0, 6);
      const theirs = stat(t, "wil") + stat(t, "str") / 2 + (p.stage === "ally" ? 2 : 0) + ri(g, 0, 6);
      bump(g, "threats");
      g.rep -= 12;
      if (mine >= theirs) {
        const k = (["food", "meds", "water", "parts", "fuel", "gold"] as ResKey[]).reduce((a2, b) => (p.stock[a2] >= p.stock[b] ? a2 : b));
        const n = Math.max(1, Math.floor(p.stock[k] / 2));
        p.stock[k] -= n;
        g.res[k] += n;
        relAdd(g, t, { fear: 25, affection: -20, trust: -15 });
        panels.push(X("쾅!", "red", `${first(who)}이(가) 문을 걷어찼다`), T(t, "…가져가. 가져가라고!", "shock", "red"), ST([`${RES_LABEL[k]} +${n}`, `${first(t)} 두려움 +25 · 호감 −20 · 신뢰 −15 · 평판 −12`], "bad"));
      } else {
        g.people[who].hp = clamp(g.people[who].hp - 15, 0, 100);
        relAdd(g, t, { affection: -20, trust: -25 });
        panels.push(X("퍽!", "red"), T(t, "누굴 협박해? 꺼져!", "angry", "red"), ST([`위협 실패 · ${first(who)} 체력 −15 · 신뢰 −25`], "bad"));
      }
      break;
    }
    case "betray": {
      const took: Partial<Res> = {};
      for (const k of Object.keys(p.stock) as ResKey[]) { const n = Math.floor(p.stock[k] * 0.6); if (n > 0) { took[k] = n; p.stock[k] -= n; g.res[k] += n; } }
      p.stage = "enemy";
      p.trust = -100;
      p.affection = 0;
      g.rep -= 35;
      bump(g, "betrayals");
      panels.push(T(t, "…들어와요. 오늘은 무슨 일로—", "smile", bg), X("푹", "red"), T(t, "너… 너를 믿었는데…!", "hurt", "red"), ST(["배신했다. 동맹의 창고를 털었다.", ...fmtRes(took), "평판 −35 · 소문이 지역 전체에 퍼진다"], "bad"));
      log(g, `${nm(t)}을(를) 배신했다.`);
      break;
    }
  }
  return { key: "v", title, tag: "방문", panels };
}

const TALK: Partial<Record<CharId, string[]>> = {
  taesan: ["불 끄러 들어갔다가 사람 꺼내는 게 일이었어요. 지금도 똑같아요.", "무서운 건 공허체가 아니에요. 서로를 버리는 거지.", "밥은 제때 먹어요. 쓰러지면 아무도 못 지켜요."],
  harin: ["동생 이름은 서하준이에요. 연구단지 인턴이었어요.", "카메라 앞에서 웃는 건 잘해요. 지금도 웃어야 살 수 있다면, 웃죠.", "보존식이요? …생각보다 소문이 빠르네요."],
  doyun: ["이 단지 잠금장치, 펌웨어가 다 똑같아요. 무서운 일이죠.", "공동체요? 결국 누가 규칙을 정하느냐의 문제예요.", "무전기 하나면 판이 바뀌어요."],
  eunbi: ["사람은 다 계산해요. 난 그걸 숨기지 않을 뿐이고.", "귀금속이요? 세상 끝나도 반짝이는 건 반짝이잖아?", "철거반 사람들도 나름 말이 통하더라~"],
  jun: ["엄마가 '움직이지 말고 기다려' 그랬는데… 너무 오래 기다렸어요.", "환기구 안은 다 이어져 있어요. 비밀이에요.", "아저씨(언니)는 안 무서워요."],
  sera: ["잠은 잘 자요? 못 자면 말해요. 약이 있으니까.", "리제나… 아니, 아무것도 아니에요.", "사람 마음도 결국 화학이에요."],
  malsun: ["땅은 거짓말 안 한다. 사람이 하지.", "된장 한 숟갈이면 국이 된다.", "우리 마을 애들, 다 내 손주 같다."],
  miran: ["진실은 늦게 와도 와요.", "청림시 사람들, 생각보다 많이 살아 있어요.", "누가 이 재앙을 만들었는지, 난 끝까지 파낼 거예요."],
  marco: ["바다는 공평하오. 누구든 삼키지.", "엔진만 살리면, 이 강은 바다로 이어지오.", "몫을 속이는 자는 배에서 내리게 했소."],
};
const SECRET: Partial<Record<CharId, string>> = {
  eunbi: "차은비요? 재앙 전에 보험 사기로 수배 중이었대요.",
  doyun: "한도윤은 단지 잠금장치를 해킹할 줄 알아요. 마음만 먹으면 어느 문이든.",
  sera: "윤세라, 리제나 임상 책임자 명단에 이름이 있었대요.",
  harin: "서하린 동생이 연구단지에서 마지막으로 목격됐대요.",
  taesan: "강태산은 재앙 첫날, 구하지 못한 아이 때문에 아직도 잠을 못 잔대요.",
  jun: "그 꼬마, 환기구로 이 집 저 집 다 들락거려요.",
};
const RECRUIT_LINE: Partial<Record<CharId, string>> = {
  taesan: "좋아요. 이 벙커 사람들, 내가 지킵니다.",
  harin: "같이 살아요. 대신… 동생 찾는 거, 도와줘요.",
  doyun: "규칙부터 정하죠. 효율적으로.",
  eunbi: "탁월한 선택이야. 후회 안 할걸? …아마도.",
  jun: "진짜요? 저 여기 있어도 돼요?",
  sera: "의사가 필요했잖아요. 잘 왔어요.",
};

/* ---------- 탐사 ---------- */
function explore(g: G, who: CharId, z: ZoneId): Episode {
  const zd = ZONES[z];
  const p = g.people[who];
  const panels: Panel[] = [];
  const sceneOf: Record<ZoneId, Panel> = {
    downtown: SC("city", `${zd.name}. 무너진 백화점 간판 아래로 바람이 분다.`),
    bio: SC("lab", `${zd.name}. 회색 포자가 안개처럼 깔려 있다.`),
    industry: SC("factory", `${zd.name}. 멀리서 중장비 소리가 들린다.`),
    farm: SC("farm", `${zd.name}. 찢어진 비닐하우스가 펄럭인다.`),
    armory: SC("armory", `${zd.name}. 철조망 너머 경고등이 깜빡인다.`),
    port: SC("port", `${zd.name}. 녹슨 크레인이 하늘을 가른다.`),
  };
  panels.push(sceneOf[z]);
  bump(g, "explores");
  bump(g, "ex_" + z);
  let mult = 1;
  // 조우
  const enc = zd.enc + (g.day > 20 ? 0.08 : 0) + (g.day > 30 ? 0.06 : 0);
  if (chance(g, enc)) {
    const raiders = z === "industry" && chance(g, 0.5);
    const robot = z === "armory";
    let power = stat(who, "str") + g.weapon * 2 + skillLv(g, who, "tactics") * 2 + skillLv(g, who, "shooting") * 2 + ri(g, 0, 6) - (p.injured ? 3 : 0);
    if (g.res.ammo > 0) { power += 3; g.res.ammo -= 1; }
    const threat = zd.threat + Math.floor(g.day / 6) + ri(g, 0, 4) + (g.day > 30 ? 3 : 0);
    const foe = raiders ? "철거반 패거리" : robot ? "경비 로봇" : g.day > 30 ? "빠른 공허체" : "공허체 무리";
    panels.push(X(raiders ? "부릉— 부르릉" : robot ? "삐— 침입자 확인" : "그르르르…", "red", `${foe}와(과) 마주쳤다!`));
    g.noise += 2;
    if (power >= threat) {
      panels.push(X("콰직!", "red"), T(who, raiders ? "길 비켜. 다음엔 안 봐준다." : "…지나간다.", "angry", "red"), ST([`⚔️ ${foe}를 물리쳤다 (힘 ${power} vs 위협 ${threat})`], "good"));
      if (raiders) { g.res.ammo += ri(g, 0, 2); g.flags.raidersBeaten = (g.flags.raidersBeaten || 0) + 1; }
    } else if (g.smoke > 0) {
      g.smoke -= 1;
      mult = 0.5;
      panels.push(X("푸슉—", "dark", "연막탄!"), ST([`💨 연막탄으로 빠져나왔다 · 전리품 절반`]));
    } else {
      const dmg = ri(g, 20, 40);
      p.hp = clamp(p.hp - dmg, 0, 100);
      p.injured = 3;
      mult = 0.5;
      panels.push(X("크악!", "red"), T(who, "윽…! 물러나!", "hurt", "red"));
      const lines = [`🩸 ${first(who)} 부상 · 체력 −${dmg}`];
      if (!raiders && !robot && chance(g, 0.28) && p.infected < 0) { p.infected = 0; lines.push(`☣️ 물렸다… 감염! (사흘 안에 약으로 치료)`); }
      panels.push(ST(lines, "bad"));
      if (p.hp <= 0) { panels.push(...die(g, who, "부상")); return { key: "ex", title: `${zd.name} 탐사`, tag: first(who), panels }; }
    }
  }
  // 포자
  if (zd.spore > 0 && p.infected < 0) {
    if (g.masks > 0) {
      if (chance(g, zd.spore)) panels.push(ST(["😷 마스크 덕에 포자를 막았다"]));
      if (chance(g, 0.15)) { g.masks -= 1; panels.push(ST(["😷 마스크 필터가 찢어졌다 (마스크 −1)"], "bad")); }
    } else if (chance(g, zd.spore)) {
      p.infected = 0;
      panels.push(SC("spore", "회색 가루를 들이마셨다. 목이 따끔거린다."), ST(["☣️ 포자 감염! (사흘 안에 약으로 치료)"], "bad"));
    }
  }
  // 전리품
  const stash = g.flags["stash_" + z];
  const loot: Partial<Res> = {};
  for (const k of Object.keys(zd.loot) as ResKey[]) {
    const [lo, hi] = zd.loot[k] as [number, number];
    let n = ri(g, lo, hi) + (stat(who, "int") >= 8 && chance(g, 0.5) ? 1 : 0);
    if (stash === 1) n += Math.ceil(hi / 2);
    n = Math.floor(n * mult);
    if (n > 0) loot[k] = n;
  }
  if (stash === 1) panels.push(N("들은 대로 숨은 창고가 있었다!", "warm"));
  if (stash === -1) panels.push(N("숨은 창고라던 곳은… 텅 비어 있었다. 거짓 정보였다.", "dark"));
  if (stash) delete g.flags["stash_" + z];
  const lines = gain(g, loot);
  panels.push(ST(lines.length ? ["🎒 가져온 것", ...lines] : ["빈손으로 돌아왔다"], lines.length ? "good" : "info"));
  // 책
  if (chance(g, 0.24)) {
    const sk = pick(g, zd.books);
    if (skillLv(g, who, sk) < 1) {
      p.skills[sk] = 1;
      panels.push(SC("storage", `먼지 쌓인 『${BOOK_NAME[sk] || SKILL_LABEL[sk]}』을 찾았다.`), ST([`📘 ${first(who)}: ${SKILL_LABEL[sk]} 초급 카드 획득`], "good"));
    }
  }
  panels.push(...zoneStory(g, who, z));
  log(g, `${first(who)}, ${zd.name} 탐사.`);
  return { key: "ex", title: `${zd.name} 탐사`, tag: first(who), panels };
}

/** 구역에서 만나는 사람·이어지는 이야기 */
export function zoneStory(g: G, who: CharId, z: ZoneId): Panel[] {
  const panels: Panel[] = [];
  // 이 구역에서 만나는 사람
  if (z === "farm" && g.player !== "malsun" && !g.people.malsun.met) panels.push(...meet(g, "malsun"));
  if (z === "downtown" && g.day >= 3 && g.player !== "miran" && !g.people.miran.met && chance(g, 0.6)) panels.push(...meet(g, "miran"));
  if (z === "port" && g.player !== "marco" && !g.people.marco.met) panels.push(...meet(g, "marco"));
  if (z === "bio" && g.flags.brotherQuest === 1 && (who === "harin" || g.people.harin.stage === "member" || g.people.harin.stage === "ally")) {
    g.flags.brotherQuest = 2;
    relAdd(g, "harin", { affection: 25, trust: 20 });
    g.flags.seraSuspect = 1;
    panels.push(SC("lab", "실험동 사물함에 '서하준' 이름표. 안에는 메모 한 장."), N("「윤 박사님이 리제나 부작용 보고서를 파기하라고 했다. 나는 복사본을 숨긴다.」", "white"), ST(["📄 하린의 동생 단서 + 윤세라의 비밀을 알게 됐다", "하린 호감 +25 · 신뢰 +20"], "good"));
    log(g, "연구단지에서 서하준의 메모를 찾았다. 윤세라가 리제나와 관련이 있다.");
  }
  if (z === "downtown" && g.flags.junQuest === 1) {
    g.flags.junQuest = 2;
    relAdd(g, "jun", { affection: 30, trust: 20 });
    g.flags.portHint = 1;
    panels.push(SC("city", "7동 1203호. 현관문에 크레파스 쪽지가 붙어 있었다."), N("「준아, 엄마 아빠는 항구 화물선으로 간다. 꼭 다시 만나자.」", "white"), ST(["📝 준이 부모의 흔적 · 준 호감 +30", "⚓ 강변 항구에 단서가 있다"], "good"));
    log(g, "준이 부모가 항구 화물선으로 피난했다는 쪽지를 찾았다.");
  }
  if (g.day > 30 && z === "bio") panels.push(N("포자가 짙다. 오래 있을 곳이 못 된다.", "spore"));
  return panels;
}

/* ---------- 밤 ---------- */
export function nightPower(g: G): { power: number; parts: string[] } {
  const ms = members(g).filter((id) => alive(g, id));
  const strSum = ms.reduce((s, id) => s + stat(id, "str") * (g.people[id].injured ? 0.5 : 1), 0);
  const allies = (Object.keys(g.people) as CharId[]).filter((id) => g.people[id].stage === "ally" && !CHARS[id].far);
  const guards = g.night.guards.filter((id) => alive(g, id)).length;
  const parts = [`방어 ${g.defense}×2`, `사람 힘 ${Math.round(strSum / 2)}`, `무기 ${g.weapon}×3`];
  let power = g.defense * 2 + strSum / 2 + g.weapon * 3 + guards * 3 + allies.length * 4 + bestSkill(g, "tactics") * 2;
  if (guards) parts.push(`보초 ${guards}×3`);
  if (allies.length) parts.push(`동맹 ${allies.length}×4`);
  if (g.res.ammo > 0) { const a = Math.min(3, g.res.ammo); power += a * 2; parts.push(`탄약 ${a}×2`); }
  return { power: Math.round(power), parts };
}

function fightNight(g: G, kind: "raid" | "horde" | "purity", base: number): Panel[] {
  const out: Panel[] = [];
  const { power: p0, parts } = nightPower(g);
  const roll = ri(g, 0, 8);
  const power = p0 + roll;
  const allies = (Object.keys(g.people) as CharId[]).filter((id) => g.people[id].stage === "ally" && !CHARS[id].far);
  if (g.res.ammo > 0) g.res.ammo -= Math.min(3, g.res.ammo);
  const threat = base + ri(g, 0, 6);
  if (kind === "raid") out.push(SC("raid", "헤드라이트 불빛이 벙커 입구를 비췄다."), X("쿠웅—!", "red", "철거반 습격"), T("mujeok", "문 열어. 아니면 문짝째 뜯는다.", "sly", "red"));
  else if (kind === "horde") out.push(SC("horde", "소리를 듣고 공허체 떼가 몰려왔다."), X("그르르르르…", "night"));
  else out.push(SC("door", "흰 옷을 입은 사람들이 횃불을 들고 서 있다."), T("namgung", "정화의 시간입니다.", "smile", "night"));
  for (const a of allies) { out.push(T(a, "버텨요! 우리가 왔어요!", "angry", "red")); relAdd(g, a, { affection: 3 }); }
  out.push(ST([`🛡️ 우리 힘 ${power} (${parts.join(" + ")} + 운 ${roll}) vs 위협 ${threat}`]));
  if (g.built.fence && kind === "horde") out.push(X("파지직!", "night", "전기 울타리"));
  const won = power >= threat;
  if (won) {
    moraleAdd(g, 10);
    g.rep += 8;
    g.flags.raidWon = (g.flags.raidWon || 0) + 1;
    out.push(X("막았다!", "warm"), ST([`승리! 사기 +10 · 평판 +8`, ...(kind === "raid" ? gain(g, { ammo: ri(g, 1, 3), parts: ri(g, 1, 3) }) : [])], "good"));
    for (const a of allies) relAdd(g, a, { trust: 6 });
  } else {
    const lose: Partial<Res> = kind === "horde" ? { food: -Math.ceil(g.res.food * 0.15) } : { food: -Math.ceil(g.res.food * 0.45), fuel: -Math.ceil(g.res.fuel * 0.35), parts: -Math.ceil(g.res.parts * 0.5), meds: -Math.ceil(g.res.meds * 0.4) };
    const lines = gain(g, lose);
    g.defense = Math.max(0, g.defense - 2);
    moraleAdd(g, -12);
    out.push(X("콰아앙!", "red", "문이 뚫렸다"));
    const ms = members(g).filter((id) => alive(g, id));
    if (!ms.length) { out.push(ST([`패배…`, ...lines], "bad")); return out; }
    const hurt = pick(g, ms);
    const hp = g.people[hurt];
    hp.hp = clamp(hp.hp - ri(g, 20, 45), 0, 100);
    hp.injured = 3;
    if (kind === "horde" && chance(g, 0.35) && hp.infected < 0) { hp.infected = 0; lines.push(`☣️ ${first(hurt)} 감염`); }
    out.push(ST([`패배… 방어 −2 · 사기 −12`, `🩸 ${first(hurt)} 크게 다침`, ...lines], "bad"));
    if (hp.hp <= 0) out.push(...die(g, hurt, "습격"));
  }
  return out;
}

export function resolveNight(g: G): Episode[] {
  const eps: Episode[] = [];
  const out: Panel[] = [];
  const ms = () => members(g).filter((id) => alive(g, id));
  // 주인공의 밤 행동
  if (g.night.act === "steal" && g.night.target) out.push(...steal(g, g.night.target));
  // 연료·전기
  g.res.fuel = Math.max(0, g.res.fuel - (g.built.solar ? 0.5 : 1));
  const dark = g.res.fuel <= 0;
  if (dark) { moraleAdd(g, -5); out.push(SC("generator", "발전기가 꺼졌다. 환기도, 불빛도 멈췄다."), ST(["⛽ 연료 바닥 · 환기 정지 · 사기 −5"], "bad")); }
  // 필터
  g.filterLife -= 1;
  if (g.filterLife <= 0) {
    if (g.res.filter > 0) { g.res.filter -= 1; g.filterLife = 10; out.push(ST(["🌀 공기 필터를 새것으로 갈았다"])); }
    else g.filterLife = 0;
  }
  const exposed = g.filterLife <= 0 || dark;
  // 포자
  for (const id of ms()) {
    const p = g.people[id];
    if (p.infected >= 0) continue;
    const risk = (exposed ? 0.12 : 0) + (g.night.door === "open" ? 0.04 : 0);
    if (risk && chance(g, risk)) { p.infected = 0; out.push(SC("spore", "환기구 틈으로 회색 가루가 스며들었다."), ST([`☣️ ${first(id)} 포자 감염`], "bad")); }
  }
  if (exposed && !dark) { moraleAdd(g, -3); out.push(ST(["🌀 필터 수명 끝! 밤마다 감염 위험 (사기 −3)"], "bad")); }
  // 감염 진행
  for (const id of ms()) {
    const p = g.people[id];
    if (p.infected < 0) continue;
    if (g.flags["supp_" + id] === g.day) continue;
    p.infected += 1;
    if (p.infected >= 4) {
      if (id === g.player) { out.push(X("…", "dark"), N("눈앞이 회색으로 물든다. 더는 내가 아니다.", "dark")); out.push(...die(g, id, "감염")); eps.push({ key: "night", title: `${g.day}일째 밤`, panels: out }); return eps; }
      out.push(X("크아아아!", "red", `${first(id)}이(가) 공허체로 변했다`));
      const fighter = ms().filter((x) => x !== id).sort((a, b) => stat(b, "str") - stat(a, "str"))[0];
      if (fighter) { const fp = g.people[fighter]; fp.hp = clamp(fp.hp - ri(g, 10, 30), 0, 100); out.push(T(fighter, `${first(id)}… 미안해.`, "hurt", "red")); }
      out.push(...die(g, id, "감염"));
    } else if (p.infected === 3) out.push(ST([`☣️ ${first(id)}의 감염 3일째 — 내일 치료 못 하면 공허체가 된다`], "bad"));
    else if (p.infected === 1) out.push(ST([`☣️ ${first(id)} 감염 진행 중 — 아침에 약으로 치료`], "bad"));
  }
  // 덫
  if (g.built.trap && chance(g, 0.35)) out.push(ST(["🪤 덫에 쥐가 걸렸다…", ...gain(g, { food: 0.5 })]));
  // 생산
  if (g.built.purifier) gain(g, { water: 2 });
  if (g.built.hydro && !dark) { g.hydroAge += 1; if (g.hydroAge >= 4) gain(g, { food: g.flags.seeds ? 1.5 : 1 }); }
  // 이웃의 하루
  for (const id of Object.keys(g.people) as CharId[]) {
    const p = g.people[id];
    if (id === g.player || p.stage === "member" || p.stage === "dead" || p.stage === "gone") continue;
    if (CHARS[id].arch === "villain") continue;
    if (p.stock.food >= 1) { p.stock.food -= 1; p.hungry = 0; } else p.hungry += 1;
    if (p.stock.water >= 1) p.stock.water -= 1;
    else if (id === "malsun") p.stock.water += 2;
    if (p.hungry >= 5 && !CHARS[id].far && chance(g, 0.3)) { p.stage = "gone"; log(g, `${nm(id)}이(가) 굶주림 끝에 단지를 떠났다.`); }
  }
  // 적의 도둑질
  for (const id of NEAR) {
    const p = g.people[id];
    if (p.stage !== "enemy" || !p.met) continue;
    if (!chance(g, 0.25 + (p.hungry ? 0.2 : 0))) continue;
    const guard = g.night.guards.length > 0 || g.built.camera;
    if (guard) { out.push(X("누구야!", "night"), T(id, "칫…!", "angry", "night"), ST([`🔦 ${first(id)}의 도둑질을 막았다`], "good")); }
    else { const lines = gain(g, { food: -ri(g, 1, 3), meds: -ri(g, 0, 1) }); out.push(SC("storage", "아침에 보니 창고가 헐겁다."), ST([`🕳️ 누군가 물자를 훔쳐 갔다`, ...lines], "bad")); }
  }
  // 이야기 속 밤 사건
  if (g.flags.tributeDue === g.day && !g.flags.tributePaid) {
    g.flags.tributeDue = 0;
    out.push(...fightNight(g, "raid", 22 + Math.floor(g.day / 2) + (g.flags.defector ? 6 : 0)));
    g.flags.raided = 1;
  } else if (g.flags.purityRaid === g.day) {
    out.push(...fightNight(g, "purity", 20 + Math.floor(g.day / 2)));
  } else if (g.flags.hordeDay === g.day) {
    out.push(...fightNight(g, "horde", 24 + Math.floor(g.day / 2)));
  } else if (g.day === 18 && !g.flags.keyNight) {
    g.flags.keyNight = 1;
    out.push(...masterKey(g));
  } else {
    // 공허체 떼
    const hordeP = 0.03 + g.noise * 0.035 + (g.day > 20 ? 0.05 : 0) + (g.night.door === "open" ? 0.05 : 0) - (g.built.fence ? 0.06 : 0);
    if (chance(g, Math.max(0, hordeP))) out.push(...fightNight(g, "horde", 14 + Math.floor(g.day / 1.6)));
  }
  // 배신·단서
  if (!g.over) out.push(...betrayals(g));
  // 정리
  for (const id of Object.keys(g.people) as CharId[]) {
    const p = g.people[id];
    p.offer = Math.max(0, p.offer - 0.2);
    if (p.injured > 0) p.injured -= 0.5;
    if (p.injured < 0) p.injured = 0;
  }
  g.noise = 0;
  if (!out.length) out.push(SC("moon", "조용한 밤. 환풍기 소리만 웅웅거린다."));
  eps.push({ key: "night", title: `${g.day}일째 밤`, tag: dark ? "정전" : undefined, panels: out });
  if (g.over) return eps;
  // 다음 날
  g.day += 1;
  if (members(g).length === 1 && Object.values(g.people).every((p) => p.stage !== "member")) bump(g, "soloDays");
  if (g.day === 8 || g.day === 31) log(g, g.day === 8 ? "1장 끝 — 첫 7일을 버텼다." : "2장 끝 — 30일을 버텼다.");
  if (g.day > 30 && !g.endless) {
    g.over = { kind: "clear", title: "30일 생존", text: `${nm(g.player)}, 30일을 버텼다.` };
    g.phase = "over";
    return eps;
  }
  startMorning(g);
  return eps;
}

function steal(g: G, t: CharId): Panel[] {
  const p = g.people[t];
  const vent = g.player === "jun" || g.people.jun.stage === "member";
  const odds = 0.42 + stat(g.player, "int") * 0.03 + (vent ? 0.25 : 0) - (t === "doyun" || t === "sera" ? 0.1 : 0);
  bump(g, "steals");
  const out: Panel[] = [SC("vent", vent ? "환기구를 타고 옆 벙커로 숨어들었다." : "자물쇠를 따고 옆 벙커로 숨어들었다.")];
  if (chance(g, odds)) {
    const take: Partial<Res> = {};
    for (const k of ["food", "meds", "water", "parts"] as ResKey[]) { const n = Math.floor(p.stock[k] * 0.4); if (n > 0) { take[k] = n; p.stock[k] -= n; g.res[k] += n; } }
    out.push(X("살금살금…", "night"), ST(["🌙 들키지 않았다", ...fmtRes(take)], "good"));
    relAdd(g, t, { trust: -5 });
    if (chance(g, 0.3)) p.clues.unshift(`[${g.day}일] ${first(t)}: '누가 우리 물건에 손댔어'라며 단지를 의심한다.`);
  } else {
    p.stage = "enemy";
    relAdd(g, t, { trust: -60, affection: -30 });
    g.rep -= 20;
    out.push(X("누구야?!", "red"), T(t, "너였어? …두고 봐.", "angry", "red"), ST([`들켰다! ${first(t)}과(와) 원수가 됐다 · 평판 −20`], "bad"));
  }
  return out;
}

function masterKey(g: G): Panel[] {
  const out: Panel[] = [SC("key", "새벽 3시. 바깥 문에서 '삐빅' 하는 전자음.")];
  if (g.built.lock) { out.push(X("삐— 삐— 오류", "night"), N("하이가드의 마스터키가 먹히지 않았다. 문 너머에서 욕설이 멀어졌다.", "night"), ST(["🔒 잠금장치 교체 덕에 막았다!"], "good")); return out; }
  out.push(X("철컥.", "night", "잠긴 문이 저절로 열렸다"));
  if (g.night.guards.length) {
    const gd = g.night.guards[0];
    out.push(T(gd, "누구냐!", "angry", "night"), N("검은 방호복 사람들이 놀라 달아났다. 떨어진 휘장에는 'DEEPHOME HIGH GUARD'.", "night"), ST(["🔑 하이가드의 침입을 막았다 · 마스터키 단서 획득"], "good"));
    g.flags.keyClue = 1;
  } else {
    const lines = gain(g, { food: -Math.ceil(g.res.food * 0.3), fuel: -Math.ceil(g.res.fuel * 0.3), meds: -Math.ceil(g.res.meds * 0.3) });
    moraleAdd(g, -10);
    out.push(N("아침에 보니 창고가 털려 있었다. 문은 멀쩡했다. 마스터키다.", "dark"), ST(["🕳️ 하이가드에게 털렸다", ...lines, "사기 −10"], "bad"));
  }
  return out;
}

function betrayals(g: G): Panel[] {
  const out: Panel[] = [];
  for (const id of members(g)) {
    if (id === g.player || !alive(g, id)) continue;
    const p = g.people[id];
    const pr = pressure(g, id);
    const watched = (g.night.act === "watch" && g.night.target === id) || g.flags["watched_" + id] === g.day;
    if (pr > p.threshold) {
      if (watched) {
        out.push(X("거기 서!", "night"), T(id, "…들켰네.", "shock", "night"), N(`${first(id)}이(가) 짐을 싸서 몰래 나가려다 붙잡혔다.`, "night"), ST(["🔦 배신을 미리 막았다. 이제 어떻게 할지 정해야 한다."], "good"));
        p.debt = 0; p.offer = 0; relAdd(g, id, { fear: 20, trust: -10 });
        g.flags.caught = 1;
        g.flags.caughtWho = Object.keys(g.people).indexOf(id);
        continue;
      }
      out.push(...betrayAct(g, id));
      if (g.over) return out;
      continue;
    }
    const clueOdds = g.built.camera ? 0.75 : 0.45;
    if (pr > p.threshold - 14 && chance(g, clueOdds)) {
      const pool = [...(CLUES[id] || []), ...GENERIC_CLUES.map((s) => `${first(id)}, ${s}`)];
      const c = pick(g, pool);
      p.clues.unshift(`[${g.day}일] ${c}`);
      log(g, `🔍 ${c}`);
      if (c.includes("가벼워진")) g.res.food = Math.max(0, g.res.food - 0.5);
    }
  }
  return out;
}

function betrayAct(g: G, id: CharId): Panel[] {
  const p = g.people[id];
  const mot = CHARS[id].motive;
  bump(g, "betrayed");
  p.stage = "enemy";
  p.trust = -60;
  if (mot === "cover") {
    // 윤세라: 약으로 사람을 조종
    const victims = members(g).filter((x) => x !== id && alive(g, x));
    const v = pick(g, victims);
    g.people[v].hp = clamp(g.people[v].hp - 40, 0, 100);
    moraleAdd(g, -15);
    const took = gain(g, { meds: -g.res.meds, food: -Math.ceil(g.res.food / 3) });
    note(g, `${nm(id)}이(가) 약을 먹이고 사라졌다.`);
    return [SC("lab", "새벽, 모두가 이상하리만치 깊이 잠들었다."), X("…", "dark"), T(id, "미안해요. 증거는 남기면 안 되거든요.", "sly", "dark"), ST([`💉 ${first(v)} 체력 −40 · 사기 −15`, ...took, `${first(id)}이(가) 떠났다`], "bad")];
  }
  if (mot === "control" && members(g).length >= 3) {
    // 쿠데타
    const followers = members(g).filter((x) => x !== id && x !== g.player && g.people[x].affection < 45);
    const myPow = stat(g.player, "cha") + bestSkill(g, "psych", [g.player]) * 2 + g.people[g.player].hp / 20 + ri(g, 0, 6);
    const thPow = stat(id, "int") + followers.length * 3 + ri(g, 0, 6);
    if (myPow >= thPow) {
      p.stage = "gone";
      return [X("쿠데타", "red", `${first(id)}이(가) 사람들을 모아 리더 교체를 외쳤다`), T(g.player, "여기서 갈라지면 다 죽어. 내 말 들어.", "angry", "red"), N("사람들은 결국 내 편에 섰다. 도윤은 혼자 벙커를 떠났다.", "dark"), ST([`쿠데타를 막았다 · ${first(id)} 추방`], "good")];
    }
    const took = gain(g, { food: -Math.ceil(g.res.food * 0.6), fuel: -Math.ceil(g.res.fuel * 0.5), parts: -Math.ceil(g.res.parts * 0.6), meds: -Math.ceil(g.res.meds * 0.5) });
    for (const f of followers) g.people[f].stage = "gone";
    p.stage = "gone";
    moraleAdd(g, -20);
    return [X("쿠데타", "red"), T(id, "당신 방식으론 다 죽어요. 우리끼리 갑니다.", "sly", "red"), N(`${[id, ...followers].map(first).join(", ")} — 창고를 털어 떠났다.`, "dark"), ST(["공동체가 쪼개졌다", ...took], "bad")];
  }
  const took = gain(g, { food: -Math.ceil(g.res.food * 0.4), meds: -Math.ceil(g.res.meds * 0.5), gold: -g.res.gold, ammo: -Math.ceil(g.res.ammo / 2) });
  p.stage = "enemy";
  moraleAdd(g, -12);
  if (g.flags.purityOffer && p.offer > 0) g.flags.defector = 1;
  note(g, `${nm(id)}이(가) 물자를 들고 사라졌다.`);
  return [SC("storage", "아침, 창고 문이 열려 있다."), X("…!", "dark"), N(`${first(id)}의 침대가 비어 있다. 물자와 함께.`, "dark"), ST([`🗡️ ${first(id)}의 배신`, ...took, "사기 −12"], "bad")];
}
function note(g: G, t: string) { log(g, t); }

/* ---------- 엔딩 판정 (플레이 스타일) ---------- */
export function playStyle(g: G): { name: string; desc: string } {
  const s = g.stats;
  const dark = (s.threats || 0) * 2 + (s.steals || 0) * 2 + (s.betrayals || 0) * 4;
  const social = (s.trades || 0) + (s.shares || 0) * 1.5 + (s.pacts || 0) * 3;
  const mem = members(g).length;
  if (dark >= 6) return { name: "그림자 지배자", desc: "위협과 약탈로 살아남았다. 빠르게 모았지만, 평판은 무너졌다." };
  if (mem >= 3) return { name: "공동체 리더", desc: "사람을 모으고 규칙을 세웠다. 함께라서 강했고, 함께라서 무거웠다." };
  if (social >= 6) return { name: "중개인", desc: "여러 벙커 사이를 오가며 물자와 정보를 사고팔았다." };
  return { name: "론리 울프", desc: "혼자 숨고, 혼자 버텼다. 배신당할 일은 없었다." };
}

export function rngPeek(g: G) { return rnd({ ...g }); }
