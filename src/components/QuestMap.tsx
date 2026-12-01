"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AREAS, DEFAULT_AREA, getArea } from "@/lib/areas";
import { DICT, LOCALES, LOCALE_LABEL, type DictKey, type Locale } from "@/lib/i18n";
import { CAT_COLOR, CAT_ICON, PLACES, type Category, type Place } from "@/lib/places";
import { loadAreaData } from "./map/areaData";
import type { SceneController, ViewMode } from "./map/SceneController";
import AreaPicker from "./AreaPicker";
import s from "./QuestMap.module.css";

type Theme = "auto" | "light" | "dark";
interface Settings {
  view: ViewMode;
  theme: Theme;
  labels: boolean;
  buildings: boolean;
  landmarks: boolean;
  shadows: boolean;
  speed: number;
}

const DEFAULTS: Settings = { view: "iso", theme: "auto", labels: true, buildings: true, landmarks: true, shadows: true, speed: 1 };
const VIEW_ORDER: ViewMode[] = ["iso", "bird", "anim", "mini"];
const CATS: ("all" | Category)[] = ["all", "culture", "nature", "food", "fun", "shop"];
const COMPASS: Record<Locale, string[]> = {
  ko: ["북", "동", "남", "서"],
  en: ["N", "E", "S", "W"],
  zh: ["北", "东", "南", "西"],
  ja: ["北", "東", "南", "西"],
};

function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? { ...fallback, ...JSON.parse(v) } : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* 저장 불가 환경 무시 */
  }
}

export default function QuestMap({ locale }: { locale: Locale }) {
  const t = useCallback((k: DictKey) => DICT[locale][k], [locale]);
  const hostRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<SceneController | null>(null);
  const compassRef = useRef<HTMLDivElement>(null);
  const pinRefs = useRef(new Map<string, HTMLButtonElement>());
  const visibleRef = useRef<Place[]>([]);

  const [ready, setReady] = useState(false);
  const [areaId, setAreaId] = useState(DEFAULT_AREA);
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [prefersDark, setPrefersDark] = useState(false);
  const [cat, setCat] = useState<"all" | Category>("all");
  const [sel, setSel] = useState<Place | null>(null);
  const [stamps, setStamps] = useState<string[]>([]);
  const [panel, setPanel] = useState<"none" | "settings" | "areas">("none");
  const [loading, setLoading] = useState(true);
  const [sample, setSample] = useState(false);
  const [toast, setToast] = useState("");

  const area = getArea(areaId);
  const night = settings.theme === "dark" || (settings.theme === "auto" && prefersDark);
  const areaPlaces = useMemo(() => PLACES.filter((p) => p.area === area.id), [area.id]);
  const visible = useMemo(() => areaPlaces.filter((p) => cat === "all" || p.cat === cat), [areaPlaces, cat]);
  const xp = stamps.length * 50;
  const level = Math.floor(xp / 100) + 1;

  // 저장된 설정·진행 상황, URL의 지역 불러오기
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- 브라우저 저장소는 마운트 후에만 읽을 수 있음 */
    setSettings(load("kqm-settings", DEFAULTS));
    setStamps(load<{ ids: string[] }>("kqm-progress", { ids: [] }).ids);
    const q = new URLSearchParams(window.location.search).get("area");
    if (q && AREAS.some((a) => a.id === q)) setAreaId(q);
    const mq = matchMedia("(prefers-color-scheme: dark)");
    setPrefersDark(mq.matches);
    /* eslint-enable react-hooks/set-state-in-effect */
    const on = (e: MediaQueryListEvent) => setPrefersDark(e.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // 3D 엔진 생성 (three.js는 브라우저에서만 불러옴)
  useEffect(() => {
    let disposed = false;
    import("./map/SceneController").then(({ SceneController }) => {
      if (disposed || !hostRef.current) return;
      const c = new SceneController(hostRef.current);
      c.onBearing = (deg) => {
        if (compassRef.current) compassRef.current.style.transform = `rotate(${deg}deg)`;
      };
      c.onFrame = () => {
        for (const p of visibleRef.current) {
          const el = pinRefs.current.get(p.id);
          const a = c.getAnchor(p.id);
          if (!el || !a) continue;
          const sc = c.project(a);
          if (!sc) {
            el.style.visibility = "hidden";
            continue;
          }
          el.style.visibility = "visible";
          el.style.transform = `translate(${sc.x}px, ${sc.y}px) translate(-50%, -100%)`;
        }
      };
      ctrlRef.current = c;
      setReady(true);
    });
    return () => {
      disposed = true;
      ctrlRef.current?.dispose();
      ctrlRef.current = null;
    };
  }, []);

  useEffect(() => {
    visibleRef.current = visible;
  }, [visible]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  // 지역 데이터 불러오기
  useEffect(() => {
    if (!ready) return;
    let cancel = false;
    /* eslint-disable-next-line react-hooks/set-state-in-effect -- 로딩 표시 */
    setLoading(true);
    loadAreaData(area, areaPlaces).then((data) => {
      if (cancel || !ctrlRef.current) return;
      ctrlRef.current.setArea(area, data, areaPlaces);
      setSample(!!data.sample);
      setLoading(false);
    });
    const u = new URL(window.location.href);
    u.searchParams.set("area", area.id);
    window.history.replaceState(null, "", u);
    return () => {
      cancel = true;
    };
  }, [ready, area, areaPlaces]);

  // 설정 반영
  useEffect(() => {
    const c = ctrlRef.current;
    if (!c) return;
    c.setView(settings.view);
    c.setNight(night);
    c.setOptions({ buildings: settings.buildings, landmarks: settings.landmarks, shadows: settings.shadows, speed: settings.speed });
  }, [ready, settings, night]);

  const update = (patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      save("kqm-settings", next);
      return next;
    });
  };

  const cycleView = () => {
    const next = VIEW_ORDER[(VIEW_ORDER.indexOf(settings.view) + 1) % VIEW_ORDER.length];
    update({ view: next });
    setToast(t(next));
    window.setTimeout(() => setToast(""), 1400);
  };

  const stamp = (p: Place) => {
    if (stamps.includes(p.id)) return;
    const next = [...stamps, p.id];
    setStamps(next);
    save("kqm-progress", { ids: next });
  };

  const pick = (p: Place) => {
    setSel(p);
    setPanel("none");
    ctrlRef.current?.focus(p.id);
  };

  const L = LOCALES.indexOf(locale) >= 0 ? locale : "en";

  return (
    <div className={`${s.root} ${night ? s.night : ""}`}>
      <div ref={hostRef} className={s.canvasHost} />

      {/* 관광지 핀 */}
      <div className={s.pins}>
        {visible.map((p) => {
          const done = stamps.includes(p.id);
          return (
            <button
              key={p.id}
              ref={(el) => {
                if (el) pinRefs.current.set(p.id, el);
                else pinRefs.current.delete(p.id);
              }}
              className={`${s.pin} ${sel?.id === p.id ? s.pinSel : ""}`}
              style={{ ["--c" as string]: CAT_COLOR[p.cat] }}
              onClick={() => pick(p)}
              aria-label={p.name[L]}
            >
              <span className={s.pinHead}>{done ? "⭐" : CAT_ICON[p.cat]}</span>
              {settings.labels && <span className={s.pinLabel}>{p.name[L]}</span>}
              <span className={s.pinStem} />
            </button>
          );
        })}
      </div>

      {/* 상단: 제목·지역·언어 */}
      <header className={`${s.hud} ${s.top}`}>
        <button className={s.areaBtn} onClick={() => setPanel(panel === "areas" ? "none" : "areas")}>
          <b>🗺️ {area.name[L]}</b>
          <span>▾</span>
        </button>
        <nav className={s.langs} aria-label="language">
          {LOCALES.map((l) => (
            <Link key={l} href={`/${l}/?area=${area.id}`} className={l === locale ? s.on : ""} prefetch={false}>
              {LOCALE_LABEL[l]}
            </Link>
          ))}
        </nav>
      </header>

      <div className={`${s.hud} ${s.chips}`}>
        {CATS.map((c) => (
          <button key={c} className={c === cat ? s.on : ""} onClick={() => setCat(c)}>
            {c === "all" ? t("all") : `${CAT_ICON[c]} ${t(c)}`}
          </button>
        ))}
      </div>

      {/* 우상단: 레벨·방위표시 */}
      <div className={`${s.hud} ${s.xp}`}>
        <b>
          {t("level")} {level}
        </b>{" "}
        · ⭐ {stamps.length}/{PLACES.length}
        <div className={s.bar}>
          <i style={{ width: `${xp % 100}%` }} />
        </div>
        <small>{xp} XP</small>
      </div>
      <button className={`${s.hud} ${s.compass}`} onClick={() => ctrlRef.current?.faceNorth()} title={t("north")}>
        <div ref={compassRef} className={s.rose}>
          <span className={s.needleN} />
          <span className={s.needleS} />
          {COMPASS[locale].map((d, i) => (
            <em key={d} className={s[`d${i}`]}>
              {d}
            </em>
          ))}
        </div>
      </button>

      {/* 우하단: 조작 */}
      <div className={`${s.hud} ${s.ctl}`}>
        <button onClick={() => setPanel(panel === "settings" ? "none" : "settings")} title={t("settings")}>
          ⚙️
        </button>
        <button onClick={cycleView} title={t("view")}>
          🎥
        </button>
        <button onClick={() => ctrlRef.current?.rotate(-1)}>⟲</button>
        <button onClick={() => ctrlRef.current?.rotate(1)}>⟳</button>
        <button onClick={() => ctrlRef.current?.zoomBy(0.8)}>＋</button>
        <button onClick={() => ctrlRef.current?.zoomBy(1.25)}>－</button>
      </div>

      {panel === "settings" && (
        <section className={`${s.hud} ${s.settings}`}>
          <h4>⚙️ {t("settings")}</h4>
          <div className={s.row}>
            <span>{t("view")}</span>
            <div className={s.seg}>
              {VIEW_ORDER.map((v) => (
                <button key={v} className={settings.view === v ? s.on : ""} onClick={() => update({ view: v })}>
                  {t(v)}
                </button>
              ))}
            </div>
          </div>
          <div className={s.row}>
            <span>{t("theme")}</span>
            <div className={s.seg}>
              {(["auto", "light", "dark"] as Theme[]).map((th) => (
                <button key={th} className={settings.theme === th ? s.on : ""} onClick={() => update({ theme: th })}>
                  {t(th)}
                </button>
              ))}
            </div>
          </div>
          {(["labels", "buildings", "landmarks", "shadows"] as const).map((k) => (
            <label key={k} className={s.row}>
              <span>{t(k)}</span>
              <input type="checkbox" checked={settings[k]} onChange={(e) => update({ [k]: e.target.checked })} />
            </label>
          ))}
          <label className={s.col}>
            <span>
              {t("speed")} ×{settings.speed.toFixed(1)}
            </span>
            <input type="range" min={0.3} max={3} step={0.1} value={settings.speed} onChange={(e) => update({ speed: +e.target.value })} />
          </label>
          <button className={s.wide} onClick={() => ctrlRef.current?.resetCamera()}>
            {t("reset")}
          </button>
        </section>
      )}

      {panel === "areas" && (
        <AreaPicker
          locale={L}
          title={t("pickArea")}
          current={area.id}
          onPick={(id) => {
            setAreaId(id);
            setSel(null);
            setPanel("none");
          }}
          onClose={() => setPanel("none")}
        />
      )}

      {sel && (
        <section className={`${s.hud} ${s.detail}`}>
          <button className={s.x} onClick={() => setSel(null)} aria-label={t("close")}>
            ✕
          </button>
          <h3>
            {CAT_ICON[sel.cat]} {sel.name[L]}
          </h3>
          <p>{sel.desc[L]}</p>
          <div className={s.actions}>
            <button className={s.primary} disabled={stamps.includes(sel.id)} onClick={() => stamp(sel)}>
              {stamps.includes(sel.id) ? `⭐ ${t("stamped")}` : t("stamp")}
            </button>
            <a className={s.alt} href={`https://www.google.com/maps/dir/?api=1&destination=${sel.lat},${sel.lon}`} target="_blank" rel="noreferrer">
              Google Maps
            </a>
            <a className={s.alt} href={`https://map.kakao.com/link/to/${encodeURIComponent(sel.name.ko)},${sel.lat},${sel.lon}`} target="_blank" rel="noreferrer">
              Kakao Map
            </a>
          </div>
        </section>
      )}

      {toast && <div className={`${s.hud} ${s.toast}`}>🎥 {toast}</div>}
      {loading && <div className={`${s.hud} ${s.loading}`}>{t("loading")}</div>}
      {sample && !loading && <div className={`${s.hud} ${s.sample}`}>{t("sample")}</div>}
      <footer className={s.attr}>{t("osm")}</footer>
    </div>
  );
}
