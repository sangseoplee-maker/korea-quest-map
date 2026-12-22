"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import { channelName, channelUrl, creatorName, ytUrl, type Youtubers, type YtSpot } from "@/lib/youtubers";
import s from "./QuestMap.module.css";

export interface YoutuberPanelProps {
  data: Youtubers;
  locale: Locale;
  areaId: string;
  areaName: (id: string) => string;
  night?: boolean;
  T: { title: string; note: string; here: string; all: string; video: string; channel: string; close: string; every: string };
  /** 고른 유튜버("" = 모두). 지도 핀 거르기와 같이 움직임 */
  who: string;
  onWho: (c: string) => void;
  onGo: (v: YtSpot) => void;
  onClose: () => void;
}

const CITY_ORDER = { seoul: 0, busan: 1, gangwon: 2, jeju: 3 } as const;

/** 유튜버 맛집 목록: 유튜버별 → 지역별 가게, 누르면 지도에서 그 핀을 엶. 영상은 유튜브로 링크만 */
export default function YoutuberPanel({ data, locale: L, areaId, areaName, T, who, onWho, onGo, onClose }: YoutuberPanelProps) {
  const creators = Object.keys(data.creators).filter((c) => data.items.some((v) => v.area && v.v.some((x) => x.c === c)));
  const spots = data.items.filter((v) => v.area && (!who || v.v.some((x) => x.c === who)));
  const hereN = spots.filter((v) => v.area === areaId).length;
  const [pick, setMode] = useState<"here" | "all">(hereN ? "here" : "all");
  const mode = pick === "here" && !hereN ? "all" : pick; // 고른 유튜버가 이 지역에 없으면 전체로
  const list = spots
    .filter((v) => (mode === "here" ? v.area === areaId : true))
    .sort((a, b) => CITY_ORDER[a.city] - CITY_ORDER[b.city] || areaName(a.area!).localeCompare(areaName(b.area!), "ko") || a.n.ko.localeCompare(b.n.ko, "ko"));
  // 지역마다 묶음
  const groups: [string, YtSpot[]][] = [];
  for (const v of list) {
    const g = groups.at(-1);
    if (g && g[0] === v.area) g[1].push(v);
    else groups.push([v.area!, [v]]);
  }
  return (
    <section className={`${s.hud} ${s.dex} ${s.fest}`}>
      <button className={s.x} onClick={onClose} aria-label={T.close}>
        ✕
      </button>
      <h4>📺 {T.title}</h4>
      <div className={`${s.chips} ${s.ytTabs}`}>
        {creators.length > 1 && (
          <>
            <button className={!who ? s.on : ""} onClick={() => onWho("")}>
              {T.every}
            </button>
            {creators.map((c) => (
              <button key={c} className={who === c ? s.on : ""} onClick={() => onWho(who === c ? "" : c)}>
                {data.creators[c].icon} {creatorName(data, c, L)}
              </button>
            ))}
          </>
        )}
      </div>
      <div className={`${s.chips} ${s.ytTabs}`}>
        <button className={mode === "here" ? s.on : ""} onClick={() => setMode("here")} disabled={!hereN}>
          {T.here} {hereN}
        </button>
        <button className={mode === "all" ? s.on : ""} onClick={() => setMode("all")}>
          {T.all} {spots.length}
        </button>
      </div>
      {creators.length === 1 && (
        <p className={s.festSub}>
          <b>
            {data.creators[creators[0]].icon} {creatorName(data, creators[0], L)}
          </b>{" "}
          <a className={s.ytCh} href={channelUrl(data, creators[0])} target="_blank" rel="noopener noreferrer">
            📺 {channelName(data, creators[0], L)} {T.channel} ↗
          </a>
        </p>
      )}
      <ul className={s.festSpots}>
        {groups.map(([a, vs]) => (
          <li key={a}>
            <p className={s.ytArea}>
              {areaName(a)}
              {a === areaId && <em> · {T.here}</em>}
            </p>
            <ul className={s.ytRows}>
              {vs.map((v) => (
                <li key={v.id}>
                  <button className={s.ytName} onClick={() => onGo(v)}>
                    {v.cat === "cafe" ? "☕" : "🍽️"} <b>{L === "ko" ? v.n.ko : v.n.en || v.n.ko}</b>
                  </button>
                  {v.v.map((x) => (
                    <a key={x.c + x.id} className={s.ytVid} href={ytUrl(x.id)} target="_blank" rel="noopener noreferrer" title={x.t}>
                      {creators.length > 1 ? data.creators[x.c]?.icon : "▶"} {T.video}
                    </a>
                  ))}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <small className={s.src}>{T.note}</small>
    </section>
  );
}
