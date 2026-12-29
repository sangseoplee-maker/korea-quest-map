"use client";

import { kindText } from "@/lib/foodKind";
import type { Locale } from "@/lib/i18n";
import { whyName, type BestMark } from "@/lib/topPicks";
import s from "./QuestMap.module.css";

export interface BestPanelProps {
  locale: Locale;
  areaName: string;
  /** 점수 높은 차례 */
  list: { id: string; name: string; fk?: string[]; best: BestMark }[];
  T: { title: string; note: string; close: string };
  onGo: (id: string) => void;
  onClose: () => void;
}

/** 자체 종합평점 우수식당 목록 (지금 지역): 누르면 그 핀을 엶. 점수는 lib/topPicks — 공개 자료로만 매김 */
export default function BestPanel({ locale: L, areaName, list, T, onGo, onClose }: BestPanelProps) {
  return (
    <section className={`${s.hud} ${s.dex} ${s.fest}`}>
      <button className={s.x} onClick={onClose} aria-label={T.close}>
        ✕
      </button>
      <h4>
        💎 {T.title} <small>{areaName}</small>
      </h4>
      <small className={s.src}>{T.note}</small>
      <ol className={s.bestRows}>
        {list.map((p) => (
          <li key={p.id}>
            <button onClick={() => onGo(p.id)}>
              <b>{p.best.v}</b>
              <span>
                <b>{p.name}</b>
                <small>{[p.fk && kindText(p.fk, L), ...p.best.why.map((w) => whyName(w, L))].filter(Boolean).join(", ")}</small>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
