"use client";
// 앱 프로토타입: 하단 탭 4개 (지도 · 커뮤니티 · 관광정보 · 내 정보)
// 지도 탭은 지금까지 만든 지도 앱(QuestMap)을 그대로 넣고, 다른 탭에 가도 계속 살아 있게 둔다.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import type { PostKind } from "@/lib/protoData";
import { useProto } from "@/lib/protoStore";
import QuestMap from "../QuestMap";
import CommunityTab from "./CommunityTab";
import InfoTab from "./InfoTab";
import MyTab, { type MySeg } from "./MyTab";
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
const LABEL: Record<Tab, string> = { map: "지도", community: "커뮤니티", info: "관광정보", me: "내 정보" };

export default function AppShell({ locale }: { locale: Locale }) {
  const st = useProto();
  const [tab, setTab] = useState<Tab>("map");
  const [openId, setOpenId] = useState<string | null>(null);
  const [compose, setCompose] = useState<PostKind | null>(null);
  const [mySeg, setMySeg] = useState<MySeg>("scrap");
  const [infoArea, setInfoArea] = useState("gyeongbok");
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
  const unused = st.coupons.filter((c) => !c.used).length;
  useEffect(() => {
    (window as Window & { __kqmPaused?: boolean }).__kqmPaused = tab !== "map";
    window.dispatchEvent(new CustomEvent("kqm-pause", { detail: tab !== "map" }));
  }, [tab]);

  return (
    <div className={a.shell}>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&family=Gothic+A1:wght@400;600;800&display=swap" precedence="default" />
      {/* 지도: 항상 그려 두고, 다른 탭일 땐 위에 덮기만 함 (지도 상태·카메라 유지) */}
      <div className={a.mapWrap} inert={tab !== "map"} aria-hidden={tab !== "map"}>
        <QuestMap locale={locale} />
      </div>

      {tab === "community" && <CommunityTab openId={openId} setOpenId={setOpenId} goMap={goMap} toast={toast} compose={compose} setCompose={setCompose} />}
      {tab === "info" && (
        <InfoTab
          area={infoArea}
          setArea={setInfoArea}
          goMap={goMap}
          toast={toast}
          openWallet={() => {
            setMySeg("coupons");
            setTab("me");
          }}
        />
      )}
      {tab === "me" && (
        <MyTab
          locale={locale}
          seg={mySeg}
          setSeg={setMySeg}
          goMap={goMap}
          toast={toast}
          openPost={(id) => {
            setOpenId(id);
            setTab("community");
          }}
          writeReview={() => {
            setOpenId(null);
            setCompose("review");
            setTab("community");
          }}
        />
      )}

      {toastMsg && (
        <div className={a.toast} role="status">
          {toastMsg}
        </div>
      )}

      <nav className={a.tabbar} aria-label="앱 메뉴">
        {(Object.keys(LABEL) as Tab[]).map((k) => (
          <button
            key={k}
            className={k === tab ? a.tabOn : ""}
            aria-current={k === tab ? "page" : undefined}
            onClick={() => {
              if (k === "community" && tab === "community") setOpenId(null);
              setTab(k);
            }}
          >
            <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              {ICONS[k]}
            </svg>
            {LABEL[k]}
            {k === "me" && unused > 0 && <i className={a.badge}>{unused}</i>}
          </button>
        ))}
      </nav>
    </div>
  );
}
