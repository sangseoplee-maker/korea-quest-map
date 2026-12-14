// 벙커 연대기 — 탐사 퍼즐 (매치-3)
// 같은 물자 3개 이상을 이으면 주워 온다. 공허체(👾)는 옆에서 터뜨려야 쓰러지고, 몇 수마다 번진다.
import type { CharId, ResKey, ZoneId } from "./data";

export type Kind = "food" | "water" | "fuel" | "meds" | "parts";
export const KINDS: Kind[] = ["food", "water", "fuel", "meds", "parts"];
export type Sp = "row" | "col" | "bomb";
export interface Piece { id: number; k: Kind | "void" | "crate"; sp?: Sp; hp?: number }
export interface Board { w: number; h: number; c: (Piece | null)[]; next: number }

export const W = 7, H = 8;
/** 물자 1개를 얻는 데 필요한 타일 수 */
export const RATE: Record<Kind, number> = { food: 5, water: 5, fuel: 6, meds: 10, parts: 5 };

/** 구역별 타일 비율 */
const WEIGHT: Record<ZoneId, Record<Kind, number>> = {
  downtown: { food: 3, water: 2.2, fuel: 1, meds: 1.2, parts: 1.4 },
  bio: { food: 1, water: 1.4, fuel: 1, meds: 3, parts: 1.4 },
  industry: { food: 1, water: 1.2, fuel: 2.8, meds: 0.8, parts: 2.8 },
  farm: { food: 2.6, water: 3, fuel: 0.8, meds: 0.7, parts: 1 },
  armory: { food: 1, water: 1.2, fuel: 1.6, meds: 1.2, parts: 2.6 },
  port: { food: 2.2, water: 1.6, fuel: 2.2, meds: 1, parts: 2.2 },
};
/** 상자를 깨면 나오는 것 */
export const CRATE_LOOT: Record<ZoneId, { r?: Partial<Record<ResKey, number>>; book?: boolean; w: number }[]> = {
  downtown: [{ r: { food: 2 }, w: 3 }, { r: { meds: 1 }, w: 2 }, { book: true, w: 1 }, { r: { water: 2 }, w: 2 }],
  bio: [{ r: { meds: 2 }, w: 3 }, { r: { filter: 1 }, w: 2 }, { book: true, w: 2 }],
  industry: [{ r: { fuel: 3 }, w: 3 }, { r: { parts: 2 }, w: 3 }, { r: { filter: 1 }, w: 1 }, { book: true, w: 1 }],
  farm: [{ r: { food: 2 }, w: 3 }, { r: { water: 3 }, w: 3 }, { book: true, w: 1 }],
  armory: [{ r: { ammo: 3 }, w: 4 }, { r: { parts: 2 }, w: 2 }, { book: true, w: 1 }],
  port: [{ r: { fuel: 3 }, w: 2 }, { r: { food: 3 }, w: 2 }, { r: { parts: 3 }, w: 2 }, { book: true, w: 1 }],
};

const R = () => Math.random();
function wpick<T>(items: T[], ws: number[]): T {
  const s = ws.reduce((a, b) => a + b, 0);
  let x = R() * s;
  for (let i = 0; i < items.length; i++) { x -= ws[i]; if (x <= 0) return items[i]; }
  return items[items.length - 1];
}
export const idx = (b: Board, x: number, y: number) => y * b.w + x;
export const xy = (b: Board, i: number): [number, number] => [i % b.w, Math.floor(i / b.w)];
const isRes = (p: Piece | null): p is Piece & { k: Kind } => !!p && p.k !== "void" && p.k !== "crate";
export const movable = (p: Piece | null) => isRes(p);

function randKind(z: ZoneId): Kind {
  const w = WEIGHT[z];
  return wpick(KINDS, KINDS.map((k) => w[k]));
}
function mk(b: Board, k: Piece["k"], sp?: Sp): Piece {
  return { id: b.next++, k, sp, hp: k === "void" ? 1 : k === "crate" ? 1 : undefined };
}

export interface Setup { zone: ZoneId; voids: number; crates: number; armored: number }

export function newBoard(s: Setup): Board {
  const b: Board = { w: W, h: H, c: new Array(W * H).fill(null), next: 1 };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let k: Kind;
    let guard = 0;
    do {
      k = randKind(s.zone);
      guard++;
    } while (guard < 30 && ((x >= 2 && b.c[idx(b, x - 1, y)]?.k === k && b.c[idx(b, x - 2, y)]?.k === k) || (y >= 2 && b.c[idx(b, x, y - 1)]?.k === k && b.c[idx(b, x, y - 2)]?.k === k)));
    b.c[idx(b, x, y)] = mk(b, k);
  }
  const free = () => {
    const c: number[] = [];
    for (let i = W * 2; i < W * H; i++) if (isRes(b.c[i])) c.push(i);
    return c[Math.floor(R() * c.length)];
  };
  for (let i = 0; i < s.voids; i++) { const p = mk(b, "void"); if (i < s.armored) p.hp = 2; b.c[free()] = p; }
  for (let i = 0; i < s.crates; i++) b.c[free()] = mk(b, "crate");
  if (!hasMove(b)) shuffle(b);
  return b;
}

/* ---------- 맞추기 찾기 ---------- */
interface Group { cells: number[]; k: Kind; dir: "h" | "v" }
function runs(b: Board): Group[] {
  const out: Group[] = [];
  for (let y = 0; y < b.h; y++) {
    let x = 0;
    while (x < b.w) {
      const p = b.c[idx(b, x, y)];
      if (!isRes(p)) { x++; continue; }
      let e = x + 1;
      while (e < b.w && b.c[idx(b, e, y)]?.k === p.k) e++;
      if (e - x >= 3) out.push({ cells: Array.from({ length: e - x }, (_, i) => idx(b, x + i, y)), k: p.k, dir: "h" });
      x = e;
    }
  }
  for (let x = 0; x < b.w; x++) {
    let y = 0;
    while (y < b.h) {
      const p = b.c[idx(b, x, y)];
      if (!isRes(p)) { y++; continue; }
      let e = y + 1;
      while (e < b.h && b.c[idx(b, x, e)]?.k === p.k) e++;
      if (e - y >= 3) out.push({ cells: Array.from({ length: e - y }, (_, i) => idx(b, x, y + i)), k: p.k, dir: "v" });
      y = e;
    }
  }
  return out;
}

export function adjacent(b: Board, a: number, c: number) {
  const [ax, ay] = xy(b, a), [cx, cy] = xy(b, c);
  return Math.abs(ax - cx) + Math.abs(ay - cy) === 1;
}
function swapCells(b: Board, a: number, c: number) { const t = b.c[a]; b.c[a] = b.c[c]; b.c[c] = t; }

/** 바꿨을 때 맞춰지는가 */
export function validSwap(b: Board, a: number, c: number): boolean {
  if (!adjacent(b, a, c) || !movable(b.c[a]) || !movable(b.c[c])) return false;
  if (b.c[a]!.sp && b.c[c]!.sp) return true;
  swapCells(b, a, c);
  const ok = runs(b).length > 0;
  swapCells(b, a, c);
  return ok;
}
export function hasMove(b: Board): boolean {
  for (let i = 0; i < b.c.length; i++) {
    const [x, y] = xy(b, i);
    if (x + 1 < b.w && validSwap(b, i, i + 1)) return true;
    if (y + 1 < b.h && validSwap(b, i, i + b.w)) return true;
  }
  return false;
}
export function hint(b: Board): [number, number] | null {
  for (let i = 0; i < b.c.length; i++) {
    const [x, y] = xy(b, i);
    if (x + 1 < b.w && validSwap(b, i, i + 1)) return [i, i + 1];
    if (y + 1 < b.h && validSwap(b, i, i + b.w)) return [i, i + b.w];
  }
  return null;
}
export function shuffle(b: Board) {
  for (let t = 0; t < 40; t++) {
    const ids = b.c.map((p, i) => (movable(p) ? i : -1)).filter((i) => i >= 0);
    const ps = ids.map((i) => b.c[i]!);
    for (let i = ps.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [ps[i], ps[j]] = [ps[j], ps[i]]; }
    ids.forEach((i, n) => { b.c[i] = ps[n]; });
    if (!runs(b).length && hasMove(b)) return;
  }
}
export function swap(b: Board, a: number, c: number) { swapCells(b, a, c); }

/* ---------- 한 단계 터뜨리기 ---------- */
export interface StepResult {
  cleared: number[]; // 사라진 칸
  got: Partial<Record<Kind, number>>;
  voidsKilled: number;
  crates: number;
  hits: number[]; // 맞았지만 버틴 칸 (단단한 공허체)
  made: { i: number; sp: Sp }[];
  blast: number[]; // 특수 효과 범위 (연출용)
}

function area(b: Board, i: number, sp: Sp): number[] {
  const [x, y] = xy(b, i);
  const out: number[] = [];
  if (sp === "row") for (let k = 0; k < b.w; k++) out.push(idx(b, k, y));
  else if (sp === "col") for (let k = 0; k < b.h; k++) out.push(idx(b, x, k));
  else for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < b.w && ny < b.h) out.push(idx(b, nx, ny)); }
  return out;
}

/** 이번 단계에서 터질 칸을 계산하고 판에 반영. 없으면 null */
export function step(b: Board, focus: number[] = [], extra: number[] = []): StepResult | null {
  const gs = runs(b);
  if (!gs.length && !extra.length) return null;
  const clear = new Set<number>(extra);
  const made: { i: number; sp: Sp }[] = [];
  // 겹치는 무리(ㄱ·ㅗ 모양) 묶기
  const used = new Set<number>();
  gs.forEach((g, gi) => {
    if (used.has(gi)) return;
    const cells = new Set(g.cells);
    let cross = false;
    gs.forEach((h, hi) => {
      if (hi === gi || used.has(hi) || h.k !== g.k) return;
      if (h.cells.some((c) => cells.has(c))) { h.cells.forEach((c) => cells.add(c)); used.add(hi); cross = true; }
    });
    used.add(gi);
    cells.forEach((c) => clear.add(c));
    const n = cells.size;
    let sp: Sp | null = null;
    if (n >= 5 || cross) sp = "bomb";
    else if (n === 4) sp = g.dir === "h" ? "row" : "col";
    if (sp) {
      const at = [...cells].find((c) => focus.includes(c)) ?? g.cells[Math.floor(g.cells.length / 2)];
      made.push({ i: at, sp });
    }
  });
  // 특수 타일 연쇄
  const blast: number[] = [];
  const queue = [...clear];
  const seen = new Set<number>();
  while (queue.length) {
    const i = queue.pop()!;
    if (seen.has(i)) continue;
    seen.add(i);
    const p = b.c[i];
    if (p?.sp) {
      for (const j of area(b, i, p.sp)) { blast.push(j); if (!clear.has(j)) { clear.add(j); queue.push(j); } }
    }
  }
  // 이웃 공허체·상자 타격
  const hitCount = new Map<number, number>();
  for (const i of clear) {
    if (!isRes(b.c[i])) continue;
    const [x, y] = xy(b, i);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= b.w || ny >= b.h) continue;
      const j = idx(b, nx, ny);
      const q = b.c[j];
      if (q && !isRes(q) && !clear.has(j)) hitCount.set(j, 1);
    }
  }
  for (const i of blast) { const q = b.c[i]; if (q && !isRes(q)) hitCount.set(i, (hitCount.get(i) || 0) + 1); }
  const res: StepResult = { cleared: [], got: {}, voidsKilled: 0, crates: 0, hits: [], made: [], blast };
  for (const [j, n] of hitCount) {
    const q = b.c[j]!;
    q.hp = (q.hp || 1) - n;
    if (q.hp <= 0) clear.add(j);
    else { res.hits.push(j); clear.delete(j); }
  }
  for (const i of clear) {
    const p = b.c[i];
    if (!p) continue;
    if (p.k === "void") res.voidsKilled++;
    else if (p.k === "crate") res.crates++;
    else res.got[p.k] = (res.got[p.k] || 0) + 1;
    b.c[i] = null;
    res.cleared.push(i);
  }
  for (const m of made) {
    const k = (gs.find((g) => g.cells.includes(m.i))?.k) || "food";
    if (!b.c[m.i]) { b.c[m.i] = mk(b, k, m.sp); res.made.push(m); }
  }
  return res;
}

/** 아래로 떨어뜨리고 위에서 채움. 새로 생긴 조각의 낙하 높이를 돌려줌 */
export function fall(b: Board, zone: ZoneId, voidChance = 0): Map<number, number> {
  const drop = new Map<number, number>();
  for (let x = 0; x < b.w; x++) {
    let write = b.h - 1;
    for (let y = b.h - 1; y >= 0; y--) {
      const i = idx(b, x, y);
      if (b.c[i]) {
        const t = idx(b, x, write);
        if (t !== i) { b.c[t] = b.c[i]; b.c[i] = null; }
        write--;
      }
    }
    const n = write + 1;
    for (let y = write; y >= 0; y--) {
      const p = R() < voidChance ? mk(b, "void") : mk(b, randKind(zone));
      b.c[idx(b, x, y)] = p;
      drop.set(p.id, n);
    }
  }
  return drop;
}

/** 공허체가 옆 칸으로 번짐 */
export function spread(b: Board, n = 1): number[] {
  const out: number[] = [];
  for (let t = 0; t < n; t++) {
    const cand: number[] = [];
    b.c.forEach((p, i) => {
      if (p?.k !== "void") return;
      const [x, y] = xy(b, i);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= b.w || ny >= b.h) continue;
        const j = idx(b, nx, ny);
        if (isRes(b.c[j]) && !b.c[j]!.sp) cand.push(j);
      }
    });
    if (!cand.length) break;
    const j = cand[Math.floor(R() * cand.length)];
    b.c[j] = mk(b, "void");
    out.push(j);
  }
  return out;
}

export const countVoids = (b: Board) => b.c.filter((p) => p?.k === "void").length;

/* ---------- 동료 기술 ---------- */
export type SkillAim = "cell" | "none";
export interface PSkill { ico: string; name: string; desc: string; aim: SkillAim }
export const PSKILL: Partial<Record<CharId, PSkill>> = {
  taesan: { ico: "🪓", name: "도끼질", desc: "고른 칸 하나를 부숨 (공허체도 한 번에)", aim: "cell" },
  marco: { ico: "⚓", name: "닻 던지기", desc: "고른 칸의 가로줄을 통째로 쓸어 옴", aim: "cell" },
  doyun: { ico: "💥", name: "회로 폭탄", desc: "고른 칸 둘레 3×3을 터뜨림", aim: "cell" },
  eunbi: { ico: "🃏", name: "판 뒤집기", desc: "판을 섞고 수 +2", aim: "none" },
  harin: { ico: "🎭", name: "시선 끌기", desc: "공허체가 번지지 않고 수 +3", aim: "none" },
  miran: { ico: "📡", name: "제보", desc: "숨은 상자 2개가 나타남", aim: "none" },
  malsun: { ico: "🌱", name: "풍년", desc: "아무 타일 6개가 식량으로 바뀜", aim: "none" },
  jun: { ico: "🐭", name: "환기구 지름길", desc: "공허체 2마리를 몰래 피해 없앰", aim: "none" },
  sera: { ico: "💉", name: "진정제", desc: "공허체 3마리를 잠재움", aim: "none" },
};
export const FALLBACK_SKILL: PSkill = { ico: "⏳", name: "버티기", desc: "수 +2", aim: "none" };
