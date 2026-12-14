"use client";
// 탐사 퍼즐 화면 — 같은 물자 3개를 이어 줍고, 공허체는 옆에서 터뜨려 쓰러뜨린다
import { useEffect, useState } from "react";
import { Portrait } from "./Comic";
import { CHARS, RES_ICON, RES_LABEL, ZONES, type CharId, type ResKey, type ZoneId } from "@/game/bunker/data";
import {
  FALLBACK_SKILL, KINDS, PSKILL, RATE, countVoids, fall, hasMove, hint, idx, movable, newBoard, shuffle, spread, step, swap, validSwap, xy,
  type Board, type Kind, type Piece, type PSkill,
} from "@/game/bunker/puzzle";
import { puzzleSetup, rollCrate, type CrateLoot, type PuzzleOut } from "@/game/bunker/casual";
import { members, type G } from "@/game/bunker/state";
import { svgUrl, voidSVG } from "@/game/bunker/portrait";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const VOID_IMG = [svgUrl(voidSVG(0)), svgUrl(voidSVG(1))];

type Setup = ReturnType<typeof puzzleSetup>;
const AMMO: PSkill = { ico: "🎯", name: "사격", desc: "탄약 1로 공허체 하나", aim: "cell" };
export const charSkill = (id: CharId) => PSKILL[id] || FALLBACK_SKILL;
type Who = CharId | "ammo";

/** 퍼즐 한 판의 바뀌는 상태 (React 밖에서 고치고, 그릴 때만 읽음) */
class Run {
  b: Board;
  moves: number;
  turn = 0;
  tiles: Partial<Record<Kind, number>> = {};
  crates: CrateLoot[] = [];
  killed = 0;
  ammoUsed = 0;
  calm = false;
  used: Who[] = [];
  ghosts: { p: Piece; i: number }[] = [];
  flash: number[] = [];
  hit: number[] = [];
  drop = new Map<number, number>();
  toast: { t: string; n: number } | null = null;
  busy = false;
  sel: number | null = null;
  aim: Who | null = null;
  over = false;
  hint: [number, number] | null = null;
  constructor(public s: Setup, public zone: ZoneId, private draw: () => void) {
    this.b = newBoard(s);
    this.moves = s.moves;
    this.b.c.forEach((p, i) => { if (p) this.drop.set(p.id, xy(this.b, i)[1] + 2); });
  }
  say(t: string) { this.toast = { t, n: (this.toast?.n || 0) + 1 }; }

  async cascade(focus: number[], extra: number[] = []) {
    let first = true;
    for (let guard = 0; guard < 40; guard++) {
      const before = this.b.c.slice();
      const r = step(this.b, focus, first ? extra : []);
      first = false;
      focus = [];
      if (!r) break;
      this.ghosts = r.cleared.map((i) => ({ p: before[i]!, i }));
      this.flash = [...new Set(r.blast)];
      this.hit = r.hits.map((i) => this.b.c[i]!.id);
      for (const [k, v] of Object.entries(r.got)) this.tiles[k as Kind] = (this.tiles[k as Kind] || 0) + (v as number);
      this.killed += r.voidsKilled;
      for (let i = 0; i < r.crates; i++) {
        const c = rollCrate(this.zone);
        this.crates.push(c);
        this.say(`📦 상자! ${c.book ? "📘 책 한 권" : Object.entries(c.r || {}).map(([k, v]) => `${RES_ICON[k as ResKey]}+${v}`).join(" ")}`);
      }
      if (r.voidsKilled) this.say(`👾 공허체 ${r.voidsKilled}마리 처치!`);
      for (const m of r.made) { const p = this.b.c[m.i]; if (p) this.drop.set(p.id, -1); }
      this.draw();
      await sleep(240);
      this.ghosts = [];
      this.flash = [];
      this.hit = [];
      const d = fall(this.b, this.zone, this.s.voidChance);
      d.forEach((n, id) => this.drop.set(id, n));
      this.draw();
      await sleep(250);
    }
  }

  async afterMove() {
    this.turn++;
    if (!this.calm && this.turn % this.s.spreadEvery === 0 && countVoids(this.b) > 0) {
      const sp = spread(this.b, this.s.spreadN);
      if (sp.length) {
        sp.forEach((i) => this.drop.set(this.b.c[i]!.id, -1));
        this.say("👾 공허체가 번졌다!");
        this.draw();
        await sleep(380);
      }
    }
    if (!hasMove(this.b)) { shuffle(this.b); this.say("더 맞출 게 없어 판을 섞었다"); }
    if (this.moves <= 0) this.over = true;
  }

  async trySwap(a: number, c: number) {
    if (this.busy || this.over) return;
    this.sel = null;
    this.hint = null;
    if (!validSwap(this.b, a, c)) {
      const ids = [this.b.c[a]?.id, this.b.c[c]?.id].filter((x): x is number => !!x);
      this.hit = ids;
      this.draw();
      await sleep(300);
      this.hit = [];
      this.draw();
      return;
    }
    this.busy = true;
    swap(this.b, a, c);
    this.moves--;
    this.draw();
    await sleep(170);
    await this.cascade([a, c]);
    await this.afterMove();
    this.busy = false;
    this.draw();
  }

  async skill(who: Who, cell: number | null, sk: PSkill) {
    if (this.busy || this.over) return;
    const b = this.b;
    const res = () => b.c.map((p, i) => (movable(p) && !p!.sp ? i : -1)).filter((i) => i >= 0);
    const voids = () => b.c.map((p, i) => (p?.k === "void" ? i : -1)).filter((i) => i >= 0);
    const rnd = <T,>(a: T[], n: number) => a.sort(() => Math.random() - 0.5).slice(0, n);
    let extra: number[] = [];
    if (who === "ammo") {
      if (cell === null || b.c[cell]?.k !== "void") { this.say("공허체를 겨눠야 한다"); this.draw(); return; }
      extra = [cell];
      this.ammoUsed++;
    } else {
      this.used.push(who);
      const [x, y] = cell !== null ? xy(b, cell) : [0, 0];
      switch (who) {
        case "taesan": extra = cell !== null ? [cell] : []; break;
        case "marco": extra = Array.from({ length: b.w }, (_, k) => idx(b, k, y)); break;
        case "doyun": for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < b.w && ny < b.h) extra.push(idx(b, nx, ny)); } break;
        case "eunbi": shuffle(b); this.moves += 2; break;
        case "harin": this.calm = true; this.moves += 3; break;
        case "miran": for (const i of rnd(res(), 2)) { const p: Piece = { id: b.next++, k: "crate", hp: 1 }; b.c[i] = p; this.drop.set(p.id, -1); } break;
        case "malsun": for (const i of rnd(res(), 6)) { const p: Piece = { id: b.next++, k: "food" }; b.c[i] = p; this.drop.set(p.id, -1); } break;
        case "jun": extra = rnd(voids(), 2); break;
        case "sera": extra = rnd(voids(), 3); break;
        default: this.moves += 2;
      }
    }
    this.aim = null;
    this.say(`${sk.ico} ${sk.name}!`);
    this.busy = true;
    this.draw();
    await sleep(200);
    await this.cascade([], extra);
    if (!hasMove(b)) shuffle(b);
    this.busy = false;
    this.draw();
  }

  tap(i: number) {
    if (this.busy || this.over) return;
    if (this.aim) { const who = this.aim; this.skill(who, i, who === "ammo" ? AMMO : charSkill(who)); return; }
    if (this.sel === null) { this.sel = i; this.draw(); return; }
    const [ax, ay] = xy(this.b, this.sel), [bx, by] = xy(this.b, i);
    if (Math.abs(ax - bx) + Math.abs(ay - by) === 1) this.trySwap(this.sel, i);
    else { this.sel = i === this.sel ? null : i; this.draw(); }
  }
  press(who: Who) {
    if (this.busy || this.over) return;
    const sk = who === "ammo" ? AMMO : charSkill(who);
    if (sk.aim === "cell") { this.aim = this.aim === who ? null : who; this.sel = null; this.draw(); return; }
    this.skill(who, null, sk);
  }
  showHint() { if (!this.busy && !this.over) { this.hint = hint(this.b); this.draw(); } }
  clearToast() { this.toast = null; this.draw(); }

  out(): PuzzleOut {
    return { tiles: this.tiles, crates: this.crates, voidsLeft: countVoids(this.b), voidsKilled: this.killed, movesLeft: this.moves, ammoUsed: this.ammoUsed };
  }
}

export default function Puzzle({ g, zone, onDone }: { g: G; zone: ZoneId; onDone: (o: PuzzleOut) => void }) {
  const [, setVer] = useState(0);
  const [run] = useState(() => new Run(puzzleSetup(g, zone), zone, () => setVer((v) => v + 1)));
  const [cs, setCs] = useState(() => calcCell());
  const [down, setDown] = useState<{ x: number; y: number; i: number } | null>(null);
  const [quit, setQuit] = useState(false);

  useEffect(() => {
    const f = () => setCs(calcCell());
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  // 한동안 손이 없으면 힌트
  const ver = run.turn * 1000 + run.moves * 10 + (run.busy ? 1 : 0);
  useEffect(() => {
    const t = window.setTimeout(() => run.showHint(), 6000);
    return () => window.clearTimeout(t);
  }, [ver, run]);
  // 토스트 지우기
  const tn = run.toast?.n;
  useEffect(() => {
    if (!tn) return;
    const t = window.setTimeout(() => run.clearToast(), 1500);
    return () => window.clearTimeout(t);
  }, [tn, run]);

  const b = run.b;
  const party = members(g);
  const ammoLeft = Math.min(3, g.res.ammo) - run.ammoUsed;
  const skillOf = charSkill;
  const voidsNow = countVoids(b);
  const zd = ZONES[zone];

  const cellAt = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / cs), y = Math.floor((e.clientY - r.top) / cs);
    if (x < 0 || y < 0 || x >= b.w || y >= b.h) return -1;
    return idx(b, x, y);
  };
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const i = cellAt(e);
    if (i < 0) return;
    setDown({ x: e.clientX, y: e.clientY, i });
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!down || run.aim) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < cs * 0.4) return;
    const [x, y] = xy(b, down.i);
    const nx = x + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0), ny = y + (Math.abs(dy) >= Math.abs(dx) ? Math.sign(dy) : 0);
    setDown(null);
    if (nx < 0 || ny < 0 || nx >= b.w || ny >= b.h) return;
    run.trySwap(down.i, idx(b, nx, ny));
  };
  const onUp = () => {
    if (!down) return;
    const i = down.i;
    setDown(null);
    run.tap(i);
  };
  const press = (who: Who) => run.press(who);

  const pieceStyle = (i: number, p: Piece): React.CSSProperties => {
    const [x, y] = xy(b, i);
    const d = run.drop.get(p.id) || 0;
    return { width: cs, height: cs, transform: `translate(${x * cs}px, ${y * cs}px)`, ["--dy" as string]: `${-Math.max(0, d) * cs}px` };
  };
  const tile = (p: Piece, i: number, ghost = false) => {
    const cls = ["pz-p", `k-${p.k}`];
    if (p.sp) cls.push("sp-" + p.sp);
    if (!ghost) {
      const d = run.drop.get(p.id) || 0;
      cls.push(d < 0 ? "spawn" : "fall");
      if (run.sel === i) cls.push("sel");
      if (run.hit.includes(p.id)) cls.push("shake");
      if (run.hint && run.hint.includes(i)) cls.push("hint");
      if (run.aim && (run.aim !== "ammo" || p.k === "void")) cls.push("aimable");
    } else cls.push("pop");
    return (
      <div key={(ghost ? "g" : "") + p.id} className={cls.join(" ")} style={pieceStyle(i, p)}>
        <div className="pz-in">
          {p.k === "void" ? <span className="vd" style={{ backgroundImage: `url("${VOID_IMG[p.id % 2]}")` }} /> : p.k === "crate" ? <span className="cr">📦</span> : <span className="ic">{RES_ICON[p.k]}</span>}
          {p.k === "void" && (p.hp || 1) > 1 && <i className="armor">×{p.hp}</i>}
        </div>
      </div>
    );
  };

  return (
    <div className="pz">
      <div className="pz-top">
        <div className="pz-zone"><b className="heavy">{zd.name}</b><span>{zd.desc}</span></div>
        <div className={`pz-moves ${run.moves <= 3 ? "low" : ""}`}><b>{run.moves}</b><span>남은 수</span></div>
        <div className={`pz-voids ${voidsNow >= 6 ? "low" : ""}`}><span className="vd" style={{ backgroundImage: `url("${VOID_IMG[0]}")` }} /><b>{voidsNow}</b><span>{run.calm ? "잠잠함" : `${run.s.spreadEvery}수마다 번짐`}</span></div>
      </div>
      <div className="pz-got">
        {KINDS.map((k) => {
          const n = run.tiles[k] || 0;
          return (
            <div key={k} className="pz-c">
              <span className="ic">{RES_ICON[k]}</span>
              <b>+{Math.floor(n / RATE[k])}</b>
              <i className="bar"><i style={{ width: `${((n % RATE[k]) / RATE[k]) * 100}%` }} /></i>
            </div>
          );
        })}
        {run.crates.length > 0 && <div className="pz-c"><span className="ic">📦</span><b>{run.crates.length}</b></div>}
      </div>
      <div className="pz-boardwrap">
        <div
          className={`pz-board ${run.aim ? "aiming" : ""}`}
          style={{ width: cs * b.w, height: cs * b.h, fontSize: cs }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerLeave={() => setDown(null)}
        >
          {Array.from({ length: b.w * b.h }, (_, i) => { const [x, y] = xy(b, i); return <div key={"c" + i} className={`pz-cell ${(x + y) % 2 ? "o" : ""}`} style={{ width: cs, height: cs, transform: `translate(${x * cs}px, ${y * cs}px)` }} />; })}
          {b.c.map((p, i) => (p ? tile(p, i) : null))}
          {run.ghosts.map((gh) => tile(gh.p, gh.i, true))}
          {run.flash.map((i) => { const [x, y] = xy(b, i); return <div key={"f" + i} className="pz-flash" style={{ width: cs, height: cs, transform: `translate(${x * cs}px, ${y * cs}px)` }} />; })}
          {run.toast && <div key={run.toast.n} className="pz-toast">{run.toast.t}</div>}
        </div>
      </div>
      <div className="pz-skills">
        {party.map((id) => {
          const sk = skillOf(id);
          const used = run.used.includes(id);
          const noTarget = (id === "jun" || id === "sera") && voidsNow === 0;
          return (
            <button key={id} className={`pz-sk ${run.aim === id ? "on" : ""}`} disabled={used || noTarget || run.busy || run.over} onClick={() => press(id)} title={sk.desc}>
              <span className="f"><Portrait id={id} ex={used ? "smile" : "neutral"} /></span>
              <span className="t"><b>{sk.ico} {sk.name}</b><small>{used ? "썼음" : run.aim === id ? "칸을 고르세요" : sk.desc}</small></span>
            </button>
          );
        })}
        {ammoLeft > 0 && (
          <button className={`pz-sk ${run.aim === "ammo" ? "on" : ""}`} disabled={run.busy || run.over || voidsNow === 0} onClick={() => press("ammo")}>
            <span className="f ammo">🔸×{ammoLeft}</span>
            <span className="t"><b>🎯 사격</b><small>{run.aim === "ammo" ? "공허체를 고르세요" : "탄약 1로 공허체 하나"}</small></span>
          </button>
        )}
      </div>
      <div className="pz-foot">
        <span>{run.aim ? "🎯 기술을 쓸 칸을 누르세요 (다시 누르면 취소)" : "같은 물자 3개를 이으세요 · 공허체는 옆에서 터뜨리면 쓰러져요"}</span>
        <button className="bk-btn" onClick={() => setQuit(true)} disabled={run.busy || run.over}>돌아가기</button>
      </div>
      {(run.over || quit) && !run.busy && <Summary run={run} g={g} early={quit && !run.over} onBack={() => setQuit(false)} onDone={() => onDone(run.out())} />}
    </div>
  );
}


function calcCell(): number {
  if (typeof window === "undefined") return 52;
  const w = Math.min(window.innerWidth, 560) - 20;
  const h = window.innerHeight - (window.innerWidth < 720 ? 300 : 280);
  return Math.max(34, Math.floor(Math.min(68, w / 7, h / 8)));
}

function Summary({ run, g, early, onBack, onDone }: { run: Run; g: G; early: boolean; onBack: () => void; onDone: () => void }) {
  const loot: Partial<Record<ResKey, number>> = {};
  for (const k of KINDS) { const n = Math.floor((run.tiles[k] || 0) / RATE[k]); if (n) loot[k] = n; }
  let books = 0;
  for (const c of run.crates) { if (c.book) books++; for (const [k, v] of Object.entries(c.r || {})) loot[k as ResKey] = (loot[k as ResKey] || 0) + (v as number); }
  const v = countVoids(run.b);
  return (
    <div className="bk-modal pz-sum">
      <div className="bk-box">
        <div className="bk-ph"><h2>{early ? "여기서 돌아갈까?" : "🎒 탐사 끝"}</h2><p>{early ? `아직 ${run.moves}수 남았어요.` : "해가 기운다. 이제 돌아갈 시간."}</p></div>
        <div className="bk-pb">
          <div className="pz-loot">
            {(Object.keys(loot) as ResKey[]).map((k) => <div key={k}><span>{RES_ICON[k]}</span><b>+{loot[k]}</b><small>{RES_LABEL[k]}</small></div>)}
            {books > 0 && <div><span>📘</span><b>{books}</b><small>책</small></div>}
            {!Object.keys(loot).length && !books && <div style={{ gridColumn: "1 / -1", opacity: 0.6 }}>가져갈 게 없다…</div>}
          </div>
          {v > 0 ? (
            <div className="bk-note bad">👾 남은 공허체 {v}마리 — 돌아오는 길에 쫓겨 다칠 수 있어요{g.smoke > 0 && v >= 3 ? " (연막탄으로 피함)" : ""}{g.masks > 0 ? " · 마스크가 감염을 줄여 줌" : ""}</div>
          ) : (
            <div className="bk-note">👾 공허체를 모두 쓰러뜨렸다! 무사히 돌아간다 · 사기 +3</div>
          )}
          <div className="bk-note" style={{ fontSize: 12 }}>물자 1개 = {KINDS.map((k) => `${RES_ICON[k]}${RATE[k]}칸`).join(" · ")}</div>
        </div>
        <div className="bk-pf">
          {early && <button className="bk-btn" onClick={onBack}>계속하기</button>}
          <div className="grow" />
          <button className="bk-btn pri big" onClick={onDone}>벙커로 돌아가기</button>
        </div>
      </div>
    </div>
  );
}

export const skillLine = (id: CharId) => `${charSkill(id).ico} ${charSkill(id).name} — ${charSkill(id).desc}`;
export const nameOf = (id: CharId) => CHARS[id].name;
