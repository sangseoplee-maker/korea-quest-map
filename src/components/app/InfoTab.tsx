"use client";
// 관광정보 탭: 하루 노선 → 가는 방법(go/) → 지금(붐빔·행사) → 가 볼 곳 → 이름난 식당 → 세계 게시판 → 동네 사람 → 새로 생긴 곳
// 실제 자료만 씀. 사진은 lib/photos.ts(관광공사 주소 + 자유 이용 사진)
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { loadTourPlaces, newSince, type TourPlace } from "@/components/map/areaData";
import { getArea } from "@/lib/areas";
import { cityOf } from "@/lib/cities";
import type { AnyCourse } from "@/lib/courses";
import { cgLevel, fetchCityLive, type CityItem } from "@/lib/cityLive";
import { TALK_LANGS, talkSites, type TalkLang } from "@/lib/communities";
import { eventPlace, eventTitle, isOn, loadEvents, realmLabel, todayKST, type CultureEvent } from "@/lib/events";
import { kindSay, loadFoodKinds, type FoodKinds } from "@/lib/foodKind";
import { LEGACY_NAME, LEGACY_ORDER, loadLegacy, type LegacySpot } from "@/lib/legacy";
import { useLook } from "@/lib/look";
import { careerSay, careerYears, loadMichelin, NO_MICHELIN, type MichelinData, type MichelinSpot } from "@/lib/michelin";
import { eventPhoto, photoNote, photoOf } from "@/lib/photos";
import { PLACES, type Category } from "@/lib/places";
import { currentWeather, loadWeather, type WeatherData } from "@/lib/weather";
import CalendarAdd from "../CalendarAdd";
import { DirectionsChip } from "../Directions";
import { pickL, placeNameL } from "./appText";
import { DayRoute } from "./DayRoute";
import { useDetail } from "./Detail";
import { GoList } from "./go/GoList";
import type { PlaceRef } from "./links";
import { LocalTipsBox } from "./LocalTipsBox";
import { AreaSelect } from "./look/AreaSelect";
import { Hero } from "./look/Hero";
import { useSkin } from "./look/skin";
import { Photo } from "./Photo";
import { PhotoCredits } from "./ShotNote";
import { distM } from "./route";
import { Seg } from "./Seg";
import { placeFocus, type Focus } from "./shared";
import { areaTitle, useUi } from "./uiText";
import u from "./ui.module.css";
import s from "./Info.module.css";

type Pick = "sight" | "food" | "shop" | "nature";
const PICKS: Record<Pick, Category[]> = { sight: ["culture", "view", "fun"], food: ["food"], shop: ["shop"], nature: ["nature", "hiking", "outdoor"] };
const inBox = (p: { lat: number; lon: number }, b: number[]) => p.lat >= b[0] && p.lat <= b[2] && p.lon >= b[1] && p.lon <= b[3];
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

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
  const { l, t, v } = useUi(), look = useLook(), skin = useSkin();
  const detail = useDetail();
  const [wx, setWx] = useState<WeatherData | null>(null);
  const [events, setEvents] = useState<CultureEvent[] | null>(null);
  const [city, setCity] = useState<CityItem[]>([]);
  const [tour, setTour] = useState<{ area: string; list: TourPlace[] }>({ area: "", list: [] });
  const [eat, setEat] = useState<{ leg: LegacySpot[]; mich: MichelinData; kinds: FoodKinds }>({ leg: [], mich: NO_MICHELIN, kinds: {} });
  const [pick, setPick] = useState<Pick>("sight");
  const [more, setMore] = useState("");
  useEffect(() => {
    void loadWeather().then(setWx);
    void loadEvents().then(setEvents);
    void fetchCityLive().then(setCity, () => {});
    void Promise.all([loadLegacy(), loadMichelin(), loadFoodKinds()]).then(([a, b, kinds]) => setEat({ leg: a.items, mich: b, kinds }));
  }, []);
  useEffect(() => {
    void loadTourPlaces(getArea(area)).then((list) => setTour({ area, list }));
  }, [area]);

  const ar = getArea(area), w = currentWeather(wx, undefined, ar.city, ar.bbox);
  const [today] = useState(todayKST);
  const week = new Date(Date.parse(today) + 7 * 864e5).toISOString().slice(0, 10);
  const evs = useMemo(
    () =>
      (events ?? [])
        .filter((e) => e.area === area && e.e >= today && e.s <= week)
        .sort((x, y) => Number(isOn(y, today)) - Number(isOn(x, today)) || Number(!!y.img && !y.pic) - Number(!!x.img && !x.pic) || (x.src === "seoul" ? -1 : 0) - (y.src === "seoul" ? -1 : 0) || x.e.localeCompare(y.e))
        .slice(0, 12),
    [events, area, today, week],
  );
  const live = useMemo(() => city.filter((c) => c.area === area && cgLevel(c.cg) >= 0).sort((x, y) => cgLevel(y.cg) - cgLevel(x.cg)).slice(0, 5), [city, area]);
  const places = useMemo(
    () =>
      PLACES.filter((p) => p.area === area && PICKS[pick].includes(p.cat))
        .sort((x, y) => (x.tier ?? 9) - (y.tier ?? 9) || Number(!!photoOf(y.id)) - Number(!!photoOf(x.id)))
        .slice(0, 12),
    [area, pick],
  );
  const kinds = useMemo(() => (Object.keys(PICKS) as Pick[]).filter((k) => PLACES.some((p) => p.area === area && PICKS[k].includes(p.cat))), [area]);
  // 문을 연 해가 있는 집이 셋 넘으면 오래된 차례, 아니면 미쉐린·선정 명단
  const eats = useMemo(() => {
    const L = eat.leg.filter((x) => inBox(x, ar.bbox)), M = eat.mich.items.filter((x) => inBox(x, ar.bbox));
    const old = L.filter((x) => x.y).sort((a, b) => a.y! - b.y!);
    const nm = (n: { ko: string; en: string }) => (l === "ko" ? n.ko : n.en), cu = (c?: [string, string]) => (c ? (l === "ko" ? c[0].split("·").slice(0, 2).join(", ") : c[1]) : "");
    // 명단에 요리가 적혀 있으면 그것, 없으면 요리 종류에서 (주요리 → 나라)
    const dish = (x: LegacySpot | MichelinSpot) => {
      const k = kindSay(eat.kinds[x.id], l);
      return cu(x.cu) || (k ? (k.dishes.slice(0, 2).map((d) => d.name).join(l === "ko" || l === "en" ? ", " : "、") || k.name) : "");
    };
    const f = (x: LegacySpot | MichelinSpot): Focus => ({ id: x.id, area, lat: x.lat, lon: x.lon, name: x.n.ko });
    if (old.length >= 3) return { old: true, list: old.slice(0, 6).map((x) => ({ id: x.id, big: String(x.y), name: nm(x.n), sub: dish(x), f: f(x) })) };
    const rank = (x: LegacySpot) => Math.min(...x.k.map((k) => LEGACY_ORDER.indexOf(k)));
    return {
      old: false,
      list: [
        ...M.sort((a, b) => b.g - a.g).map((x) => ({ id: x.id, big: x.g ? v.star(x.g) : v.bib, name: nm(x.n), sub: [dish(x), careerSay(careerYears(x.h, eat.mich.years[x.city ?? "seoul"]), l)].filter(Boolean).join(l === "zh" ? "，" : l === "ja" ? "、" : ", "), f: f(x) })),
        ...L.sort((a, b) => rank(a) - rank(b)).map((x) => ({ id: x.id, big: "", name: nm(x.n), sub: [LEGACY_NAME[[...x.k].sort((a, b) => LEGACY_ORDER.indexOf(a) - LEGACY_ORDER.indexOf(b))[0]][l], dish(x)].filter(Boolean).join(", "), f: f(x) })),
      ].slice(0, 6),
    };
  }, [eat, ar.bbox, area, l, v]);
  // 새로 올라온 곳(우리 지도에 새로 들어온 곳. 새로 문 연 곳이 아님): 사진 있는 곳은 사진으로 먼저, 모자라면 이름만
  const fresh = useMemo(
    () =>
      tour.area === area
        ? tour.list
            .map((x) => ({ x, d: newSince(x) }))
            .filter((x) => x.d)
            .sort((x, y) => Number(!!y.x.img) - Number(!!x.x.img) || y.d!.localeCompare(x.d!))
            .slice(0, 6)
        : [],
    [tour, area],
  );

  // 지도에서 넘어온 장소 둘레 (1.2km 안)
  const at = near && near.area === area && near.lat != null && near.lon != null ? { lat: near.lat, lon: near.lon } : null;
  const mStr = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10}m` : `${(m / 1000).toFixed(1)}km`);
  const nearList: { id: string; name: string; sub: string; img?: string; back?: string; go: () => void }[] = useMemo(() => {
    if (!at || !near) return [];
    const E = (events ?? [])
      .filter((e) => e.lat && e.lon && e.e >= today && e.s <= week && distM(at, { lat: e.lat, lon: e.lon }) < 1200)
      .map((e) => ({ e, d: distM(at, { lat: e.lat!, lon: e.lon! }) }))
      .sort((x, y) => Number(isOn(y.e, today)) - Number(isOn(x.e, today)) || x.d - y.d)
      .slice(0, 3)
      .map(({ e, d }) => ({ id: `ev-${e.id}`, name: eventTitle(e, l), sub: `${isOn(e, today) ? v.until(e.e, days(today, e.e)) : v.from(e.s)}, ${mStr(d)}`, img: e.img, back: eventPhoto(e).img, go: () => goMap({ id: `ev-${e.id}`, area: e.area ?? area, lat: e.lat!, lon: e.lon!, name: eventTitle(e, l) }) }));
    const P = PLACES.filter((p) => p.id !== near.id && p.name.ko !== near.name)
      .map((p) => ({ p, d: distM(at, p) }))
      .filter((x) => x.d < 1200)
      .sort((x, y) => (x.p.tier ?? 9) - (y.p.tier ?? 9) || x.d - y.d)
      .slice(0, 5)
      .map(({ p, d }) => ({ id: p.id, name: pickL(p.name, l), sub: mStr(d), img: photoOf(p.id), go: () => goMap(placeFocus(p)) }));
    return [...P, ...E];
    // eslint-disable-next-line react-hooks/exhaustive-deps -- at은 near에서 매번 새로 만듦
  }, [events, at?.lat, at?.lon, near?.id, near?.name, today, week, l]);
  const nearTalk = near && postCount ? postCount(near) : 0;

  /** 자세히 화면 아래 단추: 지도에서 보기·걸어보기·길찾기·이야기 */
  const acts = (p: { id: string; name: string; ko: string; area: string; lat: number; lon: number }): ReactNode => {
    const f: Focus = { id: p.id, area: p.area, lat: p.lat, lon: p.lon, name: p.ko }, ref: PlaceRef = { id: p.id, name: p.ko, area: p.area, lat: p.lat, lon: p.lon };
    const n = postCount ? postCount(ref) : 0;
    return (
      <>
        <div className={u.acts}>
          <button type="button" className={u.cta} onClick={() => goMap(f)}>
            {v.seeMap}
          </button>
          <button type="button" className={`${u.cta} ${u.line2}`} onClick={() => goMap({ ...f, walk: true })}>
            {v.walkHere}
          </button>
        </div>
        <div className={s.also}>
          <DirectionsChip name={p.ko} label={p.name} lat={p.lat} lon={p.lon} locale={l} plain className={u.text} />
          {n > 0 && openPosts && (
            <button type="button" className={u.text} onClick={() => openPosts(ref)}>
              {v.talks(n)}
            </button>
          )}
        </div>
      </>
    );
  };
  const openEvent = (e: CultureEvent, el: HTMLElement) => {
    const title = eventTitle(e, l);
    detail.open({
      ...skin(area),
      src: el.querySelector<HTMLElement>("[data-im]"),
      label: title,
      img: e.pic ? undefined : e.img,
      back: eventPhoto(e),
      tone: "event",
      poster: true,
      body: (
        <>
          <h2 data-long={title.length > 20 ? "" : undefined}>{title}</h2>
          <p>
            <b>{v.span(e.s, e.e)}</b>
            <br />
            {[eventPlace(e, l), realmLabel(e, l), e.price].filter(Boolean).join(", ")}
          </p>
          <div className={u.acts}>
            {e.lat && e.lon ? (
              <button type="button" className={u.cta} onClick={() => goMap({ id: `ev-${e.id}`, area, lat: e.lat!, lon: e.lon!, name: title })}>
                {v.seeMap}
              </button>
            ) : null}
            <CalendarAdd kind="event" locale={l} e={e} className={`${u.cta} ${u.line2}`} label={v.cal} />
          </div>
          {e.url && (
            <a className={s.out} href={e.url} target="_blank" rel="noopener noreferrer">
              {v.evSite}
            </a>
          )}
        </>
      ),
    });
  };
  const openPlace = (p: (typeof PLACES)[number], el: HTMLElement) =>
    detail.open({
      ...skin(p.id, pickL(p.name, l)),
      src: el.querySelector<HTMLElement>("[data-im]"),
      label: pickL(p.name, l),
      img: photoOf(p.id),
      note: photoNote(p.id),
      body: (
        <>
          <h2>{pickL(p.name, l)}</h2>
          <p>{pickL(p.desc, l)}</p>
          {acts({ id: p.id, name: pickL(p.name, l), ko: p.name.ko, area: p.area, lat: p.lat, lon: p.lon })}
        </>
      ),
    });
  const on = evs.filter((e) => isOn(e, today)).length;
  const title = areaTitle(pickL(ar.name, l), l), cut = Math.max(title.lastIndexOf(" "), title.lastIndexOf("、")) + 1;

  return (
    <div className={`${u.scroll} ${s.page}`} data-scroll>
      {look === "mix" || look === "line" ? (
        <Hero look={look} area={area} setArea={setArea} wx={w ? `${t.wx[w.weather]}${w.tmp != null ? ` ${w.tmp}°` : ""}, ${t.dust} ${t.dustLv[w.dust] ?? t.dustLv[1]}` : ""} />
      ) : (
      <div className={u.top} data-clear>
        <h1 className={`${u.h1} ${s.where}`}>
          {title.slice(0, cut)}
          {/* 화살표가 혼자 다음 줄로 떨어지지 않게 끝 낱말과 묶음 */}
          <span className={s.last}>
            {title.slice(cut)}
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 5.5l5 5 5-5" />
            </svg>
          </span>
          <AreaSelect area={area} setArea={setArea} />
        </h1>
        {w && (
          <p className={s.wx}>
            {t.wx[w.weather]}
            {w.tmp != null && ` ${w.tmp}°`}
            <br />{" "}
            {t.dust} {t.dustLv[w.dust] ?? t.dustLv[1]}
          </p>
        )}
      </div>
      )}

      {near && near.area === area && (
        <section className={s.near}>
          <div className={u.row}>
            <h2>{v.nearH(placeNameL(near.name, l, near.area, near.id))}</h2>
            <button type="button" className={u.close} onClick={() => setNear?.(null)} aria-label={t.closeNear}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 5l14 14M19 5L5 19" />
              </svg>
            </button>
          </div>
          {nearList.length ? (
            <div className={`${u.rail} ${s.nearRail}`}>
              {nearList.map((x) => (
                <button type="button" key={x.id} className={u.press} onClick={x.go}>
                  <span className={s.nearIm}>
                    <Photo src={x.img} back={x.back} name={x.name} tone="#0f2752" />
                  </span>
                  <b>{x.name}</b>
                  <span>{x.sub}</span>
                </button>
              ))}
            </div>
          ) : (
            <p>{t.nearNone}</p>
          )}
          <div className={u.acts}>
            {at && (
              <button type="button" className={`${u.cta} ${s.white}`} onClick={() => goMap({ id: near.id ?? `ref-${near.name}`, area: near.area, lat: at.lat, lon: at.lon, name: near.name })}>
                {v.backMap}
              </button>
            )}
            {openPosts && nearTalk > 0 && (
              <button type="button" className={u.text} onClick={() => openPosts(near)}>
                {v.talks(nearTalk)}
              </button>
            )}
          </div>
        </section>
      )}

      <DayRoute key={`${area}-${w ? 1 : 0}`} area={area} wet={w?.weather === "rain" || w?.weather === "snow"} onDraw={goRoute} acts={acts} />

      <GoList area={area} goMap={goMap} />

      <section>
        <h2 className={u.sec}>{!evs.length || on ? v.evH : v.evSoonH}</h2>
        {events && !evs.length && <p className={`${u.pad} ${s.none}`}>{t.evNone}</p>}
        <div className={`${u.rail} ${s.ev}`}>
          {evs.map((e) => {
            const run = isOn(e, today), left = days(today, e.e);
            return (
              <button type="button" key={e.id} className={u.press} onClick={(x) => openEvent(e, x.currentTarget)}>
                <span className={s.poster} data-im>
                  <Photo src={e.img} back={eventPhoto(e).img} name={eventTitle(e, l)} />
                </span>
                <b>{eventTitle(e, l)}</b>
                <span className={run && left <= 2 ? s.soon : ""}>{run ? v.until(e.e, left) : v.from(e.s)}</span>
              </button>
            );
          })}
        </div>
      </section>

      {live.length > 0 && (
        <section>
          <div className={u.secRow}>
            <h2 className={u.sec}>{v.liveH}</h2>
            <p className={u.fine}>{v.liveSrc}</p>
          </div>
          <ul className={s.live}>
            {live.map((c) => {
              const lv = cgLevel(c.cg);
              return (
                <li key={c.code}>
                  <button type="button" className={u.press} onClick={() => goMap({ id: `city-${c.code}`, area: c.area, lat: c.lat, lon: c.lon, name: c.name })}>
                    <b>{placeNameL(c.name, l, c.area)}</b>
                    <span className={s.lv} data-lv={lv}>
                      <i />
                      <i />
                      <i />
                      <i />
                    </span>
                    <span>{t.cg[lv]}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {kinds.length > 0 && (
        <section>
          <h2 className={u.sec}>{v.goH}</h2>
          <div className={u.pad}>
            <Seg
              label={v.goH}
              value={kinds.includes(pick) ? pick : kinds[0]}
              items={kinds.map((k) => ({ k, n: t.pick[k] }))}
              onPick={(k) => {
                setPick(k);
                setMore("");
              }}
            />
          </div>
          <div className={s.places}>
            {places.slice(0, more === `${area}-${pick}` ? 12 : 6).map((p) => (
              <button type="button" key={p.id} className={u.press} onClick={(x) => openPlace(p, x.currentTarget)}>
                <span className={s.shot} data-im>
                  <Photo src={photoOf(p.id)} name={pickL(p.name, l)} />
                </span>
                <b>{pickL(p.name, l)}</b>
                <span>{pickL(p.desc, l)}</span>
              </button>
            ))}
          </div>
          {places.length > 6 && more !== `${area}-${pick}` && (
            <button type="button" className={`${u.text} ${s.moreB}`} onClick={() => setMore(`${area}-${pick}`)}>
              {v.more(places.length - 6)}
            </button>
          )}
        </section>
      )}

      <div className={eats.list.length > 0 ? s.duo : ""}>
        {eats.list.length > 0 && (
          <section>
            <h2 className={u.sec}>{eats.old ? v.oldH : v.eatH}</h2>
            <ul className={`${s.old} ${eats.old ? "" : s.named}`}>
              {eats.list.map((x) => (
                <li key={x.id}>
                  <button type="button" className={u.press} onClick={() => goMap(x.f)}>
                    {x.big && <em>{x.big}</em>}
                    <span>
                      <b>{x.name}</b>
                      <small>{x.sub}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <World key={l} area={area} />
      </div>

      <LocalTipsBox area={area} goMap={goMap} onWrite={onWriteTip} />

      {fresh.length > 0 && (
        <section>
          <h2 className={u.sec}>{v.freshH}</h2>
          {fresh[0].x.img && (
            <div className={`${u.rail} ${s.freshPic}`}>
              {fresh.filter(({ x }) => x.img).map(({ x, d }) => (
                <button type="button" key={x.id} className={u.press} onClick={() => goMap({ id: x.id, area, lat: x.lat, lon: x.lon, name: x.n.ko })}>
                  <span className={s.shot}>
                    <Photo src={x.img} name={pickL(x.n, l) || x.n.ko || ""} />
                  </span>
                  <b>{pickL(x.n, l) || x.n.ko}</b>
                  <span>{v.added(d!)}</span>
                </button>
              ))}
            </div>
          )}
          <ul className={s.fresh}>
            {fresh.filter(({ x }) => !x.img).map(({ x, d }) => (
              <li key={x.id}>
                <button type="button" className={u.press} onClick={() => goMap({ id: x.id, area, lat: x.lat, lon: x.lon, name: x.n.ko })}>
                  <b>{pickL(x.n, l) || x.n.ko}</b>
                  <span>{v.added(d!)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <PhotoCredits className={s.credit} />
    </div>
  );
}

const FEW = 4;
/** 전 세계 한국여행 게시판·SNS: 바깥 링크만 (글을 가져오지 않음) */
function World({ area }: { area: string }) {
  const { l, t, v } = useUi();
  const [lang, setLang] = useState<TalkLang>(l === "ko" ? "en" : l); // 한국어 화면은 국내 게시판이 적으니 영어부터
  const [all, setAll] = useState(false);
  const list = talkSites(lang, cityOf(getArea(area)));
  return (
    <section className={s.world}>
      <h2>{v.wwH}</h2>
      <Seg
        label={v.wwH}
        className={s.worldSeg}
        value={lang}
        items={TALK_LANGS.map((g) => ({ k: g.id, n: g.label }))}
        onPick={(k) => {
          setLang(k);
          setAll(false);
        }}
      />
      <div key={lang} className={s.sites}>
        {(all ? list : list.slice(0, FEW)).map((x) => (
          <a key={x.url} href={x.url} target="_blank" rel="noopener noreferrer">
            <b>{x.name}</b>
            <span>
              {x.on === "Web" ? new URL(x.url).hostname.replace(/^(www|m|comm|forum)\./, "") : x.on}: {x.d[l]}
            </span>
          </a>
        ))}
      </div>
      {list.length > FEW && (
        <button type="button" className={u.text} onClick={() => setAll(!all)}>
          {all ? v.less : v.more(list.length - FEW)}
        </button>
      )}
      <p className={s.note}>{t.wwNote}</p>
    </section>
  );
}
