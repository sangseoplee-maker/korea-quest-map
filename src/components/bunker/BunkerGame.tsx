"use client";
// 벙커 연대기 — 게임 화면 (3D 벙커 + 웹툰 컷 + 하루 단계 패널)
import { useEffect, useMemo, useRef, useState } from "react";
import "./bunker.css";
import Comic, { Portrait } from "./Comic";
import { BunkerScene, type SceneMode } from "@/game/bunker/scene";
import {
  CHARS, LEVEL_LABEL, PLAYABLE, RECIPES, RES_ICON, RES_LABEL, SKILL_LABEL, ZONES,
  type CharId, type ResKey, type SkillId, type ZoneId,
} from "@/game/bunker/data";
import {
  costOf, finishMorning, newGame, nightPower, playStyle, rationNeed, recipeCost, recipeOk, resolveDay, resolveNight, slotsOf, tradeOdds, usedSlots,
} from "@/game/bunker/engine";
import {
  STAGE_LABEL, first, fmtN, members, zoneOpen,
  type Choice, type Episode, type G, type Panel, type Plan, type VisitSub,
} from "@/game/bunker/state";

const SAVE = "kqm-bunker-v1";
const clone = (g: G): G => structuredClone(g);
function loadSave(): G | null {
  try { const s = localStorage.getItem(SAVE); return s ? (JSON.parse(s) as G) : null; } catch { return null; }
}
function writeSave(g: G) { try { if (g.phase === "over") localStorage.removeItem(SAVE); else localStorage.setItem(SAVE, JSON.stringify(g)); } catch { /* 저장 실패 무시 */ } }

const ACT_LABEL: Record<Plan["kind"], { ico: string; name: string }> = {
  explore: { ico: "🎒", name: "탐사" }, craft: { ico: "🔧", name: "제작" }, tend: { ico: "🌱", name: "돌보기" }, visit: { ico: "🚪", name: "이웃 방문" },
  teach: { ico: "📖", name: "가르치기" }, fortify: { ico: "🧱", name: "방어 보강" }, rest: { ico: "🛏️", name: "휴식" }, watch: { ico: "👁️", name: "감시" },
  radio: { ico: "📻", name: "무전" }, scout: { ico: "🔦", name: "단지 둘러보기" },
};
const SUB_LABEL: Record<VisitSub, { ico: string; name: string; desc: string }> = {
  talk: { ico: "💬", name: "대화", desc: "호감이 오르고 원하는 것을 알아냄" },
  trade: { ico: "⚖️", name: "거래", desc: "물자를 맞바꿈 — 속을 수도 있음" },
  share: { ico: "🎁", name: "나눔", desc: "호감·신뢰가 크게 오름" },
  info: { ico: "🗂️", name: "정보 교환", desc: "숨은 창고·비밀 (신뢰 10↑)" },
  pact: { ico: "🤝", name: "동맹 맺기", desc: "습격 때 서로 지원 (신뢰 25·호감 30↑)" },
  recruit: { ico: "🏠", name: "함께 살자고 하기", desc: "공동체 구성원으로" },
  threaten: { ico: "😠", name: "위협", desc: "물자를 빼앗음 — 원한·평판 하락" },
  betray: { ico: "🗡️", name: "배신", desc: "동맹의 창고를 털어감 — 평판이 무너짐" },
};

function planLabel(p: Plan): string {
  const a = ACT_LABEL[p.kind];
  if (p.kind === "explore" && p.zone) return `${a.ico} ${ZONES[p.zone].name}`;
  if (p.kind === "craft" && p.recipe) return `${a.ico} ${RECIPES.find((r) => r.id === p.recipe)?.name}`;
  if (p.kind === "visit" && p.target) return `${SUB_LABEL[p.sub || "talk"].ico} ${first(p.target)} ${SUB_LABEL[p.sub || "talk"].name}`;
  if (p.kind === "teach" && p.target && p.skill) return `${a.ico} ${first(p.target)}에게 ${SKILL_LABEL[p.skill]}`;
  if (p.kind === "watch" && p.target) return `${a.ico} ${first(p.target)} 감시`;
  if (p.kind === "radio") return `${a.ico} ${p.target ? first(p.target) + " 무전" : "주파수 탐색"}`;
  return `${a.ico} ${a.name}`;
}

const Face = ({ id, ex, sm }: { id: CharId; ex?: Parameters<typeof Portrait>[0]["ex"]; sm?: boolean }) => (
  <div className={`bk-face ${sm ? "sm" : ""}`}><Portrait id={id} ex={ex} /></div>
);

/* ================= 루트 ================= */
export default function BunkerGame() {
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<BunkerScene | null>(null);
  const [save, setSave] = useState<G | null>(() => loadSave());
  const [screen, setScreen] = useState<"title" | "select" | "game">("title");
  const [g, setG] = useState<G | null>(null);
  const [queue, setQueue] = useState<Episode[]>([]);
  const [qi, setQi] = useState(0);
  const [modal, setModal] = useState<null | { k: "people" | "map" | "craft" | "ledger" | "help" } | { k: "person"; id: CharId }>(null);
  const [pick, setPick] = useState<CharId | null>(null);
  const [acting, setActing] = useState(false);
  const [nightShow, setNightShow] = useState(false);
  const [floor, setFloor] = useState<"all" | 1 | 2 | 3>("all");

  // 3D 장면
  useEffect(() => {
    if (!stageRef.current) return;
    const sc = new BunkerScene(stageRef.current);
    sceneRef.current = sc;
    return () => { sc.dispose(); sceneRef.current = null; };
  }, []);
  useEffect(() => {
    const sc = sceneRef.current;
    if (!sc) return;
    sc.onPick = (id) => setModal({ k: "person", id });
  }, []);
  const mode: SceneMode = screen !== "game" || !g ? "title" : acting ? "acting" : nightShow ? "night" : g.phase === "morning" ? "morning" : g.phase === "day" ? "day" : g.phase === "night" ? (queue.length ? "evening" : "night") : "evening";
  const demo = useMemo(() => newGame("taesan", 7), []);
  useEffect(() => { sceneRef.current?.update(g || demo, mode); }, [g, mode, demo]);
  useEffect(() => { sceneRef.current?.focus(floor); }, [floor]);
  // 패널에 가리지 않게 3D 화면 중심 이동
  const panelOpen = screen === "game" && !!g && g.phase !== "over";
  useEffect(() => {
    const sc = sceneRef.current;
    if (!sc) return;
    const fit = () => {
      const w = window.innerWidth, h = window.innerHeight;
      const hud = (document.querySelector(".bk-hud") as HTMLElement | null)?.offsetHeight || 0;
      if (!panelOpen) sc.setInset(0, 0, hud);
      else if (w <= 720) sc.setInset(0, Math.round(h * 0.52), hud);
      else sc.setInset(Math.min(430, w * 0.4), 0);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [panelOpen]);

  const start = (id: CharId) => {
    const ng = newGame(id);
    setG(ng);
    writeSave(ng);
    setScreen("game");
    setQueue([prologue(ng)]);
    setQi(0);
  };
  const resume = () => { if (save) { setG(save); setScreen("game"); } };

  const pushEps = (eps: Episode[]) => { if (eps.length) { setQueue(eps); setQi(0); } };
  const nextEp = () => {
    if (qi + 1 < queue.length) { setQi(qi + 1); return; }
    setQueue([]);
    setQi(0);
    setNightShow(false);
    if (g && g.phase === "morning") writeSave(g);
  };
  const choose = (c: Choice): Panel[] => {
    if (!g) return [];
    const n = clone(g);
    const res = c.run(n);
    setG(n);
    return res;
  };

  const doMorning = () => {
    if (!g) return;
    const n = clone(g);
    const panels = finishMorning(n);
    setG(n);
    if (panels.length) pushEps([{ key: "m", title: `${n.day}일째 아침 회의`, tag: "배급", panels }]);
    for (const id of members(n)) if (n.people[id].starve > 0) sceneRef.current?.emote(id, "배고파…");
  };
  const doDay = () => {
    if (!g) return;
    setActing(true);
    for (const id of members(g)) { const p = (g.plan[id] || [])[0]; if (p) sceneRef.current?.emote(id, ACT_LABEL[p.kind].ico + " " + ACT_LABEL[p.kind].name, 2000); }
    window.setTimeout(() => {
      setActing(false);
      setG((cur) => {
        if (!cur) return cur;
        const n = clone(cur);
        const eps = resolveDay(n);
        pushEps(eps);
        return n;
      });
    }, 2300);
  };
  const doNight = () => {
    if (!g) return;
    const n = clone(g);
    const eps = resolveNight(n);
    setG(n);
    setNightShow(true);
    pushEps(eps.map((e) => ({ ...e, title: e.title.startsWith("EP.") ? e.title : `EP.${g.day} ${e.title.replace(/^\d+일째 /, "")}` })));
  };
  const setPlan = (id: CharId, plans: Plan[]) => { if (!g) return; const n = clone(g); n.plan[id] = plans; setG(n); };
  const patch = (f: (n: G) => void) => { if (!g) return; const n = clone(g); f(n); setG(n); };

  const showComic = screen === "game" && g && queue.length > 0 && qi < queue.length;
  const over = screen === "game" && g && g.phase === "over" && !showComic;

  return (
    <div className="bk">
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=East+Sea+Dokdo&family=Gowun+Dodum&family=Nanum+Pen+Script&display=swap" precedence="default" />
      <div className="bk-stage" ref={stageRef} />
      {screen === "title" && <Title hasSave={!!save} onNew={() => setScreen("select")} onResume={resume} onHelp={() => setModal({ k: "help" })} />}
      {screen === "select" && <Select onBack={() => setScreen("title")} onStart={start} />}
      {screen === "game" && g && (
        <>
          <Hud g={g} onMenu={(k) => setModal({ k })} onTitle={() => { writeSave(g); setSave(loadSave()); setScreen("title"); setG(null); }} />
          {!showComic && !over && !acting && (
            <div className="bk-side">
              {g.phase === "morning" && <Morning g={g} patch={patch} onDone={doMorning} />}
              {g.phase === "day" && <DayPlan g={g} setPlan={setPlan} onPick={setPick} onDone={doDay} onPerson={(id) => setModal({ k: "person", id })} />}
              {g.phase === "night" && <Night g={g} patch={patch} onDone={doNight} />}
            </div>
          )}
          {acting && <div className="bk-side" style={{ pointerEvents: "none" }}><div className="bk-box"><div className="bk-ph"><h2>낮 — 각자 맡은 일을 하러 간다</h2><p>탐사 나간 사람은 해 질 녘에 돌아온다…</p></div></div></div>}
          <div className="bk-floors">
            {(["all", 1, 2, 3] as const).map((f) => <button key={f} className={floor === f ? "on" : ""} onClick={() => setFloor(f)}>{f === "all" ? "전체" : `B${f}`}</button>)}
            <button onClick={() => sceneRef.current?.zoom(-1)}>＋</button>
            <button onClick={() => sceneRef.current?.zoom(1)}>－</button>
          </div>
          {pick && g.phase === "day" && <ActionPicker g={g} id={pick} onClose={() => setPick(null)} onAdd={(p) => { setPlan(pick, [...(g.plan[pick] || []), p]); sceneRef.current?.emote(pick, ACT_LABEL[p.kind].ico, 1500); setPick(null); }} />}
          {showComic && <Comic key={qi + ":" + queue[qi].key + queue.length} g={g} ep={queue[qi]} idx={qi} total={queue.length} onChoose={choose} onNext={nextEp} />}
          {over && <Ending g={g} onNew={() => { localStorage.removeItem(SAVE); setSave(null); setG(null); setScreen("select"); }} onContinue={() => { const n = clone(g); n.over = undefined; n.endless = true; n.phase = "morning"; for (const id of members(n)) n.ration[id] = 1; setG(n); writeSave(n); }} />}
        </>
      )}
      {modal && modal.k === "help" && <Help onClose={() => setModal(null)} />}
      {modal && g && screen === "game" && modal.k === "people" && <People g={g} onClose={() => setModal(null)} onOpen={(id) => setModal({ k: "person", id })} />}
      {modal && g && screen === "game" && modal.k === "person" && <Person g={g} id={modal.id} onClose={() => setModal(null)} />}
      {modal && g && screen === "game" && modal.k === "map" && <CityMap g={g} onClose={() => setModal(null)} />}
      {modal && g && screen === "game" && modal.k === "craft" && <Craft g={g} onClose={() => setModal(null)} />}
      {modal && g && screen === "game" && modal.k === "ledger" && <Ledger g={g} onClose={() => setModal(null)} />}
    </div>
  );
}

function prologue(g: G): Episode {
  const me = g.player;
  return {
    key: "pro", title: "EP.0 회색열", tag: "프롤로그", panels: [
      { k: "scene", scene: "city", text: "2031년 가을, 수도권 위성도시 청림시." },
      { k: "narr", text: "재생의학 치료제 '리제나'의 임상 중, 변이된 미생물이 연구단지 밖으로 새어 나왔다.", bg: "lab" },
      { k: "sfx", text: "콰앙—", bg: "red", sub: "도시가 하룻밤 사이에 무너졌다" },
      { k: "scene", scene: "horde", text: "물리면 사흘 안에 '공허체'가 된다. 소리와 빛을 따라 몰려든다." },
      { k: "scene", scene: "spore", text: "밤이면 회색 포자가 퍼진다. 해가 지면 문을 닫아야 한다." },
      { k: "talk", who: me, ex: "shock", text: CHARS[me].quote, bg: "dark" },
      { k: "scene", scene: "door", text: "딥홈 B단지 지하 벙커 '홈'. 기본 물자: 식량과 물 7일치, 연료 30일치, 필터 2개." },
      { k: "talk", who: me, ex: "neutral", text: "식량은… 7일. 그 뒤엔 누군가와 손을 잡거나, 누군가를 의심해야 한다.", think: true, bg: "white" },
      { k: "stat", lines: ["🎯 목표: 하루라도 더 살아남기 (이번 시즌: 30일)", "☀️ 아침 회의 → 🗓️ 낮 행동(사람마다 2칸) → 📖 저녁 사건 → 🌙 밤", "💡 인물을 누르면 관계·단서를 볼 수 있어요"], tone: "info" },
    ],
  };
}

/* ================= 타이틀 ================= */
function Title({ hasSave, onNew, onResume, onHelp }: { hasSave: boolean; onNew: () => void; onResume: () => void; onHelp: () => void }) {
  return (
    <div className="bk-title">
      <div className="bk-logo">
        <span className="t1">벙커 연대기</span>
        <span className="t2">식량이 7일 남은 지하 벙커에서</span>
      </div>
      <div className="bk-covers">
        {(["harin", "taesan", "eunbi", "doyun", "jun", "sera"] as CharId[]).map((id) => (
          <div key={id} className="cv" style={{ background: `linear-gradient(160deg, ${CHARS[id].cover[1]}, ${CHARS[id].cover[0]})` }}><Portrait id={id} ex={id === "eunbi" ? "sly" : id === "sera" ? "smile" : "neutral"} /></div>
        ))}
      </div>
      <p className="bk-tagline">싸움보다 사람이 더 무섭고, 총보다 지식이 더 귀하다.<br />누구와 손잡고, 누구를 의심할 것인가.</p>
      <div className="bk-tbtns">
        <button className="bk-btn pri big" onClick={onNew}>새로 시작</button>
        {hasSave && <button className="bk-btn yel big" onClick={onResume}>이어 하기</button>}
        <button className="bk-btn big" onClick={onHelp}>어떻게 하나요?</button>
      </div>
    </div>
  );
}

/* ================= 주인공 고르기 (웹툰 목록 화면처럼) ================= */
const TABS: { k: string; name: string; f: (id: CharId) => boolean }[] = [
  { k: "all", name: "전체", f: () => true },
  { k: "angel", name: "힘센 천사", f: (id) => CHARS[id].arch === "angel" },
  { k: "clever", name: "영리한", f: (id) => CHARS[id].arch === "clever" },
  { k: "charm", name: "매력적", f: (id) => CHARS[id].arch === "charm" },
  { k: "weak", name: "약한", f: (id) => CHARS[id].arch === "weak" },
  { k: "villain", name: "악당", f: (id) => CHARS[id].arch === "villain" || CHARS[id].arch === "hidden" },
];
function Select({ onBack, onStart }: { onBack: () => void; onStart: (id: CharId) => void }) {
  const [tab, setTab] = useState("all");
  const [sel, setSel] = useState<CharId | null>(null);
  const all: CharId[] = [...PLAYABLE, "mujeok", "namgung", "sera"];
  const list = all.filter(TABS.find((t) => t.k === tab)!.f);
  return (
    <div className="bk-select">
      <div className="bk-selhead">
        <div className="bk-selbar">
          <button className="bk-btn" style={{ padding: "4px 10px" }} onClick={onBack}>←</button>
          <h1>생존자</h1><span className="sub">누구로 버틸까 ▾</span>
        </div>
        <div className="bk-tabs">
          {TABS.map((t) => <button key={t.k} className={tab === t.k ? "on" : ""} onClick={() => setTab(t.k)}>{t.name}{t.k === "villain" && <sup>3</sup>}</button>)}
        </div>
      </div>
      <div className="bk-grid">
        {list.map((id) => {
          const c = CHARS[id];
          const locked = !c.playable;
          return (
            <button key={id} className="bk-card" onClick={() => setSel(id)}>
              <div className={`bk-cover ${locked ? "locked" : ""}`} style={{ background: `linear-gradient(165deg, ${c.cover[1]} 0%, ${c.cover[0]} 85%)` }}>
                <div className="pt"><Portrait id={id} ex={c.arch === "villain" ? "sly" : id === "harin" ? "sad" : "neutral"} /></div>
                {!locked && <div className="vt">{c.name.length > 3 ? c.name.split(" ")[0] : c.name}</div>}
                <div className="corner">{locked ? "적" : c.difficulty}</div>
                {!locked && c.difficulty === "쉬움" && <div className="badge">추천</div>}
                {!locked && c.difficulty === "어려움" && <div className="badge hard">도전</div>}
              </div>
              <div className="bk-cmeta">{!locked && <span className="up">UP</span>}{locked ? "???" : c.name}</div>
              <div className="bk-csub">{locked ? <span>이야기 속에서 만남</span> : <>{c.tagline} <span>· {c.job}</span></>}</div>
            </button>
          );
        })}
      </div>
      {sel && (
        <div className="bk-modal" onClick={() => setSel(null)}>
          <div className="bk-box" onClick={(e) => e.stopPropagation()}>
            <button className="bk-x" onClick={() => setSel(null)}>✕</button>
            <CharSheet id={sel} />
            <div className="bk-pf">
              <div className="grow">{CHARS[sel].playable ? `시작 물자: 기본 + ${CHARS[sel].items}` : "이 인물은 이야기 속에서 만나게 됩니다."}</div>
              {CHARS[sel].playable && <button className="bk-btn pri big" onClick={() => onStart(sel)}>이 사람으로 시작</button>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CharSheet({ id, g }: { id: CharId; g?: G }) {
  const c = CHARS[id];
  const hidden = !c.playable && !g;
  const skills = g ? g.people[id].skills : c.skills;
  return (
    <div className="bk-prof">
      <div className="bigp" style={{ background: `linear-gradient(165deg, ${c.cover[1]}, ${c.cover[0]})` }}><Portrait id={id} ex={c.arch === "villain" ? "sly" : "neutral"} /></div>
      <div>
        <div className="heavy" style={{ fontSize: 28 }}>{c.name}</div>
        <div style={{ fontWeight: 800, opacity: 0.7, fontSize: 13 }}>{c.job} · {c.archLabel}</div>
        <div className="bk-quote">“{c.quote}”</div>
        <div className="bk-stats">
          {(["str", "int", "cha", "wil"] as const).map((k) => (
            <FragmentRow key={k} label={{ str: "힘", int: "지능", cha: "매력", wil: "의지" }[k]} v={c[k]} />
          ))}
        </div>
        <div className="bk-cards">
          {(Object.keys(skills) as SkillId[]).filter((k) => skills[k]).map((k) => <span key={k} className="bk-kcard">{SKILL_LABEL[k]}<i>{LEVEL_LABEL[skills[k] || 0]}</i></span>)}
          {!Object.keys(skills).length && <span style={{ fontSize: 12, opacity: 0.6 }}>지식 카드 없음</span>}
        </div>
        <div style={{ fontSize: 13 }}><b>벙커에 가진 것</b> · {c.items}</div>
        {!hidden && !g && <div style={{ fontSize: 13, marginTop: 4 }}><b>숨은 동기</b> · {c.motiveText}</div>}
      </div>
    </div>
  );
}
function FragmentRow({ label, v }: { label: string; v: number }) {
  return (<><span>{label}</span><div className="bk-bar"><i style={{ width: `${v * 10}%`, background: "#ffd23f" }} /></div><span>{v}</span></>);
}

/* ================= HUD ================= */
function Hud({ g, onMenu, onTitle }: { g: G; onMenu: (k: "people" | "map" | "craft" | "ledger" | "help") => void; onTitle: () => void }) {
  const n = members(g).length;
  const phase = { morning: "아침", day: "낮", night: "밤", over: "끝" }[g.phase];
  const R = (k: ResKey, low: boolean, extra?: string) => (
    <div className={`bk-r ${low ? "low" : ""}`} title={RES_LABEL[k]}>{RES_ICON[k]} {fmtN(g.res[k])}{extra && <small>{extra}</small>}</div>
  );
  return (
    <div className="bk-hud">
      <div className="bk-day"><b>{g.day}일째</b><span>{phase} · {g.day <= 7 ? "1장" : g.day <= 30 ? "2장" : "3장"}</span></div>
      <div className="bk-res">
        {R("food", g.res.food < n * 2, `${n}명`)}
        {R("water", g.res.water < n * 2)}
        {R("fuel", g.res.fuel < 5)}
        {R("filter", g.filterLife <= 2 && g.res.filter === 0, `${g.filterLife}일`)}
        {R("meds", false)}
        {R("parts", false)}
        {g.res.ammo > 0 && R("ammo", false)}
        {g.res.gold > 0 && R("gold", false)}
        <div className={`bk-r ${g.morale < 30 ? "low" : ""}`} title="사기">☺ {g.morale}</div>
        <div className="bk-r" title="방어">🛡️ {g.defense}</div>
      </div>
      <div className="bk-menu">
        <button className="bk-btn" onClick={() => onMenu("people")}>👥<span className="lb"> 사람들</span></button>
        <button className="bk-btn" onClick={() => onMenu("map")}>🗺️<span className="lb"> 지도</span></button>
        <button className="bk-btn" onClick={() => onMenu("craft")}>🔧<span className="lb"> 제작</span></button>
        <button className="bk-btn" onClick={() => onMenu("ledger")}>📒<span className="lb"> 장부</span></button>
        <button className="bk-btn" onClick={() => onMenu("help")}>?</button>
        <button className="bk-btn dark" onClick={onTitle}>💾<span className="lb"> 저장·나가기</span></button>
      </div>
    </div>
  );
}

function MemStatus({ g, id }: { g: G; id: CharId }) {
  const p = g.people[id];
  return (
    <div className="bk-st">
      {p.starve > 0 && <span className="bk-chip bad">굶음 {p.starve}일</span>}
      {p.thirst > 0 && <span className="bk-chip bad">갈증 {p.thirst}일</span>}
      {p.infected >= 0 && <span className="bk-chip bad">☣️ 감염 {p.infected + 1}/4일째</span>}
      {p.injured > 0 && <span className="bk-chip bad">🩸 부상</span>}
      {id !== g.player && p.debt >= 1 && <span className="bk-chip">😒 불만</span>}
    </div>
  );
}

/* ================= 아침 회의 ================= */
function Morning({ g, patch, onDone }: { g: G; patch: (f: (n: G) => void) => void; onDone: () => void }) {
  const ms = members(g);
  const need = rationNeed(g);
  const today = g.log.filter((l) => l.d === g.day - 1 && l.t.startsWith("🔍"));
  const RATIONS: [number, string][] = [[0, "굶김"], [0.5, "절반"], [1, "정량"], [1.5, "넉넉히"]];
  return (
    <div className="bk-box">
      <div className="bk-ph"><h2>☀️ 아침 회의</h2><p>남은 물자를 확인하고 식량을 나눈다. 물은 1씩 자동 배급.</p><span className="tag">{g.day}일째</span></div>
      <div className="bk-pb">
        {g.day === 1 && <div className="bk-note">첫날이에요. 모두 정량을 먹고 시작해요. 식량이 바닥나기 전에 바깥과 이웃에 눈을 돌려야 합니다.</div>}
        {today.map((l, i) => <div key={i} className="bk-note bad">{l.t}</div>)}
        {ms.map((id) => {
          const p = g.people[id];
          const r = g.ration[id] ?? 1;
          return (
            <div key={id} className="bk-mem">
              <Face id={id} ex={p.starve > 0 || p.hp < 40 ? "sad" : "neutral"} />
              <div>
                <div className="bk-nm">{CHARS[id].name}{id === g.player && <span className="bk-chip">나</span>}<em>체력 {p.hp}</em></div>
                <div className="bk-bar hp"><i style={{ width: `${p.hp}%` }} /></div>
                <MemStatus g={g} id={id} />
                <div className="bk-seg">
                  {RATIONS.map(([v, l]) => <button key={v} className={r === v ? "on" : ""} onClick={() => patch((n) => { n.ration[id] = v; })}>{l}</button>)}
                </div>
                {(p.infected >= 0 || p.injured > 0) && (
                  <label className="bk-tog"><input type="checkbox" checked={g.treat.includes(id)} disabled={g.res.meds < 1 && !g.treat.includes(id)} onChange={(e) => patch((n) => { n.treat = e.target.checked ? [...n.treat, id] : n.treat.filter((x) => x !== id); })} />💊 치료한다 (의약품 1)</label>
                )}
              </div>
            </div>
          );
        })}
        {ms.length > 1 && (
          <label className="bk-tog"><input type="checkbox" checked={g.sneak} onChange={(e) => patch((n) => { n.sneak = e.target.checked; })} />🤫 몰래 내 몫을 하나 더 챙긴다 <span style={{ opacity: 0.6, fontWeight: 600 }}>(들키면 신뢰 폭락)</span></label>
        )}
        <div className={`bk-note ${need > g.res.food ? "bad" : ""}`}>필요한 식량 {fmtN(need)} / 창고 {fmtN(g.res.food)}{need > g.res.food ? " — 모자라요! 누군가는 굶게 됩니다." : ""}</div>
      </div>
      <div className="bk-pf"><div className="grow">공평하게 나누면 사기가 오르고, 차별하면 불만이 쌓여요.</div><button className="bk-btn pri big" onClick={onDone}>회의 끝</button></div>
    </div>
  );
}

/* ================= 낮 계획 ================= */
function DayPlan({ g, setPlan, onPick, onDone, onPerson }: { g: G; setPlan: (id: CharId, p: Plan[]) => void; onPick: (id: CharId) => void; onDone: () => void; onPerson: (id: CharId) => void }) {
  const ms = members(g);
  const empty = ms.filter((id) => usedSlots(g, id) < slotsOf(g, id)).length;
  return (
    <div className="bk-box">
      <div className="bk-ph"><h2>🗓️ 낮 행동</h2><p>사람마다 행동 2칸. 탐사·가르치기·먼 방문은 2칸을 씁니다.</p><span className="tag">{g.day}일째</span></div>
      <div className="bk-pb">
        {ms.map((id) => {
          const plans = g.plan[id] || [];
          const slots = slotsOf(g, id);
          const used = usedSlots(g, id);
          const p = g.people[id];
          return (
            <div key={id} className="bk-mem">
              <button style={{ border: 0, padding: 0, background: "none" }} onClick={() => onPerson(id)}><Face id={id} /></button>
              <div>
                <div className="bk-nm">{CHARS[id].name}<em>{CHARS[id].job} · 체력 {p.hp}</em></div>
                <MemStatus g={g} id={id} />
                <div className="bk-slots">
                  {plans.map((pl, i) => (
                    <button key={i} className={`bk-slot on ${costOf(g, pl) === 2 ? "wide" : ""}`} title="눌러서 취소" onClick={() => setPlan(id, plans.filter((_, k) => k !== i))}>{planLabel(pl)}<small>눌러서 취소</small></button>
                  ))}
                  {used < slots && <button className="bk-slot" onClick={() => onPick(id)}>＋ 행동 고르기<small>{slots - used}칸 남음</small></button>}
                  {slots < 2 && <span className="bk-chip bad" style={{ alignSelf: "center" }}>몸이 안 좋아 1칸</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="bk-pf"><div className="grow">{empty ? `빈칸이 있는 사람 ${empty}명 — 빈칸은 쉬는 시간이 돼요.` : "모두 할 일이 정해졌다."}</div><button className="bk-btn pri big" onClick={onDone}>하루 시작</button></div>
    </div>
  );
}

function ActionPicker({ g, id, onClose, onAdd }: { g: G; id: CharId; onClose: () => void; onAdd: (p: Plan) => void }) {
  const [step, setStep] = useState<"root" | "explore" | "craft" | "visit" | "sub" | "trade" | "share" | "teach" | "watch" | "radio">("root");
  const [target, setTarget] = useState<CharId | null>(null);
  const [tg, setTg] = useState<{ give: ResKey; gn: number; get: ResKey; nn: number }>({ give: "parts", gn: 2, get: "food", nn: 1 });
  const left = slotsOf(g, id) - usedSlots(g, id);
  const ms = members(g);
  const planned = (k: Plan["kind"]) => ms.some((m) => (g.plan[m] || []).some((p) => p.kind === k));
  const neighbors = (Object.keys(g.people) as CharId[]).filter((c) => c !== g.player && g.people[c].met && !["member", "dead", "gone", "unknown"].includes(g.people[c].stage) && CHARS[c].arch !== "villain");
  const opt = (ico: string, name: string, desc: string, cost: number, onClick: () => void, off?: string) => (
    <button className="bk-opt" disabled={!!off || cost > left} onClick={onClick}>
      <span className="ico">{ico}</span>
      <span><b>{name}</b><small>{off || (cost > left ? "칸이 모자라요" : desc)}</small></span>
      <span className="cost">{cost}칸</span>
    </button>
  );
  let body: React.ReactNode = null;
  if (step === "root") {
    body = (
      <div className="bk-list">
        {opt("🎒", "탐사", "청림시 구역에서 물자를 구해 옴 · 위험", 2, () => setStep("explore"), id === "jun" && g.player !== "jun" ? undefined : undefined)}
        {opt("🔧", "제작", "지식을 합쳐 물건을 만듦", 1, () => setStep("craft"))}
        {opt("🚪", "이웃 방문", "대화·거래·나눔·동맹·위협…", 1, () => setStep("visit"), neighbors.length ? undefined : "아는 이웃이 없음 — '단지 둘러보기'로 찾아보세요")}
        {opt("🔦", "단지 둘러보기", "새 이웃을 찾거나 빈 벙커를 뒤짐", 1, () => onAdd({ kind: "scout" }))}
        {opt("🌱", "돌보기·청소", g.built.hydro || g.built.purifier ? "재배실·정화기에서 식량/물 추가" : "벙커 정리 (사기 +1)", 1, () => onAdd({ kind: "tend" }))}
        {opt("🧱", "방어 보강", "부품 1 → 방어 +1~2", 1, () => onAdd({ kind: "fortify" }), g.res.parts < 1 ? "부품이 없음" : undefined)}
        {opt("🛏️", "휴식", "체력 +15, 부상 회복", 1, () => onAdd({ kind: "rest" }))}
        {ms.length > 1 && opt("📖", "가르치기", "지식 카드를 한 단계 낮게 전수", 2, () => setStep("teach"))}
        {ms.length > 1 && opt("👁️", "감시", "구성원의 속마음을 살핌", 1, () => setStep("watch"))}
        {g.built.radio ? opt("📻", "무전", "다른 구역 리더와 연락", 1, () => setStep("radio"), planned("radio") ? "오늘 무전은 이미 함" : undefined) : null}
      </div>
    );
  } else if (step === "explore") {
    body = <ZonePicker g={g} onPick={(z) => onAdd({ kind: "explore", zone: z })} who={id} />;
  } else if (step === "craft") {
    body = (
      <div className="bk-list">
        {RECIPES.filter((r) => !r.locked).map((r) => {
          const ok = recipeOk(g, r);
          const c = recipeCost(g, r);
          return opt(["", "🩹", "💧", "📡", "🧬"][r.tier], r.name, `${r.desc} · ${Object.entries(c).map(([k, v]) => `${RES_ICON[k as ResKey]}${v}`).join(" ")}`, 1, () => onAdd({ kind: "craft", recipe: r.id }), ok.ok ? undefined : ok.why);
        })}
      </div>
    );
  } else if (step === "visit") {
    body = (
      <div className="bk-list">
        {neighbors.map((c) => {
          const far = !!CHARS[c].far;
          return (
            <button key={c} className="bk-opt" disabled={(far ? 2 : 1) > left} onClick={() => { setTarget(c); setStep("sub"); }}>
              <Face id={c} sm />
              <span><b>{CHARS[c].name}</b><small>{STAGE_LABEL[g.people[c].stage]} · {far ? ZONES[CHARS[c].far as ZoneId].name : "딥홈 B단지"}</small></span>
              <span className="cost">{far ? 2 : 1}칸</span>
            </button>
          );
        })}
      </div>
    );
  } else if (step === "sub" && target) {
    const p = g.people[target];
    const subs: VisitSub[] = ["talk", "trade", "share", "info", "pact", "recruit", "threaten"];
    if (p.stage === "ally" || p.stage === "trader") subs.push("betray");
    body = (
      <div className="bk-list">
        <div className="bk-note">{CHARS[target].name} · {STAGE_LABEL[p.stage]} · 신뢰 {p.trust} · 호감 {p.affection} · 두려움 {p.fear}{p.wants ? ` · 원하는 것: ${RES_LABEL[p.wants]}` : ""}</div>
        {subs.map((s) => {
          const L = SUB_LABEL[s];
          const go = () => {
            if (s === "trade") setStep("trade");
            else if (s === "share") setStep("share");
            else onAdd({ kind: "visit", target, sub: s });
          };
          return (
            <button key={s} className="bk-opt" onClick={go}>
              <span className="ico">{L.ico}</span><span><b>{L.name}</b><small>{L.desc}</small></span>
            </button>
          );
        })}
      </div>
    );
  } else if (step === "trade" && target) {
    const odds = tradeOdds(g, id, target, [tg.give, tg.gn], [tg.get, tg.nn]);
    const p = g.people[target];
    const amt = (v: number) => (v >= 10 ? "많음" : v >= 4 ? "꽤" : v > 0 ? "조금" : "없음");
    const keys: ResKey[] = ["food", "water", "fuel", "meds", "parts", "ammo", "filter", "gold"];
    body = (
      <div>
        <div className="bk-note">{first(target)}이(가) 가진 것(어림): {(["food", "water", "meds", "parts", "fuel"] as ResKey[]).map((k) => `${RES_ICON[k]}${amt(p.stock[k])}`).join(" · ")}</div>
        <TradeRow label="내가 줄 것" keys={keys} k={tg.give} n={tg.gn} max={g.res[tg.give]} onK={(k) => setTg({ ...tg, give: k })} onN={(n) => setTg({ ...tg, gn: n })} />
        <TradeRow label="받을 것" keys={keys} k={tg.get} n={tg.nn} max={9} onK={(k) => setTg({ ...tg, get: k })} onN={(n) => setTg({ ...tg, nn: n })} />
        <div className={`bk-note ${odds < 1 ? "bad" : ""}`}>상대 반응 예상: <b>{odds >= 1.15 ? "흔쾌히 받아들일 것 같다" : odds >= 1 ? "받아들일 것 같다" : odds >= 0.75 ? "애매하다 — 조금 더 얹어야 할 듯" : "어림없다"}</b></div>
        <button className="bk-btn pri" disabled={g.res[tg.give] < tg.gn} onClick={() => onAdd({ kind: "visit", target, sub: "trade", give: [tg.give, tg.gn], get: [tg.get, tg.nn] })}>이 조건으로 제안</button>
      </div>
    );
  } else if (step === "share" && target) {
    body = (
      <div>
        <TradeRow label="나눌 것" keys={["food", "water", "meds", "parts", "fuel"]} k={tg.give} n={tg.gn} max={g.res[tg.give]} onK={(k) => setTg({ ...tg, give: k })} onN={(n) => setTg({ ...tg, gn: n })} />
        <button className="bk-btn pri" disabled={g.res[tg.give] < tg.gn || tg.gn < 1} onClick={() => onAdd({ kind: "visit", target, sub: "share", give: [tg.give, tg.gn] })}>나눠 준다</button>
      </div>
    );
  } else if (step === "teach") {
    const pairs: { s: CharId; sk: SkillId; lv: number }[] = [];
    for (const s of ms) if (s !== id) for (const sk of Object.keys(g.people[id].skills) as SkillId[]) {
      const L = g.people[id].skills[sk] || 0;
      if (L >= 2 && (g.people[s].skills[sk] || 0) < L - 1) pairs.push({ s, sk, lv: L - 1 });
    }
    body = (
      <div className="bk-list">
        {!pairs.length && <div className="bk-note">가르칠 수 있는 게 없어요. (숙련 이상 카드만 한 단계 낮게 전수)</div>}
        {pairs.map((x, i) => (
          <button key={i} className="bk-opt" onClick={() => onAdd({ kind: "teach", target: x.s, skill: x.sk })}>
            <Face id={x.s} sm /><span><b>{first(x.s)}에게 {SKILL_LABEL[x.sk]}</b><small>{LEVEL_LABEL[x.lv]} 카드 · 가르치면 공동체는 강해지지만, 나만의 쓸모는 줄어든다</small></span>
          </button>
        ))}
      </div>
    );
  } else if (step === "watch") {
    body = (
      <div className="bk-list">
        {ms.filter((m) => m !== id && m !== g.player).map((m) => (
          <button key={m} className="bk-opt" onClick={() => onAdd({ kind: "watch", target: m })}><Face id={m} sm /><span><b>{first(m)} 감시</b><small>틀리면 결백한 사람의 신뢰를 잃는다</small></span></button>
        ))}
        {ms.length <= 2 && ms.every((m) => m === id || m === g.player) && <div className="bk-note">감시할 구성원이 없어요.</div>}
      </div>
    );
  } else if (step === "radio") {
    const leaders = (["miran", "malsun", "marco"] as CharId[]).filter((c) => c !== g.player && g.people[c].met);
    body = (
      <div className="bk-list">
        <button className="bk-opt" onClick={() => onAdd({ kind: "radio" })}><span className="ico">📡</span><span><b>주파수 탐색</b><small>새 리더와 연결</small></span></button>
        {leaders.map((c) => <button key={c} className="bk-opt" onClick={() => onAdd({ kind: "radio", target: c })}><Face id={c} sm /><span><b>{CHARS[c].name}에게 무전</b><small>신뢰·호감 + · 리더마다 도움</small></span></button>)}
      </div>
    );
  }
  return (
    <div className="bk-modal" onClick={onClose}>
      <div className="bk-box" onClick={(e) => e.stopPropagation()}>
        <button className="bk-x" onClick={onClose}>✕</button>
        <div className="bk-ph" style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <Face id={id} sm />
          <div><h2 style={{ fontSize: 20 }}>{CHARS[id].name}의 행동</h2><p>{left}칸 남음{step !== "root" && <> · <a style={{ textDecoration: "underline", cursor: "pointer" }} onClick={() => setStep("root")}>← 처음으로</a></>}</p></div>
        </div>
        <div className="bk-pb">{body}</div>
      </div>
    </div>
  );
}

function TradeRow({ label, keys, k, n, max, onK, onN }: { label: string; keys: ResKey[]; k: ResKey; n: number; max: number; onK: (k: ResKey) => void; onN: (n: number) => void }) {
  return (
    <div style={{ margin: "8px 0" }}>
      <div style={{ fontWeight: 900, fontSize: 13 }}>{label}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 4, margin: "4px 0" }}>
        {keys.map((x) => <button key={x} className={`bk-chip ${x === k ? "good" : ""}`} style={x === k ? { background: "#171515", color: "#fff" } : undefined} onClick={() => onK(x)}>{RES_ICON[x]} {RES_LABEL[x]}</button>)}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <button className="bk-btn" style={{ padding: "2px 10px" }} onClick={() => onN(Math.max(1, n - 1))}>−</button>
        <b style={{ fontSize: 18, minWidth: 24, textAlign: "center" }}>{n}</b>
        <button className="bk-btn" style={{ padding: "2px 10px" }} onClick={() => onN(Math.min(9, n + 1))}>＋</button>
        <span style={{ fontSize: 12, opacity: 0.6 }}>(우리 창고 {fmtN(max)})</span>
      </div>
    </div>
  );
}

/* ================= 밤 ================= */
function Night({ g, patch, onDone }: { g: G; patch: (f: (n: G) => void) => void; onDone: () => void }) {
  const ms = members(g);
  const { power } = nightPower(g);
  const targets = (Object.keys(g.people) as CharId[]).filter((c) => c !== g.player && g.people[c].met && !CHARS[c].far && !["member", "dead", "gone"].includes(g.people[c].stage) && CHARS[c].arch !== "villain" && Object.values(g.people[c].stock).some((v) => v > 0));
  const warn: string[] = [];
  if (g.flags.tributeDue === g.day && !g.flags.tributePaid) warn.push("🚜 오늘 밤 철거반이 온다!");
  if (g.flags.purityRaid === g.day) warn.push("🔥 오늘 밤 정화회가 온다!");
  if (g.flags.hordeDay === g.day) warn.push("🧟 오늘 밤 공허체 대이동!");
  if (g.filterLife <= 1 && g.res.filter === 0) warn.push("🌀 필터 수명이 끝나 간다 — 포자 감염 위험");
  if (g.res.fuel <= 1) warn.push("⛽ 연료가 바닥 — 정전되면 환기가 멈춘다");
  return (
    <div className="bk-box">
      <div className="bk-ph" style={{ background: "#1b2340", color: "#fff" }}><h2>🌙 밤</h2><p style={{ opacity: 0.85 }}>포자와 습격의 시간. 보초를 세울지, 문을 잠그고 버틸지.</p><span className="tag">{g.day}일째</span></div>
      <div className="bk-pb">
        {warn.map((w, i) => <div key={i} className="bk-note bad">{w}</div>)}
        <div style={{ fontWeight: 900, margin: "4px 0" }}>보초 (밤새 깨어 있으면 습격·도둑을 막기 쉬움)</div>
        <div className="bk-list">
          {ms.map((id) => {
            const on = g.night.guards.includes(id);
            return (
              <label key={id} className="bk-opt" style={{ cursor: "pointer" }}>
                <Face id={id} sm />
                <span><b>{CHARS[id].name}</b><small>힘 {CHARS[id].str}{g.people[id].injured ? " · 부상" : ""}</small></span>
                <input type="checkbox" style={{ marginLeft: "auto", width: 20, height: 20 }} checked={on} onChange={(e) => patch((n) => { n.night.guards = e.target.checked ? [...n.night.guards, id] : n.night.guards.filter((x) => x !== id); })} />
              </label>
            );
          })}
        </div>
        <div style={{ fontWeight: 900, margin: "10px 0 4px" }}>문</div>
        <div className="bk-seg">
          <button className={g.night.door === "lock" ? "on" : ""} onClick={() => patch((n) => { n.night.door = "lock"; })}>🔒 잠근다</button>
          <button className={g.night.door === "open" ? "on" : ""} onClick={() => patch((n) => { n.night.door = "open"; })}>🚪 조금 열어 둔다 (위험↑)</button>
        </div>
        <div style={{ fontWeight: 900, margin: "10px 0 4px" }}>나({first(g.player)})의 밤</div>
        <div className="bk-seg">
          <button className={g.night.act === "sleep" ? "on" : ""} onClick={() => patch((n) => { n.night.act = "sleep"; n.night.target = undefined; })}>😴 잔다</button>
          <button className={g.night.act === "steal" ? "on" : ""} disabled={!targets.length} onClick={() => patch((n) => { n.night.act = "steal"; n.night.target = targets[0]; })}>🌙 훔치러 간다</button>
          <button className={g.night.act === "watch" ? "on" : ""} disabled={ms.length < 2} onClick={() => patch((n) => { n.night.act = "watch"; n.night.target = ms.find((x) => x !== g.player); })}>👁️ 몰래 지켜본다</button>
        </div>
        {g.night.act !== "sleep" && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
            {(g.night.act === "steal" ? targets : ms.filter((x) => x !== g.player)).map((c) => (
              <button key={c} className="bk-chip" style={g.night.target === c ? { background: "#171515", color: "#fff" } : undefined} onClick={() => patch((n) => { n.night.target = c; })}>{first(c)}</button>
            ))}
          </div>
        )}
        {g.night.act === "steal" && <div className="bk-note bad">들키면 원수가 되고 평판이 떨어집니다.{(g.player === "jun" || g.people.jun.stage === "member") ? " (준이의 환기구 길 덕에 성공률 ↑)" : ""}</div>}
        <div className="bk-note">🛡️ 지금 방어 힘 ≈ {power} (+운)</div>
      </div>
      <div className="bk-pf"><div className="grow">밤에만 일어나는 도둑질과 배신도 있다.</div><button className="bk-btn dark big" onClick={onDone}>밤을 보낸다</button></div>
    </div>
  );
}

/* ================= 사람들 ================= */
function People({ g, onClose, onOpen }: { g: G; onClose: () => void; onOpen: (id: CharId) => void }) {
  const ids = (Object.keys(g.people) as CharId[]).filter((id) => id === g.player || g.people[id].met);
  const order = ["member", "ally", "trader", "stranger", "enemy", "gone", "dead"];
  ids.sort((a, b) => (a === g.player ? -1 : b === g.player ? 1 : order.indexOf(g.people[a].stage) - order.indexOf(g.people[b].stage)));
  return (
    <div className="bk-modal wide" onClick={onClose}>
      <div className="bk-box" onClick={(e) => e.stopPropagation()}>
        <button className="bk-x" onClick={onClose}>✕</button>
        <div className="bk-ph"><h2>👥 사람들</h2><p>신뢰(약속)·호감(정)·두려움(위협). 배신 임계치는 보이지 않는다 — 단서로 눈치채야 한다.</p></div>
        <div className="bk-pb" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: 10 }}>
          {ids.map((id) => {
            const p = g.people[id];
            return (
              <button key={id} className="bk-opt" style={{ alignItems: "flex-start" }} onClick={() => onOpen(id)}>
                <Face id={id} ex={p.stage === "enemy" ? "angry" : p.stage === "dead" ? "hurt" : p.affection > 50 ? "smile" : "neutral"} />
                <span style={{ flex: 1 }}>
                  <b>{CHARS[id].name} {id === g.player ? "(나)" : ""}</b>
                  <small>{CHARS[id].job} · <b style={{ display: "inline" }}>{id === g.player ? "주인공" : STAGE_LABEL[p.stage]}</b></small>
                  {id !== g.player && <RelBars p={p} />}
                  {p.clues.length > 0 && id !== g.player && <small style={{ color: "#c22" }}>🔍 단서 {p.clues.length}</small>}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
function RelBars({ p }: { p: G["people"][CharId] }) {
  return (
    <span style={{ display: "grid", gridTemplateColumns: "36px 1fr", gap: "2px 6px", fontSize: 11, fontWeight: 800, marginTop: 4, alignItems: "center" }}>
      <span>신뢰</span><span className="bk-bar" style={{ margin: 0 }}><i style={{ width: `${(p.trust + 100) / 2}%`, background: p.trust < 0 ? "#e8364f" : "#12b5a6" }} /></span>
      <span>호감</span><span className="bk-bar" style={{ margin: 0 }}><i style={{ width: `${p.affection}%`, background: "#ff7aa0" }} /></span>
      <span>두려움</span><span className="bk-bar" style={{ margin: 0 }}><i style={{ width: `${p.fear}%`, background: "#6b5aa6" }} /></span>
    </span>
  );
}
function Person({ g, id, onClose }: { g: G; id: CharId; onClose: () => void }) {
  const p = g.people[id];
  return (
    <div className="bk-modal" onClick={onClose}>
      <div className="bk-box" onClick={(e) => e.stopPropagation()}>
        <button className="bk-x" onClick={onClose}>✕</button>
        <div style={{ overflow: "auto" }}>
          <CharSheet id={id} g={g} />
          <div style={{ padding: "0 14px 14px" }}>
            {id !== g.player ? (
              <>
                <div className="bk-nm">{STAGE_LABEL[p.stage]} <em>· 체력 {p.hp}</em></div>
                <RelBars p={p} />
                {p.stage === "member" && <MemStatus g={g} id={id} />}
                <div style={{ fontWeight: 900, margin: "10px 0 4px" }}>🔍 단서·메모</div>
                <div className="bk-clues">{p.clues.length ? p.clues.map((c, i) => <div key={i}>{c}</div>) : <div style={{ opacity: 0.6 }}>아직 눈에 띄는 것이 없다.</div>}</div>
              </>
            ) : (
              <>
                <div style={{ fontSize: 13 }}><b>숨은 동기</b> · {CHARS[id].motiveText}</div>
                <MemStatus g={g} id={id} />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================= 지도 ================= */
function ZonePicker({ g, onPick, who }: { g: G; onPick: (z: ZoneId) => void; who: CharId }) {
  return (
    <div>
      <MapSvg g={g} onPick={onPick} />
      <div className="bk-list" style={{ marginTop: 10 }}>
        {(Object.keys(ZONES) as ZoneId[]).map((z) => {
          const zd = ZONES[z];
          const open = zoneOpen(g, z);
          const danger = Math.round(zd.enc * 100);
          return (
            <button key={z} className="bk-opt" disabled={!open} onClick={() => onPick(z)}>
              <span className="ico" style={{ width: 14, height: 14, borderRadius: 4, background: zd.color, border: "2px solid #171515" }} />
              <span><b>{zd.name}</b><small>{open ? `${Object.keys(zd.loot).map((k) => RES_ICON[k as ResKey]).join("")} · 조우 ${danger}% · 포자 ${Math.round(zd.spore * 100)}% · ${zd.hazard}` : "🔒 무전으로 항구 선장과 신뢰를 쌓으면 열림"}</small></span>
              {g.flags["stash_" + z] ? <span className="cost">숨은 창고?</span> : null}
            </button>
          );
        })}
      </div>
      <div className="bk-note">{first(who)} 힘 {CHARS[who].str} · 무기 {g.weapon} · 탄약 {g.res.ammo} · 마스크 {g.masks} · 연막탄 {g.smoke}</div>
    </div>
  );
}
function MapSvg({ g, onPick }: { g: G; onPick?: (z: ZoneId) => void }) {
  const shapes: Record<ZoneId, string> = {
    industry: "M40 30 L300 20 L330 160 L200 200 L60 180 Z",
    bio: "M560 20 L860 40 L870 210 L700 220 L600 160 Z",
    downtown: "M330 160 L600 160 L700 220 L640 380 L380 390 L280 300 L200 200 Z",
    farm: "M20 300 L280 300 L380 390 L360 560 L40 580 Z",
    armory: "M700 220 L870 210 L880 520 L700 540 L640 380 Z",
    port: "M360 560 L380 390 L640 380 L700 540 L640 600 L380 600 Z",
  };
  return (
    <div className="bk-map">
      <svg viewBox="0 0 900 620">
        <defs><pattern id="mt" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.3" fill="rgba(0,0,0,.18)" /></pattern></defs>
        <rect width="900" height="620" fill="#efe6d2" />
        <path d="M0 600 C200 570 300 610 420 590 C560 570 700 610 900 580 L900 620 L0 620 Z" fill="#7fb4cf" stroke="#171515" strokeWidth="3" />
        {(Object.keys(shapes) as ZoneId[]).map((z) => {
          const open = zoneOpen(g, z);
          const [x, y] = ZONES[z].pos;
          return (
            <g key={z} className="bk-zone" onClick={() => open && onPick?.(z)} style={{ cursor: onPick && open ? "pointer" : "default" }}>
              <path d={shapes[z]} fill={ZONES[z].color} opacity={open ? 0.85 : 0.35} stroke="#171515" strokeWidth="4" strokeLinejoin="round" />
              <path d={shapes[z]} fill="url(#mt)" />
              <rect x={x * 9 - 80} y={y * 6.2 - 22} width="160" height="38" rx="4" fill="#fff" stroke="#171515" strokeWidth="3" />
              <text x={x * 9} y={y * 6.2 + 5} textAnchor="middle" fontSize="20" fontWeight="900" fill="#171515">{open ? "" : "🔒 "}{ZONES[z].name}</text>
              {(g.stats["ex_" + z] || 0) > 0 && <text x={x * 9 + 70} y={y * 6.2 - 26} fontSize="22">🚩</text>}
            </g>
          );
        })}
        <g>
          <circle cx="470" cy="280" r="16" fill="#ff3d6e" stroke="#171515" strokeWidth="4" />
          <text x="470" y="320" textAnchor="middle" fontSize="16" fontWeight="900" fill="#171515">딥홈 B단지 (우리 벙커)</text>
        </g>
        {g.flags.mapKnown ? null : <text x="450" y="40" textAnchor="middle" fontSize="15" fill="#171515" opacity=".6">라디오로 구역 정보를 들으면 더 자세해진다</text>}
      </svg>
    </div>
  );
}
function CityMap({ g, onClose }: { g: G; onClose: () => void }) {
  return (
    <div className="bk-modal wide" onClick={onClose}>
      <div className="bk-box" onClick={(e) => e.stopPropagation()}>
        <button className="bk-x" onClick={onClose}>✕</button>
        <div className="bk-ph"><h2>🗺️ 청림시</h2><p>여섯 구역. 낮에만 탐사할 수 있고, 밤에는 포자가 퍼진다.</p></div>
        <div style={{ overflow: "auto" }}>
          <MapSvg g={g} />
          <div className="bk-pb">
            {(Object.keys(ZONES) as ZoneId[]).map((z) => <div key={z} style={{ fontSize: 13, padding: "3px 0" }}><b>{ZONES[z].name}</b> — {ZONES[z].desc} · 얻을 것 {Object.keys(ZONES[z].loot).map((k) => RES_LABEL[k as ResKey]).join(", ")} · ⚠️ {ZONES[z].hazard}</div>)}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================= 제작 ================= */
function Craft({ g, onClose }: { g: G; onClose: () => void }) {
  const tiers = ["", "1. 응급", "2. 자급", "3. 연결", "4. 재건"];
  return (
    <div className="bk-modal wide" onClick={onClose}>
      <div className="bk-box" onClick={(e) => e.stopPropagation()}>
        <button className="bk-x" onClick={onClose}>✕</button>
        <div className="bk-ph"><h2>🔧 제작 — 지식을 합쳐야 열린다</h2><p>벙커 사람들의 지식 카드를 모두 합쳐서 봅니다. 혼자서는 기술 단계가 막혀요.</p></div>
        <div className="bk-pb">
          <div className="bk-cards">
            {(Object.keys(SKILL_LABEL) as SkillId[]).map((sk) => {
              const best = Math.max(0, ...members(g).map((m) => g.people[m].skills[sk] || 0));
              return best ? <span key={sk} className="bk-kcard">{SKILL_LABEL[sk]}<i>{LEVEL_LABEL[best]}</i></span> : null;
            })}
          </div>
          {[1, 2, 3, 4].map((t) => (
            <div key={t}>
              <div className="heavy" style={{ fontSize: 18, margin: "10px 0 4px" }}>{tiers[t]}</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 8 }}>
                {RECIPES.filter((r) => r.tier === t).map((r) => {
                  const ok = recipeOk(g, r);
                  return (
                    <div key={r.id} className="bk-opt" style={{ opacity: ok.ok ? 1 : 0.6, cursor: "default" }}>
                      <span><b>{g.built[r.id] ? "✅ " : ""}{r.name}</b><small>{r.desc}</small><small>필요: {r.need.map((b) => Object.entries(b).map(([k, v]) => `${SKILL_LABEL[k as SkillId]} ${v}`).join("/")).join(" + ")} · {Object.entries(recipeCost(g, r)).map(([k, v]) => `${RES_ICON[k as ResKey]}${v}`).join(" ")}</small>{!ok.ok && <small style={{ color: "#c22" }}>🔒 {ok.why}</small>}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ================= 장부 ================= */
function Ledger({ g, onClose }: { g: G; onClose: () => void }) {
  return (
    <div className="bk-modal" onClick={onClose}>
      <div className="bk-box" onClick={(e) => e.stopPropagation()}>
        <button className="bk-x" onClick={onClose}>✕</button>
        <div className="bk-ph"><h2>📒 장부 · 생존 일지</h2><p>약속은 장부에 남는다. 평판 {g.rep > 0 ? "+" : ""}{g.rep}</p></div>
        <div className="bk-pb">
          <div style={{ fontWeight: 900 }}>약속</div>
          {g.ledger.length ? g.ledger.map((l, i) => <div key={i} className="bk-note" style={{ opacity: l.done ? 0.55 : 1 }}>{l.d}일 · {l.t}{l.due ? ` (기한 ${l.due}일)` : ""}{l.done ? " ✔" : ""}</div>) : <div style={{ opacity: 0.6, fontSize: 13 }}>아직 없음</div>}
          <div style={{ fontWeight: 900, marginTop: 10 }}>일지</div>
          <div className="bk-clues" style={{ maxHeight: 300 }}>{[...g.log].reverse().map((l, i) => <div key={i}>{l.d}일 · {l.t}</div>)}</div>
        </div>
      </div>
    </div>
  );
}

/* ================= 도움말 ================= */
function Help({ onClose }: { onClose: () => void }) {
  return (
    <div className="bk-modal" onClick={onClose}>
      <div className="bk-box" onClick={(e) => e.stopPropagation()}>
        <button className="bk-x" onClick={onClose}>✕</button>
        <div className="bk-ph"><h2>어떻게 하나요?</h2></div>
        <div className="bk-pb bk-help">
          <h4>하루 = 한 턴</h4>
          ☀️ <b>아침 회의</b>에서 식량을 나누고 → 🗓️ <b>낮</b>에 사람마다 행동 2칸을 정하고 → 📖 <b>저녁</b>에 웹툰처럼 사건을 읽으며 선택하고 → 🌙 <b>밤</b>에 보초·문·내 행동을 정합니다.
          <h4>버티는 법</h4>
          식량은 7일 만에 바닥나도록 되어 있어요. 탐사, 이웃과의 거래·나눔, 수경재배로 식량을 늘리세요. 물이 2일, 식량이 3일 끊기면 죽습니다. 연료가 떨어지면 환기가 멈추고, 필터가 다 되면 밤마다 포자 감염 위험이 생겨요. 감염되면 사흘 안에 아침 회의에서 약으로 치료하세요.
          <h4>사람이 더 무섭다</h4>
          모든 인물은 신뢰·호감·두려움을 기억하고, 숨은 동기와 배신 임계치가 있어요. 숫자는 보이지 않으니 단서(말투, 사라진 물자…)를 보고 눈치채세요. 감시로 속을 떠볼 수 있지만 틀리면 결백한 사람을 잃습니다.
          <h4>지식이 곧 무기</h4>
          지식 카드는 직업에서 오고, 책을 줍거나 가르쳐서 늘어납니다. 여러 지식을 합쳐야 정화기·수경재배·무전기 같은 물건을 만들 수 있어요. 무전기를 만들면 다른 구역 리더와 연결됩니다.
          <h4>조작</h4>
          마우스 휠·＋/－로 확대, 오른쪽 아래 층 버튼(B1~B3)으로 층 보기. 벙커 안 인물을 누르면 인물 카드가 열립니다. 진행은 아침마다 자동 저장돼요.
        </div>
      </div>
    </div>
  );
}

/* ================= 엔딩 ================= */
function Ending({ g, onNew, onContinue }: { g: G; onNew: () => void; onContinue: () => void }) {
  const o = g.over!;
  const st = playStyle(g);
  const survivors = members(g).filter((id) => g.people[id].stage !== "dead");
  const clear = o.kind === "clear";
  return (
    <div className="bk-end">
      <div className="bk-endin">
        <div className="fin">{clear ? "2장 완결" : "생존 기록 끝"}</div>
        <h2 className="heavy" style={{ fontSize: 28, margin: "12px 0 4px" }}>{o.title}</h2>
        <p>{o.text}</p>
        <div className="bk-box" style={{ padding: 14, margin: "16px 0", textAlign: "left" }}>
          <div className="heavy" style={{ fontSize: 22 }}>플레이 스타일 · {st.name}</div>
          <div style={{ fontSize: 14 }}>{st.desc}</div>
        </div>
        <div className="bk-endgrid">
          <div><b>{g.day}</b>버틴 날</div>
          <div><b>{survivors.length}</b>살아남은 사람</div>
          <div><b>{g.rep}</b>평판</div>
          <div><b>{g.stats.explores || 0}</b>탐사</div>
          <div><b>{(g.stats.trades || 0) + (g.stats.shares || 0)}</b>거래·나눔</div>
          <div><b>{(g.stats.betrayed || 0) + (g.stats.betrayals || 0)}</b>배신</div>
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap", margin: "10px 0 18px" }}>
          {survivors.map((id) => <div key={id} style={{ width: 70 }}><Face id={id} ex="smile" /><div style={{ fontSize: 12, fontWeight: 800 }}>{first(id)}</div></div>)}
        </div>
        {clear && (
          <div className="bk-note" style={{ textAlign: "left" }}>
            3장(100일)부터는 무전기로 구역끼리 연합 작전을 벌이고, 겨울과 대형 공허체가 옵니다. 이어질 엔딩 후보: 치료제 · 지역 재건 · 탈출 · 홀로 1년 · 새로운 지배자 · 진실 공개
            {g.flags.seraTruth ? " — 당신은 이미 '진실 공개'의 단서를 쥐고 있다." : ""}
          </div>
        )}
        <div className="bk-tbtns" style={{ marginTop: 16 }}>
          {clear && <button className="bk-btn yel big" onClick={onContinue}>계속 버티기 (끝없는 생존)</button>}
          <button className="bk-btn pri big" onClick={onNew}>새로 시작</button>
        </div>
      </div>
    </div>
  );
}
