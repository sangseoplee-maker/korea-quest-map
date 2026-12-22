"use client";

import { dataFetch } from "@/lib/offline";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { DISTRICT_OPEN, DISTRICTS } from "@/lib/district";
import type { DistrictData } from "./district/buildDistrict";
import { createDistrictScene, lowEndDevice, skyCss, toDistrictXZ, type DistrictScene } from "./district/scene";
import type { Season } from "./district/sun";
import { loadNature } from "./map/nature";
import s from "./DistrictView.module.css";

/**
 * 구역 디오라마: 장소 카드에서 '동네 디오라마'를 누르면 지도와 따로 열리는 동네 한 판.
 * 실제 지형·건물·길·나무를 줄여 놓은 판 위에 고른 장소를 핀으로 보여 주고,
 * 계절과 시각(해 위치·그림자·밤 불빛)을 바꿔 볼 수 있음.
 */

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";

export const DISTRICT_TEXT = {
  open: DISTRICT_OPEN,
  loading: { ko: "동네 불러오는 중…", en: "Loading the neighborhood…", zh: "正在加载街区…", ja: "街を読み込み中…" },
  building: { ko: "디오라마 짓는 중…", en: "Building the diorama…", zh: "正在搭建模型…", ja: "ジオラマを作成中…" },
  failed: { ko: "불러오지 못했어요", en: "Couldn't load it", zh: "加载失败", ja: "読み込めませんでした" },
  noGl: { ko: "이 기기에서는 3D를 볼 수 없어요", en: "3D isn't supported on this device", zh: "此设备不支持3D", ja: "この端末では3Dを表示できません" },
  spring: { ko: "봄", en: "Spring", zh: "春", ja: "春" },
  summer: { ko: "여름", en: "Summer", zh: "夏", ja: "夏" },
  autumn: { ko: "가을", en: "Fall", zh: "秋", ja: "秋" },
  winter: { ko: "겨울", en: "Winter", zh: "冬", ja: "冬" },
  play: { ko: "시간 흐르게", en: "Play time", zh: "时间流动", ja: "時間を進める" },
  time: { ko: "시각", en: "Time of day", zh: "时刻", ja: "時刻" },
  labels: { ko: "이름표", en: "Labels", zh: "标签", ja: "ラベル" },
  close: { ko: "닫기", en: "Close", zh: "关闭", ja: "閉じる" },
  credit: {
    ko: "지도 © OpenStreetMap 기여자 · 지형 AWS Terrain Tiles · 나무 Kenney",
    en: "Map © OpenStreetMap contributors · Terrain AWS Terrain Tiles · Trees Kenney",
    zh: "地图 © OpenStreetMap 贡献者 · 地形 AWS Terrain Tiles · 树木 Kenney",
    ja: "地図 © OpenStreetMap 寄稿者 · 地形 AWS Terrain Tiles · 木 Kenney",
  },
} satisfies Record<string, Record<Locale, string>>;

const SEASONS: Season[] = ["spring", "summer", "autumn", "winter"];
const seasonNow = (): Season => SEASONS[Math.floor((((new Date().getMonth() - 2 + 12) % 12) / 3))];

export default function DistrictView({
  districtId,
  place,
  locale,
  initialNight,
  onClose,
}: {
  districtId: string;
  place?: { name: string; lat: number; lon: number };
  locale: Locale;
  initialNight: boolean;
  onClose: () => void;
}) {
  const T = (k: keyof typeof DISTRICT_TEXT) => DISTRICT_TEXT[k][locale];
  const info = DISTRICTS.find((d) => d.id === districtId);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<DistrictScene | null>(null);
  const [status, setStatus] = useState<string>(T("loading"));
  const [season, setSeason] = useState<Season>(seasonNow);
  const [hour, setHour] = useState(initialNight ? 20.5 : 14.5);
  const [playing, setPlaying] = useState(false);
  const [labels, setLabels] = useState(true);
  const [dark, setDark] = useState(false);

  // 장면 만들기 (한 번)
  useEffect(() => {
    let alive = true;
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) {
      setStatus(T("noGl"));
      return;
    }
    Promise.all([dataFetch(`/districts/${districtId}.json?v=${VER}`).then((r) => (r.ok ? (r.json() as Promise<DistrictData>) : Promise.reject(new Error(String(r.status))))), loadNature()])
      .then(async ([data, trees]) => {
        if (!alive) return;
        setStatus(T("building"));
        await new Promise((r) => setTimeout(r, 30)); // '짓는 중'이 먼저 보이게
        if (!alive || !stageRef.current || !labelRef.current) return;
        const S = createDistrictScene(stageRef.current, labelRef.current, data, trees, {
          lowEnd: lowEndDevice(),
          lang: locale === "ko" ? "ko" : "en",
          labelClass: s.label,
          pinClass: s.pin,
        });
        sceneRef.current = S;
        if (place) S.focus(...toDistrictXZ(data, place.lat, place.lon), place.name);
        setStatus("");
      })
      .catch(() => alive && setStatus(T("failed")));
    return () => {
      alive = false;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [districtId]);

  // 계절·시각 → 빛과 배경
  useEffect(() => {
    const S = sceneRef.current;
    if (!S) return;
    const look = S.setLook(season, hour);
    if (wrapRef.current) wrapRef.current.style.background = skyCss(season, look);
    setDark(look.night > 0.5);
  }, [season, hour, status]);

  useEffect(() => {
    sceneRef.current?.setLabels(labels);
  }, [labels, status]);

  // 시간 흐르기: 1초에 24분
  useEffect(() => {
    if (!playing) return;
    let raf = 0, last = performance.now();
    const step = () => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      setHour((h) => (h + dt * 0.4) % 24);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const clock = `${String(Math.floor(hour)).padStart(2, "0")}:${String(Math.floor((hour % 1) * 60)).padStart(2, "0")}`;

  return (
    <div ref={wrapRef} className={`${s.wrap} ${dark ? s.dark : ""}`} role="dialog" aria-modal="true" aria-label={info?.name[locale] ?? T("open")}>
      <div ref={stageRef} className={s.stage} />
      <div ref={labelRef} className={s.labels} aria-hidden="true" />
      <div className={s.top}>
        <h2 className={s.title}>{info?.name[locale]}</h2>
        <span className={s.sp} />
        <button type="button" className={s.btn} aria-pressed={labels} onClick={() => setLabels((v) => !v)}>
          <span>{T("labels")}</span>
        </button>
        <button type="button" className={s.btn} onClick={onClose} aria-label={T("close")}>
          ✕
        </button>
      </div>
      {status && (
        <div className={s.status} role="status">
          {status}
        </div>
      )}
      {!status && <div className={s.credit}>{T("credit")}</div>}
      <div className={s.panel}>
        <div className={s.row}>
          {SEASONS.map((k) => (
            <button key={k} type="button" className={s.btn} aria-pressed={season === k} onClick={() => setSeason(k)}>
              <span>{T(k)}</span>
            </button>
          ))}
        </div>
        <div className={s.row}>
          <button type="button" className={`${s.btn} ${s.play}`} aria-label={T("play")} aria-pressed={playing} onClick={() => setPlaying((p) => !p)}>
            <span>{playing ? "❚❚" : "▶"}</span>
          </button>
          <input
            className={s.range}
            type="range"
            min={0}
            max={1439}
            step={5}
            value={Math.round(hour * 60)}
            aria-label={T("time")}
            onChange={(e) => {
              setPlaying(false);
              setHour(+e.target.value / 60);
            }}
          />
          <span className={s.clock}>{clock}</span>
        </div>
      </div>
    </div>
  );
}
