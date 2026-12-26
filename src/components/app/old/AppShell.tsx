"use client";
// 앱 프로토타입: 하단 탭 (지도 · 커뮤니티 · 관광정보 · 내 정보)
// 출시 전 정리: 커뮤니티 탭은 아직 예시 글(더미)이라 COMMUNITY_ON으로 켜고 끔. 끄면 지도 카드의 '이곳 이야기·글쓰기'도 숨김.
// 내 정보는 지도 안의 진짜 계정 패널(로그인·스탬프·탈퇴)을 연다(예시 쿠폰·가짜 스크랩이 든 MyTab은 안 씀).
// 지도 탭은 지금까지 만든 지도 앱(QuestMap)을 그대로 넣고, 다른 탭에 가도 계속 살아 있게 둔다.
// 탭 ↔ 지도 잇기(links.ts): 탭 항목 → 지도 핀 카드, 지도 장소 카드 → 이곳 이야기·글쓰기·주변 관광정보,
// 지도 지역이 바뀌면 관광정보 탭 지역도 따라감.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AnyCourse } from "@/lib/courses";
import type { Locale } from "@/lib/i18n";
import type { PostKind } from "@/lib/protoData";
import { useProto } from "@/lib/protoStore";
import QuestMap from "../../QuestMap";
import CommunityTab, { usePosts } from "./CommunityTab";
import InfoTab from "./InfoTab";
import { APP_TEXT, AppLocale } from "../appText";
import { postIndex, postsAbout, type AppLinks, type PlaceRef } from "../links";
import type { Focus, Tab } from "./shared";
import a from "./App.module.css";

const ICONS: Record<Tab, React.ReactNode> = {
  map: <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" />,
  community: <path d="M4 5h16v11H9l-5 4z" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5v.5" />
    </>
  ),
  me: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
    </>
  ),
};
/** 커뮤니티 탭 보이기 (2026-12-22 사용자 결정: 출시 앱에 남김) */
const COMMUNITY_ON = true;
const TABS: Tab[] = COMMUNITY_ON ? ["map", "community", "info", "me"] : ["map", "info", "me"];

export default function AppShell({ locale, seg }: { locale: Locale; seg?: string }) {
  const st = useProto();
  const T = APP_TEXT[locale] ?? APP_TEXT.ko;
  const LABEL: Record<Tab, string> = { map: T.tabMap, community: T.tabCommunity, info: T.tabInfo, me: T.tabMe };
  const [tab, setTab] = useState<Tab>("map");
  const [openId, setOpenId] = useState<string | null>(null);
  const [compose, setCompose] = useState<PostKind | null>(null);
  const [infoArea, setInfoArea] = useState("gyeongbok");
  const [about, setAbout] = useState<PlaceRef | null>(null); // 커뮤니티: 이 장소 글만
  const [composePlace, setComposePlace] = useState<PlaceRef | null>(null); // 글쓰기: 지도에서 고른 장소
  const [near, setNear] = useState<PlaceRef | null>(null); // 관광정보: 이 장소 주변
  const [toastMsg, setToastMsg] = useState("");
  const toastT = useRef(0);

  const toast = useCallback((m: string) => {
    setToastMsg(m);
    window.clearTimeout(toastT.current);
    toastT.current = window.setTimeout(() => setToastMsg(""), 2200);
  }, []);
  const goMap = useCallback((f: Focus) => {
    setTab("map");
    window.setTimeout(() => window.dispatchEvent(new CustomEvent("kqm-focus", { detail: f })), 80);
  }, []);

  // 관광정보 '하루 추천' → 지도에 순서대로 그리기
  const goRoute = useCallback((c: AnyCourse) => {
    setTab("map");
    window.setTimeout(() => window.dispatchEvent(new CustomEvent("kqm-route", { detail: c })), 80);
  }, []);

  // 내 정보(지도 안의 계정 패널). "helper"면 동네 정보 쓰기 상자로 바로
  const openAccount = useCallback((what?: "helper") => {
    setTab("map");
    window.setTimeout(() => window.dispatchEvent(new CustomEvent("kqm-open-account", { detail: what ?? null })), 80);
  }, []);

  // 지도 → 탭
  const posts = usePosts(st);
  const idx = useMemo(() => postIndex(posts), [posts]);
  const postCount = useCallback((r: PlaceRef) => postsAbout(idx, r).size, [idx]);
  const app = useMemo<AppLinks>(
    () => ({
      seg,
      ...(COMMUNITY_ON
        ? {
            postCount,
            openPosts: (r: PlaceRef) => {
              setAbout(r);
              setOpenId(null);
              setTab("community");
            },
            write: (r: PlaceRef) => {
              setOpenId(null);
              setComposePlace(r);
              setCompose("review");
              setTab("community");
            },
          }
        : {}),
      openInfo: (r) => {
        setInfoArea(r.area);
        setNear(r);
        setTab("info");
      },
      onArea: (id) => {
        setInfoArea(id);
        setNear((n) => (n && n.area !== id ? null : n));
      },
    }),
    [postCount, seg],
  );
  useEffect(() => {
    (window as Window & { __kqmPaused?: boolean }).__kqmPaused = tab !== "map";
    window.dispatchEvent(new CustomEvent("kqm-pause", { detail: tab !== "map" }));
  }, [tab]);

  return (
    <AppLocale.Provider value={locale}>
      <div className={a.shell}>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&family=Gothic+A1:wght@400;600;800&display=swap" precedence="default" />
        {/* 지도: 항상 그려 두고, 다른 탭일 땐 위에 덮기만 함 (지도 상태·카메라 유지) */}
        <div className={a.mapWrap} inert={tab !== "map"} aria-hidden={tab !== "map"}>
          <QuestMap locale={locale} app={app} />
        </div>

        {COMMUNITY_ON && tab === "community" && (
          <CommunityTab
            openId={openId}
            setOpenId={setOpenId}
            goMap={goMap}
            toast={toast}
            compose={compose}
            setCompose={(k) => {
              setCompose(k);
              if (!k) setComposePlace(null);
            }}
            composePlace={composePlace}
            about={about}
            setAbout={setAbout}
            openInfo={app.openInfo}
          />
        )}
        {tab === "info" && (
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
            onWriteTip={() => openAccount("helper")}
          />
        )}

        {toastMsg && (
          <div className={a.toast} role="status">
            {toastMsg}
          </div>
        )}

        <nav className={a.tabbar} aria-label={T.menu}>
          {TABS.map((k) => (
            <button
              key={k}
              className={k === tab ? a.tabOn : ""}
              aria-current={k === tab ? "page" : undefined}
              onClick={() => {
                if (k === "me") {
                  // 진짜 계정 패널은 지도 안에 있음 → 지도로 가서 연다
                  openAccount();
                  return;
                }
                if (k === "community" && tab === "community") {
                  setOpenId(null);
                  setAbout(null);
                }
                setTab(k);
              }}
            >
              <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {ICONS[k]}
              </svg>
              {LABEL[k]}
            </button>
          ))}
        </nav>
      </div>
    </AppLocale.Provider>
  );
}
