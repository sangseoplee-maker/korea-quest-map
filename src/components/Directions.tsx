"use client";
// 🧭 가는 방법: 이동 수단을 고르고 Google 지도 / 네이버 지도 중 하나로 길찾기를 연다 (도착지는 미리 채움)
// - Google: 지도 URL(dir, api=1) — 휴대폰에선 Google 지도 앱으로 열림
// - 네이버: 휴대폰에선 네이버 지도 앱 길찾기(nmap://route/…), 앱이 없거나 PC면 네이버 지도 웹에서 그 장소를 엶
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { Locale } from "@/lib/i18n";
import d from "./Directions.module.css";

type Mode = "transit" | "walk" | "car";
const KEY = "kqm-dir";
const T: Record<Locale, { chip: string; title: string; modes: Record<Mode, string>; google: string; naver: string; gNote: string; nNote: string; last: string }> = {
  ko: {
    chip: "길찾기",
    title: "가는 방법",
    modes: { transit: "대중교통", walk: "걷기", car: "차·택시" },
    google: "Google 지도",
    naver: "네이버 지도",
    gNote: "구글 지도는 한국에서 대중교통 길찾기만 돼요",
    nNote: "네이버 지도 앱이 있으면 바로 길찾기, 없으면 웹에서 장소를 열어요",
    last: "최근",
  },
  en: {
    chip: "Directions",
    title: "Get directions",
    modes: { transit: "Transit", walk: "Walk", car: "Car/Taxi" },
    google: "Google Maps",
    naver: "NAVER Map",
    gNote: "In Korea, Google Maps only gives transit directions",
    nNote: "Opens route in the NAVER Map app, or the place on the web",
    last: "Last used",
  },
  zh: {
    chip: "路线",
    title: "怎么去",
    modes: { transit: "公共交通", walk: "步行", car: "驾车·出租车" },
    google: "谷歌地图",
    naver: "NAVER 地图",
    gNote: "在韩国，谷歌地图只支持公共交通路线",
    nNote: "有 NAVER 地图 App 时直接导航，否则在网页打开地点",
    last: "最近",
  },
  ja: {
    chip: "行き方",
    title: "行き方",
    modes: { transit: "公共交通", walk: "徒歩", car: "車・タクシー" },
    google: "Google マップ",
    naver: "NAVER マップ",
    gNote: "韓国ではGoogleマップは公共交通の経路のみ対応",
    nNote: "NAVERマップアプリがあれば経路案内、なければWebで場所を表示",
    last: "前回",
  },
};

function pref(): { mode: Mode; app?: "google" | "naver" } {
  try {
    return { mode: "transit", ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return { mode: "transit" };
  }
}
function savePref(p: { mode: Mode; app?: "google" | "naver" }) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {}
}

export function googleDirUrl(lat: number, lon: number, mode: Mode = "transit") {
  const tm = mode === "walk" ? "walking" : mode === "car" ? "driving" : "transit";
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=${tm}`;
}
export function naverWebUrl(name: string, lat: number, lon: number) {
  return `https://map.naver.com/p/search/${encodeURIComponent(name)}?c=${lon},${lat},17,0,0,0,dh`;
}
/** 네이버 지도 앱 길찾기 (앱이 없으면 웹으로) */
export function openNaver(name: string, lat: number, lon: number, mode: Mode = "transit") {
  const m = mode === "walk" ? "walk" : mode === "car" ? "car" : "public";
  const q = `dlat=${lat}&dlng=${lon}&dname=${encodeURIComponent(name)}&appname=io.github.sangseoplee-maker.kqm`;
  const web = naverWebUrl(name, lat, lon);
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) {
    // 앱이 없으면 크롬이 웹 주소로 보내 줌
    window.location.href = `intent://route/${m}?${q}#Intent;scheme=nmap;package=com.nhn.android.nmap;S.browser_fallback_url=${encodeURIComponent(web)};end`;
    return;
  }
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
    const t = window.setTimeout(() => {
      if (document.visibilityState === "visible") window.location.href = web;
    }, 1600);
    document.addEventListener("visibilitychange", () => window.clearTimeout(t), { once: true });
    window.location.href = `nmap://route/${m}?${q}`;
    return;
  }
  window.open(web, "_blank", "noopener");
}

/** 장소 화면에 넣는 '가는 방법' 상자 (compact = 버튼 두 개만 한 줄) */
export function Directions({ name, lat, lon, locale = "ko", compact = false, dark = false, bare = false }: { name: string; lat: number; lon: number; locale?: Locale; compact?: boolean; dark?: boolean; bare?: boolean }) {
  const t = T[locale] ?? T.ko;
  const [p, setP] = useState(pref);
  const choose = (app: "google" | "naver") => {
    const n = { ...p, app };
    setP(n);
    savePref(n);
    if (app === "google") window.open(googleDirUrl(lat, lon, p.mode), "_blank", "noopener");
    else openNaver(name, lat, lon, p.mode);
  };
  return (
    <div className={`${d.box} ${compact ? d.compact : ""} ${dark ? d.dark : ""} ${bare ? d.bare : ""}`} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
      <div className={d.head}>
        {!bare && <b>🧭 {t.title}</b>}
        {!compact && (
          <div className={d.modes} role="radiogroup" aria-label={t.title}>
            {(["transit", "walk", "car"] as Mode[]).map((m) => (
              <button
                key={m}
                role="radio"
                aria-checked={p.mode === m}
                className={p.mode === m ? d.on : ""}
                onClick={() => {
                  const n = { ...p, mode: m };
                  setP(n);
                  savePref(n);
                }}
              >
                {m === "transit" ? "🚇" : m === "walk" ? "🚶" : "🚕"} {t.modes[m]}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className={d.apps}>
        <button className={d.google} onClick={() => choose("google")}>
          <span className={d.logoG}>G</span>
          {t.google}
          {p.app === "google" && <em>{t.last}</em>}
        </button>
        <button className={d.naver} onClick={() => choose("naver")}>
          <span className={d.logoN}>N</span>
          {t.naver}
          {p.app === "naver" && <em>{t.last}</em>}
        </button>
      </div>
      {!compact && <small className={d.note}>{p.mode !== "transit" ? `ⓘ ${t.gNote}` : `ⓘ ${t.nNote}`}</small>}
    </div>
  );
}

/** 장소 이름 바로 옆에 두는 '🧭 길찾기' 버튼 → 누르면 화면 아래에서 고르는 창이 올라옴 */
export function DirectionsChip({ name, label = name, lat, lon, locale = "ko", className, plain }: { name: string; /** 창 제목에 보일 이름 (없으면 name). name은 지도 앱에 넘기는 한국어 이름 */ label?: string; lat: number; lon: number; locale?: Locale; className?: string; /** 새 탭 화면: 초록 칩 대신 className 모양 그대로 */ plain?: boolean }) {
  const [open, setOpen] = useState(false);
  const t = T[locale] ?? T.ko;
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  return (
    <>
      <button
        type="button"
        className={plain ? className : `${d.chip} ${className ?? ""}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onPointerDown={stop}
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
      >
        {plain ? "" : "🧭 "}
        {t.chip}
      </button>
      {open &&
        createPortal(
          <div
            className={d.backdrop}
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
            }}
            onPointerDown={stop}
            onPointerUp={stop}
          >
            <div className={d.sheet} role="dialog" aria-label={`${label} ${t.title}`} onClick={stop}>
              <div className={d.sheetHead}>
                <b>
                  🧭 {label} · {t.title}
                </b>
                <button className={d.close} onClick={() => setOpen(false)} aria-label="close">
                  ✕
                </button>
              </div>
              <Directions name={name} lat={lat} lon={lon} locale={locale} bare />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
