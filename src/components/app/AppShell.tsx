"use client";
// 앱 프로토타입: 하단 탭 3개 (지도 · 관광정보 · 내 정보)
// 커뮤니티·예시 프로필·쿠폰은 출시 전이라 숨김. 내 정보는 지도 안의 진짜 계정 패널(로그인·스탬프·탈퇴)을 연다.
// 지도 탭은 지금까지 만든 지도 앱(QuestMap)을 그대로 넣고, 다른 탭에 가도 계속 살아 있게 둔다.
import { useCallback, useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import QuestMap from "../QuestMap";
import InfoTab from "./InfoTab";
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
const LABEL: Partial<Record<Tab, string>> = { map: "지도", info: "관광정보", me: "내 정보" };

export default function AppShell({ locale }: { locale: Locale }) {
  const [tab, setTab] = useState<Tab>("map");
  const [infoArea, setInfoArea] = useState("gyeongbok");
  const goMap = useCallback((f: Focus) => {
    setTab("map");
    window.setTimeout(() => window.dispatchEvent(new CustomEvent("kqm-focus", { detail: f })), 80);
  }, []);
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

      {tab === "info" && <InfoTab area={infoArea} setArea={setInfoArea} goMap={goMap} />}

      <nav className={a.tabbar} aria-label="앱 메뉴">
        {(Object.keys(LABEL) as Tab[]).map((k) => (
          <button
            key={k}
            className={k === tab ? a.tabOn : ""}
            aria-current={k === tab ? "page" : undefined}
            onClick={() => {
              if (k === "me") {
                setTab("map");
                window.setTimeout(() => window.dispatchEvent(new Event("kqm-open-account")), 80);
              } else setTab(k);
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
  );
}
