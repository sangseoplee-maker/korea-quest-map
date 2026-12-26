"use client";
// 관광정보 › 하루 추천: 지역마다 미리 써 둔 도는 순서 (lib/dayPlans.ts, AI 없음) → 지도에 그리기
import { useEffect, useState } from "react";
import { getArea } from "@/lib/areas";
import type { AnyCourse } from "@/lib/courses";
import type { PlanLib } from "../../DayPlan";
import { useAppText } from "../appText";
import a from "./App.module.css";

export function DayPlanBox({ area, wet, onDraw }: { area: string; wet: boolean; onDraw: (c: AnyCourse) => void }) {
  const { l, t } = useAppText();
  const [lib, setLib] = useState<PlanLib | null>(null);
  const [now] = useState(() => new Date(Date.now() + 9 * 3600e3));
  const [i, setI] = useState(0);
  useEffect(() => {
    let on = true;
    void import("@/lib/dayPlans").then((m) => on && setLib(() => m)).catch(() => {});
    return () => {
      on = false;
    };
  }, []);
  if (!lib) return null;
  const list = lib.plansNow(area, { date: now.toISOString().slice(0, 10), hour: now.getUTCHours(), wet, fresh: true });
  const p = list[i];
  if (!p) return null;
  const st = lib.planStats(p);
  return (
    <section className={a.sec}>
      <div className={a.secHead}>
        <h3 className={a.h3}>{t.dpH(getArea(area).name[l].split(/\s*[·・]\s*/)[0])}</h3>
      </div>
      <div className={a.chips}>
        {list.map((x, k) => (
          <button key={x.id} className={k === i ? a.on : ""} aria-pressed={k === i} onClick={() => setI(k)}>
            {lib.THEME[x.theme].icon} {lib.THEME[x.theme].name[l]}
          </button>
        ))}
      </div>
      <div className={a.planBox}>
        <p aria-live="polite">{lib.planSay(p, l)}</p>
        <div className={a.row}>
          <small className={a.muted}>{t.dpMeta(String(st.minutes / 60), (st.walk / 1000).toFixed(1), st.ride)}</small>
          <span className={a.grow} />
          <button className={a.planGo} onClick={() => onDraw(lib.planCourse(p))}>
            {t.dpDraw}
          </button>
        </div>
      </div>
    </section>
  );
}
