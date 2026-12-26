"use client";
// C안 · 완전히 새로운 방식: '퀘스트 카드 덱'
// 탭·목록 대신 한 장씩 넘기는 카드. 오른쪽으로 밀면 담기, 왼쪽은 패스, 누르면 뒤집어 자세히.
// 담은 카드는 가방에 모이고, '퀘스트 시작'을 누르면 가까운 순서로 동선을 짜서 지도에 그린다.
import { AuthorFace } from "../StoryAvatar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AREAS, getArea } from "@/lib/areas";
import { CG_COLOR, cgLevel, type CityItem } from "@/lib/cityLive";
import { isOn, todayKST, type CultureEvent } from "@/lib/events";
import type { Locale } from "@/lib/i18n";
import { CAT_COLOR, CAT_ICON, PLACES, type Category } from "@/lib/places";
import { KIND_LABEL, SEED_COUPONS, SEED_POSTS } from "@/lib/protoData";
import { isScrapped, proto, useProto } from "@/lib/protoStore";
import QuestMap from "../../QuestMap";
import { DirectionsChip } from "../../Directions";
import { Ico } from "../../Ico";
import MyTab, { VariantSwitch, type MySeg } from "../old/MyTab";
import { distM, hoursText, isNotice, orderNearest, routeStats, showRoute, snapPlace } from "../route";
import type { Focus } from "../old/shared";
import { useLive } from "../useLive";
import a from "../old/App.module.css";
import d from "./Deck.module.css";

type Kind = "place" | "event" | "live" | "coupon" | "tip";
interface Card {
  key: string;
  kind: Kind;
  id: string; // 담을 때 쓰는 id (장소 id 등)
  title: string;
  icon: string;
  badge: string;
  body: string;
  more?: string;
  lat?: number;
  lon?: number;
  color: string;
  status?: { text: string; color: string };
  xp: number;
  img?: string;
  couponId?: string;
  postId?: string;
  deal?: string;
}
const CG = ["한산", "보통", "약간 붐빔", "붐빔"];
const CAT_BG: Partial<Record<Category, string>> = {};

/** 실시간 카드 제목("지금 ○○, 가기 좋은 타이밍!")에서 장소 이름만 */
const placeName = (c: { title: string }) => c.title.replace(/^지금 |, 가기 좋은 타이밍!$|은\(는\) 지금 붐벼요$/g, "");

function nearCity(p: { lat: number; lon: number }, city: CityItem[] | null) {
  let best: CityItem | undefined;
  let bd = 700;
  for (const c of city ?? []) {
    const m = distM(p, c);
    if (m < bd) {
      bd = m;
      best = c;
    }
  }
  return best;
}

function buildDeck(area: string, events: CultureEvent[], city: CityItem[] | null, skip: (c: Card) => boolean = () => false): Card[] {
  const today = todayKST();
  const st = (p: { lat: number; lon: number }) => {
    const c = nearCity(p, city);
    const lv = cgLevel(c?.cg);
    return lv >= 0 ? { text: `지금 ${CG[lv]}`, color: CG_COLOR[lv] } : undefined;
  };
  const places: Card[] = PLACES.filter((p) => p.area === area)
    .sort((x, y) => (x.tier ?? 9) - (y.tier ?? 9))
    .slice(0, 14)
    .map((p) => ({
      key: `p-${p.id}`,
      kind: "place",
      id: p.id,
      title: p.name.ko,
      icon: CAT_ICON[p.cat],
      badge: p.tier === 1 ? "⭐ 꼭 가볼 곳" : "📍 명소",
      body: p.desc.ko,
      lat: p.lat,
      lon: p.lon,
      color: CAT_BG[p.cat] ?? CAT_COLOR[p.cat],
      status: st(p),
      xp: p.tier === 1 ? 50 : 30,
    }));
  const evs: Card[] = events
    .filter((e) => e.area === area && isOn(e, today) && e.lat && e.lon && !isNotice(e.t.ko ?? ""))
    .sort((x, y) => (x.src === "seoul" ? -1 : 0) - (y.src === "seoul" ? -1 : 0) || x.e.localeCompare(y.e))
    .slice(0, 4)
    .map((e) => ({
      key: `e-${e.id}`,
      kind: "event",
      id: `ev-${e.id}`,
      title: e.t.ko || e.t.en || "",
      icon: e.type === "festival" ? "🎉" : "🎤",
      badge: e.type === "festival" ? "🎉 지금 축제 중" : "🎤 지금 열려요",
      body: `${e.place}\n${e.s.slice(5).replace("-", ".")} – ${e.e.slice(5).replace("-", ".")}${e.price ? ` · ${e.price.slice(0, 30)}` : ""}`,
      lat: e.lat,
      lon: e.lon,
      color: "#7b5cd6",
      xp: 40,
      img: e.img,
    }));
  const here = (city ?? []).filter((c) => c.area === area);
  const quiet = [...here].sort((x, y) => cgLevel(x.cg) - cgLevel(y.cg))[0];
  const busy = [...here].sort((x, y) => cgLevel(y.cg) - cgLevel(x.cg))[0];
  const lives: Card[] = [];
  const snapId = (c: CityItem) => snapPlace(c.name, c.lat, c.lon, area)?.id ?? `city-${c.code}`;
  if (quiet && cgLevel(quiet.cg) <= 1)
    lives.push({
      key: `l-${quiet.code}`,
      kind: "live",
      id: snapId(quiet),
      title: `지금 ${quiet.name}, 가기 좋은 타이밍!`,
      icon: "🟢",
      badge: "📡 실시간 정보",
      body: `서울시 실시간 인파가 '${quiet.cg}'이에요.${quiet.pMin != null ? ` 지금 약 ${Math.round(quiet.pMin / 1000)}~${Math.round((quiet.pMax ?? quiet.pMin) / 1000)}천 명.` : ""} 사진 찍기 좋아요.`,
      lat: quiet.lat,
      lon: quiet.lon,
      color: "#2fb36b",
      status: { text: `지금 ${quiet.cg}`, color: CG_COLOR[cgLevel(quiet.cg)] },
      xp: 40,
    });
  if (busy && cgLevel(busy.cg) >= 2 && busy !== quiet)
    lives.push({
      key: `l-${busy.code}`,
      kind: "live",
      id: snapId(busy),
      title: `${busy.name}은(는) 지금 붐벼요`,
      icon: "🔴",
      badge: "📡 실시간 경고",
      body: `인파 '${busy.cg}'${busy.road === "정체" ? " · 주변 도로도 막혀요" : ""}. 조금 늦게 가거나 다른 곳부터 들르는 걸 추천해요.`,
      lat: busy.lat,
      lon: busy.lon,
      color: "#e8414e",
      status: { text: `지금 ${busy.cg}`, color: CG_COLOR[cgLevel(busy.cg)] },
      xp: 20,
    });
  const coupons: Card[] = SEED_COUPONS.filter((c) => c.area === area).map((c) => ({
    key: `c-${c.id}`,
    kind: "coupon",
    id: `cp-${c.id}`,
    title: c.shop,
    icon: "🎁",
    badge: "🎁 보물 상자",
    body: `${c.title}\n${c.dist}m · ${c.until}까지${c.left != null ? ` · ${c.left}장 남음` : ""}`,
    color: "#e6a417",
    xp: 20,
    couponId: c.id,
    deal: c.deal,
  }));
  const tips: Card[] = SEED_POSTS.filter((p) => p.area === area).map((p) => ({
    key: `t-${p.id}`,
    kind: "tip",
    id: `post-${p.id}`,
    title: p.title,
    icon: "🗨️",
    badge: `🗨️ 여행자 ${KIND_LABEL[p.kind]}`,
    body: p.body,
    more: `${p.flag} ${p.author} · ♥ ${p.likes}`,
    color: "#1f5fae",
    xp: 10,
    postId: p.id,
  }));
  // 섞기: 장소 위주로, 사이사이 실시간·행사·보물·팁
  const out: Card[] = [];
  const keep = (l: Card[]) => l.filter((c) => !skip(c));
  const q = { places: keep(places), evs: keep(evs), lives: keep(lives), coupons: keep(coupons), tips: keep(tips) };
  const pattern: (keyof typeof q)[] = ["places", "places", "lives", "evs", "places", "coupons", "places", "tips", "places", "evs", "lives", "places", "coupons", "tips"];
  const seen = new Set<string>();
  while (Object.values(q).some((l) => l.length)) {
    for (const k of pattern) {
      const c = q[k].shift();
      if (c && !(seen.has(c.id) && k === "places")) {
        seen.add(c.id);
        out.push(c);
      }
    }
  }
  return out;
}

export default function QuestDeck({ locale }: { locale: Locale }) {
  const st = useProto();
  const { events, city } = useLive();
  const [area, setArea] = useState("gyeongbok");
  const [idx, setIdx] = useState(0);
  const [hist, setHist] = useState<{ i: number; kept?: string }[]>([]);
  const [drag, setDrag] = useState({ x: 0, y: 0, on: false });
  const [leaving, setLeaving] = useState<"keep" | "pass" | null>(null);
  const [flip, setFlip] = useState(false);
  const [mode, setMode] = useState<"deck" | "map">("deck");
  const [sheet, setSheet] = useState<"none" | "area" | "menu" | "me">("none");
  const [mySeg, setMySeg] = useState<MySeg>("scrap");
  const [toastMsg, setToastMsg] = useState("");
  const [xpPop, setXpPop] = useState<number | null>(null);
  const toastT = useRef(0);
  const start = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    (window as Window & { __kqmPaused?: boolean }).__kqmPaused = mode !== "map";
    window.dispatchEvent(new CustomEvent("kqm-pause", { detail: mode !== "map" }));
  }, [mode]);
  const toast = useCallback((m: string) => {
    setToastMsg(m);
    window.clearTimeout(toastT.current);
    toastT.current = window.setTimeout(() => setToastMsg(""), 2000);
  }, []);
  const goMap = useCallback((f: Focus) => {
    setSheet("none");
    setMode("map");
    window.setTimeout(() => window.dispatchEvent(new CustomEvent("kqm-focus", { detail: f })), 80);
  }, []);

  const inBag = useCallback((c: Card) => st.plan.some((p) => p.id === c.id) || (c.couponId ? st.coupons.some((x) => x.id === c.couponId) : false) || (c.postId ? isScrapped(st, "post", c.postId) : false), [st]);
  // 덱은 동네·데이터가 바뀔 때만 새로 (이미 가방에 든 카드는 처음부터 빼 둠)
  const cityReady = city !== null;
  const deck = useMemo(
    () => buildDeck(area, events, city, inBag),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- city는 5분마다 바뀌지만 덱 순서가 흔들리지 않게 처음 한 번만 반영
    [area, events, cityReady],
  );
  // 덱을 열 때 이미 가방에 든 카드는 빼 둠 (그 순간 기준으로 한 번만)
  const live = deck;
  const cur = live[idx];
  const next = live.slice(idx + 1, idx + 3);
  const bag = st.plan;
  const stats = routeStats(orderNearest(bag.filter((x) => x.area === (bag[0]?.area ?? area))));
  const xp = bag.length * 35 + st.coupons.length * 20;
  const level = Math.floor(xp / 150) + 1;

  const decide = (dir: "keep" | "pass") => {
    if (!cur || leaving) return;
    setLeaving(dir);
    setFlip(false);
    if (dir === "keep") {
      if (cur.couponId) {
        proto.claim(cur.couponId);
        toast(`🎁 보물 획득! ${cur.title} 쿠폰을 받았어요`);
      } else if (cur.postId) {
        proto.scrap({ type: "post", id: cur.postId, title: cur.title, sub: "여행자 팁", area });
        toast("🗨️ 팁을 스크랩했어요");
      } else if (cur.lat && cur.lon) {
        proto.planAdd({ id: cur.id, area, name: placeName(cur), lat: cur.lat, lon: cur.lon, icon: cur.icon, kind: cur.kind === "event" ? "event" : "place" });
      }
      setXpPop(cur.xp);
      window.setTimeout(() => setXpPop(null), 900);
    }
    window.setTimeout(() => {
      setHist((h) => [...h, { i: idx, kept: dir === "keep" ? cur.key : undefined }]);
      setIdx((i) => i + 1);
      setLeaving(null);
      setDrag({ x: 0, y: 0, on: false });
    }, 230);
  };
  const undo = () => {
    const h = hist[hist.length - 1];
    if (!h) return;
    const c = live[h.i];
    if (h.kept && c && !c.couponId && !c.postId) proto.planRemove(c.id);
    setHist((x) => x.slice(0, -1));
    setIdx(h.i);
    setFlip(false);
  };
  const startQuest = () => {
    const main = bag[0]?.area ?? area;
    const ordered = [...orderNearest(bag.filter((x) => x.area === main)), ...bag.filter((x) => x.area !== main)];
    proto.planSet(ordered);
    setMode("map");
    window.setTimeout(() => showRoute(ordered, { id: "quest", emoji: "🗡️", name: "오늘의 퀘스트", stay: 40 }), 80);
  };

  const onDown = (ev: React.PointerEvent) => {
    if (leaving) return;
    (ev.currentTarget as HTMLElement).setPointerCapture(ev.pointerId);
    start.current = { x: ev.clientX, y: ev.clientY };
    setDrag({ x: 0, y: 0, on: true });
  };
  const onMove = (ev: React.PointerEvent) => {
    if (!start.current) return;
    setDrag({ x: ev.clientX - start.current.x, y: ev.clientY - start.current.y, on: true });
  };
  const onUp = () => {
    if (!start.current) return;
    start.current = null;
    if (drag.x > 90) decide("keep");
    else if (drag.x < -90) decide("pass");
    else {
      if (Math.abs(drag.x) < 6 && Math.abs(drag.y) < 6) setFlip((f) => !f);
      setDrag({ x: 0, y: 0, on: false });
    }
  };
  useEffect(() => {
    if (mode !== "deck" || sheet !== "none") return;
    const k = (ev: KeyboardEvent) => {
      if (ev.key === "ArrowRight") decide("keep");
      else if (ev.key === "ArrowLeft") decide("pass");
      else if (ev.key === " ") setFlip((f) => !f);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  const dx = leaving === "keep" ? 600 : leaving === "pass" ? -600 : drag.x;
  const keepA = Math.max(0, Math.min(1, dx / 90));
  const passA = Math.max(0, Math.min(1, -dx / 90));
  const areaName = getArea(area).name.ko;

  return (
    <div className={`${a.shell} ${d.shell}`}>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&family=Gothic+A1:wght@400;600;800&display=swap" precedence="default" />
      <div className={d.mapWrap} inert={mode !== "map"} aria-hidden={mode !== "map"}>
        <QuestMap locale={locale} />
      </div>

      {mode === "map" && (
        <div className={d.mapBar}>
          <button onClick={() => setMode("deck")}>🃏 카드로</button>
          {bag.length > 0 && (
            <span>
              🗡️ 퀘스트 {bag.length}곳 · 약 {hoursText(stats.min)}
            </span>
          )}
        </div>
      )}

      {mode === "deck" && (
        <div className={d.deckPage}>
          <header className={d.top}>
            <button className={d.areaPill} onClick={() => setSheet("area")}>
              📍 {areaName} <span>▾</span>
            </button>
            <span className={a.grow} />
            <div className={d.lv} title="경험치">
              <b>Lv.{level}</b>
              <i>
                <em style={{ width: `${((xp % 150) / 150) * 100}%` }} />
              </i>
            </div>
            <button className={d.menu} onClick={() => setSheet("menu")} aria-label="메뉴">
              ☰
            </button>
          </header>

          <div className={d.stage}>
            {!cur && (
              <div className={d.done}>
                <div>🏁</div>
                <h2>{areaName} 카드를 다 봤어요!</h2>
                <p>가방에 담은 곳으로 퀘스트를 시작하거나, 다른 동네 덱을 열어 보세요.</p>
                <button onClick={() => setSheet("area")}>다른 동네 덱 열기</button>
                <button className={d.ghostBtn} onClick={() => (setIdx(0), setHist([]))}>
                  처음부터 다시 보기
                </button>
              </div>
            )}
            {next
              .slice()
              .reverse()
              .map((c, i) => (
                <div key={c.key} className={`${d.card} ${d.behind}`} style={{ "--c": c.color, transform: `translateY(${(next.length - i) * 10}px) scale(${1 - (next.length - i) * 0.04})` } as React.CSSProperties} aria-hidden>
                  <div className={d.face}>
                    <div className={d.art}>
                      <Ico i={c.icon} />
                    </div>
                  </div>
                </div>
              ))}
            {cur && (
              <div
                key={cur.key}
                className={`${d.card} ${drag.on ? d.dragging : ""} ${flip ? d.flipped : ""}`}
                style={{ "--c": cur.color, transform: `translate(${dx}px, ${leaving ? 0 : drag.y * 0.25}px) rotate(${dx / 18}deg)` } as React.CSSProperties}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                role="group"
                aria-label={`${cur.badge} ${cur.title}. 오른쪽으로 밀면 담기, 왼쪽은 패스`}
              >
                <div className={d.face}>
                  <span className={d.stampKeep} style={{ opacity: keepA }}>
                    담기!
                  </span>
                  <span className={d.stampPass} style={{ opacity: passA }}>
                    패스
                  </span>
                  <div className={d.art} style={cur.img ? { backgroundImage: `linear-gradient(180deg, transparent 40%, rgba(0,0,0,.35)), url(${cur.img})`, backgroundColor: cur.color } : undefined}>
                    {!cur.img && <Ico i={cur.icon} />}
                    {cur.deal && <b className={d.deal}>{cur.deal}</b>}
                  </div>
                  <div className={d.info}>
                    <div className={d.chips}>
                      <span className={d.badge}>{cur.badge}</span>
                      {cur.status && (
                        <span className={d.live} style={{ color: cur.status.color }}>
                          ● {cur.status.text}
                        </span>
                      )}
                      <span className={d.xp}>+{cur.xp} XP</span>
                    </div>
                    <h2>
                      {cur.title}
                      {cur.lat && cur.lon && cur.kind !== "tip" && <DirectionsChip name={placeName(cur)} lat={cur.lat} lon={cur.lon} />}
                    </h2>
                    <p>{cur.body}</p>
                    <small>탭해서 뒤집기 · ← 패스 · 담기 →</small>
                  </div>
                </div>
                <div className={`${d.face} ${d.back}`}>
                  <h3>
                    <Ico i={cur.icon} /> {cur.title}
                    {cur.lat && cur.lon && cur.kind !== "tip" && <DirectionsChip name={placeName(cur)} lat={cur.lat} lon={cur.lon} />}
                  </h3>
                  <p className={d.backBody}>{cur.body}</p>
                  {cur.more && <p className={d.backMore}>{cur.more}</p>}
                  {cur.status && (
                    <p className={d.backMore}>
                      📡 서울시 실시간: <b style={{ color: cur.status.color }}>{cur.status.text}</b>
                    </p>
                  )}
                  {(() => {
                    const tip = SEED_POSTS.find((p) => p.area === area && (p.placeId === cur.id || (p.placeName && cur.title.includes(p.placeName))));
                    return tip ? (
                      <div className={d.backTip}>
                        <b>
                          🗨️ {tip.flag} {tip.author}의 {KIND_LABEL[tip.kind]}
                        </b>
                        <p>{tip.body}</p>
                      </div>
                    ) : null;
                  })()}
                  <p className={d.backMore}>
                    🏅 담으면 +{cur.xp} XP{cur.kind === "coupon" ? " · 쿠폰함에 바로 들어가요" : cur.kind === "tip" ? " · 스크랩에 저장돼요" : " · 퀘스트 동선에 들어가요"}
                  </p>
                  {cur.lat && cur.lon && <p className={d.backMore}>📏 {areaName} 중심에서 걸어서 약 {Math.max(1, Math.round((distM(cur as { lat: number; lon: number }, { lat: (getArea(area).bbox[0] + getArea(area).bbox[2]) / 2, lon: (getArea(area).bbox[1] + getArea(area).bbox[3]) / 2 }) * 1.3) / 75))}분</p>}
                  {cur.lat && cur.lon && (
                    <button
                      onPointerDown={(ev) => ev.stopPropagation()}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        goMap({ id: cur.id, area, lat: cur.lat!, lon: cur.lon!, name: cur.title });
                      }}
                    >
                      🗺️ 지도에서 보기
                    </button>
                  )}
                  <small>탭해서 앞면으로</small>
                </div>
              </div>
            )}
            {xpPop && <div className={d.xpPop}>+{xpPop} XP</div>}
          </div>

          <div className={d.actions}>
            <button className={d.aSmall} onClick={undo} disabled={!hist.length} aria-label="되돌리기">
              ↺
            </button>
            <button className={d.aPass} onClick={() => decide("pass")} disabled={!cur} aria-label="패스">
              ✕
            </button>
            <button className={d.aKeep} onClick={() => decide("keep")} disabled={!cur} aria-label="담기">
              ★
            </button>
            <button className={d.aSmall} onClick={() => setFlip((f) => !f)} disabled={!cur} aria-label="자세히">
              ⓘ
            </button>
          </div>

          <div className={d.bag}>
            <div className={d.bagItems}>
              <span className={d.bagLbl}>🎒 {bag.length}</span>
              {bag.length === 0 && <span className={d.bagHint}>마음에 드는 카드를 오른쪽으로 밀어 담아 보세요</span>}
              {bag.map((x, i) => (
                <button key={x.id} className={d.bagChip} onClick={() => goMap({ id: x.id, area: x.area, lat: x.lat, lon: x.lon, name: x.name })} title={x.name}>
                  <em>{i + 1}</em>
                  <Ico i={x.icon} /> {x.name.length > 7 ? `${x.name.slice(0, 6)}…` : x.name}
                </button>
              ))}
            </div>
            <button className={d.go} disabled={bag.length < 2} onClick={startQuest}>
              {bag.length < 2 ? "2곳 이상 담으면 퀘스트 시작" : `🗡️ 퀘스트 시작 · ${bag.length}곳 · 약 ${hoursText(stats.min)}`}
            </button>
          </div>
        </div>
      )}

      {sheet === "area" && (
        <div className={a.backdrop} onClick={() => setSheet("none")}>
          <div className={`${a.sheet} ${d.sheet}`} onClick={(ev) => ev.stopPropagation()}>
            <div className={a.grab} />
            <button type="button" className={a.sheetX} onClick={() => setSheet("none")} aria-label="닫기">
              ✕
            </button>
            <h3 className={a.h3}>어느 동네 덱을 열까요?</h3>
            <div className={d.areaGrid}>
              {AREAS.map((x) => {
                const l = (city ?? []).filter((c) => c.area === x.id).map((c) => cgLevel(c.cg)).filter((v) => v >= 0);
                const lv = l.length ? Math.round(l.reduce((s, v) => s + v, 0) / l.length) : -1;
                const n = PLACES.filter((p) => p.area === x.id).length;
                return (
                  <button
                    key={x.id}
                    className={x.id === area ? d.areaOn : ""}
                    onClick={() => {
                      setArea(x.id);
                      setIdx(0);
                      setHist([]);
                      setFlip(false);
                      setSheet("none");
                    }}
                  >
                    <b>{x.name.ko}</b>
                    <small>
                      🃏 {n}장{lv >= 0 && <i style={{ background: CG_COLOR[lv] }} />}
                    </small>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {sheet === "menu" && (
        <div className={a.backdrop} onClick={() => setSheet("none")}>
          <div className={`${a.sheet} ${d.sheet}`} onClick={(ev) => ev.stopPropagation()}>
            <div className={a.grab} />
            <button type="button" className={a.sheetX} onClick={() => setSheet("none")} aria-label="닫기">
              ✕
            </button>
            <h3 className={a.h3}>메뉴</h3>
            <button className={d.menuRow} onClick={() => setSheet("me")}>
              <span>{st.user ? <AuthorFace name={st.user.name} mine size={34} /> : "👤"}</span>
              <b>{st.user ? `${st.user.name} · 내 정보` : "로그인"}</b>
              <small>스크랩·쿠폰·내 글</small>
            </button>
            <button className={d.menuRow} onClick={() => (setSheet("none"), setMode("map"))}>
              <span>🗺️</span>
              <b>지도 크게 보기</b>
              <small>지금까지 만든 지도 그대로</small>
            </button>
            <button
              className={d.menuRow}
              onClick={() => {
                proto.planSet([]);
                setIdx(0);
                setHist([]);
                setSheet("none");
                toast("가방을 비웠어요");
              }}
            >
              <span>🧹</span>
              <b>가방 비우고 새로 시작</b>
              <small>담은 카드 {bag.length}장</small>
            </button>
            <VariantSwitch locale={locale} />
          </div>
        </div>
      )}

      {sheet === "me" && (
        <div className={d.meLayer}>
          <MyTab
            locale={locale}
            seg={mySeg}
            setSeg={setMySeg}
            goMap={goMap}
            toast={toast}
            onBack={() => setSheet("none")}
            openPost={() => toast("C안은 게시글을 카드로 보여 줘요")}
            writeReview={() => toast("C안에서는 리뷰를 카드 뒷면에서 남기는 방식으로 확장 예정이에요")}
          />
        </div>
      )}

      {toastMsg && (
        <div className={`${a.toast} ${d.toast}`} role="status">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
