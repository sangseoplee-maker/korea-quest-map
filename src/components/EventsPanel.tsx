"use client";

import { useMemo, useState } from "react";
import { getArea } from "@/lib/areas";
import { eventPlace, eventTitle, isOn, period, realmLabel, todayKST, VENUES, type CultureEvent } from "@/lib/events";
import type { Locale } from "@/lib/i18n";
import CalendarAdd from "./CalendarAdd";
import s from "./QuestMap.module.css";

export interface EventLabels {
  title: string;
  nowOn: string;
  soon: string;
  empty: string;
  more: string;
  src: string;
  festival: string;
  show: string;
  all: string;
  showOnMap: string;
  updated: string;
  close: string;
  past: string; // 지난 행사
  ended: string; // 종료
}

/** 행사 알림 버튼 (앱에서만: 그날 아침 기기 알림 예약) */
export interface EventRemind {
  on: boolean;
  label: string;
  onClick: () => void;
}

/** 행사 한 줄 (패널·상세에서 같이 씀) */
export function EventRow({ e, locale, labels, onMap, remind }: { e: CultureEvent; locale: Locale; labels: EventLabels; onMap?: () => void; remind?: EventRemind }) {
  const venue = VENUES.find((v) => v.id === e.venue);
  const ended = e.e < todayKST();
  return (
    <li className={`${s.event} ${ended ? s.eventEnded : ""}`}>
      {e.img && (
        // eslint-disable-next-line @next/next/no-img-element -- 정적 내보내기
        <img src={e.img} alt="" loading="lazy" referrerPolicy="no-referrer" />
      )}
      <div>
        <b>
          {ended && <span className={s.endedTag}>{labels.ended}</span>}
          {eventTitle(e, locale)}
        </b>
        <small>
          {realmLabel(e, locale)} · {period(e)}
        </small>
        <small>{venue ? venue.name[locale] : eventPlace(e, locale)}</small>
        <span className={s.eventLinks}>
          {onMap && (
            <button onClick={onMap}>
              📍 {labels.showOnMap}
            </button>
          )}
          {remind && (
            <button onClick={remind.onClick} aria-pressed={remind.on}>
              {remind.label}
            </button>
          )}
          {e.url && (
            <a href={e.url} target="_blank" rel="noreferrer">
              🎟️ {labels.more}
            </a>
          )}
          {!ended && <CalendarAdd kind="event" locale={locale} e={e} />}
        </span>
      </div>
    </li>
  );
}

export default function EventsPanel({
  locale,
  events,
  labels,
  onGo,
  onClose,
  remindFor,
}: {
  locale: Locale;
  events: CultureEvent[];
  labels: EventLabels;
  onGo: (e: CultureEvent) => void;
  onClose: () => void;
  remindFor?: (e: CultureEvent) => EventRemind | undefined;
}) {
  const today = todayKST();
  const [tab, setTab] = useState<"now" | "soon" | "past">("now");
  const [type, setType] = useState<"all" | "show" | "festival">("all");
  const list = useMemo(
    () =>
      events
        .filter((e) => (tab === "now" ? isOn(e, today) : tab === "soon" ? e.s > today : e.e < today))
        .filter((e) => type === "all" || e.type === type)
        .sort((a, b) =>
          tab === "past"
            ? b.e.localeCompare(a.e) // 지난 행사: 최근에 끝난 것부터
            : Number(a.src !== "seoul") - Number(b.src !== "seoul") || Number(!!b.venue) - Number(!!a.venue) || Number(!!b.area) - Number(!!a.area) || a.s.localeCompare(b.s),
        )
        .slice(0, 120),
    [events, tab, type, today],
  );

  return (
    <section className={`${s.hud} ${s.dex}`}>
      <button className={s.x} onClick={onClose} aria-label={labels.close}>
        ✕
      </button>
      <h4>
        🎤 {labels.title} <small>{labels.updated}</small>
      </h4>
      <div className={s.seg}>
        <button className={tab === "now" ? s.on : ""} onClick={() => setTab("now")}>
          {labels.nowOn}
        </button>
        <button className={tab === "soon" ? s.on : ""} onClick={() => setTab("soon")}>
          {labels.soon}
        </button>
        <button className={tab === "past" ? s.on : ""} onClick={() => setTab("past")}>
          {labels.past}
        </button>
        <span style={{ width: 8 }} />
        {(["all", "show", "festival"] as const).map((k) => (
          <button key={k} className={type === k ? s.on : ""} onClick={() => setType(k)}>
            {k === "all" ? labels.all : k === "show" ? labels.show : labels.festival}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <p className={s.meta}>{labels.empty}</p>
      ) : (
        <ul className={s.events}>
          {list.map((e) => (
            <EventRow
              key={e.id}
              e={e}
              locale={locale}
              labels={labels}
              onMap={
                e.area || e.lat
                  ? () => onGo(e)
                  : undefined
              }
              remind={remindFor?.(e)}
            />
          ))}
        </ul>
      )}
      <small className={s.src}>{labels.src}</small>
    </section>
  );
}

export function areaLabel(id: string | undefined, locale: Locale) {
  return id ? getArea(id).name[locale] : "";
}
