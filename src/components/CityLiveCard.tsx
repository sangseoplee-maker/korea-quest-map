"use client";
// 서울시 실시간 도시데이터 상세 카드 (혼잡도·예측·도로·지하철·버스·주차·따릉이·사고)
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { CG_COLOR, CL, cgLevel, fetchCityDetail, roadLevel, type CityDetail } from "@/lib/cityLive";
import { DirectionsChip } from "./Directions";
import q from "./QuestMap.module.css";
import c from "./CityLive.module.css";

const MOOD: Record<string, Record<Locale, string>> = {
  분주한: { ko: "분주함", en: "Very busy", zh: "非常热闹", ja: "大にぎわい" },
  바쁜: { ko: "바쁨", en: "Busy", zh: "热闹", ja: "にぎわい" },
  보통: { ko: "보통", en: "Normal", zh: "一般", ja: "普通" },
  한가한: { ko: "한가함", en: "Quiet", zh: "冷清", ja: "静か" },
};
const AIR: Record<string, Record<Locale, string>> = {
  좋음: { ko: "좋음", en: "Good", zh: "良好", ja: "良い" },
  보통: { ko: "보통", en: "Moderate", zh: "一般", ja: "普通" },
  나쁨: { ko: "나쁨", en: "Bad", zh: "差", ja: "悪い" },
  매우나쁨: { ko: "매우 나쁨", en: "Very bad", zh: "很差", ja: "非常に悪い" },
};
const ROAD_COLOR = ["#2fb36b", "#f2b705", "#e8414e"];

export function cgText(cg: string | undefined, L: Locale) {
  const lv = cgLevel(cg);
  return lv < 0 ? cg ?? "" : CL[L].cg[lv];
}
const num = (n: number | undefined, L: Locale) => (n == null ? "" : n.toLocaleString(L));
const hhmm = (s?: string) => (s && s.length >= 16 ? s.slice(11, 16) : s ?? "");

export function CityLiveCard({ code, locale: L, onClose }: { code: string; locale: Locale; onClose: () => void }) {
  const T = CL[L];
  const [d, setD] = useState<CityDetail | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let stop = false;
    const load = () =>
      fetchCityDetail(code)
        .then((x) => !stop && (setD(x), setErr(false)))
        .catch(() => !stop && setErr(true));
    void load();
    const id = window.setInterval(() => document.visibilityState === "visible" && void load(), 120000);
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  }, [code]);

  const lv = cgLevel(d?.cg);
  const rl = roadLevel(d?.road?.idx);
  const maxF = Math.max(1, ...(d?.fc ?? []).map((f) => f.max ?? 0), d?.pMax ?? 0);
  return (
    <section className={`${q.hud} ${c.card}`} aria-live="polite">
      <button className={q.rcClose} onClick={onClose} aria-label="close">
        ✕
      </button>
      <h4>
        🚦 {d?.name ?? T.title}
        {d && <DirectionsChip name={d.name} lat={d.lat} lon={d.lon} locale={L} />}
      </h4>
      {!d && !err && <p className={c.muted}>{T.loading}</p>}
      {!d && err && <p className={c.muted}>{T.fail}</p>}
      {d && (
        <div className={c.body}>
          <div className={c.hero}>
            <span className={c.badge} style={{ background: lv >= 0 ? CG_COLOR[lv] : "#888" }}>
              {cgText(d.cg, L)}
            </span>
            {d.pMin != null && (
              <b>
                {num(d.pMin, L)}~{num(d.pMax, L)}
                {T.people}
              </b>
            )}
            <small>
              {hhmm(d.pt)} {T.at}
            </small>
          </div>
          {L === "ko" && d.cgMsg && <p className={c.msg}>{d.cgMsg}</p>}

          {d.fc.length > 0 && (
            <div className={c.sec}>
              <h5>{T.forecast}</h5>
              <div className={c.fc}>
                {d.fc.map((f, i) => {
                  const fl = cgLevel(f.lv);
                  return (
                    <div key={i} title={`${f.t} ${cgText(f.lv, L)} ${num(f.min, L)}~${num(f.max, L)}`}>
                      <i style={{ height: `${Math.max(8, ((f.max ?? 0) / maxF) * 100)}%`, background: fl >= 0 ? CG_COLOR[fl] : "#999" }} />
                      <span>{i % 3 === 0 ? f.t?.slice(0, 2) : ""}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className={c.sec}>
            <h5>🚗 {T.roadT}</h5>
            <p>
              <span className={c.dot} style={{ background: rl >= 0 ? ROAD_COLOR[rl] : "#999" }} />
              <b>{rl >= 0 ? T.road[rl] : d.road.idx ?? "-"}</b>
              {d.road.spd != null && ` · ${d.road.spd} ${T.kmh}`}
              {L === "ko" && d.road.msg && <span className={c.muted}> — {d.road.msg}</span>}
            </p>
          </div>

          {d.acc.length > 0 && (
            <div className={`${c.sec} ${c.warn}`}>
              <h5>⚠️ {T.acc}</h5>
              {d.acc.map((a, i) => (
                <p key={i}>
                  <b>{[a.type, a.d].filter(Boolean).join(" · ")}</b> {a.info}
                  {a.end && <span className={c.muted}> ({hhmm(a.end)} {T.until})</span>}
                </p>
              ))}
            </div>
          )}

          {d.subs.length > 0 && (
            <div className={c.sec}>
              <h5>🚇 {T.subway}</h5>
              {d.subs.map((st, i) => {
                const seen = new Set<string>();
                const arr = st.arr.filter((a) => {
                  const k = `${a.line}|${a.dir}`;
                  if (seen.has(k)) return false;
                  seen.add(k);
                  return true;
                });
                return (
                  <div key={i} className={c.stn}>
                    <b>{st.nm}</b>
                    {arr.length === 0 && <span className={c.muted}>{T.noArr}</span>}
                    {arr.slice(0, 4).map((a, k) => (
                      <span key={k} className={c.arr}>
                        <em>{a.line}</em> {a.dir}
                        {T.dirSuffix} · {a.msg}
                      </span>
                    ))}
                  </div>
                );
              })}
            </div>
          )}

          {d.buses.length > 0 && (
            <div className={c.sec}>
              <h5>🚌 {T.bus}</h5>
              <p className={c.list}>
                {d.buses.map((b, i) => (
                  <span key={i}>
                    {b.nm}
                    {b.ars && <small> ({b.ars})</small>}
                  </span>
                ))}
              </p>
            </div>
          )}

          {d.bike.length > 0 && (
            <div className={c.sec}>
              <h5>🚲 {T.bike}</h5>
              <p className={c.list}>
                {d.bike.map((b, i) => (
                  <span key={i}>
                    {b.nm?.replace(/^\d+\.\s*/, "")} <b>{b.cnt ?? 0}{T.bikes}</b>
                  </span>
                ))}
              </p>
            </div>
          )}

          {d.prk.length > 0 && (
            <div className={c.sec}>
              <h5>🅿️ {T.parking}</h5>
              <p className={c.list}>
                {d.prk.map((p, i) => (
                  <span key={i}>
                    {p.nm}
                    <small>
                      {" "}
                      ({p.cap != null ? `${num(p.cap, L)}${T.spaces} · ` : ""}
                      {p.pay === "Y" ? T.paid : p.pay === "N" ? T.free : ""})
                    </small>
                  </span>
                ))}
              </p>
            </div>
          )}

          {(d.w.temp != null || d.cm) && (
            <p className={c.muted}>
              {d.w.temp != null && `🌡️ ${d.w.temp}° `}
              {d.w.pm10 && `· ${T.dust} ${AIR[d.w.pm10]?.[L] ?? d.w.pm10} `}
              {d.cm && `· 🛍️ ${T.cm}: ${MOOD[d.cm]?.[L] ?? d.cm}`}
            </p>
          )}
          <p className={c.src}>
            {T.src} · {new Date(d.u).toLocaleTimeString(L, { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Seoul" })} {T.at}
          </p>
        </div>
      )}
    </section>
  );
}
