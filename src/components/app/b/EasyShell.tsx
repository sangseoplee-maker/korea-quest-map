"use client";
// B안 · 더 사용자 친화적인 앱
// - 첫 화면은 '오늘' 홈: 날씨·인사, "지금 뭐 할까요?" 목적별 큰 버튼 → 바로 답(지금 상태·걸어서 몇 분·일정 담기)
// - 처음 한 번 관심사·동네 고르기(건너뛰기 가능), 로그인 없이 둘러보기, 글씨 크게, 오늘 일정 → 지도 동선
import { AuthorFace } from "../StoryAvatar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AREAS, getArea } from "@/lib/areas";
import { CG_COLOR, cgLevel, type CityItem } from "@/lib/cityLive";
import { isOn, todayKST, type CultureEvent } from "@/lib/events";
import type { Locale } from "@/lib/i18n";
import { CAT_ICON, PLACES, type Category, type Place } from "@/lib/places";
import { SEED_COUPONS, type PostKind } from "@/lib/protoData";
import { proto, useProto, type PlanItem } from "@/lib/protoStore";
import { currentWeather } from "@/lib/weather";
import QuestMap from "../../QuestMap";
import { DirectionsChip } from "../../Directions";
import { Ico } from "../../Ico";
import CommunityTab from "../old/CommunityTab";
import MyTab, { VariantSwitch, type MySeg } from "../old/MyTab";
import { distM, hoursText, isNotice, routeStats, showRoute, snapPlace, walkMin } from "../route";
import type { Focus } from "../old/shared";
import { useLive } from "../useLive";
import a from "../old/App.module.css";
import e from "./Easy.module.css";

type BTab = "home" | "map" | "news" | "trip";
type Intent = "quiet" | "food" | "indoor" | "photo" | "show" | "shop" | "walk";
const CG = ["한산해요", "보통이에요", "조금 붐벼요", "많이 붐벼요"];
const WX = { clear: ["☀️", "맑아요"], cloudy: ["☁️", "흐려요"], rain: ["🌧️", "비가 와요"], snow: ["❄️", "눈이 와요"] } as const;
const DUST = ["좋음", "보통", "나쁨", "매우 나쁨"];
const INTERESTS: { k: string; label: string; icon: string; cats: Category[] }[] = [
  { k: "history", label: "궁궐·역사", icon: "🏯", cats: ["culture"] },
  { k: "food", label: "맛집·시장", icon: "🍜", cats: ["food"] },
  { k: "shop", label: "쇼핑", icon: "🛍️", cats: ["shop"] },
  { k: "show", label: "공연·밤문화", icon: "🎤", cats: ["show", "fun"] },
  { k: "nature", label: "자연·산책", icon: "🌳", cats: ["nature", "hiking", "outdoor"] },
  { k: "photo", label: "사진 명소", icon: "📸", cats: ["view"] },
];
const INTENT: Record<Intent, { icon: string; label: string; sub: string; bg: string }> = {
  quiet: { icon: "🟢", label: "덜 붐비는 곳", sub: "실시간 인파 기준", bg: "#e2f4ea" },
  food: { icon: "🍜", label: "배고파요", sub: "근처 맛집·시장", bg: "#fbe9a9" },
  indoor: { icon: "☔", label: "실내에서 놀래요", sub: "박물관·전시·쇼핑", bg: "#dcefff" },
  walk: { icon: "🚶", label: "걷기 좋은 곳", sub: "산책·공원", bg: "#e4f6dc" },
  photo: { icon: "📸", label: "사진 찍기 좋은 곳", sub: "뷰 맛집", bg: "#fde2cf" },
  show: { icon: "🎤", label: "오늘 공연·축제", sub: "지금 열리는 것", bg: "#efe4ff" },
  shop: { icon: "🎟️", label: "쇼핑·할인 쿠폰", sub: "가게 쿠폰 받기", bg: "#fff3dc" },
};
const PREF_KEY = "kqm-b-pref";

interface Ans {
  id: string;
  name: string;
  icon: string;
  area: string;
  lat: number;
  lon: number;
  why: string;
  status?: { text: string; color: string };
  kind: PlanItem["kind"];
  couponId?: string;
}

function nearCity(p: { lat: number; lon: number }, city: CityItem[] | null) {
  if (!city) return undefined;
  let best: CityItem | undefined;
  let bd = 700;
  for (const c of city) {
    const d = distM(p, c);
    if (d < bd) {
      bd = d;
      best = c;
    }
  }
  return best;
}
function statusOf(p: { lat: number; lon: number }, city: CityItem[] | null) {
  const c = nearCity(p, city);
  const lv = cgLevel(c?.cg);
  return lv >= 0 ? { text: `지금 ${CG[lv]}`, color: CG_COLOR[lv] } : undefined;
}
const placeAns = (p: Place, city: CityItem[] | null): Ans => ({
  id: p.id,
  name: p.name.ko,
  icon: CAT_ICON[p.cat],
  area: p.area,
  lat: p.lat,
  lon: p.lon,
  why: p.desc.ko,
  status: statusOf(p, city),
  kind: "place",
});

function answers(k: Intent, area: string, city: CityItem[] | null, events: CultureEvent[]): Ans[] {
  const inArea = PLACES.filter((p) => p.area === area);
  const byTier = (l: Place[]) => [...l].sort((x, y) => (x.tier ?? 9) - (y.tier ?? 9));
  const today = todayKST();
  switch (k) {
    case "quiet":
      return (city ?? [])
        .filter((c) => c.area === area)
        .sort((x, y) => cgLevel(x.cg) - cgLevel(y.cg))
        .map((c) => {
          const lv = cgLevel(c.cg);
          const pl = snapPlace(c.name, c.lat, c.lon, c.area);
          return {
            id: pl?.id ?? `city-${c.code}`,
            name: pl?.name.ko ?? c.name,
            icon: pl ? CAT_ICON[pl.cat] : "📍",
            area: c.area,
            lat: pl?.lat ?? c.lat,
            lon: pl?.lon ?? c.lon,
            why: c.pMin != null ? `지금 약 ${Math.round(c.pMin / 1000)}~${Math.round((c.pMax ?? c.pMin) / 1000)}천 명이 있어요${c.road === "정체" ? " · 주변 도로는 막혀요" : ""}` : "실시간 인파 정보",
            status: lv >= 0 ? { text: CG[lv], color: CG_COLOR[lv] } : undefined,
            kind: "place" as const,
          };
        });
    case "food":
      return byTier(inArea.filter((p) => p.cat === "food")).map((p) => placeAns(p, city));
    case "indoor":
      return [
        ...events
          .filter((x) => x.area === area && isOn(x, today) && x.lat && /전시|미술|박물/.test(x.realm) && !isNotice(x.t.ko ?? ""))
          .slice(0, 3)
          .map((x) => ({ id: `ev-${x.id}`, name: x.t.ko || x.t.en || "", icon: "🖼️", area, lat: x.lat!, lon: x.lon!, why: `${x.place} · ~${x.e.slice(5).replace("-", "/")}까지`, kind: "event" as const })),
        ...byTier(inArea.filter((p) => p.cat === "shop" || p.cat === "show" || /박물관|미술관|갤러리|서점|시장|몰|백화점/.test(p.name.ko))).map((p) => placeAns(p, city)),
      ];
    case "walk":
      return byTier(inArea.filter((p) => p.cat === "nature" || p.cat === "hiking" || p.cat === "outdoor" || p.cat === "view")).map((p) => placeAns(p, city));
    case "photo":
      return byTier(inArea.filter((p) => p.cat === "view" || (p.tier === 1 && p.cat === "culture"))).map((p) => placeAns(p, city));
    case "show":
      return events
        .filter((x) => x.area === area && isOn(x, today) && x.lat && !isNotice(x.t.ko ?? ""))
        .sort((x, y) => (x.src === "seoul" ? -1 : 0) - (y.src === "seoul" ? -1 : 0) || x.e.localeCompare(y.e))
        .slice(0, 8)
        .map((x) => ({ id: `ev-${x.id}`, name: x.t.ko || x.t.en || "", icon: x.type === "festival" ? "🎉" : "🎤", area, lat: x.lat!, lon: x.lon!, why: `${x.place} · ~${x.e.slice(5).replace("-", "/")}까지`, kind: "event" as const }));
    case "shop": {
      const b = getArea(area).bbox;
      const c = { lat: (b[0] + b[2]) / 2, lon: (b[1] + b[3]) / 2 };
      return [
        ...SEED_COUPONS.filter((x) => x.area === area).map((x) => ({ id: `cp-${x.id}`, name: x.shop, icon: "🎟️", area, lat: c.lat, lon: c.lon, why: `${x.title} · ${x.dist}m`, kind: "coupon" as const, couponId: x.id })),
        ...byTier(inArea.filter((p) => p.cat === "shop")).map((p) => placeAns(p, city)),
      ];
    }
  }
}

export default function EasyShell({ locale }: { locale: Locale }) {
  const st = useProto();
  const { wx, events, city } = useLive();
  const [tab, setTab] = useState<BTab>("home");
  const [pref, setPref] = useState<{ done: boolean; likes: string[]; area: string; big: boolean } | null>(null);
  const [intent, setIntent] = useState<Intent | null>(null);
  const [me, setMe] = useState<{ lat: number; lon: number } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [compose, setCompose] = useState<PostKind | null>(null);
  const [myOpen, setMyOpen] = useState(false);
  const [mySeg, setMySeg] = useState<MySeg>("scrap");
  const [toastMsg, setToastMsg] = useState("");
  const toastT = useRef(0);

  useEffect(() => {
    let p = { done: false, likes: [] as string[], area: "gyeongbok", big: false };
    try {
      p = { ...p, ...JSON.parse(localStorage.getItem(PREF_KEY) || "{}") };
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장소는 마운트 후에만 읽을 수 있음
    setPref(p);
  }, []);
  const savePref = (p: NonNullable<typeof pref>) => {
    setPref(p);
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(p));
    } catch {}
  };
  useEffect(() => {
    (window as Window & { __kqmPaused?: boolean }).__kqmPaused = tab !== "map";
    window.dispatchEvent(new CustomEvent("kqm-pause", { detail: tab !== "map" }));
  }, [tab]);

  const toast = useCallback((m: string) => {
    setToastMsg(m);
    window.clearTimeout(toastT.current);
    toastT.current = window.setTimeout(() => setToastMsg(""), 2200);
  }, []);
  const goMap = useCallback((f: Focus) => {
    setIntent(null);
    setTab("map");
    window.setTimeout(() => window.dispatchEvent(new CustomEvent("kqm-focus", { detail: f })), 80);
  }, []);
  const routeOnMap = () => {
    setTab("map");
    window.setTimeout(() => {
      const r = showRoute(st.plan, { id: "plan", emoji: "📋", name: "오늘 일정" });
      if (r && r.n < st.plan.length) toast(`${getArea(r.area).name.ko}의 ${r.n}곳만 동선으로 보여 줘요`);
    }, 80);
  };

  const area = pref?.area ?? "gyeongbok";
  const w = currentWeather(wx);
  const wet = w?.weather === "rain" || w?.weather === "snow";
  const [hour] = useState(() => new Date(Date.now() + 9 * 3600e3).getUTCHours());
  const hello = hour < 11 ? "좋은 아침이에요" : hour < 17 ? "좋은 오후예요" : "좋은 저녁이에요";
  const name = st.user?.name;
  const intents = useMemo<Intent[]>(() => {
    const base: Intent[] = ["quiet", "food", wet ? "indoor" : "walk", "photo", "show", "shop"];
    const likes = pref?.likes ?? [];
    const score = (k: Intent) => (likes.includes("food") && k === "food") || (likes.includes("show") && k === "show") || (likes.includes("photo") && k === "photo") || (likes.includes("shop") && k === "shop") || (likes.includes("nature") && k === "walk") ? 1 : 0;
    return [...base].sort((x, y) => score(y) - score(x));
  }, [pref, wet]);
  const forYou = useMemo(() => {
    const cats = INTERESTS.filter((i) => pref?.likes.includes(i.k)).flatMap((i) => i.cats);
    const l = PLACES.filter((p) => p.area === area && (cats.length ? cats.includes(p.cat) : p.tier === 1));
    return [...l].sort((x, y) => (x.tier ?? 9) - (y.tier ?? 9)).slice(0, 8);
  }, [pref, area]);
  const liveHere = useMemo(() => (city ?? []).filter((c) => c.area === area).sort((x, y) => cgLevel(x.cg) - cgLevel(y.cg)), [city, area]);
  const planStats = routeStats(st.plan);
  const center = useMemo(() => {
    const b = getArea(area).bbox;
    return { lat: (b[0] + b[2]) / 2, lon: (b[1] + b[3]) / 2 };
  }, [area]);
  const from = me ?? center;
  const ans = intent ? answers(intent, area, city, events) : [];

  const addPlan = (x: Ans) => {
    if (st.plan.some((y) => y.id === x.id)) {
      proto.planRemove(x.id);
      toast("일정에서 뺐어요");
    } else {
      proto.planAdd({ id: x.id, area: x.area, name: x.name, lat: x.lat, lon: x.lon, icon: x.icon, kind: x.kind });
      toast("오늘 일정에 담았어요");
    }
  };

  if (!pref) return <div className={a.shell} />;

  return (
    <div className={`${a.shell} ${e.shell} ${pref.big ? e.big : ""}`}>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&family=Gothic+A1:wght@400;600;800&display=swap" precedence="default" />
      <div className={a.mapWrap} inert={tab !== "map"} aria-hidden={tab !== "map"} style={{ bottom: "var(--tabh)" }}>
        <QuestMap locale={locale} />
      </div>

      {tab === "home" && (
        <div className={a.page}>
          <div className={`${a.scroll} ${e.zoomable}`}>
            <header className={e.top}>
              <div>
                <small className={a.muted}>
                  {hello}
                  {name ? `, ${name}님` : ""} 👋
                </small>
                <h1 className={e.big1}>오늘 서울, 뭐 할까요?</h1>
              </div>
              <button className={e.fontBtn} onClick={() => savePref({ ...pref, big: !pref.big })} aria-pressed={pref.big} aria-label="글씨 크기">
                {pref.big ? "가" : "가+"}
              </button>
            </header>

            <div className={e.where}>
              <span>📍 지금 둘러볼 동네</span>
              <select value={area} onChange={(ev) => savePref({ ...pref, area: ev.target.value })} aria-label="동네 고르기">
                {AREAS.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name.ko}
                  </option>
                ))}
              </select>
              <button
                className={me ? e.locOn : ""}
                onClick={() =>
                  navigator.geolocation?.getCurrentPosition(
                    (p) => {
                      setMe({ lat: p.coords.latitude, lon: p.coords.longitude });
                      toast("내 위치 기준으로 걷는 시간을 알려 드려요");
                    },
                    () => toast("위치를 쓸 수 없어서 동네 중심 기준으로 알려 드려요"),
                  )
                }
              >
                {me ? "✓ 내 위치" : "내 위치 쓰기"}
              </button>
            </div>

            {w && (
              <div className={e.wx}>
                <span>{WX[w.weather][0]}</span>
                <p>
                  <b>
                    {WX[w.weather][1]}
                    {w.tmp != null && ` · ${w.tmp}°`}
                  </b>{" "}
                  미세먼지 {DUST[w.dust] ?? "보통"} ·{" "}
                  {wet ? "실내 위주로 다녀요" : w.dust >= 2 ? "마스크를 챙기세요" : (w.tmp ?? 10) <= 3 ? "따뜻하게 입고 걷기 좋아요" : "걷기 좋은 날이에요"}
                </p>
              </div>
            )}

            <div className={e.intents}>
              {intents.map((k) => (
                <button key={k} style={{ background: INTENT[k].bg }} onClick={() => setIntent(k)}>
                  <span className={e.iIco}>{INTENT[k].icon}</span>
                  <b>{INTENT[k].label}</b>
                  <small>{INTENT[k].sub}</small>
                </button>
              ))}
            </div>

            <section className={e.plan}>
              <div className={a.secHead}>
                <h3 className={a.h3}>📋 오늘 내 일정</h3>
                <span className={a.grow} />
                <button className={a.link} onClick={() => setTab("trip")}>
                  편집 ›
                </button>
              </div>
              {st.plan.length === 0 ? (
                <p className={a.muted}>위 버튼으로 갈 곳을 찾아 &lsquo;일정에 담기&rsquo;를 눌러 보세요.</p>
              ) : (
                <>
                  <ol className={e.planList}>
                    {st.plan.slice(0, 4).map((x) => (
                      <li key={x.id}>
                        <Ico i={x.icon} /> {x.name}
                      </li>
                    ))}
                    {st.plan.length > 4 && <li className={a.muted}>외 {st.plan.length - 4}곳</li>}
                  </ol>
                  <button className={a.primary} onClick={routeOnMap}>
                    🗺️ 동선 보기 · {st.plan.length}곳 · 약 {hoursText(planStats.min)}
                  </button>
                </>
              )}
            </section>

            {liveHere.length > 0 && (
              <section className={a.sec}>
                <div className={a.secHead}>
                  <h3 className={a.h3}>🚦 이 동네 지금</h3>
                  <span className={a.grow} />
                  <small className={a.muted}>서울시 실시간</small>
                </div>
                <div className={e.liveStrip}>
                  {liveHere.slice(0, 6).map((c) => {
                    const lv = cgLevel(c.cg);
                    return (
                      <button key={c.code} onClick={() => goMap({ id: `city-${c.code}`, area: c.area, lat: c.lat, lon: c.lon, name: c.name })}>
                        <i style={{ background: lv >= 0 ? CG_COLOR[lv] : "#999" }} />
                        <b>{c.name}</b>
                        <span style={{ color: lv >= 0 ? CG_COLOR[lv] : undefined }}>{lv >= 0 ? CG[lv] : c.cg}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {forYou.length > 0 && (
              <section className={a.sec}>
                <div className={a.secHead}>
                  <h3 className={a.h3}>💛 나를 위한 추천</h3>
                  <span className={a.grow} />
                  <button className={a.link} onClick={() => savePref({ ...pref, done: false })}>
                    관심사 바꾸기
                  </button>
                </div>
                <div className={a.hscroll}>
                  {forYou.map((p) => {
                    const x = placeAns(p, city);
                    const inPlan = st.plan.some((y) => y.id === p.id);
                    return (
                      <div key={p.id} className={e.rec}>
                        <span className={e.recIco}>
                          <Ico i={CAT_ICON[p.cat]} />
                        </span>
                        <b>
                          {p.name.ko}
                          <DirectionsChip name={p.name.ko} lat={p.lat} lon={p.lon} />
                        </b>
                        {x.status && (
                          <small style={{ color: x.status.color }} className={e.st}>
                            ● {x.status.text}
                          </small>
                        )}
                        <p className={a.clamp}>{p.desc.ko}</p>
                        <div className={e.recBtns}>
                          <button onClick={() => goMap({ id: p.id, area: p.area, lat: p.lat, lon: p.lon, name: p.name.ko })}>지도</button>
                          <button className={inPlan ? e.added : ""} onClick={() => addPlan(x)}>
                            {inPlan ? "✓ 담음" : "+ 일정"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            <section className={e.help}>
              <h3 className={a.h3}>🙋 처음 서울이라면</h3>
              <ul>
                <li>
                  <b>교통카드</b> 티머니는 편의점에서 사고 충전해요. 지하철·버스 모두 돼요.
                </li>
                <li>
                  <b>화장실</b> 지하철역과 공원 화장실은 무료예요.
                </li>
                <li>
                  <b>급할 때</b> 관광통역 안내 1330 (24시간, 외국어)
                </li>
              </ul>
            </section>
            <VariantSwitch locale={locale} />
          </div>
        </div>
      )}

      {tab === "news" && <CommunityTab openId={openId} setOpenId={setOpenId} goMap={goMap} toast={toast} compose={compose} setCompose={setCompose} />}

      {tab === "trip" && !myOpen && (
        <div className={a.page}>
          <div className={`${a.scroll} ${e.zoomable}`}>
            <header className={a.head}>
              <h1 className={a.h1}>내 여행</h1>
              <span className={a.grow} />
              <button className={a.ghost} onClick={() => setMyOpen(true)}>
                {st.user ? (
                  <>
                    <AuthorFace name={st.user.name} mine size={24} />내 정보 ›
                  </>
                ) : (
                  "로그인 ›"
                )}
              </button>
            </header>
            <section className={e.plan}>
              <div className={a.secHead}>
                <h3 className={a.h3}>📋 오늘 일정</h3>
                <span className={a.grow} />
                {st.plan.length > 0 && (
                  <small className={a.muted}>
                    {st.plan.length}곳 · 걷기 {planStats.km.toFixed(1)}km · 약 {hoursText(planStats.min)}
                  </small>
                )}
              </div>
              {st.plan.length === 0 && <p className={a.muted}>홈에서 &lsquo;일정에 담기&rsquo;를 누르면 여기에 차례로 모여요.</p>}
              <ol className={e.planEdit}>
                {st.plan.map((x, i) => (
                  <li key={x.id}>
                    <em>{i + 1}</em>
                    <button className={e.planName} onClick={() => goMap({ id: x.id, area: x.area, lat: x.lat, lon: x.lon, name: x.name })}>
                      <b>
                        <Ico i={x.icon} /> {x.name}
                      </b>
                      {i > 0 && <small className={a.muted}>앞 장소에서 걸어서 {walkMin(distM(st.plan[i - 1], x))}분</small>}
                      {i === 0 && <small className={a.muted}>{getArea(x.area).name.ko}</small>}
                    </button>
                    <DirectionsChip name={x.name} lat={x.lat} lon={x.lon} className={e.planDir} />
                    <button onClick={() => proto.planMove(x.id, -1)} disabled={i === 0} aria-label="위로">
                      ↑
                    </button>
                    <button onClick={() => proto.planMove(x.id, 1)} disabled={i === st.plan.length - 1} aria-label="아래로">
                      ↓
                    </button>
                    <button onClick={() => proto.planRemove(x.id)} aria-label="빼기">
                      ✕
                    </button>
                  </li>
                ))}
              </ol>
              {st.plan.length > 0 && (
                <button className={a.primary} onClick={routeOnMap}>
                  🗺️ 지도에서 동선 보기
                </button>
              )}
            </section>
            <button className={a.secondary} onClick={() => setTab("home")}>
              + 갈 곳 더 찾기
            </button>
            <VariantSwitch locale={locale} />
          </div>
        </div>
      )}
      {tab === "trip" && myOpen && (
        <MyTab
          locale={locale}
          seg={mySeg}
          setSeg={setMySeg}
          goMap={goMap}
          toast={toast}
          onBack={() => setMyOpen(false)}
          openPost={(id) => {
            setOpenId(id);
            setTab("news");
          }}
          writeReview={() => {
            setOpenId(null);
            setCompose("review");
            setTab("news");
          }}
        />
      )}

      {/* 목적별 답: 한 번에 3~6곳, 지금 상태·걷는 시간·일정 담기 */}
      {intent && (
        <div className={a.backdrop} onClick={() => setIntent(null)}>
          <div className={`${a.sheet} ${a.tall} ${e.zoomable}`} onClick={(ev) => ev.stopPropagation()}>
            <div className={a.grab} />
            <button type="button" className={a.sheetX} onClick={() => setIntent(null)} aria-label="닫기">
              ✕
            </button>
            <div className={a.secHead}>
              <h3 className={a.h3}>
                {INTENT[intent].icon} {INTENT[intent].label}
              </h3>
              <span className={a.grow} />
              <small className={a.muted} style={{ marginRight: 36 }}>
                {getArea(area).name.ko}
              </small>
            </div>
            {ans.length === 0 && <p className={a.empty}>지금 이 동네에서 찾지 못했어요. 다른 동네를 골라 보세요.</p>}
            {ans.slice(0, 6).map((x, i) => {
              const inPlan = st.plan.some((y) => y.id === x.id);
              const got = x.couponId ? st.coupons.some((c) => c.id === x.couponId) : false;
              return (
                <div key={x.id} className={e.ans}>
                  {i === 0 && <span className={e.bestTag}>제일 추천</span>}
                  <div className={e.ansHead}>
                    <span className={e.ansIco}>
                      <Ico i={x.icon} />
                    </span>
                    <div>
                      <b>
                        {x.name}
                        {!x.couponId && <DirectionsChip name={x.name} lat={x.lat} lon={x.lon} />}
                      </b>
                      <small className={a.muted}>
                        {x.kind !== "coupon" && `${me ? "내 위치" : "동네 중심"}에서 걸어서 ${walkMin(distM(from, x))}분`}
                        {x.status && (
                          <span style={{ color: x.status.color }}>
                            {x.kind !== "coupon" && " · "}● {x.status.text}
                          </span>
                        )}
                      </small>
                    </div>
                  </div>
                  <p className={a.clamp}>{x.why}</p>
                  <div className={e.ansBtns}>
                    {x.couponId ? (
                      <button
                        className={got ? e.added : e.main}
                        disabled={got}
                        onClick={() => {
                          proto.claim(x.couponId!);
                          toast("쿠폰함에 담았어요 · 내 여행 › 내 정보");
                        }}
                      >
                        {got ? "✓ 받은 쿠폰" : "쿠폰 받기"}
                      </button>
                    ) : (
                      <>
                        <button onClick={() => goMap({ id: x.id, area: x.area, lat: x.lat, lon: x.lon, name: x.name })}>🗺️ 지도</button>
                        <button className={inPlan ? e.added : e.main} onClick={() => addPlan(x)}>
                          {inPlan ? "✓ 일정에 있음" : "+ 일정에 담기"}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
            <button className={a.secondary} onClick={() => setIntent(null)}>
              닫기
            </button>
          </div>
        </div>
      )}

      {/* 처음 한 번: 관심사·동네 (건너뛰기 가능) */}
      {!pref.done && (
        <Onboarding
          init={pref}
          city={city}
          onDone={(likes, ar) => {
            savePref({ ...pref, done: true, likes, area: ar });
            setTab("home");
          }}
        />
      )}

      {toastMsg && (
        <div className={a.toast} role="status">
          {toastMsg}
        </div>
      )}

      <nav className={`${a.tabbar} ${e.tabbar}`} aria-label="앱 메뉴">
        {(
          [
            ["home", "홈", "🏠"],
            ["map", "지도", "🗺️"],
            ["news", "소식", "💬"],
            ["trip", "내 여행", "🧳"],
          ] as [BTab, string, string][]
        ).map(([k, label, icon]) => (
          <button
            key={k}
            className={k === tab ? a.tabOn : ""}
            aria-current={k === tab ? "page" : undefined}
            onClick={() => {
              if (k === "news" && tab === "news") setOpenId(null);
              if (k === "trip") setMyOpen(false);
              setTab(k);
            }}
          >
            <span className={e.tabIco}>{icon}</span>
            {label}
            {k === "trip" && st.plan.length > 0 && <i className={a.badge}>{st.plan.length}</i>}
          </button>
        ))}
      </nav>
    </div>
  );
}

function Onboarding({ init, city, onDone }: { init: { likes: string[]; area: string }; city: CityItem[] | null; onDone: (likes: string[], area: string) => void }) {
  const [step, setStep] = useState(0);
  const [likes, setLikes] = useState<string[]>(init.likes);
  const [area, setArea] = useState(init.area);
  const busy = (id: string) => {
    const l = (city ?? []).filter((c) => c.area === id).map((c) => cgLevel(c.cg)).filter((x) => x >= 0);
    return l.length ? Math.round(l.reduce((s, x) => s + x, 0) / l.length) : -1;
  };
  return (
    <div className={e.onb}>
      <button type="button" className={e.onbX} onClick={() => onDone(likes, area)} aria-label="닫기">
        ✕
      </button>
      <div className={e.onbIn}>
        <div className={e.dots}>
          <i className={step === 0 ? e.dotOn : ""} />
          <i className={step === 1 ? e.dotOn : ""} />
        </div>
        {step === 0 ? (
          <>
            <h2 className={e.onbH}>어떤 여행을 좋아하세요?</h2>
            <p className={a.muted}>여러 개 골라도 돼요. 홈 추천이 여기에 맞춰져요.</p>
            <div className={e.likeGrid}>
              {INTERESTS.map((i) => (
                <button key={i.k} className={likes.includes(i.k) ? e.likeOn : ""} aria-pressed={likes.includes(i.k)} onClick={() => setLikes((l) => (l.includes(i.k) ? l.filter((x) => x !== i.k) : [...l, i.k]))}>
                  <span>{i.icon}</span>
                  {i.label}
                </button>
              ))}
            </div>
            <button className={a.primary} onClick={() => setStep(1)}>
              다음
            </button>
          </>
        ) : (
          <>
            <h2 className={e.onbH}>어디부터 둘러볼까요?</h2>
            <p className={a.muted}>점 색은 지금 인파예요 (서울시 실시간).</p>
            <div className={e.areaGrid}>
              {AREAS.map((x) => {
                const lv = busy(x.id);
                return (
                  <button key={x.id} className={area === x.id ? e.likeOn : ""} aria-pressed={area === x.id} onClick={() => setArea(x.id)}>
                    {lv >= 0 && <i style={{ background: CG_COLOR[lv] }} />}
                    {x.name.ko}
                  </button>
                );
              })}
            </div>
            <button className={a.primary} onClick={() => onDone(likes, area)}>
              시작하기
            </button>
          </>
        )}
        <button className={a.fineBtn} onClick={() => onDone(likes, area)}>
          건너뛰기 — 나중에 바꿀 수 있어요
        </button>
      </div>
    </div>
  );
}
