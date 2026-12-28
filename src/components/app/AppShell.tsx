"use client";
// 출시 화면 틀: 지도 · 커뮤니티 · 관광정보 · 내 정보 (휴대폰은 아래 막대, 넓은 화면은 왼쪽 기둥) + 첫 방문 인트로
// - 지도 탭은 지도 앱(QuestMap)을 그대로 넣고, 다른 탭에 가도 살아 있게 둠(그리기만 멈춤)
// - 다른 탭은 처음 눌렀을 때 만들고 그 뒤로는 두어 스크롤·고른 것이 남음
// - 내 정보는 지도가 가진 자료(로그인·도장·쿠폰)로 그리므로 자리(me.el)만 만들어 지도에 넘김
// - 탭 ↔ 지도 잇기는 links.ts. 예전 화면은 ./old/ (주소 /app-old/)
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AnyCourse } from "@/lib/courses";
import type { Locale } from "@/lib/i18n";
import { useLook, type Look } from "@/lib/look";
import type { Place } from "@/lib/places";
import { introDone, introReplay, useIntro } from "@/lib/introState";
import { useFeed, useServerPosts } from "@/lib/boardFeed";
import { isFood } from "@/lib/boards";
import type { BoardKey, TripStop } from "@/lib/protoData";
import { useProto } from "@/lib/protoStore";
import QuestMap from "../QuestMap";
import CommunityTab, { type MapPanel, type WriteReq } from "./CommunityTab";
import { DetailHost, useDetail } from "./Detail";
import { Gate, useGate } from "./Gate";
import InfoTab from "./InfoTab";
import Intro from "./Intro";
import { APP_TEXT, AppLocale } from "./appText";
import First from "./look/First";
import { SkyScene } from "./look/SkyScene";
import { calm } from "./motion";
import { postIndex, postsAbout, type AppLinks, type MeSheet, type PlaceRef } from "./links";
import { usePosts } from "./posts";
import { placeFocus, type Focus, type Tab } from "./shared";
import { useUi } from "./uiText";
import u from "./ui.module.css";

const ICONS: Record<Tab, string> = {
  map: "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14",
  community: "M4 5h16v11H9l-5 4z",
  info: "M6 3h12v18l-6-4-6 4z",
  me: "M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21c1-4 4-6 8-6s7 2 8 6",
};
/** 커뮤니티 탭 보이기 (2026-12-22 사용자 결정: 출시 앱에 남김) */
const COMMUNITY_ON = true;
const TABS: Tab[] = COMMUNITY_ON ? ["map", "community", "info", "me"] : ["map", "info", "me"];

/** 디자인·언어마다의 글꼴 (Google Fonts) */
const F = (...n: string[]) => n.map((x) => `family=${x.replaceAll(" ", "+")}`).join("&");
const KR = ["Hahmlet:wght@700;800", "IBM Plex Sans KR:wght@400;500;600;700"], MIX = ["Gasoek One", "Noto Sans KR:wght@400;500;700;900"], LINE = ["Gothic A1:wght@400;600;900"], SKY = ["Gowun Batang:wght@400;700", "Gowun Dodum"];
const FONT: Record<Look, Record<Locale, string>> = {
  basic: { ko: F(...KR), en: F(...KR), zh: F("Noto Serif SC:wght@700;800"), ja: F("Shippori Mincho:wght@700;800", "IBM Plex Sans JP:wght@400;500;600;700") },
  mix: { ko: F(...MIX), en: F(...MIX), zh: F("Noto Sans SC:wght@400;500;700;900"), ja: F("Dela Gothic One", "Noto Sans JP:wght@400;500;700;900") },
  line: { ko: F(...LINE), en: F(...LINE), zh: F("Noto Sans SC:wght@400;600;900"), ja: F("Zen Kaku Gothic New:wght@400;500;900") },
  sky: { ko: F(...SKY), en: F(...SKY), zh: F("Noto Serif SC:wght@400;700"), ja: F("Zen Old Mincho:wght@400;700") },
};
const Font = ({ q }: { q: string }) => <link rel="stylesheet" href={`https://fonts.googleapis.com/css2?${q}&display=swap`} precedence="default" />;

const scroller = (k: Tab) => document.querySelector(`[data-tab="${k}"] > [data-scroll]`);

export default function AppShell({ locale, seg = "app/" }: { locale: Locale; seg?: string }) {
  const look = useLook();
  return (
    <AppLocale.Provider value={locale}>
      <Font q={FONT[look][locale]} />
      <div className={u.shell} lang={locale} data-shell>
        <Gate toLogin={toLogin}>
          <DetailHost>
            <Shell locale={locale} seg={seg} />
          </DetailHost>
        </Gate>
      </div>
    </AppLocale.Provider>
  );
}
/** 묻는 창(Gate)은 자세히 화면(DetailHost)보다 위에. 로그인하러 가는 일은 Shell이 이벤트로 받음 */
const toLogin = () => void window.dispatchEvent(new CustomEvent("kqm-login"));

function Shell({ locale, seg }: { locale: Locale; seg: string }) {
  const { v } = useUi();
  const T = APP_TEXT[locale] ?? APP_TEXT.ko;
  const LABEL: Record<Tab, string> = { map: T.tabMap, community: T.tabCommunity, info: T.tabInfo, me: T.tabMe };
  const intro = useIntro(), look = useLook();
  const detail = useDetail(), { back, clear } = useGate();
  const st = useProto(), posts = usePosts(st, locale, useServerPosts());
  const [tab, setTabRaw] = useState<Tab>("map");
  const [seen, setSeen] = useState<Tab[]>([]); // 한 번이라도 연 탭
  const [write, setWrite] = useState<WriteReq | null>(null);
  const [infoArea, setInfoArea] = useState("gyeongbok");
  const [about, setAbout] = useState<PlaceRef | null>(null); // 커뮤니티: 이 장소 글만
  const [near, setNear] = useState<PlaceRef | null>(null); // 관광정보: 이 장소 둘레
  const [meEl, setMeEl] = useState<HTMLElement | null>(null);
  const [sheet, setSheet] = useState<MeSheet | null>(null);
  const [toastMsg, setToastMsg] = useState<{ m: string; n: number } | null>(null);
  const [land, setLand] = useState(false); // 인트로가 끝나고 지도가 자리를 잡는 움직임
  // 지도는 무거우니 인트로 끝 그림이 뜬 다음부터 만듦 (내려가는 동안 끊기지 않게)
  const [ready, setReady] = useState(false);
  const [bye, setBye] = useState(false); // 인트로가 흐려지는 동안만 남겨 둠
  const toastT = useRef(0);
  const mapOn = intro === "off" || ready;
  if (intro === "off" && !ready) setReady(true); // 인트로를 다시 봐도 만들어 둔 지도는 그대로

  const toast = useCallback((m: string) => {
    setToastMsg({ m, n: Date.now() });
    window.clearTimeout(toastT.current);
    toastT.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);
  const setTab = useCallback(
    (k: Tab) => {
      detail.drop();
      setTabRaw(k);
      if (k !== "map") setSeen((s) => (s.includes(k) ? s : [...s, k]));
    },
    [detail],
  );
  const toMap = useCallback(
    (then?: () => void) => {
      setTab("map");
      if (then) window.setTimeout(then, 80);
    },
    [setTab],
  );
  const goMap = (f: Focus) => toMap(() => void window.dispatchEvent(new CustomEvent("kqm-focus", { detail: f })));
  const goRoute = (c: AnyCourse) => toMap(() => void window.dispatchEvent(new CustomEvent("kqm-route", { detail: c })));
  const openPanel = (p: MapPanel) => toMap(() => void window.dispatchEvent(new CustomEvent("kqm-open-panel", { detail: p })));
  const openMe = useCallback(
    (s?: MeSheet | null) => {
      setSheet(s ?? null);
      setTab("me");
    },
    [setTab],
  );

  useEffect(() => {
    const go = () => openMe("account");
    window.addEventListener("kqm-login", go);
    return () => window.removeEventListener("kqm-login", go);
  }, [openMe]);

  // 지도 → 탭. 지금 지역에 올라온 글을 한 번 읽어 두어 핀·장소 카드의 이야기 수에 넣음
  useFeed(COMMUNITY_ON && ready, { area: infoArea }, 10 * 60000);
  const idx = useMemo(() => postIndex(posts), [posts]);
  const postCount = useCallback((r: PlaceRef) => postsAbout(idx, r).size, [idx]);
  const openPosts = useCallback(
    (r: PlaceRef) => {
      setAbout(r);
      setTab("community");
    },
    [setTab],
  );
  const openInfo = useCallback(
    (r: PlaceRef) => {
      setInfoArea(r.area);
      setNear(r);
      setTab("info");
      scroller("info")?.scrollTo({ top: 0 });
    },
    [setTab],
  );
  const replay = useCallback(() => toMap(introReplay), [toMap]);
  const [ask, setAsk] = useState<{ k: BoardKey } | null>(null); // 커뮤니티를 이 게시판으로 열기
  const board = useCallback(
    (k: BoardKey) => {
      setAbout(null);
      setAsk({ k });
      setTab("community");
    },
    [setTab],
  );
  const story = useCallback(
    (days: TripStop[][]) => {
      board("trip");
      setWrite({ board: "trip", days });
    },
    [board],
  );
  const app = useMemo<AppLinks>(
    () => ({
      seg,
      ...(COMMUNITY_ON
        ? {
            postCount,
            openPosts,
            write: (r: PlaceRef) => {
              setTab("community");
              setWrite({ board: r.food || isFood(r.id) ? "food" : "spot", place: r });
            },
          }
        : {}),
      openInfo,
      onArea: (id) => {
        setInfoArea(id);
        setNear((n) => (n && n.area !== id ? null : n));
      },
      me: { el: meEl, on: tab === "me", sheet, open: openMe, toMap, toast, replay, ...(COMMUNITY_ON ? { board, story } : {}) },
    }),
    [seg, postCount, openPosts, openInfo, setTab, meEl, tab, sheet, openMe, toMap, toast, replay, board, story],
  );
  const away = tab !== "map" || intro !== "off";
  useEffect(() => {
    (window as Window & { __kqmPaused?: boolean }).__kqmPaused = away;
    window.dispatchEvent(new CustomEvent("kqm-pause", { detail: away }));
  }, [away]);

  const idle = useCallback(() => setReady(true), [setReady]);
  const leave = (to: "map" | "login", place?: Place) => {
    setBye(true);
    setLand(true);
    introDone();
    window.setTimeout(() => setBye(false), 420);
    if (to === "login") openMe("account");
    else {
      if (place) return goMap(placeFocus(place));
      setTab("map");
      window.setTimeout(() => toast(v.welcomeMap), 700);
    }
  };
  const tap = (k: Tab) => {
    if (k !== tab) {
      if (k === "me") setSheet(null);
      else clear();
      return setTab(k);
    }
    // 보고 있는 탭을 다시 누르면 맨 위로
    detail.close();
    if (k === "me") setSheet(null);
    if (k === "community") setAbout(null);
    scroller(k)?.scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" });
  };
  const view = (k: Tab) => ({
    className: `${u.view} ${u.ui} ${tab === k ? u.on : tab === "map" ? u.out : ""}`,
    inert: tab !== k,
    "aria-label": LABEL[k],
    "data-tab": k,
  });
  const cover = intro === "on" || intro === "ask" || bye;

  return (
    <>
      <div style={{ display: "contents" }} inert={cover && !bye}>
        {/* 지도: 다른 탭일 땐 위에 덮기만 함 (지도 상태·카메라 유지) */}
        <div className={`${u.map} ${land && intro === "off" ? u.land : ""}`} inert={tab !== "map"} aria-hidden={tab !== "map"}>
          {mapOn && <QuestMap locale={locale} app={app} />}
        </div>
        {look === "sky" && <SkyScene tab={tab} />}
        {COMMUNITY_ON && seen.includes("community") && (
          <section {...view("community")}>
            <CommunityTab on={tab === "community"} ask={ask} mapArea={infoArea} goMap={goMap} goRoute={goRoute} openPanel={openPanel} toast={toast} write={write} setWrite={setWrite} about={about} setAbout={setAbout} openInfo={openInfo} />
          </section>
        )}
        {seen.includes("info") && (
          <section {...view("info")}>
            <InfoTab
              area={infoArea}
              setArea={(id) => {
                setInfoArea(id);
                setNear(null);
              }}
              near={near}
              setNear={setNear}
              postCount={app.postCount}
              openPosts={app.openPosts}
              goMap={goMap}
              goRoute={goRoute}
              onWriteTip={() => openMe("helper")}
            />
          </section>
        )}
        {seen.includes("me") && (
          <section {...view("me")} ref={setMeEl} />
        )}
        <nav className={`${u.tabs} ${u.ui}`} aria-label={T.menu} style={{ "--n": TABS.length, "--i": TABS.indexOf(tab) } as React.CSSProperties}>
          <i aria-hidden />
          {TABS.map((k) => (
            <button type="button" key={k} aria-current={k === tab ? "page" : undefined} onClick={() => tap(k)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={ICONS[k]} />
              </svg>
              {LABEL[k]}
            </button>
          ))}
        </nav>
      </div>
      {cover && (
        <div className={u.ui} style={{ display: "contents" }}>
          {look === "basic" ? (
            <Intro locale={locale} ask={intro === "ask"} base={seg} onEnd={() => window.setTimeout(() => setReady(true), 620)} onLeave={leave} />
          ) : (
            <>
              <Font q={FONT.sky[locale]} />
              <First locale={locale} ask={intro === "ask"} base={seg} onIdle={idle} onLeave={leave} />
            </>
          )}
        </div>
      )}
      {back && tab === "me" && !toastMsg && (
        <div className={`${u.resume} ${u.ui}`} role="status">
          <span>{v.resume}</span>
          <button
            type="button"
            onClick={() => {
              clear();
              setTab("community");
            }}
          >
            {v.resumeOk}
          </button>
        </div>
      )}
      {toastMsg && (
        <div key={toastMsg.n} className={`${u.toast} ${u.ui}`} data-up={tab === "community" ? "" : undefined} role="status">
          {toastMsg.m}
        </div>
      )}
    </>
  );
}
