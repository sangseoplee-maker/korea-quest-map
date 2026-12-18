"use client";
// 관광정보 탭: 날씨·실시간 혼잡(서울시)·쇼핑 쿠폰·공연·축제·추천 장소·새로 생긴 곳
// 실제 데이터(날씨·행사·혼잡도·관광지) + 더미 쿠폰
import { useEffect, useMemo, useRef, useState } from "react";
import { loadTourPlaces, newSince, type TourPlace } from "@/components/map/areaData";
import { getArea } from "@/lib/areas";
import { CG_COLOR, cgLevel, fetchCityLive, type CityItem } from "@/lib/cityLive";
import { isOn, loadEvents, period, todayKST, type CultureEvent } from "@/lib/events";
import { CAT_ICON, PLACES, type Category } from "@/lib/places";
import { SEED_COUPONS } from "@/lib/protoData";
import { isScrapped, proto, useProto } from "@/lib/protoStore";
import { currentWeather, loadWeather, type WeatherData } from "@/lib/weather";
import { DirectionsChip } from "../Directions";
import { Ico } from "../Ico";
import { AREA_OPTS, areaName, placeFocus, useLoginGate, type Focus } from "./shared";
import type { PlaceRef } from "./links";
import { distM } from "./route";
import a from "./App.module.css";

const WX = { clear: ["☀️", "맑음"], cloudy: ["☁️", "흐림"], rain: ["🌧️", "비"], snow: ["❄️", "눈"] } as const;
const DUST = ["좋음", "보통", "나쁨", "매우 나쁨"];
const CG = ["여유", "보통", "약간 붐빔", "붐빔"];
type Pick = "sight" | "food" | "shop" | "nature";
const PICKS: { k: Pick | "events" | "live"; label: string; icon: string; bg: string; cats?: Category[] }[] = [
  { k: "sight", label: "명소·역사", icon: "🏯", bg: "#fde2cf", cats: ["culture", "view", "fun"] },
  { k: "food", label: "맛집·시장", icon: "🍜", bg: "#fbe9a9", cats: ["food"] },
  { k: "events", label: "공연·축제", icon: "🎤", bg: "#efe4ff" },
  { k: "shop", label: "쇼핑", icon: "🛍️", bg: "#dcefff", cats: ["shop"] },
  { k: "nature", label: "자연·산책", icon: "🌳", bg: "#e4f6dc", cats: ["nature", "outdoor"] },
  { k: "live", label: "실시간 혼잡", icon: "🚦", bg: "#e6e9f2" },
];

export default function InfoTab({
  area,
  setArea,
  goMap,
  toast,
  openWallet,
  near,
  setNear,
  postCount,
  openPosts,
}: {
  area: string;
  setArea: (id: string) => void;
  goMap: (f: Focus) => void;
  toast: (s: string) => void;
  openWallet: () => void;
  /** 지도 장소 카드에서 '주변 관광정보' → 이 장소 둘레를 맨 위에 */
  near?: PlaceRef | null;
  setNear?: (r: PlaceRef | null) => void;
  /** 장소마다 커뮤니티 이야기 수 · 그 글 보기 */
  postCount?: (r: PlaceRef) => number;
  openPosts?: (r: PlaceRef) => void;
}) {
  const st = useProto();
  const gate = useLoginGate(!!st.user);
  const [wx, setWx] = useState<WeatherData | null>(null);
  const [events, setEvents] = useState<CultureEvent[]>([]);
  const [city, setCity] = useState<CityItem[] | null>(null);
  const [tour, setTour] = useState<{ area: string; list: TourPlace[] }>({ area: "", list: [] });
  const [pick, setPick] = useState<Pick>("sight");
  const evRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLDivElement>(null);
  const placeRef = useRef<HTMLDivElement>(null);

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
  const placeRef = (p: (typeof PLACES)[number]): PlaceRef => ({ id: p.id, name: p.name.ko, area: p.area, lat: p.lat, lon: p.lon });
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
  const coupons = useMemo(() => [...SEED_COUPONS].sort((x, y) => Number(y.area === area) - Number(x.area === area) || x.dist - y.dist), [area]);
  const unused = st.coupons.filter((c) => !c.used).length;
  const scrollTo = (r: React.RefObject<HTMLDivElement | null>) => r.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className={a.page}>
      <div className={a.scroll}>
        <header className={a.head}>
          <h1 className={a.h1}>관광정보</h1>
          <span className={a.grow} />
          <select className={a.areaSel} value={area} onChange={(e) => setArea(e.target.value)} aria-label="지역">
            {AREA_OPTS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </header>

        {near && near.area === area && (
          <section className={`${a.sec} ${a.nearBox}`}>
            <div className={a.secHead}>
              <h3 className={a.h3}>📍 {near.name} 주변</h3>
              <span className={a.grow} />
              <button className={a.mini} onClick={() => setNear?.(null)} aria-label="주변 보기 닫기">
                ✕
              </button>
            </div>
            <div className={a.row}>
              {at && (
                <button className={a.mini} onClick={() => goMap({ id: near.id ?? `ref-${near.name}`, area: near.area, lat: at.lat, lon: at.lon, name: near.name })}>
                  🗺️ 지도로 돌아가기
                </button>
              )}
              {openPosts && (
                <button className={a.mini} onClick={() => openPosts(near)}>
                  💬 이곳 이야기 {nearTalk}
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
                <h4 className={a.nearH}>🎤 가까운 공연·축제</h4>
                <div className={a.box}>
                  {nearEvs.map(({ e, d }) => {
                    const title = e.t.ko || e.t.en || "";
                    return (
                      <button key={e.id} className={a.freshRow} onClick={() => goMap({ id: `ev-${e.id}`, area: e.area ?? area, lat: e.lat!, lon: e.lon!, name: title })}>
                        <b>{title}</b>
                        <span className={a.grow} />
                        <small className={a.muted}>
                          {isOn(e, today) ? "진행 중" : period(e)} · {mStr(d)}
                        </small>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            {nearPlaces.length > 0 && (
              <>
                <h4 className={a.nearH}>🧭 같이 가 볼 만한 곳</h4>
                <div className={a.box}>
                  {nearPlaces.map(({ p, d }) => {
                    const n = postCount ? postCount(placeRef(p)) : 0;
                    return (
                      <div key={p.id} className={a.freshRow}>
                        <button className={a.nearGo} onClick={() => goMap(placeFocus(p))}>
                          <Ico i={CAT_ICON[p.cat]} /> <b>{p.name.ko}</b>
                        </button>
                        <span className={a.grow} />
                        {n > 0 && openPosts && (
                          <button className={a.talk} onClick={() => openPosts(placeRef(p))} aria-label={`${p.name.ko} 이야기 ${n}개`}>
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
            {!nearLive.length && !nearEvs.length && !nearPlaces.length && <p className={a.muted}>이 장소 둘레 1.2km 안 정보가 아직 없어요.</p>}
          </section>
        )}

        {w && (
          <div className={a.wx}>
            <span className={a.wxIco}>{WX[w.weather][0]}</span>
            <b>
              {WX[w.weather][1]}
              {w.tmp != null && ` ${w.tmp}°C`} · 미세먼지 {DUST[w.dust] ?? "보통"}
            </b>
            <span className={a.muted}>{w.weather === "rain" || w.weather === "snow" ? "실내 코스 추천" : w.dust >= 2 ? "마스크 챙기세요" : "걷기 좋은 날"}</span>
          </div>
        )}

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
              {p.label}
            </button>
          ))}
        </div>

        <section className={a.sec} ref={liveRef}>
          <div className={a.secHead}>
            <h3 className={a.h3}>🚦 지금 붐비는 곳</h3>
            <span className={a.grow} />
            <small className={a.muted}>서울시 실시간 · 5분마다</small>
          </div>
          {city === null && <p className={a.muted}>불러오는 중…</p>}
          {city !== null && live.length === 0 && <p className={a.muted}>이 지역에는 실시간 측정 장소가 없어요.</p>}
          <div className={a.box}>
            {live.slice(0, 6).map((c) => {
              const lv = cgLevel(c.cg);
              return (
                <button key={c.code} className={a.liveRow} onClick={() => goMap({ id: `city-${c.code}`, area: c.area, lat: c.lat, lon: c.lon, name: c.name })}>
                  <i style={{ background: lv >= 0 ? CG_COLOR[lv] : "#999" }} />
                  <b>{c.name}</b>
                  <span style={{ color: lv >= 0 ? CG_COLOR[lv] : undefined }}>{lv >= 0 ? CG[lv] : c.cg}</span>
                  <span className={a.grow} />
                  {c.pMin != null && <small className={a.muted}>{Math.round(c.pMin / 1000)}~{Math.round((c.pMax ?? c.pMin) / 1000)}천 명</small>}
                  {c.acc > 0 && <span title="사고·통제">⚠️</span>}
                </button>
              );
            })}
          </div>
        </section>

        <section className={a.sec}>
          <div className={a.secHead}>
            <h3 className={a.h3}>🎟️ 지금 쓸 수 있는 쇼핑 쿠폰</h3>
            <span className={a.grow} />
            <button className={a.link} onClick={openWallet}>
              쿠폰함 {unused} ›
            </button>
          </div>
          <div className={a.hscroll}>
            {coupons.map((c) => {
              const mine = st.coupons.find((x) => x.id === c.id);
              const dday = Math.round((Date.parse(c.until) - Date.parse(today)) / 864e5);
              return (
                <div key={c.id} className={a.coupon}>
                  <div className={a.cpDeal}>{c.deal}</div>
                  <div className={a.cpBody}>
                    <b>{c.shop}</b>
                    <span>{c.title}</span>
                    <small className={a.muted}>
                      {areaName(c.area)} · {c.dist}m · {dday <= 0 ? "오늘까지" : `D-${dday}`}
                      {c.left != null && ` · ${c.left}장 남음`}
                    </small>
                    <button
                      className={mine ? a.cpGot : a.cpGet}
                      disabled={!!mine}
                      onClick={() =>
                        gate.need("쿠폰을 받으려면 로그인이 필요해요", () => {
                          proto.claim(c.id);
                          toast("쿠폰함에 담았어요");
                        })
                      }
                    >
                      {mine ? (mine.used ? "사용 완료" : "받음 ✓") : "받기 ›"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className={a.sec} ref={evRef}>
          <div className={a.secHead}>
            <h3 className={a.h3}>🎤 이번 주 공연·축제</h3>
            <span className={a.grow} />
            <small className={a.muted}>{evs.length}건</small>
          </div>
          {evs.length === 0 && <p className={a.muted}>이번 주 이 지역 행사가 아직 없어요.</p>}
          <div className={a.hscroll}>
            {evs.map((e) => {
              const scr = isScrapped(st, "event", e.id);
              const title = e.t.ko || e.t.en || "";
              return (
                <div key={e.id} className={a.ev}>
                  <div className={a.evTop} style={e.img ? { backgroundImage: `url(${e.img})` } : undefined}>
                    <span>{isOn(e, today) ? "진행 중" : period(e)}</span>
                    <button
                      className={scr ? a.on : ""}
                      aria-label="스크랩"
                      onClick={() =>
                        gate.need("스크랩하려면 로그인이 필요해요", () => {
                          proto.scrap({ type: "event", id: e.id, title, sub: `${period(e)} · ${e.place}`, area: e.area, lat: e.lat, lon: e.lon });
                          toast(scr ? "스크랩을 해제했어요" : "스크랩했어요");
                        })
                      }
                    >
                      🔖
                    </button>
                  </div>
                  <button className={a.evBody} onClick={() => e.lat && e.lon && goMap({ id: `ev-${e.id}`, area, lat: e.lat, lon: e.lon, name: title })}>
                    <b>{title}</b>
                    <small className={a.muted}>{e.place}</small>
                    <small className={a.muted}>{period(e)}</small>
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className={a.sec} ref={placeRef}>
          <div className={a.secHead}>
            <h3 className={a.h3}>📍 {PICKS.find((p) => p.k === pick)?.label} 추천</h3>
          </div>
          <div className={a.chips}>
            {PICKS.filter((p) => p.cats).map((p) => (
              <button key={p.k} className={p.k === pick ? a.on : ""} onClick={() => setPick(p.k as Pick)}>
                {p.icon} {p.label}
              </button>
            ))}
          </div>
          {places.length === 0 && <p className={a.muted}>이 지역의 추천 장소가 아직 없어요.</p>}
          <div className={a.list}>
            {places.map((p) => {
              const scr = isScrapped(st, "place", p.id);
              return (
                <div key={p.id} className={a.place}>
                  <span className={a.placeIco}>
                    <Ico i={CAT_ICON[p.cat]} />
                  </span>
                  <div className={a.placeBody}>
                    <b>
                      {p.tier === 1 && "⭐ "}
                      {p.name.ko}
                      <DirectionsChip name={p.name.ko} lat={p.lat} lon={p.lon} />
                    </b>
                    <p className={a.clamp}>{p.desc.ko}</p>
                    <div className={a.row}>
                      <button className={a.mini} onClick={() => goMap(placeFocus(p))}>
                        🗺️ 지도
                      </button>
                      {(() => {
                        const n = postCount ? postCount(placeRef(p)) : 0;
                        return n > 0 && openPosts ? (
                          <button className={a.mini} onClick={() => openPosts(placeRef(p))}>
                            💬 이야기 {n}
                          </button>
                        ) : null;
                      })()}
                      <button
                        className={`${a.mini} ${scr ? a.on : ""}`}
                        onClick={() =>
                          gate.need("스크랩하려면 로그인이 필요해요", () => {
                            proto.scrap({ type: "place", id: p.id, title: p.name.ko, sub: areaName(p.area), area: p.area, lat: p.lat, lon: p.lon });
                            toast(scr ? "스크랩을 해제했어요" : "스크랩했어요");
                          })
                        }
                      >
                        🔖 {scr ? "스크랩됨" : "스크랩"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {fresh.length > 0 && (
          <section className={`${a.sec} ${a.box}`}>
            <div className={a.secHead}>
              <h3 className={a.h3}>새로 생긴 곳</h3>
              <span className={a.newTag}>NEW</span>
              <span className={a.grow} />
              <small className={a.muted}>매일 업데이트</small>
            </div>
            {fresh.map(({ t, d }) => (
              <button key={t.id} className={a.freshRow} onClick={() => goMap({ id: t.id, area, lat: t.lat, lon: t.lon, name: t.n.ko })}>
                <i />
                <b>{t.n.ko || t.n.en}</b>
                <span className={a.grow} />
                <small className={a.muted}>{d!.slice(5).replace("-", "/")}</small>
              </button>
            ))}
          </section>
        )}
        <p className={a.fine}>날씨·행사·혼잡도·관광지는 실제 데이터, 쿠폰은 시연용 예시예요.</p>
      </div>
      {gate.sheet}
    </div>
  );
}
