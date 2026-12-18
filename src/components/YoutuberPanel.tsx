"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import { creatorName, ytUrl, type Youtubers, type YtSpot } from "@/lib/youtubers";
import s from "./QuestMap.module.css";

export interface YoutuberPanelProps {
  data: Youtubers;
  locale: Locale;
  areaId: string;
  areaName: (id: string) => string;
  night?: boolean;
  T: { title: string; note: string; here: string; all: string; video: string; close: string };
  onGo: (v: YtSpot) => void;
  onClose: () => void;
}

const CITY_ORDER = { seoul: 0, busan: 1, gangwon: 2 } as const;

/** 유튜버 맛집 목록: 유튜버별 → 지역별 가게, 누르면 지도에서 그 핀을 엶. 영상은 유튜브로 링크만 */
export default function YoutuberPanel({ data, locale: L, areaId, areaName, T, onGo, onClose }: YoutuberPanelProps) {
  const spots = data.items.filter((v) => v.area);
  const hereN = spots.filter((v) => v.area === areaId).length;
  const [mode, setMode] = useState<"here" | "all">(hereN ? "here" : "all");
  const creators = Object.keys(data.creators);
  const [who, setWho] = useState<string>(creators[0] ?? "");
  const list = spots
    .filter((v) => (mode === "here" ? v.area === areaId : true) && (!who || v.v.some((x) => x.c === who)))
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
        {creators.length > 1 &&
          creators.map((c) => (
            <button key={c} className={who === c ? s.on : ""} onClick={() => setWho(c)}>
              {data.creators[c].icon} {creatorName(data, c, L)}
            </button>
          ))}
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
          </b>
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
                      ▶ {T.video}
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
