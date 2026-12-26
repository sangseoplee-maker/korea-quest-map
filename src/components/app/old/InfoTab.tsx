"use client";
// 관광정보 탭: 날씨·실시간 혼잡(서울시)·공연·축제·추천 장소·새로 생긴 곳
// 실제 데이터만 (예시 쿠폰·가짜 로그인 스크랩은 출시 전이라 뺌)
import { useEffect, useMemo, useRef, useState } from "react";
import { loadTourPlaces, newSince, type TourPlace } from "@/components/map/areaData";
import { getArea } from "@/lib/areas";
import type { AnyCourse } from "@/lib/courses";
import { CG_COLOR, cgLevel, fetchCityLive, type CityItem } from "@/lib/cityLive";
import { eventPlace, eventTitle, isOn, loadEvents, period, todayKST, type CultureEvent } from "@/lib/events";
import { CAT_ICON, PLACES, type Category } from "@/lib/places";
import { currentWeather, loadWeather, type WeatherData } from "@/lib/weather";
import { DirectionsChip } from "../../Directions";
import { Ico } from "../../Ico";
import { areaOptsL, pickL, placeNameL, useAppText } from "../appText";
import { placeFocus, type Focus } from "./shared";
import type { PlaceRef } from "../links";
import { distM } from "../route";
import { DayPlanBox } from "./DayPlanBox";
import { LocalTipsBox } from "./LocalTipsBox";
import { TalkLinks } from "./TalkLinks";
import a from "./App.module.css";

const WX_ICO = { clear: "☀️", cloudy: "☁️", rain: "🌧️", snow: "❄️" } as const;
type Pick = "sight" | "food" | "shop" | "nature";
const PICKS: { k: Pick | "events" | "live"; icon: string; bg: string; cats?: Category[] }[] = [
  { k: "sight", icon: "🏯", bg: "#fde2cf", cats: ["culture", "view", "fun"] },
  { k: "food", icon: "🍜", bg: "#fbe9a9", cats: ["food"] },
  { k: "events", icon: "🎤", bg: "#efe4ff" },
  { k: "shop", icon: "🛍️", bg: "#dcefff", cats: ["shop"] },
  { k: "nature", icon: "🌳", bg: "#e4f6dc", cats: ["nature", "hiking", "outdoor"] },
  { k: "live", icon: "🚦", bg: "#e6e9f2" },
];

export default function InfoTab({
  area,
  setArea,
  goMap,
  goRoute,
  near,
  setNear,
  postCount,
  openPosts,
  onWriteTip,
}: {
  area: string;
  setArea: (id: string) => void;
  goMap: (f: Focus) => void;
  goRoute: (c: AnyCourse) => void;
  /** 동네 정보 쓰기 → 내 정보 */
  onWriteTip?: () => void;
  /** 지도 장소 카드에서 '주변 관광정보' → 이 장소 둘레를 맨 위에 */
  near?: PlaceRef | null;
  setNear?: (r: PlaceRef | null) => void;
  /** 장소마다 커뮤니티 이야기 수 · 그 글 보기 */
  postCount?: (r: PlaceRef) => number;
  openPosts?: (r: PlaceRef) => void;
}) {
  const { l, t } = useAppText();
  const CG = t.cg;
  const [wx, setWx] = useState<WeatherData | null>(null);
  const [events, setEvents] = useState<CultureEvent[]>([]);
  const [city, setCity] = useState<CityItem[] | null>(null);
  const [tour, setTour] = useState<{ area: string; list: TourPlace[] }>({ area: "", list: [] });
  const [pick, setPick] = useState<Pick>("sight");
  const evRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLDivElement>(null);
  const placeRef = useRef<HTMLDivElement>(null);
  const wwRef = useRef<HTMLElement>(null);

  useEffect(() => {
    void loadWeather().then(setWx);
    void loadEvents().then(setEvents);
    void fetchCityLive()
      .then(setCity)
      .catch(() => setCity([]));
  }, []);
  useEffect(() => {
    void loadTourPlaces(getArea(area)).then((list) => setTour({ area, list }));
  }, [area]);

  const w = currentWeather(wx);
  const today = todayKST();
  const week = new Date(Date.parse(today) + 7 * 864e5).toISOString().slice(0, 10);
  const evs = useMemo(
    () =>
      events
        .filter((e) => e.area === area && e.e >= today && e.s <= week)
        .sort((x, y) => Number(isOn(y, today)) - Number(isOn(x, today)) || (x.src === "seoul" ? -1 : 0) - (y.src === "seoul" ? -1 : 0) || x.e.localeCompare(y.e))
        .slice(0, 12),
    [events, area, today, week],
  );
  const live = useMemo(() => (city ?? []).filter((c) => c.area === area).sort((x, y) => cgLevel(y.cg) - cgLevel(x.cg)), [city, area]);
  const places = useMemo(() => {
    const cats = PICKS.find((p) => p.k === pick)?.cats ?? [];
    return PLACES.filter((p) => p.area === area && cats.includes(p.cat))
      .sort((x, y) => (x.tier ?? 9) - (y.tier ?? 9))
      .slice(0, 10);
  }, [area, pick]);
  // 지도에서 넘어온 장소 둘레 (1.2km 안): 행사 · 실시간 붐빔 · 추천 장소
  const at = near && near.area === area && near.lat != null && near.lon != null ? { lat: near.lat, lon: near.lon } : null;
  const nearEvs = useMemo(
    () =>
      at
        ? events
            .filter((e) => e.lat && e.lon && e.e >= today && e.s <= week && distM(at, { lat: e.lat, lon: e.lon }) < 1200)
            .map((e) => ({ e, d: distM(at, { lat: e.lat!, lon: e.lon! }) }))
            .sort((x, y) => Number(isOn(y.e, today)) - Number(isOn(x.e, today)) || x.d - y.d)
            .slice(0, 6)
        : [],
    [events, at?.lat, at?.lon, today, week], // eslint-disable-line react-hooks/exhaustive-deps -- at은 near에서 매번 새로 만듦
  );
  const nearLive = useMemo(
    () => (at ? (city ?? []).map((c) => ({ c, d: distM(at, c) })).filter((x) => x.d < 1200).sort((x, y) => x.d - y.d).slice(0, 3) : []),
    [city, at?.lat, at?.lon], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const nearPlaces = useMemo(
    () =>
      at
        ? PLACES.filter((p) => p.id !== near?.id && p.name.ko !== near?.name)
            .map((p) => ({ p, d: distM(at, p) }))
            .filter((x) => x.d < 1200)
            .sort((x, y) => (x.p.tier ?? 9) - (y.p.tier ?? 9) || x.d - y.d)
            .slice(0, 6)
        : [],
    [at?.lat, at?.lon, near?.id, near?.name], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const nearTalk = near && postCount ? postCount(near) : 0;
  const toRef = (p: (typeof PLACES)[number]): PlaceRef => ({ id: p.id, name: p.name.ko, area: p.area, lat: p.lat, lon: p.lon });
  const mStr = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10}m` : `${(m / 1000).toFixed(1)}km`);

  const fresh = useMemo(
    () =>
      tour.area === area
        ? tour.list
            .map((t) => ({ t, d: newSince(t) }))
            .filter((x) => x.d)
            .sort((x, y) => y.d!.localeCompare(x.d!))
            .slice(0, 6)
        : [],
    [tour, area],
  );
  const scrollTo = (r: React.RefObject<HTMLElement | null>) => r.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className={a.page}>
      <div className={a.scroll}>
        <header className={a.head}>
          <h1 className={a.h1}>{t.info}</h1>
          <span className={a.grow} />
          <select className={a.areaSel} value={area} onChange={(e) => setArea(e.target.value)} aria-label={t.area}>
            {areaOptsL(l).map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </header>

        {near && near.area === area && (
          <section className={`${a.sec} ${a.nearBox}`}>
            <div className={a.secHead}>
              <h3 className={a.h3}>{t.near(placeNameL(near.name, l, near.area, near.id))}</h3>
              <span className={a.grow} />
              <button className={a.mini} onClick={() => setNear?.(null)} aria-label={t.closeNear}>
                ✕
              </button>
            </div>
            <div className={a.row}>
              {at && (
                <button className={a.mini} onClick={() => goMap({ id: near.id ?? `ref-${near.name}`, area: near.area, lat: at.lat, lon: at.lon, name: near.name })}>
                  {t.backMap}
                </button>
              )}
              {openPosts && (
                <button className={a.mini} onClick={() => openPosts(near)}>
                  {t.talkHere(nearTalk)}
                </button>
              )}
            </div>
            {nearLive.length > 0 && (
              <div className={a.box}>
                {nearLive.map(({ c, d }) => {
                  const lv = cgLevel(c.cg);
                  return (
                    <button key={c.code} className={a.liveRow} onClick={() => goMap({ id: `city-${c.code}`, area: c.area, lat: c.lat, lon: c.lon, name: c.name })}>
                      <i style={{ background: lv >= 0 ? CG_COLOR[lv] : "#999" }} />
                      <b>{c.name}</b>
                      <span style={{ color: lv >= 0 ? CG_COLOR[lv] : undefined }}>{lv >= 0 ? CG[lv] : c.cg}</span>
                      <span className={a.grow} />
                      <small className={a.muted}>{mStr(d)}</small>
                    </button>
                  );
                })}
              </div>
            )}
            {nearEvs.length > 0 && (
              <>
                <h4 className={a.nearH}>{t.nearEv}</h4>
                <div className={a.box}>
                  {nearEvs.map(({ e, d }) => {
                    const title = eventTitle(e, l);
                    return (
                      <button key={e.id} className={a.freshRow} onClick={() => goMap({ id: `ev-${e.id}`, area: e.area ?? area, lat: e.lat!, lon: e.lon!, name: title })}>
                        <b>{title}</b>
                        <span className={a.grow} />
                        <small className={a.muted}>
                          {isOn(e, today) ? t.onNow : period(e)} · {mStr(d)}
                        </small>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            {nearPlaces.length > 0 && (
              <>
                <h4 className={a.nearH}>{t.nearPlaces}</h4>
                <div className={a.box}>
                  {nearPlaces.map(({ p, d }) => {
                    const n = postCount ? postCount(toRef(p)) : 0;
                    return (
                      <div key={p.id} className={a.freshRow}>
                        <button className={a.nearGo} onClick={() => goMap(placeFocus(p))}>
                          <Ico i={CAT_ICON[p.cat]} /> <b>{pickL(p.name, l)}</b>
                        </button>
                        <span className={a.grow} />
                        {n > 0 && openPosts && (
                          <button className={a.talk} onClick={() => openPosts(toRef(p))} aria-label={t.talkAria(pickL(p.name, l), n)}>
                            💬 {n}
                          </button>
                        )}
                        <small className={a.muted}>{mStr(d)}</small>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
            {!nearLive.length && !nearEvs.length && !nearPlaces.length && <p className={a.muted}>{t.nearNone}</p>}
          </section>
        )}

        {w && (
          <div className={a.wx}>
            <span className={a.wxIco}>{WX_ICO[w.weather]}</span>
            <b>
              {t.wx[w.weather]}
              {w.tmp != null && ` ${w.tmp}°C`} · {t.dust} {t.dustLv[w.dust] ?? t.dustLv[1]}
            </b>
            <span className={a.muted}>{w.weather === "rain" || w.weather === "snow" ? t.tipIndoor : w.dust >= 2 ? t.tipMask : t.tipWalk}</span>
          </div>
        )}

        <DayPlanBox key={`${area}-${w ? 1 : 0}`} area={area} wet={w?.weather === "rain" || w?.weather === "snow"} onDraw={goRoute} />

        <div className={a.grid}>
          {PICKS.map((p) => (
            <button
              key={p.k}
              style={{ background: p.bg }}
              className={p.k === pick ? a.gridOn : ""}
              onClick={() => {
                if (p.k === "events") scrollTo(evRef);
                else if (p.k === "live") scrollTo(liveRef);
                else {
                  setPick(p.k);
                  scrollTo(placeRef);
                }
              }}
            >
              <span>{p.icon}</span>
              {t.pick[p.k]}
            </button>
          ))}
        </div>

        <button className={a.wwJump} onClick={() => scrollTo(wwRef)}>
          <b>{t.wwH}</b>
          <span className={a.grow} />
          <small>Reddit · Tripadvisor · PTT · コネスト ›</small>
        </button>

        <section className={a.sec} ref={liveRef}>
          <div className={a.secHead}>
            <h3 className={a.h3}>{t.liveH}</h3>
            <span className={a.grow} />
            <small className={a.muted}>{t.liveSrc}</small>
          </div>
          {city === null && <p className={a.muted}>{t.loading}</p>}
          {city !== null && live.length === 0 && <p className={a.muted}>{t.liveNone}</p>}
          <div className={a.box}>
            {live.slice(0, 6).map((c) => {
              const lv = cgLevel(c.cg);
              return (
                <button key={c.code} className={a.liveRow} onClick={() => goMap({ id: `city-${c.code}`, area: c.area, lat: c.lat, lon: c.lon, name: c.name })}>
                  <i style={{ background: lv >= 0 ? CG_COLOR[lv] : "#999" }} />
                  <b>{c.name}</b>
                  <span style={{ color: lv >= 0 ? CG_COLOR[lv] : undefined }}>{lv >= 0 ? CG[lv] : c.cg}</span>
                  <span className={a.grow} />
                  {c.pMin != null && <small className={a.muted}>{t.crowd(Math.round(c.pMin / 1000), Math.round((c.pMax ?? c.pMin) / 1000))}</small>}
                  {c.acc > 0 && <span title={t.accident}>⚠️</span>}
                </button>
              );
            })}
          </div>
        </section>

        <section className={a.sec} ref={evRef}>
          <div className={a.secHead}>
            <h3 className={a.h3}>{t.evH}</h3>
            <span className={a.grow} />
            <small className={a.muted}>{t.count(evs.length)}</small>
          </div>
          {evs.length === 0 && <p className={a.muted}>{t.evNone}</p>}
          <div className={a.hscroll}>
            {evs.map((e) => {
              const title = eventTitle(e, l);
              return (
                <div key={e.id} className={a.ev}>
                  <div className={a.evTop} style={e.img ? { backgroundImage: `url(${e.img})` } : undefined}>
                    <span>{isOn(e, today) ? t.onNow : period(e)}</span>
                  </div>
                  <button className={a.evBody} onClick={() => e.lat && e.lon && goMap({ id: `ev-${e.id}`, area, lat: e.lat, lon: e.lon, name: title })}>
                    <b>{title}</b>
                    <small className={a.muted}>{eventPlace(e, l)}</small>
                    <small className={a.muted}>{period(e)}</small>
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className={a.sec} ref={placeRef}>
          <div className={a.secHead}>
            <h3 className={a.h3}>{t.recH(t.pick[pick])}</h3>
          </div>
          <div className={a.chips}>
            {PICKS.filter((p) => p.cats).map((p) => (
              <button key={p.k} className={p.k === pick ? a.on : ""} onClick={() => setPick(p.k as Pick)}>
                {p.icon} {t.pick[p.k]}
              </button>
            ))}
          </div>
          {places.length === 0 && <p className={a.muted}>{t.recNone}</p>}
          <div className={a.list}>
            {places.map((p) => {
              return (
                <div key={p.id} className={a.place}>
                  <span className={a.placeIco}>
                    <Ico i={CAT_ICON[p.cat]} />
                  </span>
                  <div className={a.placeBody}>
                    <b>
                      {p.tier === 1 && "⭐ "}
                      {pickL(p.name, l)}
                      <DirectionsChip name={p.name.ko} lat={p.lat} lon={p.lon} locale={l} />
                    </b>
                    <p className={a.clamp}>{pickL(p.desc, l)}</p>
                    <div className={a.row}>
                      <button className={a.mini} onClick={() => goMap(placeFocus(p))}>
                        {t.mapBtn}
                      </button>
                      {(() => {
                        const n = postCount ? postCount(toRef(p)) : 0;
                        return n > 0 && openPosts ? (
                          <button className={a.mini} onClick={() => openPosts(toRef(p))}>
                            {t.talk(n)}
                          </button>
                        ) : null;
                      })()}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <LocalTipsBox area={area} goMap={goMap} onWrite={onWriteTip} />

        <TalkLinks key={l} area={area} at={wwRef} />

        {fresh.length > 0 && (
          <section className={`${a.sec} ${a.box}`}>
            <div className={a.secHead}>
              <h3 className={a.h3}>{t.freshH}</h3>
              <span className={a.newTag}>NEW</span>
              <span className={a.grow} />
              <small className={a.muted}>{t.daily}</small>
            </div>
            {fresh.map(({ t: tp, d }) => (
              <button key={tp.id} className={a.freshRow} onClick={() => goMap({ id: tp.id, area, lat: tp.lat, lon: tp.lon, name: tp.n.ko })}>
                <i />
                <b>{pickL(tp.n, l) || tp.n.ko}</b>
                <span className={a.grow} />
                <small className={a.muted}>{d!.slice(5).replace("-", "/")}</small>
              </button>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
