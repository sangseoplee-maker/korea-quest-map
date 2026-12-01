"use client";

import { useEffect, useMemo, useState } from "react";
import { areaOrigin, getArea, toLocal } from "@/lib/areas";
import { crowd, type CrowdCell, type Merchant } from "@/lib/biz";
import { dropPos } from "@/lib/drops";
import type { AreaData } from "@/components/map/areaData";
import c from "./console.module.css";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
const R = 1500; // 가게 중심 보이는 반경 (m)
const CELL = { lat: 0.0045, lon: 0.0057 };

/**
 * 사장님용 "내 주변 지금": 우리 지도 데이터(도로·물·건물)를 바탕으로
 * 약 500m 칸마다 광고 받을 수 있는 사람·아바타 공유 여행자 수를 열지도로 보여줌.
 * 사람 수는 익명 집계, 3명 미만 칸은 '1~2'로만 표시.
 */
export default function CrowdMap({ m, radius, drop }: { m: Merchant; radius: number; drop?: { n: number; r: number } }) {
  const [base, setBase] = useState<AreaData | null>(null);
  const [cells, setCells] = useState<CrowdCell[]>([]);
  const [at, setAt] = useState("");
  const area = m.area ? getArea(m.area) : null;
  const origin = useMemo<[number, number]>(() => (area ? areaOrigin(area) : [m.lat, m.lon]), [area, m.lat, m.lon]);
  const [sx, sz] = toLocal(m.lat, m.lon, origin);

  useEffect(() => {
    if (!m.area) return;
    fetch(`${BASE}/areas/${m.area}.json?v=${VER}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setBase)
      .catch(() => setBase(null));
  }, [m.area]);

  useEffect(() => {
    let stop = false;
    const tick = () =>
      crowd(m.id).then((list) => {
        if (stop) return;
        setCells(list);
        setAt(new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }));
      });
    tick();
    const id = window.setInterval(tick, 60000);
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  }, [m.id]);

  const near = (pts: number[], off: number) => {
    for (let i = off; i + 1 < pts.length; i += 2) if (Math.abs(pts[i] - sx) < R * 1.2 && Math.abs(pts[i + 1] - sz) < R * 1.2) return true;
    return false;
  };
  const path = (pts: number[], off: number, close: boolean) => {
    let d = "";
    for (let i = off; i + 1 < pts.length; i += 2) d += `${i === off ? "M" : "L"}${pts[i].toFixed(0)} ${pts[i + 1].toFixed(0)}`;
    return close ? d + "Z" : d;
  };
  const geo = useMemo(() => {
    if (!base) return null;
    return {
      water: base.w.filter((p) => near(p, 0)).map((p) => path(p, 0, true)),
      green: base.g.filter((p) => near(p, 0)).map((p) => path(p, 0, true)),
      roads: base.r.filter((p) => near(p, 1)).map((p) => ({ w: Math.max(3, p[0]), d: path(p, 1, false) })),
      blds: base.b.filter((p) => near(p, 2)).slice(0, 6000).map((p) => path(p, 2, true)),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, sx, sz]);

  // 반경 안 합계 (3명 미만 칸은 0으로 셈)
  const within = (cell: CrowdCell) => {
    const [x, z] = toLocal(cell.lat, cell.lon, origin);
    return Math.hypot(x - sx, z - sz) <= radius + 250;
  };
  const sum = (k: "sharing" | "reachable") => cells.filter(within).reduce((a, x) => a + Math.max(0, x[k]), 0);
  const few = (k: "sharing" | "reachable") => cells.filter(within).some((x) => x[k] === -1);
  const show = (n: number) => (n === -1 ? "1~2" : String(n));
  const heat = (n: number) => {
    const v = n === -1 ? 1.5 : n;
    const a = Math.min(0.75, 0.18 + v / 30);
    return `rgba(255, 90, 95, ${a})`;
  };

  const cw = CELL.lon * 88300, ch = CELL.lat * 110540;
  return (
    <div className={c.card} style={{ background: "#fbfaf6", marginTop: 10 }}>
      <div className={c.split}>
        <div>
          <b>📡 지금 내 가게 주변</b>
          <div className={c.meta}>
            반경 {radius >= 1000 ? `${radius / 1000}km` : `${radius}m`} 안 · 광고 받을 수 있는 사람 <b>{sum("reachable")}{few("reachable") ? "+" : ""}명</b> · 아바타 공유 여행자{" "}
            <b>
              {sum("sharing")}
              {few("sharing") ? "+" : ""}명
            </b>
            {at && ` · ${at} 기준, 1분마다 새로고침`}
          </div>
        </div>
      </div>
      <svg viewBox={`${sx - R} ${sz - R} ${R * 2} ${R * 2}`} style={{ width: "100%", maxWidth: 520, aspectRatio: "1", display: "block", margin: "8px auto 0", borderRadius: 12, background: "#efe9dc" }}>
        {geo && (
          <g>
            {geo.green.map((d, i) => (
              <path key={`g${i}`} d={d} fill="#cfe8c2" />
            ))}
            {geo.water.map((d, i) => (
              <path key={`w${i}`} d={d} fill="#a9d4f0" />
            ))}
            {geo.roads.map((r, i) => (
              <path key={`r${i}`} d={r.d} fill="none" stroke="#fff" strokeWidth={r.w} strokeLinecap="round" strokeLinejoin="round" />
            ))}
            {geo.blds.map((d, i) => (
              <path key={`b${i}`} d={d} fill="#d9d2c3" />
            ))}
          </g>
        )}
        {/* 사람 칸 (약 500m) */}
        {cells.map((cell, i) => {
          const [x, z] = toLocal(cell.lat, cell.lon, origin);
          const n = cell.reachable;
          return (
            <g key={i}>
              {n !== 0 && <rect x={x - cw / 2} y={z - ch / 2} width={cw} height={ch} fill={heat(n)} stroke="#fff" strokeWidth={6} />}
              {(n !== 0 || cell.sharing !== 0) && (
                <text x={x} y={z} textAnchor="middle" dominantBaseline="middle" fontSize={90} fontWeight={800} fill="#1f2328">
                  {n !== 0 ? `👥${show(n)}` : ""}
                  {cell.sharing !== 0 ? ` 🧑‍🎨${show(cell.sharing)}` : ""}
                </text>
              )}
            </g>
          );
        })}
        {/* 알림 반경 */}
        {[500, 1000].map((r) => (
          <circle key={r} cx={sx} cy={sz} r={r} fill="none" stroke="#868e96" strokeDasharray="30 25" strokeWidth={6} opacity={0.6} />
        ))}
        <circle cx={sx} cy={sz} r={radius} fill="rgba(77,150,255,0.08)" stroke="#4d96ff" strokeWidth={10} />
        {drop && drop.n > 0 && (
          <g>
            <circle cx={sx} cy={sz} r={drop.r} fill="rgba(255,193,7,0.12)" stroke="#f59f00" strokeWidth={8} strokeDasharray="20 16" />
            {Array.from({ length: drop.n }, (_, s) => {
              const p = dropPos(1, s, m.lat, m.lon, drop.r);
              const [x, z] = toLocal(p.lat, p.lon, origin);
              return (
                <text key={s} x={x} y={z} textAnchor="middle" dominantBaseline="middle" fontSize={drop.r <= 100 ? 40 : 70}>
                  🎁
                </text>
              );
            })}
          </g>
        )}
        <text x={sx} y={sz - 40} textAnchor="middle" fontSize={150}>
          📍
        </text>
      </svg>
      <p className={c.hint}>
        👥 광고 알림에 동의하고 최근 2시간 안에 그 동네에 있던 사람 · 🧑‍🎨 아바타 공유를 켠 여행자. 모두 익명이며 약 500m 칸 단위로만 셉니다. 3명 미만인 칸은 &apos;1~2&apos;로 표시해요.
      </p>
    </div>
  );
}
