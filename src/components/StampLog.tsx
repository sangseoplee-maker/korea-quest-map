"use client";
import type { Locale } from "@/lib/i18n";
import type { StampLogMap } from "@/lib/account";
import { Ico } from "./Ico";
import s from "./QuestMap.module.css";

/** 스탬프 찍은 기록 (이 브라우저 localStorage `kqm-stamplog`, 로그인하면 profiles.stamp_log와 합침) */
export type { StampLogMap };

export function loadStampLog(): StampLogMap {
  try {
    return JSON.parse(localStorage.getItem("kqm-stamplog") || "{}") as StampLogMap;
  } catch {
    return {};
  }
}
export function saveStampLog(m: StampLogMap) {
  try {
    localStorage.setItem("kqm-stamplog", JSON.stringify(m));
  } catch {}
}

export interface StampRow {
  id: string;
  name: string;
  area: string; // 지역 이름
  areaId?: string;
  at?: number;
  icon?: string;
}

const TX: Record<Locale, { h: string; none: string; unknown: string; go: string }> = {
  ko: { h: "내 스탬프", none: "아직 찍은 곳이 없어요. 장소 카드에서 ⭐ 스탬프를 찍어 보세요.", unknown: "지난 기록", go: "지도에서 보기" },
  en: { h: "My stamps", none: "No stamps yet. Tap ⭐ Stamp on a place card.", unknown: "Earlier", go: "Show on map" },
  zh: { h: "我的印章", none: "还没有印章。在地点卡片上点 ⭐ 盖章吧。", unknown: "以前的记录", go: "在地图上查看" },
  ja: { h: "マイスタンプ", none: "まだスタンプがありません。場所カードの ⭐ で押してみましょう。", unknown: "以前の記録", go: "地図で見る" },
};

/** 내 정보: 스탬프 찍은 곳 목록 (최근 것 먼저, 누르면 그 장소로) */
export default function StampLog({ rows, locale, onOpen }: { rows: StampRow[]; locale: Locale; onOpen: (r: StampRow) => void }) {
  const T = TX[locale];
  const fmt = (t: number) => {
    try {
      return new Date(t).toLocaleDateString(locale, { year: "2-digit", month: "short", day: "numeric" });
    } catch {
      return "";
    }
  };
  return (
    <div className={s.stampLog}>
      <h5>
        ⭐ {T.h} <small>{rows.length}</small>
      </h5>
      {rows.length === 0 ? (
        <p className={s.note}>{T.none}</p>
      ) : (
        <ul>
          {rows.map((r) => (
            <li key={r.id}>
              <button onClick={() => onOpen(r)} disabled={!r.areaId} title={r.areaId ? T.go : undefined}>
                <span className={s.stampIco} aria-hidden>
                  <Ico i={r.icon ?? "⭐"} />
                </span>
                <span className={s.stampTxt}>
                  <b>{r.name}</b>
                  <small>
                    {r.area}
                    {r.at ? ` · ${fmt(r.at)}` : ` · ${T.unknown}`}
                  </small>
                </span>
                {r.areaId && <i aria-hidden>›</i>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** 두 기록 합치기 — 같은 장소는 먼저 찍은 때를 남김 */
export function mergeStampLog(a: StampLogMap, b: StampLogMap): StampLogMap {
  const out: StampLogMap = { ...a };
  for (const [id, r] of Object.entries(b)) if (!out[id] || (r.at && r.at < out[id].at)) out[id] = r;
  return out;
}
