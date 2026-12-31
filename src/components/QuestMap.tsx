"use client";

import WalkVeil from "./WalkVeil";
import { FX_DEFAULT, FX_KEYS, type FxOpts } from "./map/fx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AREAS, DEFAULT_AREA, getArea, areaOrigin, areaExtent, toLocal, fromLocal } from "@/lib/areas";
import { DICT, LOCALES, LOCALE_LABEL, type DictKey, type Locale } from "@/lib/i18n";
import { CAFE_NAME, CAT_COLOR, CAT_ICON, HIKE_NAME, PLACES, type Category, type LandmarkKind, type Place } from "@/lib/places";
import { loadAreaData, loadTourPlaces, newSince, type TourPlace } from "./map/areaData";
import type { MapPoint, SceneController, ViewMode } from "./map/SceneController";
import type { Style, TimeMode, Weather } from "./map/environment";
import { realSeason, type Season } from "@/lib/season";
import { currentWeather, loadWeather, type WeatherData } from "@/lib/weather";
import AreaPicker from "./AreaPicker";
import FoodDex, { dishesFor, foodName, loadFoods, type Food } from "./FoodDex";
import EventsPanel, { EventRow, type EventLabels, type EventRemind } from "./EventsPanel";
import { eventPlace, eventTitle, isOn, loadEvents, todayKST, VENUE_ICON, VENUES, type CultureEvent } from "@/lib/events";
import AvatarEditor from "./AvatarEditor";
import AvatarStudio from "./AvatarStudio";
import { cleanDeco } from "@/lib/shopDeco";
import { useLook } from "@/lib/look";
import { BIZ_ICON, publicMerchants, type BizCat, type Coupon, type PublicMerchant } from "@/lib/biz";
import AccountPanel, { type SignedUp } from "./AccountPanel";
import { applyPush, couponSeen, loadPrefs, pushSupport, recentNotices, updatePushArea, updatePushCell, type Notice, type PushPrefs } from "@/lib/push";
import { flag, loadProfile, saveProfile, suggestLook, watchSession, type Profile } from "@/lib/account";
import { DEFAULT_LOOK, loadLook, randomLook, saveLook, type AvatarLook } from "@/lib/avatar";
import { leavePresence, presenceReady, publishPresence, snapToCell, type Neighbor } from "@/lib/presence";
import { BAG_TX } from "@/lib/bagText";
import { NOTE, SIGN } from "@/lib/giftTalk";
import { claimDrop, loadKept, saveKept, type KeptDrop, dropPos, myCoupons, PICK_RANGE, redeem, type DropItem, type MyCoupon } from "@/lib/drops";
import CouponWallet from "./CouponWallet";
import MeScreen from "./app/MeScreen";
import { cleanStyle, loadStyle, saveStyle, styleFromSignup, type TravelStyle } from "@/lib/travelStyle";
import { introBusy } from "@/lib/introState";
import SearchPanel from "./SearchPanel";
import { Ico } from "./Ico";
import TripPlan from "./TripPlan";
import { eventArea, type TripDay } from "@/lib/trip";
import StampLog, { loadStampLog, mergeStampLog, saveStampLog, type StampLogMap, type StampRow } from "./StampLog";
import type { Entry as SearchHit } from "@/lib/search";
import CommunityPanel, { type CommunityOpen } from "./CommunityPanel";
import PlaceInfo from "./PlaceInfo";
import GoogleRating from "./GoogleRating";
import AskAI from "./AskAI";
import type { AppLinks, PlaceRef } from "./app/links";
import { cityOf, cityShape } from "@/lib/cities";
import dynamic from "next/dynamic";
import { DIORAMA_PLACES, DISTRICT_TOO } from "@/lib/diorama";
import { DISTRICT_OPEN, districtAt } from "@/lib/district";
const DistrictView = dynamic(() => import("./DistrictView"), { ssr: false }); // 동네 디오라마 (열 때만 받음)
import AreaFlyIn from "./AreaFlyIn";
import { loadOuterParts } from "./map/outerCity";
import SeoulLocator from "./SeoulLocator";
import GoogleTopFood from "./GoogleTopFood";
import PlaceBuzz from "./PlaceBuzz";
import TravelerView from "./TravelerView";
import LocalTips from "./LocalTips";
import HotPanel from "./HotPanel";
import { hotPlaces, likePlace, myPlaceLikes, placeLikeCount } from "@/lib/trending";
import { AREA_LIVE_MS, everyVisible, fetchAreaLive } from "@/lib/areaLive";
import { COURSES, courseStats, courseTime, fromCurated, loadKtoCourses, type AnyCourse } from "@/lib/courses";
import { loadSaved, moveSaved, storeSaved, type Saved } from "@/lib/saved";
import { FOOD_STREET } from "@/data/foodStreet.mjs";
import { isVenueName, venueKind } from "@/data/venueName.mjs";
import { indiegoUrl, LIVE_ICON, loadLiveVenues, type LiveVenue } from "@/lib/liveVenues";
import { loadHangang, type HgPark } from "@/lib/hangang";
import { goodsFor, loadSouvenirs, SOUVENIR_NAME, type Goods, type SouvenirShop } from "@/lib/goods";
import { careerYears, loadMichelin, michBadge, michLine, michGuide, NO_MICHELIN, type CareerYear, type MichelinData } from "@/lib/michelin";
import MichCareer from "./MichCareer";
import { loadLocalPicks, localLine, srcName, type LocalPicks, type LocalPick } from "@/lib/localpicks";
import { loadYoutubers, ytPinId, ytUrl, creatorName, channelName, channelUrl, type Youtubers, type YtVideo, type YtSpot } from "@/lib/youtubers";
import YoutuberPanel from "./YoutuberPanel";
import type { TalkItem, TalkWorld } from "@/lib/streetTalk";
import { rankTop, topLine, whyName, type BestMark, type TopMark } from "@/lib/topPicks";
import { loadBest } from "@/lib/best";
import BestPanel from "./BestPanel";
import { loadWikivoyage, type WvItem } from "@/lib/wikivoyage";
import { loadLegacy, legacyLine, LEGACY_ICON, LEGACY_NAME, LEGACY_ORDER, type LegacyData, type LegacyKind } from "@/lib/legacy";
import { AGE_NOTE, loadBars, type BarSpot } from "@/lib/bars";
import { loadCafes, type OsmCafe } from "@/lib/cafes";
import { sameName } from "@/lib/sameName";
import { loadRestaurants, type OsmRestaurant } from "@/lib/restaurants";
import type { SearchAct } from "@/lib/searchCmds";
import { catOfKind, hasKind, KIND_TEXT, kindIcon, kindName, kindPath, kindSay, loadFoodKinds, subKinds, type FoodKinds, type EatCat } from "@/lib/foodKind";
import FoodChips, { PinDish } from "./FoodChips";
import LiveTicker, { type FeedItem } from "./LiveTicker";
import { PlanBubble, PlanPanel, type PlanLib } from "./DayPlan";
import TrailPanel, { TRAIL_T } from "./TrailPanel";
import ts from "./Trail.module.css";
import { loadTrails, trailLines, type TrailData, type TrailLine } from "@/lib/trails";
import ps from "./DayPlan.module.css";
import { markPlanSeen, planFresh, planSeenToday } from "@/lib/planSeen";
import FestivalPanel from "./FestivalPanel";
import { FEST_EVENTS, festivalNow, festOn, spotState, type FestSpot } from "@/lib/festival";
import { FOOD_STREETS } from "@/lib/foodStreets";
import { kakaoCategory, kakaoKeyword, kakaoOn, kakaoQueriesFor, type KPlace } from "@/lib/kakao";
import { agoText, ReportCard, reportIcon, reportLabel, ReportPanel, RTX } from "./ReportPanel";
import { myReportXp, REPORT_XP, submitReport, voteReport, type LiveReport, type ReportDetail, type ReportKind } from "@/lib/reports";
import { CHAT_ON, myBlocks, myRooms, onMessages, POST_ICON, type Activity, type Post } from "@/lib/community";
import s from "./QuestMap.module.css";
import ax from "./AppExtras.module.css";
import OfflineMaps from "./OfflineMaps";
import PermissionSheet from "./PermissionSheet";
import { locationGranted, locationSupported, watchLocation, type Fix, type FixError } from "@/lib/geo";
import { checkinState, distM, fmtDist, loadCheckins, NEAR_ALERT_M, recordCheckin, type MyFix } from "@/lib/checkin";
import { alertIfAway, canSchedule, cancelReminder, loadReminders, notifyCap, notifyPermission, onNoteOpen, requestNotify, scheduleReminder, type NoteTarget } from "@/lib/notify";
import { isNative } from "@/lib/native";
import cl from "./CityLive.module.css";
import { CityLiveCard, cgText } from "./CityLiveCard";
import { DirectionsChip } from "./Directions";
import { EssentialsButton, EssentialsChip } from "./Essentials";
import CalendarAdd from "./CalendarAdd";
import { MapGuide, type GuideTab } from "./MapGuide";
import MapCompass from "./MapCompass";
import { CG_COLOR, CL, cgLevel, fetchCityLive, type CityItem } from "@/lib/cityLive";

interface Settings {
  view: ViewMode;
  time: TimeMode;
  weather: "auto" | Weather;
  dust: number; // -1 = 예보 따름, 0~3
  style: Style;
  quality: boolean;
  fx: "off" | "glow"; // 화면 효과 (예전에 저장된 "paint"는 은은한 빛으로)
  fxs?: Partial<FxOpts>; // 더하는 화면 효과 (또렷하게·건물 틈 그늘·구름 그림자 …)
  labels: boolean;
  labelSize?: number; // 장소 이름표 글씨 배율 (0.85 작게 · 1 보통 · 1.2 크게 · 1.4 아주 크게)
  buildings: boolean;
  landmarks: boolean;
  shadows: boolean;
  speed: number;
  bike: boolean;
  trails: boolean;
  share: boolean; // 주변 여행자에게 내 아바타 보이기 (동네 단위)
  season: "auto" | Season; // 보여 줄 계절
  seasonFx: boolean; // 벚꽃·반딧불이·낙엽·눈 내리기
  autoLoc: boolean; // 앱을 열면 내 위치 켜기
}

const DEFAULTS: Settings = {
  view: "dio", time: "auto", season: "auto", seasonFx: false, weather: "auto", dust: -1, style: "real", quality: true, fx: "glow",
  labels: true, buildings: true, landmarks: true, shadows: true, speed: 1, bike: true, trails: true, share: false, autoLoc: false,
};
const LABEL_SIZES = [
  { v: 0.85, k: "lblS" },
  { v: 1, k: "lblM" },
  { v: 1.2, k: "lblL" },
  { v: 1.4, k: "lblXL" },
] as const;
const MARKET_NAME = /시장|상가|market|市场|市場/i; // 걸어보기를 시장 통로 안에서 시작할 장소
const SEASON_ICON: Record<Season, string> = { spring: "🌸", summer: "🌿", autumn: "🍁", winter: "⛄" };
const WX_ICON: Record<Weather, string> = { clear: "☀️", cloudy: "☁️", rain: "🌧️", snow: "❄️" };
const STREET_FAIL = { ko: "거리를 받아 오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요", en: "The street could not be downloaded. Check your connection and try again", zh: "无法下载街景。请检查网络后再试一次", ja: "街を読み込めませんでした。接続を確認してもう一度お試しください" };
/** 지도를 못 띄울 때: gl = 이 브라우저가 3D(WebGL)를 못 함, net = 지도 프로그램을 못 받음. 전에는 '불러오는 중'에서 끝없이 멈췄음 */
const MAP_FAIL = {
  gl: {
    ko: ["이 브라우저에서는 입체 지도를 열 수 없어요", "크롬이나 사파리를 최신 버전으로 바꿔 다시 열어 주세요. 검색과 다른 메뉴는 그대로 쓸 수 있어요."],
    en: ["This browser can’t open the 3D map", "Please try again in an up-to-date Chrome or Safari. Search and the other menus still work here."],
    zh: ["此浏览器无法打开3D地图", "请用最新版 Chrome 或 Safari 重新打开。搜索和其他菜单仍可使用。"],
    ja: ["このブラウザーでは3Dマップを開けません", "最新のChromeかSafariで開き直してください。検索やほかのメニューはそのまま使えます。"],
  },
  net: {
    ko: ["지도를 받아 오지 못했어요", "인터넷 연결을 확인하고 다시 눌러 주세요."],
    en: ["The map could not be downloaded", "Check your connection and try again."],
    zh: ["无法下载地图", "请检查网络后再试一次。"],
    ja: ["マップを読み込めませんでした", "接続を確認してもう一度お試しください。"],
  },
} as const;
const RETRY = { ko: "다시 열기", en: "Try again", zh: "重新打开", ja: "もう一度開く" };
const MENU_TOGGLE = { ko: ["메뉴 숨기기", "메뉴 펼치기"], en: ["Hide menu", "Show menu"], zh: ["收起菜单", "展开菜单"], ja: ["メニューを隠す", "メニューを開く"] };
const WalkPad = dynamic(() => import("./WalkPad"), { ssr: false }); // 골목 걷기 조작판
const DioramaView = dynamic(() => import("./DioramaView"), { ssr: false }); // 주요 랜드마크 디오라마 창 (열 때만 받음)
const WalkMap = dynamic(() => import("./WalkHud").then((m) => m.WalkMap), { ssr: false });
const WalkPick = dynamic(() => import("./WalkHud").then((m) => m.WalkPick), { ssr: false });
const WalkTalk = dynamic(() => import("./WalkTalk").then((m) => m.WalkTalk), { ssr: false }); // 거리 사람에게 말 걸기
const WalkGoal = dynamic(() => import("./WalkTalk").then((m) => m.WalkGoal), { ssr: false });
const FlyPad = dynamic(() => import("./FlyPad"), { ssr: false }); // 걸어보기에서 날기
const WalkStart = dynamic(() => import("./WalkPad").then((m) => m.WalkStart), { ssr: false });
const WalkNext = dynamic(() => import("./WalkPad").then((m) => m.WalkNext), { ssr: false });
const VIEW_ORDER: ViewMode[] = ["dio", "iso", "bird", "anim"]; // 디오라마가 기본(맨 앞), 미니어처는 디오라마로 대신함
type CatFilter = "all" | "must" | "market" | Category;
// 시장·음식거리(재래시장 + 먹자골목·음식문화거리)는 먹거리·쇼핑에 걸쳐 있어 따로 한 칸 (이름으로 판별)
const CATS: CatFilter[] = ["must", "all", "culture", "food", "cafe", "bar", "shop", "fun", "market", "view", "show", "nature", "hiking", "outdoor", "souvenir", "service"];
/** 요리 종류가 있는 칸 (먹거리·카페·술집) */
const isEat = (c: CatFilter): c is EatCat => c === "food" || c === "cafe" || c === "bar";
// 세부 분류: 쇼핑·먹거리를 고르면 한 줄 더 나옴. 이름으로 판별 (TourAPI·가맹점 공통)
type Sub = "market" | "mart" | "live" | "club" | "stage" | "mich" | "worth" | "local" | "yt" | "top" | "best" | "h100" | "heri" | "t100" | "d50" | "a50" | "vj" | "jhy" | "jmo";
const SUBS: Record<Sub, { icon: string; test: RegExp }> = {
  market: { icon: "🧺", test: /시장|market|市场|市場/i },
  top: { icon: "👑", test: /$^/ }, // 지역 맛집 TOP 10: 공개 자료 점수로 매긴 10곳 (lib/topPicks, Google 평점 아님)
  best: { icon: "💎", test: /$^/ }, // 종합평점 우수식당: 공개 자료 점수가 높은 곳 + 사용자가 고른 곳
  mich: { icon: "🎖️", test: /$^/ }, // 이름으로는 고르지 않음 (미쉐린 명단에 든 곳만)
  local: { icon: "🗣️", test: /$^/ }, // 현지인 추천: 커뮤니티·카페 글에서 고른 곳 (localpicks.json)
  yt: { icon: "📺", test: /$^/ }, // 유튜버 맛집: 유튜버 본인 채널 영상에 나온 곳 (youtubers.json)
  worth: { icon: "🏅", test: /$^/ }, // 방문할 가치: 미쉐린·백년가게·서울미래유산 (지정 명단에 든 곳만)
  h100: { icon: "💯", test: /$^/ },
  heri: { icon: "🏛️", test: /$^/ },
  t100: { icon: "🍽️", test: /$^/ },
  d50: { icon: "🍰", test: /$^/ },
  a50: { icon: "🏆", test: /$^/ },
  vj: { icon: "🍊", test: /$^/ }, // 비짓제주 맛집 (제주관광공사)
  jhy: { icon: "🥘", test: /$^/ }, // 제주 향토음식점 (제주도 지정)
  jmo: { icon: "✅", test: /$^/ }, // 제주 모범음식점 (제주도 지정)
  mart: { icon: "🛒", test: /(?<!스)마트|슈퍼|수퍼|이마트|홈플러스|편의점|GS25|CU |세븐일레븐|이마트24|supermarket|mart\b|超市|スーパー|コンビニ/i },
  // 공연·전시 세부: 이름이 아니라 데이터 종류로 정함
  live: { icon: "🎸", test: /$^/ },
  club: { icon: "🪩", test: /$^/ },
  stage: { icon: "🎭", test: /$^/ },
};
const SUB_OF: Partial<Record<CatFilter, Sub[]>> = { shop: ["mart"], food: ["top", "best", "yt", "worth", "mich", "a50", "t100", "heri", "h100", "vj", "jhy", "jmo"], cafe: ["yt", "worth", "d50", "heri", "h100", "vj"], show: ["live", "club", "stage"] };
const SUB_MORE = new Set<Sub>(["best", "yt"]); // 고른 뒤 같은 줄에 목록·유튜버 고르기가 이어지는 것: 골라도 저절로 접지 않음
const SEOUL_ONLY_SUB = new Set<Sub>(["a50", "t100", "d50", "heri"]); // 서울 명단(아시아 50·서울미식·디저트 50·서울미래유산)은 부산에서 숨김
const JEJU_ONLY_SUB = new Set<Sub>(["vj", "jhy", "jmo"]); // 제주 명단(비짓제주·향토음식점·모범음식점)은 제주에서만
const SUB_LABEL: Record<Sub, DictKey> = { top: "subTop", best: "subBest", yt: "subYt", local: "subLocal", worth: "subWorth", h100: "subH100", heri: "subHeri", t100: "subT100", d50: "subD50", a50: "subA50", vj: "subVj", jhy: "subJhy", jmo: "subJmo", mich: "subMich", market: "subMarket", mart: "subMart", live: "subLive", club: "subClub", stage: "subStage" };
const liveSub = (k: LiveVenue["k"]): Sub => (k === "club" ? "club" : k === "theater" ? "stage" : "live");
// 시장 안의 가게·지점(○○시장점, ○○시장약국, ○○상가)은 시장으로 치지 않음
const NOT_MARKET = /시장\s*\S*(점|약국|매장|상가|지점)$|시장점\b|branch/i;
const subOf = (name: string, nameKo: string): Sub | undefined =>
  (["mart", "market"] as Sub[]).find(
    (k) => (SUBS[k].test.test(nameKo) || SUBS[k].test.test(name)) && !(k === "market" && (NOT_MARKET.test(nameKo) || NOT_MARKET.test(name))),
  ); // 'Supermarket'이 시장으로 잡히지 않게 마트 먼저

// 가맹점 업종 → 지도 분류
const BIZ_TO_CAT: Record<BizCat, Category> = {
  beauty: "shop", shop: "shop", mall: "shop", dutyfree: "shop", restaurant: "food", cafe: "cafe", market: "shop", supermarket: "shop",
  experience: "fun", lodging: "service", pharmacy: "service", hospital: "service", other: "service",
  bar: "bar", salon: "shop", photo: "fun", rental: "fun",
};
const GUIDE_LABEL: Record<Locale, string> = { ko: "사용법·범례", en: "Guide & legend", zh: "使用方法·图例", ja: "使い方・凡例" };

/** 지도 위 핀 하나 (큐레이션 관광지 또는 TourAPI 장소) */
interface Pin {
  id: string;
  cat: Category;
  lat: number;
  lon: number;
  name: string;
  nameKo: string;
  desc?: string;
  addr?: string;
  addrKo?: string; // 한국어 주소 (택시 기사에게 보여 주기·복사)
  img?: string;
  tel?: string;
  curated: boolean;
  tier?: 1 | 2;
  tourId?: string; // 관광공사 장소 id (상세 설명)
  street?: boolean; // 먹자골목·음식문화거리 (항상 보이게)
  kakao?: string; // 카카오맵 장소 페이지 (실시간 검색으로 더한 곳)
  kcat?: string; // 카카오 분류 이름
  enCid?: number; // 영문 콘텐츠 id (VisitKorea)
  landmark?: LandmarkKind;
  icon?: string;
  venue?: string; // 공연장·미술관·박물관 id
  also?: Category[]; // 다른 칩에서도 보이게 (박물관·미술관 → 역사·문화에도)
  event?: CultureEvent; // 공연장에 속하지 않은 개별 행사
  biz?: { adsOk: boolean; coupons: Coupon[] }; // 제휴 가맹점
  sub?: Sub; // 재래시장·수퍼마켓 / 라이브클럽·클럽·극장
  hall?: LiveVenue; // 인디고·OSM·블로그에서 모은 공연장·클럽
  hallEvents?: boolean; // 근처 행사를 이 공연장 일정으로 보여 줌
  fresh?: string; // 🆕 새로 추가된 날
  ended?: boolean; // 끝난 행사 (흐리게)
  goods?: Goods; // 안에 있는 굿즈샵 (박물관·공연장·궁)
  osmShop?: boolean; // OpenStreetMap에서 모은 기념품 가게·카페
  mich?: { g: number; line: string; own: boolean; run: CareerYear[] }; // 미쉐린 스타·빕 구르망 (own = 미쉐린 명단으로 새로 만든 핀, run = 해마다의 등급)
  michPast?: { line: string; run: CareerYear[] }; // 예전에 별·빕 구르망이었던 곳 (배지 없이 카드에만)
  legacy?: { k: LegacyKind[]; y?: number; cu?: [string, string]; d?: Partial<Record<LegacyKind, [string, string]>>; own: boolean }; // 백년가게·서울미래유산 (own = 그 명단으로 새로 만든 핀)
  local?: Pick<LocalPick, "p" | "c" | "loc" | "src" | "l" | "area"> & { own: boolean }; // 현지인 추천 (own = 그 목록으로 새로 만든 핀)
  yt?: { v: YtVideo[]; own: boolean }; // 유튜버 맛집: 나온 영상 (own = 그 목록으로 새로 만든 핀)
  fk?: string[]; // 요리 종류 (첫째가 주요리, lib/foodKind)
  top?: TopMark; // 지역 맛집 TOP 10 순위·이유
  best?: BestMark; // 종합평점 우수식당
  crowd?: { code: string; park: string }; // 한강공원 모이는 곳: 공원의 실시간 붐빔(서울시 도시데이터 코드)
  cvs?: { hours?: string; park: string }; // 한강공원 안 편의점
}

// 공연·축제는 지역과 상관없이 한 번만 불러옴
let eventsOnce: Promise<CultureEvent[]> | null = null;
const getEvents = () => (eventsOnce ??= loadEvents());

const FEST_ON: Record<Locale, (n: number) => string> = {
  ko: (n) => `${n}곳 진행 중`,
  en: (n) => `${n} venues on`,
  zh: (n) => `${n}处进行中`,
  ja: (n) => `${n}か所で開催中`,
};
// 메뉴 숨기기 (지도만 크게 보기)
const pickName = (n: Partial<Record<Locale, string>>, l: Locale) => n[l] || n.en || n.ko || n.ja || n.zh || "";

// 이름표 우선순위: 선택한 곳 > 꼭 가볼 곳 > 추천 > 먹자골목 > 나머지
function lblRank(p: Pin, selId: string | null | undefined) {
  if (p.id === selId) return 9;
  if (p.tier === 1) return 4;
  if (p.tier === 2 || (p.mich && p.mich.g > 0) || p.top) return 3;
  if (p.curated || p.mich || p.legacy || p.local || p.yt) return 2;
  return p.street ? 1 : 0;
}

/** 지도 네모 안의 점인지 (지역끼리 겹친 곳은 양쪽 지도에 다 보이게) */
const inBbox = (p: { lat: number; lon: number }, [s, w, n, e]: readonly number[]) => p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e;
function nearM(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  return Math.hypot((a.lon - b.lon) * 88300, (a.lat - b.lat) * 110540);
}

/** 체험 모드 (?demo=drops): 지역 첫 명소 주변에 가짜 쿠폰 두 종류를 뿌림. 서버와 무관 */
function demoDrops(areaId: string): DropItem[] {
  const p = PLACES.find((x) => x.area === areaId);
  if (!p) return [];
  const kinds = [
    { coupon: 9001, n: 30, r: 300, shop: { ko: "체험 카페", en: "Demo Café", zh: "体验咖啡", ja: "体験カフェ" }, title: { ko: "아메리카노 1+1", en: "Americano 1+1", zh: "美式咖啡买一送一", ja: "アメリカーノ1+1" } },
    { coupon: 9002, n: 12, r: 100, shop: { ko: "체험 분식", en: "Demo Snack Bar", zh: "体验小吃", ja: "体験軽食" }, title: { ko: "떡볶이 20% 할인", en: "20% off Tteokbokki", zh: "炒年糕8折", ja: "トッポッキ20%オフ" } },
  ];
  const out: DropItem[] = [];
  kinds.forEach((k, i) => {
    const lat = p.lat + (i ? 0.0012 : -0.0008), lon = p.lon + (i ? -0.0015 : 0.001);
    for (let sl = 0; sl < k.n; sl++) {
      const q = dropPos(k.coupon, sl, lat, lon, k.r);
      out.push({ id: `d-${k.coupon}-${sl}`, coupon: k.coupon, slot: sl, lat: q.lat, lon: q.lon, shop: k.shop, title: k.title });
    }
  });
  return out;
}

/** 체험 모드: 지역 첫 명소 주변에 예시 제보 */
function demoReports(areaId: string): LiveReport[] {
  const p = PLACES.find((x) => x.area === areaId);
  if (!p) return [];
  const t = (min: number) => new Date(Date.now() - min * 60000).toISOString();
  const e = (min: number) => new Date(Date.now() + min * 60000).toISOString();
  return [
    { id: 901, kind: "busking", lat: p.lat + 0.0011, lon: p.lon + 0.0016, place_id: null, detail: { genre: "guitar", text: "어쿠스틱 듀오 · Acoustic duo" }, up: 4, down: 0, created_at: t(12), expires_at: e(48) },
    { id: 902, kind: "busking", lat: p.lat - 0.0016, lon: p.lon - 0.0009, place_id: null, detail: { genre: "kpop" }, up: 9, down: 0, created_at: t(5), expires_at: e(55) },
    { id: 903, kind: "crowd", lat: p.lat + 0.0003, lon: p.lon - 0.0021, place_id: null, detail: { level: 3, wait: 40 }, up: 2, down: 0, created_at: t(8), expires_at: e(37) },
    { id: 904, kind: "popup", lat: p.lat - 0.0006, lon: p.lon + 0.0024, place_id: null, detail: { text: "캐릭터 팝업 · Character pop-up", ends: new Date(Date.now() + 4 * 864e5).toISOString().slice(0, 10) }, up: 3, down: 0, created_at: t(140), expires_at: e(5000) },
    { id: 905, kind: "status", lat: p.lat + 0.0019, lon: p.lon - 0.0002, place_id: null, detail: { open: false }, up: 1, down: 0, created_at: t(30), expires_at: e(300) },
  ];
}

function mapLinks(p: Pin) {
  const q = encodeURIComponent(p.nameKo);
  return {
    google: `https://www.google.com/maps/search/${q}/@${p.lat},${p.lon},18z`,
    naver: `https://map.naver.com/p/search/${q}?c=${p.lon},${p.lat},17,0,0,0,dh`,
    kakao: `https://map.kakao.com/link/map/${q},${p.lat},${p.lon}`,
  };
}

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

// 앱 셸(/app)에서만: 장소 카드 → 커뮤니티·관광정보 탭으로 가는 줄
const APP_LINK: Record<Locale, { talk: (n: number) => string; write: string; info: string }> = {
  ko: { talk: (n) => `💬 이곳 이야기 ${n}`, write: "✏️ 글쓰기", info: "ℹ️ 주변 관광정보" },
  en: { talk: (n) => `💬 Posts ${n}`, write: "✏️ Write", info: "ℹ️ Nearby info" },
  zh: { talk: (n) => `💬 这里的帖子 ${n}`, write: "✏️ 写帖子", info: "ℹ️ 周边旅游信息" },
  ja: { talk: (n) => `💬 ここの投稿 ${n}`, write: "✏️ 投稿する", info: "ℹ️ 周辺の観光情報" },
};

/** app: 앱 셸이 넘기면 지도 ↔ 커뮤니티·관광정보 탭이 이어짐 (웹 지도에선 없음) */
export default function QuestMap({ locale, app }: { locale: Locale; app?: AppLinks }) {
  const t = useCallback((k: DictKey) => DICT[locale][k], [locale]);
  const router = useRouter();
  const me = app?.me; // 새 탭 화면: 내 정보를 지도 안 창 대신 그 탭에 그림
  const meRef = useRef(me);
  useEffect(() => {
    meRef.current = me;
  }, [me]);
  const appSeg = app ? (app.seg ?? "app/") : ""; // 언어를 바꿔도 탭 화면은 탭 화면으로
  const hostRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<SceneController | null>(null);
  const compassRef = useRef<HTMLDivElement>(null);
  const pinRefs = useRef(new Map<string, HTMLButtonElement>());
  const selRef = useRef<string | null>(null);
  const visibleRef = useRef<Pin[]>([]);
  // 핀 이름표 크기 [너비, 높이, 핀 전체 높이] (겹침 계산용, 처음 보일 때 한 번만 잼)
  const lblSize = useRef(new Map<string, [number, number, number]>());
  const zsLast = useRef(1);

  const [ready, setReady] = useState(false);
  const [loadedArea, setLoadedArea] = useState("");
  const [areaId, setAreaId] = useState(DEFAULT_AREA);
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [dayF, setDayF] = useState(1);
  const [wx, setWx] = useState<WeatherData | null>(null);
  const [clock, setClock] = useState(0);
  const [cat, setCat] = useState<CatFilter>("all");
  const [sub, setSub] = useState<Sub | null>(null);
  // 장소 메뉴 아래 세부 줄(요리 종류·명단) 펼침: 칩을 누르면 펼치고, 켜진 칩을 다시 누르거나 하나 고르면 접음 (고른 분류는 그대로)
  const [subOpen, setSubOpen] = useState(false);
  const placeRow = useRef<HTMLDivElement>(null);
  const [kindPick, setKind] = useState<{ cat: CatFilter; id: string } | null>(null); // 요리 종류 칩: 고른 칸(먹거리·카페)에서만
  const kind = kindPick?.cat === cat ? kindPick.id : null;
  const [sel, setSel] = useState<Pin | null>(null);
  const [flying, setFlying] = useState(false); // 걸어보기에서 나는 중
  const [warp, setWarp] = useState<{ name: string; on: boolean } | null>(null); // 순간이동으로 가는 장소, on = 지금 지도 안에서 옮기느라 화면을 덮는 중
  const [walking, setWalking] = useState(false); // 디오라마 보기: 골목 걷기 (거리 높이 3인칭)
  const [streetLoad, setStreetLoad] = useState<number | null>(null); // 걸어보기 거리를 준비하는 중 0~1 (null = 다 됨)
  const [walkEdge, setWalkEdge] = useState<{ id: string; lat: number; lon: number; face: number; fly?: number } | null>(null); // 지도 끝 → 이웃 지역
  const walkNext = useRef<{ lat: number; lon: number; face?: number; look?: boolean; market?: boolean; fly?: number; over?: boolean } | null>(null); // 이어 걷기: 새 지역이 뜨면 이 자리에서 걷기 시작
  const [dist, setDist] = useState<{ id: string; place: { name: string; lat: number; lon: number }; night: boolean } | null>(null);
  const [tour, setTour] = useState<TourPlace[]>([]);
  const [shops, setShops] = useState<{ list: PublicMerchant[]; coupons: Coupon[] }>({ list: [], coupons: [] });
  const [events, setEvents] = useState<CultureEvent[]>([]);
  const [liveV, setLiveV] = useState<LiveVenue[]>([]);
  const [souv, setSouv] = useState<SouvenirShop[]>([]);
  const [mich, setMich] = useState<MichelinData>(NO_MICHELIN);
  const [legs, setLegs] = useState<LegacyData>({ ed: {}, items: [] });
  const [lps, setLps] = useState<LocalPicks>({ items: [], lists: {} });
  const [yts, setYts] = useState<Youtubers>({ creators: {}, items: [] });
  const [wvs, setWvs] = useState<WvItem[]>([]); // 위키보야주 먹을 곳 (TOP 10 점수에만)
  useEffect(() => {
    void loadWikivoyage().then((f) => setWvs(f.items.filter((w) => w.k === "eat" || w.k === "drink")));
  }, []);
  const [ytOpen, setYtOpen] = useState(false); // 유튜버 맛집 목록 패널
  const [bestIds, setBestIds] = useState<Set<string>>(() => new Set()); // 사용자가 고른 우수식당 (best.json)
  const [bestOpen, setBestOpen] = useState(false); // 종합평점 우수식당 목록 패널
  const [ytWho, setYtWho] = useState(""); // 고른 유튜버("" = 모두): 핀·목록을 같이 거름
  // 지도에 가게가 있는 유튜버만 칩으로
  const ytCreators = useMemo(() => Object.keys(yts.creators).filter((c) => yts.items.some((v) => v.area && v.v.some((x) => x.c === c))), [yts]);
  /** 핀 배지: 고른 유튜버 아이콘, 아니면 영상 유튜버가 하나일 때 그 아이콘, 여럿이면 📺 */
  const ytIcon = (v: YtVideo[]) => (ytWho && v.some((x) => x.c === ytWho) ? yts.creators[ytWho]?.icon : new Set(v.map((x) => x.c)).size === 1 ? yts.creators[v[0].c]?.icon : null) ?? "📺";
  const [cafes, setCafes] = useState<OsmCafe[]>([]);
  const [bars, setBars] = useState<BarSpot[]>([]);
  const [rests, setRests] = useState<OsmRestaurant[]>([]);
  const [fkinds, setFkinds] = useState<FoodKinds>({}); // 장소마다의 요리 종류 (foodkinds.json)
  const [hg, setHg] = useState<HgPark[]>([]);
  const [gTop, setGTop] = useState(false); // 구글 평점 맛집 패널
  const pendingSel = useRef<string | null>(null);
  const pendingYt = useRef<YtSpot | null>(null); // 유튜버 맛집 목록에서 고른 다른 지역의 가게
  const [stamps, setStamps] = useState<string[]>([]);
  const [dio, setDio] = useState<{ id: string; name: string; nameKo: string; night: boolean } | null>(null); // 카드의 '디오라마로 보기' 창
  const [stampLog, setStampLog] = useState<StampLogMap>({}); // 스탬프 찍은 때·곳 (내 정보에서 보기)
  const [panel, setPanel] = useState<"none" | "settings" | "areas" | "dex" | "events" | "avatar" | "account" | "wallet" | "community" | "report" | "search" | "hot" | "fest" | "plan" | "trail">("none");
  /** 회원·아바타 화면 열기: 탭 화면에선 내 정보 탭, 예전 화면·탭 없는 지도에선 지도 위 창 */
  const showMe = (what: "account" | "avatar") => (meRef.current ? meRef.current.open(what === "avatar" ? "look" : "account") : setPanel(what));
  // 도시 대형 축제 (예: 서울윈터페스티벌): 기간 중에만 칩·패널·지도 연출
  const [festToday] = useState(todayKST);
  const fest = useMemo(() => festivalNow(festToday), [festToday]);
  const festSpots = useMemo(() => (fest ? fest.spots.map((sp) => ({ sp, st: spotState(sp, festToday) })).filter((x) => !x.st.done) : []), [fest, festToday]);
  // 축제가 열리는 핀: 핀 id → 행사장 아이콘
  const festMark = useMemo(() => {
    const m = new Map<string, string>();
    for (const { sp, st } of festSpots) {
      if (!st.on.length) continue;
      if (sp.pin) m.set(sp.pin, sp.icon);
      for (const e of st.on) m.set(`e-${e.id}`, sp.icon);
    }
    return m;
  }, [festSpots]);
  const pendingPick = useRef<SearchHit | null>(null);
  const [recoverySent, setRecoverySent] = useState(false);
  const [acctHelp, setAcctHelp] = useState(false); // 내 정보를 '동네 정보 쓰기'로 열었는지
  const scaleBar = useRef<HTMLDivElement>(null);
  const scaleText = useRef<HTMLSpanElement>(null);
  const scaleLast = useRef("");
  // 지금 여기 제보 (버스킹·팝업·붐빔·영업 상태)
  const [reports, setReports] = useState<LiveReport[]>([]);
  const [reportXp, setReportXp] = useState(0);
  const [selReport, setSelReport] = useState<LiveReport | null>(null);
  const [nearLive, setNearLive] = useState<{ r: LiveReport; m: number } | null>(null);
  const [reportTick, setReportTick] = useState(0);
  const reportRefs = useRef(new Map<string, HTMLButtonElement>());
  const reportsRef = useRef<LiveReport[]>([]);
  const dismissedLive = useRef(new Set<number>());
  // 커뮤니티: 지도 위 모임·장소 글, 안 읽은 대화 수
  const [uid, setUid] = useState<string | null>(null);
  // 🔥 이 지역 인기 장소 (이번 주 좋아요 상위 5곳) — 핀에 불꽃 표시, 좋아요가 바뀌면 바로 갱신
  const [hotRank, setHotRank] = useState<Map<string, number>>(new Map());
  const [hotTick, setHotTick] = useState(0);
  const [commOpen, setCommOpen] = useState<CommunityOpen>({});
  const [unread, setUnread] = useState(0);
  const [social, setSocial] = useState<{ acts: Activity[]; posts: Post[] }>({ acts: [], posts: [] });
  const [socialTick, setSocialTick] = useState(0);
  const socialRefs = useRef(new Map<string, HTMLButtonElement>());
  const edgeRefs = useRef(new Map<string, HTMLButtonElement>());
  // 지역 고르기 연출 (서울 전체 → 그 지역으로 날아 들어가기) + 도착하면 3D 카메라도 하늘에서 내려옴
  const [fly, setFly] = useState<{ id: string; n: number } | null>(null);
  const diveNext = useRef(0); // 연출을 시작한 시각 (0이면 없음)
  const flyTo = (id: string) => {
    diveNext.current = id !== area.id ? Date.now() : 0;
    setFly({ id, n: Date.now() });
    setAreaId(id);
    setSel(null);
    setPanel("none");
  };
  const pinsLayerRef = useRef<HTMLDivElement>(null);
  // 서울시 실시간 도시데이터 (혼잡도·교통) — 지도에서 켜고 끌 수 있음
  const [cityOn, setCityOn] = useState(true);
  // 휴대폰 첫 화면: 실시간 혼잡·추천 코스 줄은 접어 두고 '코스 ▾' 칩으로 펼침 (지도를 덜 가리게). 장소 메뉴 줄은 접지 말 것
  const [row3Open, setRow3Open] = useState(false);
  // 오른쪽 메뉴 막대 펼침 (브라우저에 기억)
  const [ctlOpen, setCtlOpen] = useState(true);
  // 전체 메뉴 보이기·숨기기: 지도 빈 곳을 한 손가락으로 톡 누를 때마다 (네이버 지도처럼, 지역·검색·언어·나침반·☰은 남김)
  const [hudOn, setHudOn] = useState(true);
  const tapRef = useRef<() => void>(() => {});
  const failRef = useRef<() => void>(() => {});
  // 사용 안내·범례 (처음 한 번 자동으로)
  const [guide, setGuide] = useState<GuideTab | null>(null);
  const closeGuide = () => {
    setGuide(null);
    try {
      localStorage.setItem("kqm-guide-v1", "1");
    } catch {}
  };
  const toggleCtl = () => {
    if (!hudOn) {
      // 메뉴를 숨긴 상태에서 ☰을 누르면 메뉴를 모두 다시 보여 줌
      setHudOn(true);
      if (ctlOpen) return;
    }
    const v = !ctlOpen;
    setCtlOpen(v);
    setCtlPoke((n) => n + 1);
    try {
      localStorage.setItem("kqm-ctl", v ? "1" : "0");
    } catch {}
  };
  // 막대를 만지거나 그 위에 마우스가 있으면 5초를 다시 셈, 그동안 안 쓰면 접음 (기억해 둔 설정은 그대로)
  const [ctlPoke, setCtlPoke] = useState(0);
  const ctlPokeAt = useRef(0);
  const pokeCtl = () => {
    const now = performance.now();
    if (now - ctlPokeAt.current < 400) return; // 마우스 움직임마다 다시 그리지 않게
    ctlPokeAt.current = now;
    setCtlPoke((n) => n + 1);
  };
  const [city, setCity] = useState<CityItem[]>([]);
  const [selCity, setSelCity] = useState<string | null>(null);
  const cityRefs = useRef(new Map<string, HTMLButtonElement>());
  // 지도에 떨어진 쿠폰 (게임 아이템) · 내 쿠폰함
  const [drops, setDrops] = useState<DropItem[]>([]);
  const [wallet, setWallet] = useState<MyCoupon[]>([]);
  const [kept, setKept] = useState<KeptDrop[]>([]); // 걸어보기에서 가방에 담아 둔 쿠폰
  const [talking, setTalking] = useState(false); // 거리 사람과 이야기 중 (조작판을 잠깐 감춤)
  const [walkGoal, setWalkGoal] = useState<{ area: string; name: string; lat: number; lon: number } | null>(null); // 걸어보기 길잡이가 가리키는 곳
  const [picking, setPicking] = useState(false); // 쿠폰을 줍는 장면 (조작판을 잠깐 감춤)
  const [nearDrop, setNearDrop] = useState<DropItem | null>(null);
  const [demo, setDemo] = useState(false);
  const [demoLive, setDemoLive] = useState(false);
  const dropRefs = useRef(new Map<string, HTMLButtonElement>());
  const walletBtn = useRef<HTMLButtonElement>(null);
  const dropCycle = useRef(0);
  // 회원
  const [email, setEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const uidRef = useRef<string | null>(null);
  const tokenRef = useRef<string | undefined>(undefined);
  // 알림 (정보성 / 광고성 따로)
  const [push, setPush] = useState<PushPrefs>({ info: false, ads: false, adsNight: false });
  const [pushMsg, setPushMsg] = useState("");
  const [notices, setNotices] = useState<Notice[]>([]);
  const lookSaveTimer = useRef(0);
  // 내 아바타·위치
  const [look, setLook] = useState<AvatarLook | null>(null);
  const [meMode, setMeMode] = useState<"off" | "gps" | "traveler">("off");
  const [near, setNear] = useState<Pin | null>(null);
  // 도착 체크인: 최근 위치(이 기기 안에서만 씀, 저장 안 함)·체크인 날짜·근처 퀘스트 알림
  const [fix, setFix] = useState<MyFix | null>(null);
  const [checkins, setCheckins] = useState<Record<string, string>>({});
  const [questAlerts, setQuestAlerts] = useState(false);
  const [alertMsg, setAlertMsg] = useState("");
  const justStamped = useRef(new Set<string>());
  // 운영체제 권한 창 전에 띄우는 안내
  const [permAsk, setPermAsk] = useState<null | "loc" | "note">(null);
  const permNext = useRef<() => void>(() => {});
  const [online, setOnline] = useState(true);
  const [reminders, setReminders] = useState<Record<string, string>>({});
  const [neighbors, setNeighbors] = useState<Neighbor[]>([]);
  const watchRef = useRef<(() => void) | null>(null); // 위치 지켜보기 멈추는 함수
  const gpsRef = useRef<MyFix | null>(null);
  const firstFix = useRef(true);
  const focusMeAfterLoad = useRef(false);
  const meModeRef = useRef(meMode);
  const lastPub = useRef({ at: 0, cell: "" });
  const lastCell = useRef({ k: "", at: 0 });
  const seenCoupons = useRef(new Set<number>());
  const deepLink = useRef<{ shop: string; c: number } | null>(null);
  const meTagRef = useRef<HTMLDivElement>(null);
  const otherTagRefs = useRef(new Map<string, HTMLDivElement>());
  const toastTimer = useRef(0);
  const [foods, setFoods] = useState<Food[]>([]);
  const [eaten, setEaten] = useState<string[]>([]);
  const [dexAt, setDexAt] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [mapFail, setMapFail] = useState<keyof typeof MAP_FAIL | null>(null);
  // 메뉴 막대: 5초 동안 안 쓰면 접음
  useEffect(() => {
    if (!ctlOpen || loading) return; // 지도가 다 뜬 뒤부터 셈
    const id = window.setTimeout(() => setCtlOpen(false), 5000);
    return () => window.clearTimeout(id);
  }, [ctlOpen, ctlPoke, loading]);
  const [sample, setSample] = useState(false);
  const [toast, setToast] = useState("");

  const area = getArea(areaId);
  const cityShown = useMemo(() => (cityOn ? city.filter((x) => x.area === area.id || (x.lat != null && x.lon != null && inBbox(x as { lat: number; lon: number }, area.bbox))) : []), [city, cityOn, area.id, area.bbox]);
  // 한강공원 모이는 곳 배지: 공원 코드 → 실시간 붐빔 단계 (0 여유 ~ 3 붐빔)
  const crowdLv = useMemo(() => new Map(city.map((x) => [x.code, x] as const)), [city]);
  const night = dayF < 0.35;
  // 깔끔 디자인(새 탭 화면)에서는 밤에도 지도 위 메뉴와 카드가 흰 바탕. 지도에 바로 적은 글씨(출처·축척)만 밤 색
  const clean = useLook(!!me) === "clean", dark = night && !clean;
  // 날씨·미세먼지: 설정이 '자동'이면 받아 둔 예보에서 지금 시각 값을 씀 (이 지역 5km 칸의 초단기예보가 있으면 그것부터)
  const fc = useMemo(() => currentWeather(wx, clock ? new Date(clock) : undefined, area.city, area.bbox), [wx, clock, area.city, area.bbox]);
  // 지금과 다른 계절을 고르면 오늘 예보(기온·눈비)는 맞지 않으니 맑은 날로
  const realNow = useMemo(() => realSeason(clock ? new Date(clock) : undefined), [clock]);
  const otherSeason = settings.season !== "auto" && settings.season !== realNow ? settings.season : null, seasonShown = settings.season === "auto" ? realNow : settings.season;
  const weatherNow: Weather = settings.weather === "auto" ? (otherSeason ? "clear" : (fc?.weather ?? "clear")) : settings.weather;
  const dustNow = settings.dust >= 0 ? settings.dust : (fc?.dust ?? 1);
  // 이 지역 장소 + 이웃 지역 장소라도 이 지도 네모 안이면 함께 (종로·을지로처럼 겹친 지역)
  // 이 지역 퀘스트 = 이 지역 큐레이션 명소 (도착 체크인으로 스탬프)
  const questPlaces = useMemo(() => PLACES.filter((p) => p.area === areaId), [areaId]);
  const areaPlaces = useMemo(() => PLACES.filter((p) => p.area === area.id || inBbox(p, area.bbox)), [area.id, area.bbox]);
  const L: Locale = LOCALES.indexOf(locale) >= 0 ? locale : "en";
  // 앱 셸 잇기: 핀 → 탭에서 쓰는 장소 정보, 지역이 바뀌면 관광정보 탭도 따라감
  const pinPlace = (p: Pin): PlaceRef => ({ id: p.id, name: p.nameKo, area: areaId, lat: p.lat, lon: p.lon, food: isEat(p.cat), ext: !!p.kakao });
  const appRef = useRef(app);
  useEffect(() => {
    appRef.current = app;
  });
  useEffect(() => {
    appRef.current?.onArea?.(areaId);
  }, [areaId]);
  // ───────── 카카오 실시간 장소 (저장하지 않고 지금 지역을 보는 동안만 메모리에)
  const [kplaces, setKplaces] = useState<{ area: string; list: KPlace[] }>({ area: "", list: [] });
  const kFetched = useRef(new Set<string>());
  const kPickAfter = useRef<KPlace | null>(null);
  useEffect(() => {
    if (!kakaoOn() || loading) return;
    const qs = kakaoQueriesFor(cat).filter((q) => !kFetched.current.has(`${area.id}:${q.code ?? q.q}`));
    if (!qs.length) return;
    let stop = false;
    for (const q of qs) kFetched.current.add(`${area.id}:${q.code ?? q.q}`);
    void Promise.all(qs.map((q) => (q.code ? kakaoCategory(q.code, area.bbox, q.pages) : kakaoKeyword(q.q!, area.bbox, q.pages)).then((l) => (q.only ? l.filter((x) => x.cat === q.only) : l)))).then((res) => {
      if (stop) return;
      setKplaces((prev) => {
        const base = prev.area === area.id ? prev.list : [];
        const seen = new Set(base.map((x) => x.id));
        return { area: area.id, list: [...base, ...res.flat().filter((x) => !seen.has(x.id) && (seen.add(x.id), true))] };
      });
    });
    return () => {
      stop = true;
      for (const q of qs) kFetched.current.delete(`${area.id}:${q.code ?? q.q}`);
    };
  }, [cat, area.id, area.bbox, loading]);
  useEffect(() => {
    kFetched.current.clear(); // 다른 지역으로 가면 다시 실시간으로
  }, [area.id]);

  // 큐레이션 관광지가 먼저, 같은 자리(60m 이내)의 TourAPI 장소는 중복으로 보고 뺌
  const pins = useMemo<Pin[]>(() => {
    // 이 지역 것 + 이웃 지역 것이라도 이 지도 안에 들어오면 함께 보임
    const here = (x: { area?: string | null; lat?: number; lon?: number }) => x.area === area.id || (x.lat != null && x.lon != null && inBbox(x as { lat: number; lon: number }, area.bbox));
    const linked = new Set<string>(); // 큐레이션 명소와 이름이 똑같은 관광공사 장소 (좌표가 조금 달라도 같은 곳)
    const cur: Pin[] = areaPlaces.map((p) => {
      // 같은 자리의 관광공사 장소 (이름이 같으면 우선) → 상세 설명·VisitKorea 링크
      const near = tour.filter((t) => nearM(p, t) < 500); // 큰 궁궐은 대표 좌표가 수백 m 떨어지기도 함
      const key = p.name.ko.replace(/\s/g, "").split(/[·(]/)[0];
      const nk = (x: TourPlace) => (x.n.ko ?? "").replace(/\s/g, "").replace(/\(.*?\)/g, "");
      const t =
        near.find((x) => nk(x) === key || nk(x) === `서울${key}`) ??
        near.find((x) => x.c === p.cat && nk(x).includes(key)) ??
        near.find((x) => nearM(p, x) < 60 && x.c === p.cat);
      const same = near.find((x) => nk(x) === key || nk(x) === `서울${key}`);
      if (same) linked.add(same.id);
      return {
        id: p.id, cat: p.cat, lat: p.lat, lon: p.lon, name: p.name[L], nameKo: p.name.ko, desc: p.desc[L], curated: true, landmark: p.landmark, tier: p.tier,
        tourId: t?.id, enCid: t?.f?.en, also: p.also,
      };
    });
    // 서울 먹자골목 (직접 정리한 목록) — 관광공사에 같은 골목이 있으면 사진·상세 설명을 이어받음
    const streets = FOOD_STREETS.filter((f) => inBbox(f, area.bbox));
    const fs: Pin[] = streets.map((f) => {
      const t = f.tour ? tour.find((x) => x.id === f.tour) : undefined;
      return {
        id: f.id, cat: "food", lat: f.lat, lon: f.lon, name: f.name[L], nameKo: f.name.ko, desc: f.desc[L], curated: true, street: true,
        img: t?.img, addr: t ? pickName(t.a, L) : undefined, addrKo: t?.a.ko, tourId: f.tour, enCid: t?.f?.en,
      };
    });
    cur.push(...fs);
    const extra: Pin[] = tour
      // 큐레이션 명소와 이름이 같은 관광공사 장소는 (좌표가 수백 m 달라도) 한 번만 보이게
      .filter((t) => !areaPlaces.some((p) => nearM(p, t) < 60) && !linked.has(t.id) && !streets.some((f) => f.tour === t.id || nearM(f, t) < 40))
      .filter((t) => t.n[L] || t.n.en || (L !== "ko" && t.n.ko))
      .map((t) => {
        const street = !!t.s || FOOD_STREET.test(`${t.n.ko ?? ""} ${t.n.en ?? ""}`);
        // 관광공사는 공연장을 '문화시설'로 묶어 줌 → 이름이 공연장이면 공연·전시로
        const nm = `${t.n.ko ?? ""} ${t.n.en ?? ""}`;
        // 외국어판에만 있는 곳은 괄호 속 한글 이름으로 ('Always August Roasters (올웨이즈 어거스트 로스터스)')
        const inKo = t.n.ko || `${t.n.en ?? ""} ${t.n.ja ?? ""}`.match(/[(（]([^()（）]*[가-힣][^()（）]*)[)）]/)?.[1].trim();
        const ko = inKo && (t.n.ko || !/점$/.test(inKo)) ? inKo : undefined;
        const hallK = !street && t.c !== "food" && t.c !== "cafe" && t.c !== "shop" && isVenueName(nm) ? venueKind(nm) : null;
        return {
          id: t.id, cat: street ? "food" : hallK ? "show" : t.c, lat: t.lat, lon: t.lon, name: (L === "ko" && ko) || pickName(t.n, L), nameKo: ko || pickName(t.n, L),
          addr: pickName(t.a, L), addrKo: t.a.ko, img: t.img, tel: t.tel, curated: false, tourId: t.id, enCid: t.f?.en, street, fresh: newSince(t) ?? undefined,
          // 관광공사 '자연' 중 산·봉우리·탐방로 → 등산·하이킹 칩에도
          ...(t.c === "nature" && HIKE_NAME.test((t.n.ko ?? "").replace(/\s*\(.*?\)\s*$/, "").trim()) ? { also: ["hiking" as Category] } : {}),
          ...(hallK ? { icon: hallK === "live" ? LIVE_ICON.live : LIVE_ICON.theater, sub: hallK === "live" ? "live" : "stage", hallEvents: true } : {}),
        } as Pin;
      });
    // 미술관·박물관·공연장 (큰 핀) + 공연장 밖의 행사 (작은 핀)
    const venues: Pin[] = VENUES.filter(here).map((v) => ({
      id: `v-${v.id}`, cat: "show", lat: v.lat, lon: v.lon, name: v.name[L], nameKo: v.name.ko, curated: true, icon: VENUE_ICON[v.kind], venue: v.id, landmark: v.landmark, tier: v.tier,
      ...(v.kind === "concert" ? { sub: "live" as Sub } : v.kind === "theater" ? { sub: "stage" as Sub } : {}),
      also: v.kind === "museum" || v.kind === "gallery" ? ["culture" as Category] : undefined,
    }));
    // 인디고·OSM·블로그에서 모은 공연장·클럽 (관광공사·큐레이션에 이미 있는 곳은 그쪽에 정보만 더함)
    const halls: Pin[] = [];
    for (const v of liveV.filter(here)) {
      const vk = v.n.ko || pickName(v.n, L);
      const twin = [...cur, ...venues, ...extra].find((p) => nearM(p, v) < 120 && (sameName(p.nameKo, vk) || (v.n.en ? sameName(p.name, v.n.en) : false)));
      if (twin) {
        twin.hall = v;
        twin.cat = "show";
        twin.sub = liveSub(v.k);
        twin.icon = twin.venue ? twin.icon : LIVE_ICON[v.k];
        if (!twin.desc && v.d) twin.desc = pickName(v.d, L);
        continue;
      }
      halls.push({
        id: v.id, cat: "show", lat: v.lat, lon: v.lon, name: pickName(v.n, L), nameKo: vk, desc: v.d ? pickName(v.d, L) : undefined, addr: v.addr,
        curated: !!v.d, icon: LIVE_ICON[v.k], sub: liveSub(v.k), hall: v, hallEvents: v.k !== "club",
      });
    }
    // 기념품 가게 (OpenStreetMap + 직접 고른 곳) — 이미 있는 장소면 그 핀을 기념품샵 칩에도
    const gifts: Pin[] = [];
    for (const g of souv.filter(here)) {
      const gk = g.n.ko || pickName(g.n, L);
      // 'Museum Shop'·'기념품점'처럼 이름이 일반적이면 가까운 박물관·궁(굿즈샵 정보가 있는 곳) 안의 가게로 봄
      const generic = /^(museum\s?shop|gift\s?shop|souvenir\s?shop|뮤지엄\s?[샵숍]|기념품\s?(점|가게|샵|숍)?)$/i.test(gk.trim());
      const twin = [...cur, ...venues, ...extra, ...halls].find(
        (p) => (nearM(p, g) < 120 && (sameName(p.nameKo, gk) || (g.n.en ? sameName(p.name, g.n.en) : false))) || (generic && nearM(p, g) < 250 && !!goodsFor(p.nameKo)),
      );
      if (twin) {
        if (!twin.also?.includes("souvenir") && twin.cat !== "souvenir") twin.also = [...(twin.also ?? []), "souvenir"];
        if (!twin.desc && g.d) twin.desc = pickName(g.d, L);
        continue;
      }
      gifts.push({
        id: g.id, cat: "souvenir", lat: g.lat, lon: g.lon, name: pickName(g.n, L), nameKo: gk, desc: g.d ? pickName(g.d, L) : undefined, addr: g.addr,
        curated: !!g.d, osmShop: !g.d,
      });
    }
    // 미쉐린 스타·빕 구르망 — 이미 있는 식당 핀이면 표시만 더하고, 없으면 새 핀
    const [bs, bw, bn, be] = area.bbox;
    const michs: Pin[] = [];
    for (const m of mich.items.filter((x) => x.lat >= bs && x.lat <= bn && x.lon >= bw && x.lon <= be)) {
      const info = { g: m.g, line: michLine(m, mich.edition, L), run: careerYears(m.h, mich.years[m.city ?? "seoul"]) };
      const twin = [...cur, ...extra, ...halls].find((p) => nearM(p, m) < 80 && (sameName(p.nameKo, m.n.ko) || sameName(p.name, m.n.en)));
      if (twin) {
        twin.mich = { ...info, own: false };
        continue;
      }
      michs.push({ id: m.id, cat: "food", lat: m.lat, lon: m.lon, name: L === "ko" ? m.n.ko : m.n.en, nameKo: m.n.ko, curated: false, mich: { ...info, own: true } });
    }
    // 백년가게·서울미래유산 — 이미 있는 핀이면 배지만 더하고, 없으면 새 핀
    const legPins: Pin[] = [];
    for (const m of legs.items.filter((x) => x.lat >= bs && x.lat <= bn && x.lon >= bw && x.lon <= be)) {
      const info = { k: LEGACY_ORDER.filter((k) => m.k.includes(k)), y: m.y, cu: m.cu, d: m.d };
      const twin = [...cur, ...extra, ...halls, ...michs].find((p) => nearM(p, m) < 80 && (sameName(p.nameKo, m.n.ko) || sameName(p.name, m.n.en)));
      if (twin) {
        twin.legacy = { ...info, own: false };
        if (m.cat === "cafe" && twin.cat === "food" && !twin.street && !twin.mich) twin.cat = "cafe";
        continue;
      }
      legPins.push({ id: m.id, cat: m.cat, lat: m.lat, lon: m.lon, name: L === "ko" ? m.n.ko : m.n.en, nameKo: m.n.ko, curated: false, legacy: { ...info, own: true } });
    }
    // 카페 (OpenStreetMap) — 이미 있는 장소면 그 핀을 카페로, 없으면 새 핀
    const cafePins: Pin[] = [];
    for (const c of cafes.filter(here)) {
      const ck = c.n.ko || pickName(c.n, L);
      const twin = [...cur, ...extra, ...michs, ...legPins].find((p) => nearM(p, c) < 60 && (sameName(p.nameKo, ck) || (c.n.en ? sameName(p.name, c.n.en) : false)));
      if (twin) {
        if (twin.cat === "food" && !twin.street && !twin.mich) twin.cat = "cafe";
        continue;
      }
      cafePins.push({ id: c.id, cat: "cafe", lat: c.lat, lon: c.lon, name: pickName(c.n, L), nameKo: ck, addr: c.addr, curated: false, osmShop: true });
    }
    // 식당 (OpenStreetMap) — 관광공사·미쉐린·큐레이션에 이미 있는 곳은 빼고 새 핀
    const restPins: Pin[] = [];
    for (const r of rests.filter(here)) {
      const rk = r.n.ko || pickName(r.n, L);
      const twin = [...cur, ...extra, ...michs, ...legPins, ...cafePins, ...restPins].find((p) => nearM(p, r) < 60 && (sameName(p.nameKo, rk) || (r.n.en ? sameName(p.name, r.n.en) : false)));
      if (twin) continue;
      restPins.push({ id: r.id, cat: "food", lat: r.lat, lon: r.lon, name: pickName(r.n, L), nameKo: rk, addr: r.addr, curated: false, osmShop: true });
    }
    // 술집·바 (OpenStreetMap·상가정보) — 라이브 클럽·식당으로 이미 있는 곳은 그 핀을 술집 칩에도
    const barPins: Pin[] = [];
    for (const b of bars.filter(here)) {
      const bk = b.n.ko || pickName(b.n, L);
      const twin = [...cur, ...extra, ...halls, ...michs, ...legPins, ...cafePins, ...restPins, ...barPins].find((p) => p.id === b.id || (nearM(p, b) < 60 && (sameName(p.nameKo, bk) || (b.n.en ? sameName(p.name, b.n.en) : false))));
      if (twin) {
        if (!twin.also?.includes("bar") && twin.cat !== "bar") twin.also = [...(twin.also ?? []), "bar"];
        if (twin.cat === "show") twin.fk = b.k.split(",");
        continue;
      }
      barPins.push({ id: b.id, cat: "bar", lat: b.lat, lon: b.lon, name: pickName(b.n, L), nameKo: bk, addr: b.addr, curated: false, osmShop: true });
    }
    // 현지인 추천 — 같은 핀(아이디·이름)이면 표시만 더하고, 없으면 새 핀
    const localPins: Pin[] = [];
    for (const m of lps.items.filter((x) => x.lat >= bs && x.lat <= bn && x.lon >= bw && x.lon <= be)) {
      const info = { p: m.p, c: m.c, loc: m.loc, src: m.src, l: m.l, area: m.area };
      const all = [...cur, ...extra, ...michs, ...legPins, ...cafePins, ...restPins];
      const twin = all.find((p) => p.id === m.id) ?? all.find((p) => nearM(p, m) < 80 && (sameName(p.nameKo, m.n.ko) || (m.n.en ? sameName(p.name, m.n.en) : false)));
      if (twin) {
        twin.local = { ...info, own: false };
        continue;
      }
      localPins.push({ id: `lp-${m.id}`, cat: "food", lat: m.lat, lon: m.lon, name: L === "ko" ? m.n.ko : m.n.en || m.n.ko, nameKo: m.n.ko, curated: false, local: { ...info, own: true } });
    }
    // 유튜버 맛집 — 우리 지도에 이미 있는 곳(아이디·이름)이면 📺 배지만, 없으면 새 핀
    const ytPins: Pin[] = [];
    for (const m of yts.items.filter((x) => x.lat >= bs && x.lat <= bn && x.lon >= bw && x.lon <= be)) {
      const all = [...cur, ...extra, ...michs, ...legPins, ...cafePins, ...restPins, ...localPins];
      const twin = (m.pin ? all.find((p) => p.id === m.pin || p.id === `lp-${m.pin}`) : undefined) ?? all.find((p) => nearM(p, m) < 80 && (sameName(p.nameKo, m.n.ko) || (m.n.en ? sameName(p.name, m.n.en) : false)));
      if (twin) {
        twin.yt = { v: m.v, own: false };
        if (m.cat === "cafe" && twin.cat === "food" && !twin.street && !twin.mich) twin.cat = "cafe";
        continue;
      }
      ytPins.push({ id: ytPinId(m), cat: m.cat, lat: m.lat, lon: m.lon, name: L === "ko" ? m.n.ko : m.n.en || m.n.ko, nameKo: m.n.ko, addr: m.addr, curated: false, yt: { v: m.v, own: true } });
    }
    // 예전 미쉐린 — 이미 있는 핀에만 이력을 더함 (지금 명단이 아니니 새 핀·배지는 없음)
    for (const m of mich.past.filter(here)) {
      const twin = [...cur, ...extra, ...legPins, ...cafePins, ...restPins, ...localPins, ...ytPins].find((p) => !p.mich && nearM(p, m) < 80 && (sameName(p.nameKo, m.n.ko) || sameName(p.name, m.n.en)));
      if (twin) twin.michPast = { line: [michGuide(m.city, L), m.cu?.[L === "ko" ? 0 : 1]].filter(Boolean).join(" · "), run: careerYears(m.h, mich.years[m.city ?? "seoul"]) };
    }
    // 한강공원: 사람이 많이 모이는 곳(공원 실시간 붐빔 배지) + 공원 안 편의점
    const hgPins: Pin[] = [];
    for (const k of hg) {
      const park = pickName(k.n, L);
      for (const h of k.hot.filter(here)) {
        const hk = h.n.ko || pickName(h.n, L);
        const twin = [...cur, ...extra].find((p) => nearM(p, h) < 150 && sameName(p.nameKo, hk));
        if (twin) {
          twin.crowd = { code: k.code, park };
          continue;
        }
        hgPins.push({ id: h.id, cat: "nature", also: ["outdoor"], lat: h.lat, lon: h.lon, name: pickName(h.n, L), nameKo: hk, desc: h.d ? pickName(h.d, L) : undefined, curated: true, icon: "👥", crowd: { code: k.code, park } });
      }
      for (const c of k.cvs.filter(here)) {
        hgPins.push({ id: c.id, cat: "service", lat: c.lat, lon: c.lon, name: pickName(c.n, L) || "🏪", nameKo: c.n.ko || "", curated: false, icon: "🏪", osmShop: true, cvs: { hours: c.hours, park } });
      }
    }
    const hallPos = [...halls, ...extra.filter((p) => p.hallEvents)];
    const today = todayKST();
    // 끝난 행사는 지우지 않고 30일 동안 흐린 '종료' 핀으로 (목록은 공연·축제 패널의 '지난 행사' 탭에 60일)
    const endedFrom = new Date(Date.parse(today) - 30 * 864e5).toISOString().slice(0, 10);
    const evs: Pin[] = events
      .filter((e) => here(e) && !e.venue && e.lat && e.lon && e.e >= endedFrom)
      .filter((e) => !hallPos.some((h) => nearM(h, { lat: e.lat!, lon: e.lon! }) < 35)) // 공연장 핀 안에서 일정으로 보여 줌
      .map((e) => ({
        id: `e-${e.id}`, cat: "show", lat: e.lat!, lon: e.lon!, name: e.t[L] || e.t.en || e.t.ko || "", nameKo: e.t.ko || "", img: e.img, curated: false,
        icon: e.type === "festival" ? "🎉" : "🎫", event: e, ended: e.e < today,
      }));
    // 가맹점은 업종으로 바로 판별
    const bizSub = new Map<string, Sub>(
      shops.list
        .filter((m) => m.category === "market" || m.category === "supermarket")
        .map((m) => [`m-${m.id}`, m.category === "market" ? "market" : "mart"] as [string, Sub]),
    );
    const biz: Pin[] = shops.list.map((m) => ({
      id: `m-${m.id}`, cat: BIZ_TO_CAT[m.category] ?? "service", lat: m.lat, lon: m.lon,
      name: pickName(m.name, L) || "", nameKo: m.name.ko || pickName(m.name, L) || "", desc: pickName(m.description, L) || undefined,
      addr: m.address ?? undefined, tel: m.phone ?? undefined, curated: false, icon: BIZ_ICON[m.category],
      biz: { adsOk: m.ads_ok, coupons: m.ads_ok ? shops.coupons.filter((c) => c.merchant_id === m.id) : [] },
    }));
    // 카카오에서 찾은 곳 중 이미 있는 장소(이름이 같거나 80m 안에 비슷한 이름)는 뺌
    const nk = (x: string) => x.replace(/\s|\(.*?\)/g, "").toLowerCase();
    const known = [...cur, ...venues, ...extra, ...halls, ...gifts, ...michs, ...legPins, ...cafePins, ...restPins, ...localPins, ...ytPins, ...hgPins];
    const kak: Pin[] = (kplaces.area === area.id ? kplaces.list : [])
      .filter((k) => {
        const n = nk(k.name);
        return !known.some((p) => {
          const m = nk(p.nameKo);
          return m === n || (nearM(p, k) < 80 && (m.includes(n) || n.includes(m)));
        });
      })
      .map((k) => {
        const street = FOOD_STREET.test(k.name) || /먹자골목|음식거리|음식문화거리/.test(k.kcat);
        return {
          id: k.id, cat: street ? "food" : k.cat, lat: k.lat, lon: k.lon, name: k.name, nameKo: k.name, addr: k.addr, tel: k.phone || undefined,
          curated: false, kakao: k.url, kcat: k.kcat, street, ...(k.kcat === "전통시장" ? { sub: "market" as Sub } : {}),
          ...(k.cat === "show" ? { sub: (/클럽|나이트/.test(k.kcat) ? "club" : /라이브|재즈/.test(k.kcat) ? "live" : "stage") as Sub, icon: /클럽|나이트/.test(k.kcat) ? LIVE_ICON.club : /라이브|재즈/.test(k.kcat) ? LIVE_ICON.live : LIVE_ICON.theater } : {}),
        };
      });
    const out = [...cur, ...venues, ...extra, ...halls, ...gifts, ...michs, ...legPins, ...cafePins, ...restPins, ...barPins, ...localPins, ...ytPins, ...hgPins, ...evs, ...biz, ...kak].map((p) => {
      let q = p;
      if (!q.sub) {
        const sb2 = q.id.startsWith("m-") ? bizSub.get(q.id) : subOf(q.name, q.nameKo);
        if (sb2) q = { ...q, sub: sb2 };
      }
      // 박물관·공연장·궁 안의 굿즈샵 → 기념품샵 칩에도 / 이름이 기념품 가게인 쇼핑 장소 → 기념품샵으로
      // 카페는 식당과 따로 (먹자골목·미쉐린·가맹점은 그대로)
      // 요리 종류를 아는 곳은 그것으로 식당·카페를 가르고 핀 그림도 요리로, 모르면 이름으로
      const fk = isEat(q.cat) && !q.event ? (fkinds[q.id] ?? fkinds[q.id.replace(/^lp-/, "")]) : undefined;
      if (fk) {
        const fixed = q.street || q.mich || q.legacy || q.biz, kc = catOfKind(fk[0]);
        if (fixed && kc === "bar" && q.cat !== "bar" && !q.also?.includes("bar")) q = { ...q, also: [...(q.also ?? []), "bar"] };
        q = { ...q, fk, cat: fixed ? q.cat : kc, icon: q.icon ?? (q.street ? undefined : kindIcon(fk[0])) };
      } else if (q.cat === "food" && !q.street && !q.mich && !q.legacy && !q.biz && (CAFE_NAME.test(q.nameKo) || CAFE_NAME.test(q.name))) q = { ...q, cat: "cafe" };
      const gd = goodsFor(q.nameKo);
      if (gd) q = { ...q, goods: gd, also: q.also?.includes("souvenir") ? q.also : [...(q.also ?? []), "souvenir"] };
      else if (q.cat === "shop" && !q.biz && (SOUVENIR_NAME.test(q.nameKo) || SOUVENIR_NAME.test(q.name))) q = { ...q, cat: "souvenir" };
      return q;
    });
    // 지역 맛집 TOP 10 (👑)·종합평점 우수식당 (💎): 지도 안 먹거리를 공개 자료 점수로, 우수식당에는 사용자가 고른 곳도
    const { top, best } = rankTop(out, wvs.filter((w) => inBbox(w, area.bbox)));
    for (const p of out) if (p.cat === "food" && !p.event && !p.biz && !p.street && !best.has(p.id) && (bestIds.has(p.id) || bestIds.has(p.id.replace(/^(lp|yt)-/, "")))) best.set(p.id, { v: 0, why: [] });
    return top.size || best.size ? out.map((p) => (top.has(p.id) || best.has(p.id) ? { ...p, top: top.get(p.id), best: best.get(p.id) } : p)) : out;
  }, [areaPlaces, tour, events, shops, area.id, area.bbox, L, kplaces, liveV, souv, mich, legs, lps, yts, cafes, rests, bars, hg, wvs, fkinds, bestIds]);
  // ───────── 추천 코스 (id는 지역마다 달라서 지역을 바꾸면 자연히 꺼짐)
  const [kto, setKto] = useState<AnyCourse[]>([]);
  useEffect(() => {
    void loadKtoCourses().then(setKto);
  }, []);
  // 찜한 곳 (이 기기에만) → 같은 지역에 2곳 이상이면 '내 코스'
  const [saved, setSaved] = useState<Saved[]>([]);
  useEffect(() => {
    /* eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장소는 마운트 후에만 */
    setSaved(loadSaved());
  }, []);
  const updateSaved = (f: (l: Saved[]) => Saved[]) =>
    setSaved((l) => {
      const n = f(l);
      storeSaved(n);
      return n;
    });
  const [reorder, setReorder] = useState(false);
  // 앱 셸(퀘스트 덱·오늘 일정)에서 넘겨준 코스 — 저장하지 않고 이번 방문 동안만
  const [extCourse, setExtCourse] = useState<AnyCourse | null>(null);
  const routeReq = useRef<string | null>(null);
  const areaCourses = useMemo<AnyCourse[]>(() => {
    const mine = saved.filter((x) => x.area === area.id);
    return [
      ...(extCourse && extCourse.area === area.id ? [extCourse] : []),
      ...(mine.length >= 2
        ? [{ id: `mine-${area.id}`, area: area.id, emoji: "❤️", kind: "mine" as const, name: { ko: "내 코스", en: "My route", zh: "我的路线", ja: "マイコース" }, stops: mine.map((x) => ({ id: x.id, lat: x.lat, lon: x.lon, name: { ko: x.nameKo, [L]: x.name }, stay: 30 })) }]
        : []),
      ...COURSES.filter((c) => c.area === area.id).map(fromCurated),
      ...kto.filter((c) => c.area === area.id).slice(0, 6),
    ];
  }, [area.id, kto, saved, L, extCourse]);
  const [course, setCourse] = useState<string | null>(null);
  const cur = areaCourses.find((c) => c.id === course) ?? null;
  const curStops = useMemo(() => cur?.stops ?? [], [cur]);
  const stepOf = useMemo(() => new Map(curStops.map((st, i) => [st.id, i + 1])), [curStops]);
  const inCat = useCallback(
    (p: Pin) =>
      (sub ? (sub === "top" ? !!p.top : sub === "best" ? !!p.best : sub === "yt" ? !!p.yt && (!ytWho || p.yt.v.some((x) => x.c === ytWho)) && (cat !== "cafe" || p.cat === "cafe") : sub === "local" ? !!p.local : sub === "mich" ? !!p.mich : sub === "worth" ? !!(p.mich || p.legacy) && (cat !== "cafe" || p.cat === "cafe") : sub === "h100" || sub === "heri" || sub === "t100" || sub === "d50" || sub === "a50" || sub === "vj" || sub === "jhy" || sub === "jmo" ? !!p.legacy?.k.includes(sub) && (cat !== "cafe" || p.cat === "cafe") : p.sub === sub) : cat === "all" || (cat === "must" ? p.tier === 1 : cat === "market" ? p.sub === "market" || !!p.street : p.cat === cat || !!p.also?.includes(cat))),
    [cat, sub, ytWho],
  );
  const hasBest = useMemo(() => pins.some((p) => p.best), [pins]);
  const bestList = useMemo(() => pins.filter((p) => p.best && (!kind || hasKind(p.fk, kind))).sort((a, b) => b.best!.v - a.best!.v || b.best!.why.length - a.best!.why.length || a.name.localeCompare(b.name, L)).map((p) => ({ id: p.id, name: p.name, fk: p.fk, best: p.best! })), [pins, kind, L]);
  const kindList = useMemo(() => (isEat(cat) ? pins.filter((p) => p.fk && inCat(p)).map((p) => p.fk!) : []), [pins, cat, inCat]);
  // 지금 켠 장소 칩에 펼칠 세부 줄이 있나, 접었을 때 칩에 이어 쓸 고른 분류 ('먹거리 · 한식 ▾')
  const hasSubRows = useMemo(() => !!SUB_OF[cat] || (isEat(cat) && (!!kind || subKinds(kindList, null, cat).length > 0)), [cat, kind, kindList]);
  const picked = [kind && kindName(kind, L), sub === "yt" && ytWho ? creatorName(yts, ytWho, L).split(" · ")[0] : sub && t(SUB_LABEL[sub])].filter(Boolean).join(" · ");
  // 켜진 칩의 글이 길어져 오른쪽으로 넘치면 보이는 데까지 밀어 줌
  useEffect(() => {
    const row = placeRow.current;
    const on = row?.querySelector<HTMLElement>(`.${s.on}`);
    if (!row || !on) return;
    const over = on.offsetLeft + on.offsetWidth + 6 - (row.scrollLeft + row.clientWidth);
    if (over > 0) row.scrollLeft += over;
    if (on.offsetLeft - 6 < row.scrollLeft) row.scrollLeft = on.offsetLeft - 6;
  }, [cat, picked, hasSubRows]);
  const visible = useMemo(() => {
    // 고른 칩에 드는 핀 → 요리 종류를 골랐으면 그 요리만 (칩의 곳 수는 요리로 거르기 전의 것으로)
    const v = pins.filter((p) => stepOf.has(p.id) || (inCat(p) && (!kind || hasKind(p.fk, kind))));
    // 겹칠 때 남길 순서: 큐레이션 → 사진 있는 곳 → 나머지
    return v.sort((a, b) => Number(stepOf.has(b.id)) - Number(stepOf.has(a.id)) || (hotRank.get(a.id) ?? hotRank.get(a.hall?.id ?? "") ?? 9) - (hotRank.get(b.id) ?? hotRank.get(b.hall?.id ?? "") ?? 9) || (a.tier ?? 9) - (b.tier ?? 9) || (a.top?.r ?? 99) - (b.top?.r ?? 99) || Number(b.curated) - Number(a.curated) || Number(!!b.street) - Number(!!a.street) || Number(!!b.img) - Number(!!a.img));
  }, [pins, inCat, kind, stepOf, hotRank]);
  // 커뮤니티 이야기가 있는 핀: 이름표 옆 💬 수 (앱 셸에서만)
  const postCount = app?.postCount;
  const talkN = useMemo(() => {
    const m = new Map<string, number>();
    if (!postCount) return m;
    for (const p of visible) {
      const n = postCount({ id: p.id, name: p.nameKo, area: areaId, lat: p.lat, lon: p.lon });
      if (n) m.set(p.id, n);
    }
    return m;
  }, [visible, postCount, areaId]);
  const xp = stamps.length * 50 + eaten.length * 30 + reportXp;
  const level = Math.floor(xp / 100) + 1;

  // 저장된 설정·진행 상황, URL의 지역 불러오기
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- 브라우저 저장소는 마운트 후에만 읽을 수 있음 */
    {
      // 디오라마 보기(실사 화풍)가 새 기본: 예전에 저장된 설정도 한 번은 디오라마로 바꿔 보여 줌 (설정에서 되돌릴 수 있음)
      const st = load<Settings & { styleV?: number; viewV?: number }>("kqm-settings", DEFAULTS);
      if (st.viewV !== 1) {
        const next = { ...DEFAULTS, ...st, view: "dio" as ViewMode, style: "real" as Style, styleV: 2, viewV: 1 };
        save("kqm-settings", next);
        setSettings(next);
      } else setSettings({ ...DEFAULTS, ...st, view: st.view === "mini" ? "dio" : st.view }); // 미니어처 보기는 없앰 → 디오라마
    }
    try {
      if (localStorage.getItem("kqm-citylive") === "0") setCityOn(false);
      if (localStorage.getItem("kqm-ctl") === "0") setCtlOpen(false);
      if (!localStorage.getItem("kqm-guide-v1") && !introBusy()) setGuide("how");
    } catch {}
    const prog = load<{ ids: string[]; foods: string[] }>("kqm-progress", { ids: [], foods: [] });
    setStamps(prog.ids);
    setStampLog(loadStampLog());
    setEaten(prog.foods);
    setCheckins(loadCheckins());
    setReminders(loadReminders());
    setOnline(navigator.onLine !== false);
    try {
      setQuestAlerts(localStorage.getItem("kqm-alerts") === "1");
    } catch {}
    const sp = new URLSearchParams(window.location.search);
    const pinQ = sp.get("pin");
    if (pinQ) pendingSel.current = pinQ; // 알림을 눌러 들어왔을 때
    const shop = sp.get("shop");
    if (shop) deepLink.current = { shop, c: Number(sp.get("c")) || 0 }; // 쿠폰 알림에서 열었을 때
    if (sp.get("demo") === "drops") setDemo(true);
    if (sp.get("demo") === "live") setDemoLive(true);
    const q = sp.get("area");
    if (q && AREAS.some((a) => a.id === q)) setAreaId(q);
    setLook(loadLook());
    setKept(loadKept());
    setPush(loadPrefs());
    loadFoods().then(setFoods);
    loadWeather().then(setWx);
    const offWx = everyVisible(() => void loadWeather(true).then((d) => d && setWx(d)), 1800_000); // 켜 둔 채로도 눈·비가 시작되면 따라가게
    /* eslint-enable react-hooks/set-state-in-effect */
    const id = window.setInterval(() => setClock(Date.now()), 10 * 60 * 1000); // 10분마다 예보 시각 갱신
    return () => {
      window.clearInterval(id);
      offWx();
    };
  }, []);

  // 로그인 상태: 로그인하면 계정의 아바타·스탬프를 이 기기와 합침
  useEffect(() => {
    let off: (() => void) | undefined;
    let dead = false;
    watchSession(async (sess) => {
      if (dead) return;
      const uid = sess?.user.id ?? null;
      tokenRef.current = sess?.access_token;
      if (uid === uidRef.current) return;
      uidRef.current = uid;
      setUid(uid);
      setEmail(sess?.user.email ?? null);
      if (!uid) {
        setProfile(null);
        return;
      }
      const prof = await loadProfile(uid);
      if (!prof || dead) return;
      const localLook = loadLook();
      const localProg = load<{ ids: string[]; foods: string[] }>("kqm-progress", { ids: [], foods: [] });
      const ids = [...new Set([...prof.stamps, ...localProg.ids])];
      const foodsAll = [...new Set([...prof.foods, ...localProg.foods])];
      setStamps(ids);
      setEaten(foodsAll);
      save("kqm-progress", { ids, foods: foodsAll });
      // 스탬프 기록: 이 기기 것과 계정 것을 합쳐 양쪽에 (다른 기기에서도 '내 스탬프')
      const logAll = mergeStampLog(prof.stamp_log, loadStampLog());
      saveStampLog(logAll);
      setStampLog(logAll);
      const patch: Partial<Profile> = {};
      if (Object.keys(logAll).some((k) => prof.stamp_log[k]?.at !== logAll[k].at)) patch.stamp_log = logAll;
      if (ids.length !== prof.stamps.length || foodsAll.length !== prof.foods.length) Object.assign(patch, { stamps: ids, foods: foodsAll });
      if (prof.look) {
        setLook(prof.look);
        saveLook(prof.look);
      } else if (localLook) patch.look = localLook;
      // 내 여행 스타일: 계정 것이 먼저, 없으면 이 기기에서 고른 것이나 가입 때 고른 취향을 계정에
      const ts = cleanStyle(prof.prefs.travel) ?? loadStyle() ?? styleFromSignup(prof.prefs);
      if (ts) saveStyle(ts);
      if (ts && !prof.prefs.travel) patch.prefs = { ...prof.prefs, travel: ts };
      if (Object.keys(patch).length) void saveProfile(uid, patch);
      setProfile({ ...prof, ...patch });
      // 가입 때 고른 위치 설정을 이 기기에도 (다른 기기에서 로그인해도 같게)
      const lp: Partial<Settings> = {};
      if (typeof prof.prefs.location === "boolean") lp.autoLoc = prof.prefs.location;
      if (typeof prof.prefs.share === "boolean") lp.share = prof.prefs.share;
      if (Object.keys(lp).length) setSettings((st) => ({ ...st, ...lp }));
      // 처음 가입했으면 내 정보부터
      if (!prof.nickname) showMe("account");
    })
      .then((u) => {
        if (dead) u();
        else off = u;
      })
      .catch(() => {
        /* 로그인 서버에 못 닿아도 지도는 그대로 */
      });
    return () => {
      dead = true;
      off?.();
    };
  }, []);

  // 3D 엔진 생성 (three.js는 브라우저에서만 불러옴)
  useEffect(() => {
    let disposed = false;
    import("./map/SceneController").then(({ SceneController }) => {
      if (disposed || !hostRef.current) return;
      let c: InstanceType<typeof SceneController>;
      try {
        c = new SceneController(hostRef.current);
      } catch {
        return setMapFail("gl");
      }
      c.onWalk = (on) => {
        setWalking(on);
        setHudOn(true); // 걷기를 시작하거나 마치면 메뉴는 보이는 채로
      };
      c.onStreetLoad = setStreetLoad;
      c.onStreetFail = () => failRef.current();
      c.onWalkEdge = (p, cur) => {
        const nb = p ? AREAS.find((a) => a.id !== cur && inBbox(p, a.bbox)) : undefined;
        setWalkEdge(p && nb ? { id: nb.id, lat: p.lat, lon: p.lon, face: p.face, fly: p.fly } : null);
      };
      c.onFly = setFlying;
      c.onWarp = (on) => setWarp((w) => (w && w.on !== on ? { ...w, on } : w));
      c.onDaylight = (d) => setDayF((prev) => (Math.abs(prev - d) > 0.05 ? d : prev));
      c.onTap = () => tapRef.current();
      c.onBearing = (deg) => {
        if (compassRef.current) compassRef.current.style.transform = `rotate(${deg}deg)`;
      };
      c.onFrame = () => {
        const near = c.zoomMeters < 650;
        const taken: [number, number][] = [];
        // 내 아바타 자리는 비워 둠 (일반 핀이 아바타를 가리지 않게)
        const meA = c.getAnchor("me");
        const meS = meA && c.project(meA);
        if (meS) for (let k = 0; k <= 3; k++) taken.push([meS.x, meS.y + k * 22]);
        const selId = selRef.current;
        const shown: { p: Pin; el: HTMLElement; x: number; y: number }[] = [];
        // 걸어보기에서 나는 동안: 멀리 있는 이름난 곳까지 보여 주되(골라서 순간이동), 가까운 핀을 먼저 놓고 겹치면 숨김
        const up = !!c.flyState, late: Pin[] = [];
        const put = (p: Pin, far: boolean) => {
          const el = pinRefs.current.get(p.id);
          const a = c.getAnchor(p.id);
          if (!el || !a) return;
          const sc = c.project(a, far);
          if (!sc && up && !far && p.curated) return void late.push(p);
          // 핀끼리 겹치면 우선순위가 낮은 쪽을 숨김 (큐레이션·선택한 핀은 항상 표시)
          // 멀리서 볼 땐 간격을 넓히고 일반 핀 수를 제한해 지도가 덮이지 않게
          const gap = up ? 46 : near ? 34 : 58;
          const free = p.id === selId || (!up && (p.curated || p.street));
          const clash = sc && !free && (taken.some(([x, y]) => Math.abs(x - sc.x) < gap && Math.abs(y - sc.y) < gap * 0.8) || (!near && taken.length >= 45));
          if (!sc || clash) {
            el.style.visibility = "hidden";
            return;
          }
          taken.push([sc.x, sc.y]);
          el.style.visibility = "visible";
          el.dataset.near = near ? "1" : "";
          el.style.transform = `translate(${sc.x}px, ${sc.y}px) translate(-50%, -100%)`;
          shown.push({ p, el, x: sc.x, y: sc.y });
        };
        for (const p of visibleRef.current) put(p, false);
        for (const p of late) put(p, true);
        // 축소하면 이름표 글씨도 지도 따라 작게 (확대 쪽은 지금 크기 그대로)
        const zs = Math.round(c.labelScale * 20) / 20;
        if (zs !== zsLast.current && pinsLayerRef.current) {
          zsLast.current = zs;
          pinsLayerRef.current.style.setProperty("--zs", String(zs));
          lblSize.current.clear();
        }
        // 이름표끼리 겹치면 중요한 장소(선택 > 꼭 가볼 곳 > 큐레이션 > 일반) 것만 남김
        // 이름표는 다른 이름표나 같거나 더 중요한 핀의 머리를 덮으면 숨김
        const rk = new Map(shown.map((o) => [o.p.id, lblRank(o.p, selId)]));
        shown.sort((a, b) => rk.get(b.p.id)! - rk.get(a.p.id)!);
        const heads = shown.map(({ p, x, y }) => {
          const [hw, hh] = p.curated ? [44, 60] : [32, 40];
          return { id: p.id, r: rk.get(p.id)!, b: [x - hw / 2, y - hh, x + hw / 2, y - 4] as const };
        });
        const over = (a: readonly number[], o: readonly number[]) => a[0] < o[2] && a[2] > o[0] && a[1] < o[3] && a[3] > o[1];
        const boxes: [number, number, number, number][] = [];
        for (const { p, el, x, y } of shown) {
          const r = rk.get(p.id)!;
          const z = String(r * 2 + 1);
          if (el.style.zIndex !== z) el.style.zIndex = z;
          const lbl = el.firstElementChild?.nextElementSibling as HTMLElement | null;
          if (!lbl || !lbl.classList.contains(s.pinLabel)) continue;
          if (!p.curated && !near && p.id !== selId) continue; // 멀리서는 작은 핀 이름표가 원래 숨어 있음
          const key = `${p.id}|${p.name}|${p.curated || near || p.id === selId ? 1 : 0}|${lbl.childElementCount}`; // 주요리·💬가 붙으면 다시 잼
          let m = lblSize.current.get(key);
          if (!m) {
            const w = lbl.offsetWidth;
            if (!w) continue;
            m = [w, lbl.offsetHeight, el.offsetHeight];
            lblSize.current.set(key, m);
          }
          const [w, h, ph] = m;
          const box: [number, number, number, number] = [x - w / 2 - 2, y - ph - 1, x + w / 2 + 2, y - ph + h + 1];
          const hit = p.id !== selId && (boxes.some((o) => over(box, o)) || heads.some((o) => o.id !== p.id && o.r >= r && over(box, o.b)));
          el.dataset.lbl = hit ? "0" : "";
          if (hit) {
            if (el.style.zIndex !== String(r * 2)) el.style.zIndex = String(r * 2);
          } else boxes.push(box);
        }
        // 축척 막대: 화면 가운데 기준, 100px 안쪽의 깔끔한 길이
        const ppm = c.pxPerMeter();
        if (ppm && scaleBar.current && scaleText.current) {
          const nice = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
          const m = [...nice].reverse().find((n) => n * ppm <= 96) ?? 5;
          const label = m >= 1000 ? `${m / 1000} km` : `${m} m`;
          const key = `${label}|${Math.round(m * ppm)}`;
          if (key !== scaleLast.current) {
            scaleLast.current = key;
            scaleBar.current.style.width = `${Math.round(m * ppm)}px`;
            scaleText.current.textContent = label;
          }
        }
        // 지금 여기 제보 핀
        for (const [id, el] of reportRefs.current) {
          const a = c.getAnchor(id);
          const sc = a && c.project(a);
          el.style.visibility = sc ? "visible" : "hidden";
          if (sc) el.style.transform = `translate(${sc.x}px, ${sc.y}px) translate(-50%, -100%)`;
        }
        // 지도 바깥 안개 땅 위 이웃 지역 이름표
        for (const [id, el] of edgeRefs.current) {
          const a = c.getAnchor(id);
          const sc = a && c.project(a);
          el.style.visibility = sc ? "visible" : "hidden";
          if (sc) el.style.transform = `translate(${sc.x}px, ${sc.y}px) translate(-50%, -50%)`;
        }
        // 둘레길·봉우리 이름표: 서로 겹치면 뒤엣것을 숨김
        const trailBoxes: [number, number, number, number][] = [];
        for (const [id, el] of trailRefs.current) {
          const a = c.getAnchor(id);
          const sc = a && c.project(a);
          const w2 = el.offsetWidth / 2, h2 = el.offsetHeight / 2;
          const hit = !!sc && el.dataset.on !== "1" && trailBoxes.some((o) => sc.x - w2 < o[2] && sc.x + w2 > o[0] && sc.y - h2 < o[3] && sc.y + h2 > o[1]);
          el.style.visibility = sc && !hit ? "visible" : "hidden";
          if (!sc) continue;
          el.style.transform = `translate(${sc.x}px, ${sc.y}px) translate(-50%, -50%)`;
          if (!hit) trailBoxes.push([sc.x - w2 - 3, sc.y - h2 - 2, sc.x + w2 + 3, sc.y + h2 + 2]);
        }
        // 커뮤니티 핀 (모임·장소 글)
        for (const [id, el] of socialRefs.current) {
          const a = c.getAnchor(id);
          const sc = a && c.project(a);
          el.style.visibility = sc ? "visible" : "hidden";
          if (sc) el.style.transform = `translate(${sc.x}px, ${sc.y}px) translate(-50%, -100%)`;
        }
        // 실시간 혼잡도 핀
        for (const [id, el] of cityRefs.current) {
          const a = c.getAnchor(id);
          const sc = a && c.project(a);
          el.style.visibility = sc ? "visible" : "hidden";
          if (sc) el.style.transform = `translate(${sc.x}px, ${sc.y}px) translate(-50%, -50%)`;
        }
        // 쿠폰 상자 누르는 자리
        for (const [id, el] of dropRefs.current) {
          const a = c.getAnchor(id);
          const sc = a && c.project(a);
          el.style.visibility = sc ? "visible" : "hidden";
          if (sc) el.style.transform = `translate(${sc.x}px, ${sc.y}px) translate(-50%, -50%)`;
        }
        // 내 이름표·주변 여행자 이름표
        const tags: [HTMLDivElement | null, string][] = [[meTagRef.current, "me"]];
        for (const [id, el] of otherTagRefs.current) tags.push([el, `o-${id}`]);
        for (const [el, key] of tags) {
          if (!el) continue;
          const a = c.getAnchor(key);
          const sc = a && c.project(a);
          el.style.visibility = sc ? "visible" : "hidden";
          if (sc) el.style.transform = `translate(${sc.x}px, ${sc.y}px) translate(-50%, -100%)`;
        }
      };
      ctrlRef.current = c;
      if (pinsLayerRef.current) c.attachOverlay(pinsLayerRef.current);
      if ((window as Window & { __kqmPaused?: boolean }).__kqmPaused) c.setPaused(true);
      if (window.location.search.includes("debug3d")) (window as Window & { __kqmCtrl?: unknown }).__kqmCtrl = c; // 시험용 (카메라 직접 옮기기)
      setReady(true);
    }, () => !disposed && setMapFail("net"));
    return () => {
      disposed = true;
      ctrlRef.current?.dispose();
      ctrlRef.current = null;
    };
  }, []);

  useEffect(() => {
    ctrlRef.current?.setRoute(curStops.length ? curStops : null);
  }, [curStops, loading]);
  useEffect(() => {
    if (loading) return;
    ctrlRef.current?.setExtra(pins.filter((p) => p.id.startsWith("k-")));
    // 검색에서 고른 카카오 장소: 핀이 생기면 바로 열기
    const want = kPickAfter.current;
    const nk = (x: string) => x.replace(/\s|\(.*?\)/g, "").toLowerCase();
    const p = want
      ? pins.find((x) => x.id === want.id) ?? pins.find((x) => nearM(x, want) < 150 && (nk(x.nameKo).includes(nk(want.name)) || nk(want.name).includes(nk(x.nameKo))))
      : undefined;
    if (p) {
      kPickAfter.current = null;
      window.setTimeout(() => pick(p), 200);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 핀 목록이 바뀔 때만
  }, [pins, loading]);
  // ───────── 하루 추천 (미리 써 둔 코스, lib/dayPlans.ts): 지역에 들어오면 말풍선 하루 한 번 + '🧭 하루 추천' 칩
  const [planLib, setPlanLib] = useState<PlanLib | null>(null);
  useEffect(() => {
    void import("@/lib/dayPlans").then((m) => setPlanLib(() => m)).catch(() => {});
  }, []);
  const [planFrom] = useState(() => Date.now());
  const plans = useMemo(() => {
    if (!planLib) return [];
    const at = new Date((clock || planFrom) + 9 * 3600e3), date = at.toISOString().slice(0, 10);
    return planLib.plansNow(area.id, { date, hour: at.getUTCHours(), wet: weatherNow === "rain" || weatherNow === "snow", fresh: planFresh(area.id, date) });
  }, [planLib, area.id, clock, planFrom, weatherNow]);
  const [planBub, setPlanBub] = useState<string | null>(null); // 말풍선이 떠 있는 지역
  const [planPoke, setPlanPoke] = useState(false);
  const [mapAway, setMapAway] = useState(false); // 앱 껍데기에서 다른 탭을 보는 중
  const planClear = plans.length > 0 && !loading && loadedArea === area.id && !fly && !guide && !walking && !sel && panel === "none" && !ytOpen && !gTop && !(bestOpen && sub === "best") && hudOn && !cur && !dio && !dist && !mapAway;
  useEffect(() => {
    if (!planClear || toast || planSeenToday(area.id, todayKST())) return;
    const h = window.setTimeout(() => {
      markPlanSeen(area.id, todayKST());
      setPlanBub(area.id);
    }, 2200); // 첫 손짓 안내(1.5초 뒤 6초 동안)와 겹치지 않게 그 뒤에
    return () => window.clearTimeout(h);
  }, [planClear, area.id, toast]);
  useEffect(() => {
    if (!planBub || planClear) return;
    const h = window.setTimeout(() => setPlanBub(null), 400); // 카드·창을 열면 말풍선은 접음
    return () => window.clearTimeout(h);
  }, [planBub, planClear]);
  const foldPlan = () => {
    setPlanBub(null);
    setPlanPoke(true);
    window.setTimeout(() => setPlanPoke(false), 3000);
  };
  const drawPlan = (id: string) => {
    const p = plans.find((x) => x.id === id);
    if (!p || !planLib) return;
    const c = planLib.planCourse(p);
    setPlanBub(null);
    setPanel("none");
    setExtCourse(c);
    routeReq.current = c.id;
  };

  const pickCourse = (id: string | null) => {
    setCourse(id);
    const c = areaCourses.find((x) => x.id === id);
    if (!c) return;
    const st = c.stops;
    setSel(null);
    setReorder(false);
    if (st.length) ctrlRef.current?.fitPoints(st);
  };

  useEffect(() => {
    visibleRef.current = visible;
    selRef.current = sel?.id ?? null;
  }, [visible, sel]);

  // 쿠폰 알림을 눌러 들어왔을 때: 그 가게를 열고 열람 수 기록
  useEffect(() => {
    if (loading || !deepLink.current) return;
    const p = pins.find((x) => x.id === deepLink.current!.shop);
    if (!p) return;
    if (deepLink.current.c) couponSeen(deepLink.current.c, true);
    deepLink.current = null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 지역을 다 불러온 뒤 한 번
    setSel(p);
    ctrlRef.current?.focus(p.id);
  }, [loading, pins]);

  // 쿠폰이 화면에 보이면 노출 수 기록 (한 번만)
  useEffect(() => {
    for (const cp of sel?.biz?.coupons ?? []) {
      if (seenCoupons.current.has(cp.id)) continue;
      seenCoupons.current.add(cp.id);
      couponSeen(cp.id);
    }
  }, [sel]);

  // 다른 지역의 행사를 골랐을 때: 지역을 불러온 뒤 그 핀을 선택
  useEffect(() => {
    if (loading || (!pendingSel.current && !pendingYt.current)) return;
    const y = pendingYt.current;
    const p = y ? findYt(y) : pins.find((x) => x.id === pendingSel.current);
    pendingSel.current = null;
    pendingYt.current = null;
    if (p) {
      setSel(p);
      ctrlRef.current?.focus(p.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- findYt 은 pins 만 봄
  }, [loading, pins]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  // 축제 지도 연출: 오늘 하는 행사만 (청계천 등불, 미디어 쇼 빛, 스케이트장, 트리)
  useEffect(() => {
    if (!ready || !ctrlRef.current) return;
    ctrlRef.current.setFestival(
      fest
        ? {
            lanterns: fest.lanterns && festOn(fest.lanterns.ev, festToday) ? { from: fest.lanterns.from, to: fest.lanterns.to } : undefined,
            lights: fest.lights.filter((l) => festOn(l.ev, festToday)),
          }
        : null,
    );
  }, [ready, fest, festToday]);

  // 지역 데이터 불러오기
  useEffect(() => {
    if (!ready) return;
    let cancel = false;
    /* eslint-disable-next-line react-hooks/set-state-in-effect -- 로딩 표시 */
    setLoading(true);
    Promise.all([loadAreaData(area, areaPlaces), loadTourPlaces(area), getEvents(), publicMerchants(area.id), loadLiveVenues(), loadSouvenirs(), loadMichelin(), loadCafes(), loadHangang(), loadRestaurants(), loadLegacy(), loadLocalPicks(), loadYoutubers(), loadFoodKinds(), loadBars(), loadBest()]).then(([data, tp, ev, shop, lv, sv, mi, cf, hgp, rs, lg, lp, yt, fks, br, bst]) => {
      if (cancel || !ctrlRef.current) return;
      const here = (x: { area?: string | null; lat?: number; lon?: number }) => x.area === area.id || (x.lat != null && x.lon != null && inBbox(x as { lat: number; lon: number }, area.bbox));
      const pts: MapPoint[] = [
        ...areaPlaces,
        ...FOOD_STREETS.filter((f) => inBbox(f, area.bbox)).map((f) => ({ id: f.id, lat: f.lat, lon: f.lon })),
        ...tp.map((t) => ({ id: t.id, lat: t.lat, lon: t.lon })),
        ...VENUES.filter(here).map((v) => ({ id: `v-${v.id}`, lat: v.lat, lon: v.lon, landmark: v.landmark })),
        ...ev.filter((e) => here(e) && !e.venue && e.lat && e.lon).map((e) => ({ id: `e-${e.id}`, lat: e.lat!, lon: e.lon! })),
        ...shop.list.map((m) => ({ id: `m-${m.id}`, lat: m.lat, lon: m.lon, shop: cleanDeco(m.deco) ?? undefined })),
        ...lv.filter(here).map((v) => ({ id: v.id, lat: v.lat, lon: v.lon })),
        ...sv.filter(here).map((v) => ({ id: v.id, lat: v.lat, lon: v.lon })),
        ...mi.items.filter((v) => v.lat >= area.bbox[0] && v.lat <= area.bbox[2] && v.lon >= area.bbox[1] && v.lon <= area.bbox[3]).map((v) => ({ id: v.id, lat: v.lat, lon: v.lon })),
        ...cf.filter(here).map((v) => ({ id: v.id, lat: v.lat, lon: v.lon })),
        ...rs.filter(here).map((v) => ({ id: v.id, lat: v.lat, lon: v.lon })),
        ...lg.items.filter(here).map((v) => ({ id: v.id, lat: v.lat, lon: v.lon })),
        ...lp.items.filter(here).map((v) => ({ id: `lp-${v.id}`, lat: v.lat, lon: v.lon })),
        ...yt.items.filter(here).map((v) => ({ id: ytPinId(v), lat: v.lat, lon: v.lon })),
        ...hgp.flatMap((k) => [...k.hot, ...k.cvs]).filter(here).map((v) => ({ id: v.id, lat: v.lat, lon: v.lon })),
      ];
      ctrlRef.current.setArea(area, data, pts);
      if (walkNext.current) {
        // 걸어서 넘어온 지역: 날아들기 없이 맞닿은 자리에서 이어 걷기
        ctrlRef.current.setWalk(true, walkNext.current);
        walkNext.current = null;
      }
      if (diveNext.current) {
        // 서울 그림이 확대되어 화면을 덮는 동안(약 1.5초) 카메라를 하늘로 올려 두었다가, 그림이 걷히면서 내려옴
        const wait = Math.max(0, diveNext.current + 1500 - Date.now());
        diveNext.current = 0;
        const c = ctrlRef.current;
        if (wait > 0) window.setTimeout(() => c.dive(), wait);
        else c.dive();
      }
      // 지도 바깥: 이웃 지역 지도를 회색으로 (지역 지도가 먼저 뜬 뒤에 천천히 받아 옴)
      const c0 = ctrlRef.current;
      window.setTimeout(() => {
        if (cancel) return;
        void loadOuterParts(area, AREAS).then((parts) => {
          if (!cancel && parts.length) c0.setOuter(parts);
        });
      }, 1200);
      if (meModeRef.current === "traveler") ctrlRef.current.setMe(travelerSpot(area.id), true);
      if (focusMeAfterLoad.current) {
        focusMeAfterLoad.current = false;
        ctrlRef.current.focusMe();
      }
      setTour(tp);
      setShops(shop);
      setLiveV(lv);
      setSouv(sv);
      setMich(mi);
      setLegs(lg);
      setLps(lp);
      setYts(yt);
      setCafes(cf);
      setBars(br);
      setRests(rs);
      setBestIds(bst);
      setFkinds(fks);
      setHg(hgp);
      setEvents(ev);
      setSample(!!data.sample);
      setLoading(false);
      setLoadedArea(area.id);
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
    c.setEnv({ time: settings.time, weather: weatherNow, dust: dustNow, style: settings.style, quality: settings.quality ? "high" : "low", fx: settings.fx === "off" ? "off" : "glow", season: settings.season === "auto" ? null : settings.season, seasonFx: settings.seasonFx });
    c.setFx({ ...FX_DEFAULT, ...settings.fxs });
    c.setOptions({ buildings: settings.buildings, landmarks: settings.landmarks, shadows: settings.shadows, speed: settings.speed, bike: settings.bike, trails: settings.trails });
  }, [ready, settings, weatherNow, dustNow]);

  // 이름표 글씨 크기를 바꾸면 겹침 계산에 쓰던 이름표 크기를 다시 잼
  useEffect(() => {
    lblSize.current.clear();
  }, [settings.labelSize]);

  const update = (patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      save("kqm-settings", next);
      return next;
    });
  };

  const cycleView = () => {
    const next = VIEW_ORDER[(VIEW_ORDER.indexOf(settings.view) + 1) % VIEW_ORDER.length];
    update(next === "dio" ? { view: next, style: "real" } : { view: next }); // 디오라마는 실사 화풍으로
    flash(`🎥 ${t(next)}`, 1400);
  };

  /** 스탬프 주기 (도착이 확인된 뒤에만 부름). 이 지역 퀘스트를 다 모으면 완주 안내 */
  const stamp = (p: Pin) => {
    if (stamps.includes(p.id) || justStamped.current.has(p.id)) return;
    justStamped.current.add(p.id);
    const next = [...stamps, p.id];
    setStamps(next);
    const log = { ...loadStampLog(), [p.id]: { n: p.name, k: p.nameKo, a: area.id, at: Date.now(), i: p.icon ?? CAT_ICON[p.cat] } };
    saveStampLog(log);
    setStampLog(log);
    setCheckins(recordCheckin(p.id, todayKST()));
    ctrlRef.current?.cheer();
    if (uidRef.current) void saveProfile(uidRef.current, { stamps: next, stamp_log: log });
    save("kqm-progress", { ids: next, foods: eaten });
    const areaDone = questPlaces.some((q) => q.id === p.id) && questPlaces.every((q) => next.includes(q.id));
    const msg = areaDone ? t("ciAreaDone").replace("{area}", area.name[L]) : `⭐ ${t("ciGot")}`;
    flash(msg, areaDone ? 4000 : 2200);
    if (questAlerts) void alertIfAway({ key: `stamp-${p.id}`, title: areaDone ? msg : t("stampNote"), body: t("stampNoteBody").replace("{place}", p.name), to: { area: area.id, pin: p.id } }, todayKST());
  };

  /** 장소 카드의 체크인 버튼: 가까이 있으면 스탬프, 아니면 무엇이 필요한지 알려 줌 */
  const tryCheckIn = (p: Pin) => {
    const st = checkinState(p, gpsRef.current, Date.now());
    if (st.kind === "ok") stamp(p);
    else if (st.kind === "noloc") {
      if (meMode === "off") locate();
      else flash(`📍 ${t("locating")}`, 2500);
    } else if (st.kind === "fuzzy") flash(t("ciFuzzy"), 2800);
    else flash(`📍 ${t("ciFar").replace("{d}", fmtDist(st.need))}`, 2200);
  };
  const ciLabel = (p: Pin) => {
    const st = checkinState(p, fix, fix?.at ?? 0);
    if (st.kind === "ok") return `📍 ${t("stamp")}`;
    if (st.kind === "far") return t("ciFar").replace("{d}", fmtDist(st.need));
    if (st.kind === "noloc") return t("ciNoLoc");
    return t("stamp");
  };

  // ───────── 권한 안내 (운영체제 권한 창 전에 한 번)
  const explained = (k: "loc" | "note") => {
    try {
      return localStorage.getItem(`kqm-why-${k}`) === "1";
    } catch {
      return true;
    }
  };
  const markExplained = (k: "loc" | "note") => {
    try {
      localStorage.setItem(`kqm-why-${k}`, "1");
    } catch {}
  };
  /** 권한이 이미 있거나 안내를 본 적이 있으면 바로, 아니면 안내를 띄우고 '계속'을 누르면 go */
  const withExplain = (k: "loc" | "note", go: () => void) => {
    if (explained(k)) return go();
    const has = k === "loc" ? locationGranted() : notifyPermission().then((v) => v === "granted");
    void has.then((ok) => {
      if (ok) {
        markExplained(k);
        go();
      } else {
        permNext.current = go;
        setPermAsk(k);
      }
    });
  };

  // ───────── 기기 알림 (근처 퀘스트·스탬프) · 행사 알림 예약
  const toggleQuestAlerts = (on: boolean) => {
    setAlertMsg("");
    const keep = (v: boolean) => {
      setQuestAlerts(v);
      try {
        localStorage.setItem("kqm-alerts", v ? "1" : "0");
      } catch {}
    };
    if (!on) return keep(false);
    withExplain("note", () => {
      void requestNotify().then((ok) => {
        keep(ok);
        if (!ok) setAlertMsg(t("alertsDenied"));
      });
    });
  };

  const toggleRemind = (e: CultureEvent, day: string, key: string, on: boolean) => {
    if (on) {
      void cancelReminder(key).then(setReminders);
      return;
    }
    withExplain("note", () => {
      const at = new Date(`${day}T10:00:00+09:00`);
      const title = `${day === e.s ? t("remindToday") : t("remindLast")}: ${eventTitle(e, L)}`;
      const areaOf = e.area ?? VENUES.find((v) => v.id === e.venue)?.area;
      void scheduleReminder({ key, title, body: eventPlace(e, L), to: { area: areaOf, pin: e.venue ? `v-${e.venue}` : `e-${e.id}` } }, at).then((r) => {
        if (r) {
          setReminders(r);
          flash(`🔔 ${t("remindSet").replace("{date}", at.toLocaleDateString(L, { month: "short", day: "numeric", timeZone: "Asia/Seoul" }))}`, 2800);
        } else flash(t("alertsDenied"), 3000);
      });
    });
  };
  /** 행사 알림 버튼: 시작 전이면 시작일, 진행 중이면 마지막 날 아침 10시 */
  const remindFor = (e: CultureEvent): EventRemind | undefined => {
    const today = todayKST();
    const day = e.s > today ? e.s : e.e > today ? e.e : null;
    if (!day) return undefined;
    const key = `ev-${e.id}`;
    const on = !!reminders[key];
    return { on, label: t(on ? "remindOn" : "remind"), onClick: () => toggleRemind(e, day, key, on) };
  };

  const toggleFood = (k: string) => {
    const next = eaten.includes(k) ? eaten.filter((x) => x !== k) : [...eaten, k];
    setEaten(next);
    save("kqm-progress", { ids: stamps, foods: next });
    if (uidRef.current) void saveProfile(uidRef.current, { foods: next });
  };

  const evLabels: EventLabels = {
    title: t("events"), nowOn: t("nowOn"), soon: t("soon"), empty: t("noEvents"), more: t("more"), src: t("eventSrc"),
    festival: t("festival"), show: t("show"), all: t("all"), showOnMap: t("showOnMap"), updated: t("updated"), close: t("close"),
    past: t("pastEvents"), ended: t("endedTag"),
  };

  /** 행사 → 해당 지역으로 이동해 공연장(또는 행사) 핀 선택. 우리 지역 밖이면 지도 앱으로 */
  // 축제 행사장으로: 그 지역 지도로 가서 행사장 핀(없으면 그 자리)으로
  const goFestSpot = (sp: FestSpot) => {
    setCat("all");
    setSub(null);
    onSearchPick({ key: `fest-${sp.id}`, kind: "place", id: sp.pin ?? `fest-${sp.id}`, area: sp.area, lat: sp.lat, lon: sp.lon, names: sp.name, icon: sp.icon, norm: "", cho: "", boost: 0 } as SearchHit);
  };
  const goEvent = (e: CultureEvent) => {
    const pinId = e.venue ? `v-${e.venue}` : `e-${e.id}`;
    const areaOf = e.venue ? VENUES.find((v) => v.id === e.venue)?.area : e.area;
    if (!areaOf) {
      if (e.lat && e.lon) window.open(`https://map.kakao.com/link/map/${encodeURIComponent(e.t.ko || e.place)},${e.lat},${e.lon}`, "_blank");
      return;
    }
    setPanel("none");
    setCat("all");
    if (areaOf === area.id) {
      const p = pins.find((x) => x.id === pinId);
      if (p) pick(p);
    } else {
      pendingSel.current = pinId;
      setSel(null);
      setAreaId(areaOf);
    }
  };

  // 내 정보: 스탬프 찍은 곳 (최근 것 먼저, 날짜 없는 예전 기록은 뒤)
  const stampRows = (): StampRow[] => {
    const rows: StampRow[] = [];
    for (const id of [...stamps].reverse()) {
      const rec = stampLog[id];
      const pl = PLACES.find((x) => x.id === id);
      const pin = pins.find((x) => x.id === id);
      const name = rec ? (L === "ko" ? rec.k : rec.n) : pl ? pl.name[L] : pin?.name;
      if (!name) continue;
      const areaId = rec?.a ?? pl?.area ?? (pin ? area.id : undefined);
      const ar = AREAS.find((a) => a.id === areaId);
      rows.push({ id, name, areaId: ar?.id, area: ar ? ar.name[L] : "", at: rec?.at, icon: rec?.i ?? pin?.icon ?? (pl ? CAT_ICON[pl.cat] : undefined) });
    }
    return rows.sort((a, b) => (b.at ?? 0) - (a.at ?? 0));
  };
  const openStamp = (r: StampRow) => {
    if (!r.areaId) return;
    setPanel("none");
    setCat("all");
    if (r.areaId === area.id) {
      const p = pins.find((x) => x.id === r.id);
      if (p) {
        pick(p);
        ctrlRef.current?.focus(p.id);
      }
    } else {
      pendingSel.current = r.id;
      setSel(null);
      setAreaId(r.areaId);
    }
  };

  // 내 정보 › 내 여행 일정: 추천 장소·행사 → 그 지역 지도로 가서 핀 카드, '이날 동선' → 지도에 그날 코스
  const goTripPlace = (p: Place) =>
    onSearchPick({ key: `trip-${p.id}`, kind: "place", id: p.id, area: p.area, lat: p.lat, lon: p.lon, names: p.name, icon: "", norm: "", cho: "", boost: 0 } as SearchHit);
  const goTripEvent = (e: CultureEvent) => {
    if (!e.lat || !e.lon) {
      goEvent(e);
      return;
    }
    const id = e.venue ? `v-${e.venue}` : `e-${e.id}`;
    onSearchPick({ key: `trip-${id}`, kind: "place", id, area: eventArea(e) ?? "", lat: e.lat, lon: e.lon, names: { ko: e.t.ko || e.place, ...e.t }, icon: "", norm: "", cho: "", boost: 0 } as SearchHit);
  };
  const goTripDay = (d: TripDay, title: string) => {
    const c: AnyCourse = { id: `trip-${d.date}`, area: d.area, emoji: "🧳", kind: "pick", name: { [L]: title, ko: title }, stops: d.places.map((p) => ({ id: p.id, lat: p.lat, lon: p.lon, name: p.name, stay: 40 })) };
    setPanel("none");
    setCat("all");
    setSub(null);
    setSel(null);
    setExtCourse(c);
    routeReq.current = c.id;
    if (d.area !== area.id) setAreaId(d.area);
  };

  // 유튜버 맛집 목록에서 고른 가게: 우리 지도에 이미 있던 핀(배지만 붙은 곳)이든 새 핀이든 찾아서 엶
  function findYt(v: YtSpot) {
    return pins.find((p) => !!p.yt && (p.id === ytPinId(v) || (!!v.pin && (p.id === v.pin || p.id === `lp-${v.pin}`)) || (nearM(p, v) < 80 && sameName(p.nameKo, v.n.ko))));
  }
  const goYt = (v: YtSpot) => {
    if (!v.area) {
      // 지도 지역 밖 → 카카오맵으로
      window.open(`https://map.kakao.com/link/map/${encodeURIComponent(v.n.ko)},${v.lat},${v.lon}`, "_blank", "noopener");
      return;
    }
    setYtOpen(false);
    setPanel("none");
    setCat("food"); // 유튜버 맛집 칩은 켠 채로 (다른 유튜버 맛집도 같이 보이게)
    setSub("yt");
    setSubOpen(false);
    if (v.area === area.id) {
      const p = findYt(v);
      if (p) pick(p);
    } else {
      pendingYt.current = v;
      setSel(null);
      setAreaId(v.area);
    }
  };

  const openDex = (k?: string) => {
    setDexAt(k);
    setPanel("dex");
  };

  const pick = (p: Pin) => {
    setSel(p);
    setSelCity(null);
    setPanel("none");
    ctrlRef.current?.focus(p.id);
    // 여행자 모드: 고른 곳으로 아바타가 걸어감
    if (meMode === "traveler") ctrlRef.current?.setMe({ lat: p.lat, lon: p.lon });
  };

  // ───────── 내 아바타·위치

  function flash(msg: string, ms = 1600) {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), ms);
  }

  /** 여행자 모드에서 서 있을 곳: 그 지역 첫 번째 명소 */
  function travelerSpot(id: string) {
    const p = PLACES.find((x) => x.area === id);
    const a = getArea(id);
    return p ? { lat: p.lat, lon: p.lon } : { lat: (a.bbox[0] + a.bbox[2]) / 2, lon: (a.bbox[1] + a.bbox[3]) / 2 };
  }

  const ensureLook = () => {
    if (look) return look;
    const l = loadLook() ?? randomLook("");
    setLook(l);
    saveLook(l);
    return l;
  };

  const setMode = (m: "off" | "gps" | "traveler") => {
    meModeRef.current = m;
    setMeMode(m);
  };

  // 여행자 모드: 지도 영역 바깥이면 안내 문구 없이 조용히 (위치 권한 거부만 알림)
  const startTraveler = (msg?: string) => {
    setMode("traveler");
    ctrlRef.current?.setMe(travelerSpot(area.id), true);
    ctrlRef.current?.focusMe();
    if (msg) flash(msg, 5000);
    else setToast("");
  };

  const stopLocate = () => {
    watchRef.current?.();
    watchRef.current = null;
    gpsRef.current = null;
    setFix(null);
    setMode("off");
    setNear(null);
    ctrlRef.current?.setMe(null);
    if (settings.share) void leavePresence();
  };

  const share = (lat: number, lon: number, areaOf: string, l: AvatarLook, force = false) => {
    if (!presenceReady || !settings.share) return;
    const c = snapToCell(lat, lon);
    const cell = `${areaOf}:${c.lat.toFixed(4)},${c.lon.toFixed(4)}`;
    if (!force && cell === lastPub.current.cell && Date.now() - lastPub.current.at < 60000) return;
    lastPub.current = { at: Date.now(), cell };
    void publishPresence(areaOf, lat, lon, l);
  };

  // GPS 위치가 올 때마다 (최신 상태를 쓰도록 ref로)
  const onPos = useRef<(p: Fix) => void>(() => {});
  const onPosErr = useRef<(e: FixError) => void>(() => {});
  useEffect(() => {
    onPos.current = (pos) => {
      const g: MyFix = { lat: pos.coords.latitude, lon: pos.coords.longitude, acc: pos.coords.accuracy, at: Date.now() };
      gpsRef.current = g;
      setFix(g);
      const first = firstFix.current;
      firstFix.current = false;
      const inArea = AREAS.find((a) => g.lat >= a.bbox[0] && g.lat <= a.bbox[2] && g.lon >= a.bbox[1] && g.lon <= a.bbox[3]);
      if (!inArea) {
        if (first || meModeRef.current !== "traveler") startTraveler();
        return;
      }
      const wasGps = meModeRef.current === "gps";
      setMode("gps");
      ctrlRef.current?.setMe(g, first || !wasGps);
      if (inArea.id !== area.id) {
        focusMeAfterLoad.current = true;
        setAreaId(inArea.id);
        flash(`📍 ${t("locHere")} ${inArea.name[L]}`, 3000);
      } else if (first || !wasGps) {
        ctrlRef.current?.focusMe();
        setToast("");
      }
      // 큐레이션 명소의 체크인 거리 안에 오면 아래 띠로 체크인 안내 (거리 비교는 기기 안에서만)
      const open = pins.filter((p) => p.curated && !stamps.includes(p.id) && !justStamped.current.has(p.id));
      const cand = open
        .map((p) => [p, checkinState(p, g, g.at)] as const)
        .filter(([, st]) => st.kind === "ok")
        .sort((a, b) => (a[1].kind === "ok" ? a[1].d : 0) - (b[1].kind === "ok" ? b[1].d : 0));
      setNear(cand[0]?.[0] ?? null);
      if (questAlerts && document.visibilityState !== "visible") {
        // 앱이 화면 밖일 때: 도착했으면 체크인하고 알림, 아니면 가까운(약 300m) 퀘스트를 알림 (장소마다 하루 한 번)
        if (cand[0]) stamp(cand[0][0]);
        else {
          const soon = open.map((p) => [p, distM(p, g)] as const).filter(([, d]) => d <= NEAR_ALERT_M).sort((a, b) => a[1] - b[1])[0];
          if (soon)
            void alertIfAway(
              { key: `near-${soon[0].id}`, title: t("nearQuest"), body: t("nearQuestBody").replace("{place}", soon[0].name).replace("{d}", fmtDist(soon[1])), to: { area: inArea.id, pin: soon[0].id } },
              todayKST(),
            );
        }
      }
      checkNearDrop(g);
      checkNearLive(g);
      if (look) share(g.lat, g.lon, inArea.id, look);
      // 광고 동의자: 근처 가게 쿠폰을 받을 수 있게 동네 칸만 갱신 (칸이 바뀌거나 10분마다)
      const cellKey = `${Math.floor(g.lat / 0.0045)},${Math.floor(g.lon / 0.0057)}`;
      if (cellKey !== lastCell.current.k || Date.now() - lastCell.current.at > 600000) {
        lastCell.current = { k: cellKey, at: Date.now() };
        void updatePushCell(g.lat, g.lon);
      }
    };
    onPosErr.current = (e) => {
      if (meModeRef.current !== "off" && !firstFix.current) return; // 이미 자리 잡은 뒤의 일시 오류는 무시
      firstFix.current = false;
      startTraveler(e.code === 1 ? `🔒 ${t(isNative() ? "locDeniedApp" : "locDenied")}` : undefined);
    };
  });

  /** 골목 걷기 시작: 내 실제 위치가 지도 안이면 거기서(다른 지역이면 그 지역으로 옮겨서), 아니면 화면 가운데서 */
  // 장소 카드 '걸어보기': 그 장소 앞 길에서 장소를 바라보며 골목 걷기 시작 (디오라마 보기가 아니면 디오라마로 바꾼 뒤)
  const walkAtPlace = (p: { lat: number; lon: number; name: string; id?: string }) => {
    setSel(null);
    setPanel("none");
    setWarp(null);
    const go = () => {
      const c = ctrlRef.current;
      if (!c) return;
      if (walking) c.setWalk(false);
      c.setWalk(true, { lat: p.lat, lon: p.lon, look: true, market: MARKET_NAME.test(p.name) });
      flash(`🚶 ${PLACES.find((x) => x.id === p.id)?.name[L] ?? p.name}`, 2400);
    };
    // 지금 지역 지도 밖 장소면 그 지역을 열고 그 자리에서 시작
    if (!inBbox(p, area.bbox)) {
      const there = AREAS.find((a) => inBbox(p, a.bbox));
      if (there) {
        if (settings.view !== "dio") update({ view: "dio", style: "real" });
        walkNext.current = { lat: p.lat, lon: p.lon, look: true, market: MARKET_NAME.test(p.name) };
        setAreaId(there.id);
        return;
      }
    }
    if (settings.view !== "dio") {
      update({ view: "dio", style: "real" });
      window.setTimeout(go, 900);
    } else go();
  };
  // 날고 있을 때는 '걸어보기' 대신 '순간이동': 걷기를 다시 시작하지 않고 그 장소 상공으로 바로 옮겨 이어 남
  const warpToPlace = (p: { lat: number; lon: number; name: string }) => {
    const c = ctrlRef.current, there = inBbox(p, area.bbox) ? undefined : AREAS.find((a) => inBbox(p, a.bbox));
    if (!c) return;
    if (!there && !c.teleport(p.lat, p.lon)) return walkAtPlace(p); // 그사이 내려섰으면 평소처럼
    setSel(null);
    setPanel("none");
    setWarp({ name: p.name, on: !there });
    if (there) {
      walkNext.current = { lat: p.lat, lon: p.lon, fly: 60, over: true };
      setAreaId(there.id);
    }
    flash(`📍 ${t("warpOver").replace("{n}", p.name)}`, 2600);
  };
  const startWalkHere = () => {
    setWarp(null);
    const go = (g: { lat: number; lon: number } | null) => {
      const c = ctrlRef.current;
      if (!c) return;
      const here = g && AREAS.find((a) => inBbox(g, a.bbox));
      if (g && here && here.id === area.id) {
        c.setWalk(true, { lat: g.lat, lon: g.lon });
        flash(`📍 ${t("walkHere")}`, 2600);
      } else if (g && here) {
        walkNext.current = { lat: g.lat, lon: g.lon };
        setAreaId(here.id);
        flash(`📍 ${t("locHere")} ${here.name[L]}`, 3000);
      } else {
        c.setWalk(true);
        flash(t(g ? "walkFar" : "walkCenter"), 3200);
      }
    };
    const fix = gpsRef.current;
    if (fix && meModeRef.current === "gps") return go(fix);
    if (!("geolocation" in navigator)) return go(null);
    flash(`📍 ${t("locating")}`, 6000);
    navigator.geolocation.getCurrentPosition(
      (p) => go({ lat: p.coords.latitude, lon: p.coords.longitude }),
      () => go(null),
      { enableHighAccuracy: true, maximumAge: 60000, timeout: 6000 },
    );
  };

  const locate = () => {
    ensureLook();
    if (meMode !== "off") {
      stopLocate();
      flash(`📍 ${t("locOff")}`);
      return;
    }
    if (!locationSupported()) {
      startTraveler();
      return;
    }
    // 처음 한 번은 왜 위치가 필요한지 먼저 알려 주고 운영체제 권한 창으로
    withExplain("loc", () => {
      if (meModeRef.current !== "off" || watchRef.current) return;
      flash(`📍 ${t("locating")}`, 10000);
      firstFix.current = true;
      watchRef.current = watchLocation(
        (p) => onPos.current(p),
        (e) => onPosErr.current(e),
      );
    });
  };

  // 지도 위 '내 위치' 버튼: 꺼져 있으면 위치를 켜고(첫 위치에서 내 자리로), 켜져 있으면 다시 내 자리로 — 다른 지역에 있으면 그 지역을 엶
  const goMe = () => {
    if (meModeRef.current === "off") return locate();
    const g = gpsRef.current;
    const there = meModeRef.current === "gps" && g ? AREAS.find((a) => inBbox(g, a.bbox)) : undefined;
    if (there && there.id !== area.id) {
      focusMeAfterLoad.current = true;
      setAreaId(there.id);
      flash(`📍 ${t("locHere")} ${there.name[L]}`, 3000);
      return;
    }
    ctrlRef.current?.focusMe();
  };

  /** 위치 설정 바꾸기: 이 기기 설정 + 로그인했으면 계정에도 */
  const setLocPrefs = (patch: { autoLoc?: boolean; share?: boolean }) => {
    if (patch.share !== undefined) toggleShare(patch.share);
    if (patch.autoLoc !== undefined) update({ autoLoc: patch.autoLoc });
    const uid = uidRef.current;
    if (uid && profile) {
      const prefs = { ...profile.prefs, ...(patch.autoLoc !== undefined ? { location: patch.autoLoc } : {}), ...(patch.share !== undefined ? { share: patch.share } : {}) };
      setProfile({ ...profile, prefs });
      void saveProfile(uid, { prefs });
    }
  };

  /** 내 여행 스타일: 이 기기에는 바로, 계정에는 손을 멈춘 뒤 한 번 */
  const styleT = useRef(0);
  const changeStyle = (x: TravelStyle) => {
    saveStyle(x);
    const uid = uidRef.current;
    if (!uid || !profile) return;
    const prefs = { ...profile.prefs, travel: cleanStyle(x) ?? {} };
    setProfile({ ...profile, prefs });
    window.clearTimeout(styleT.current);
    styleT.current = window.setTimeout(() => void saveProfile(uid, { prefs }), 900);
  };

  // '앱을 열면 내 위치 켜기'를 골랐으면 지도가 뜬 뒤 한 번 켬
  const autoLocDone = useRef(false);
  useEffect(() => {
    if (!ready || loading || autoLocDone.current || !settings.autoLoc) return;
    autoLocDone.current = true;
    if (meModeRef.current === "off") locate();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 처음 한 번
  }, [ready, loading, settings.autoLoc]);

  const onSignedUp = (r: SignedUp) => {
    autoLocDone.current = true;
    update({ autoLoc: r.location, share: r.share });
    const l = suggestLook(ensureLook(), { nickname: r.nickname, country: r.country, interests: r.interests });
    changeLook(l);
    // 복구 이메일을 적었으면 계정 화면에 남아서 인증 코드를 넣게
    setRecoverySent(r.recovery === "sent");
    if (me) {
      me.open(r.recovery ? "account" : null);
      me.toast(t("welcomeAboard"));
    } else {
      setPanel(r.recovery ? "account" : "none");
      flash(`🎉 ${t("welcomeAboard")}`, 3500);
    }
    if (r.location && meModeRef.current === "off") window.setTimeout(locate, 600);
  };

  // 처음 한 번: 손가락 조작 안내 (터치 화면만)
  useEffect(() => {
    if (!ready || loading) return;
    try {
      if (introBusy() || localStorage.getItem("kqm-tip-gesture") || !window.matchMedia("(pointer: coarse)").matches) return;
      localStorage.setItem("kqm-tip-gesture", "1");
    } catch {
      return;
    }
    const id = window.setTimeout(() => flash(`👆 ${t("tipGesture")}`, 6000), 1500);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 처음 지도가 뜬 순간 한 번
  }, [ready, loading]);

  // ───────── 검색: 고르면 그 지역으로 가서 핀을 열어 줌
  useEffect(() => {
    pickRef.current = onSearchPick;
    walkRef.current = walkAtPlace;
  });
  const applyPick = (h: SearchHit) => {
    const pin =
      pins.find((p) => p.id === h.id) ??
      pins.find((p) => p.hall?.id === h.id) ??
      // 미쉐린처럼 이미 있는 핀에 붙은 곳: 같은 자리·같은 이름의 핀
      pins.find((p) => nearM(p, h) < 80 && (sameName(p.nameKo, h.names.ko ?? "") || (!!h.names.en && sameName(p.name, h.names.en))));
    setCat("all");
    setSub(null);
    if (pin) pick(pin);
    else {
      setSel(null);
      ctrlRef.current?.focusAt(h.lat, h.lon);
      flash(`📍 ${h.names[L] || h.names.en || h.names.ko || ""}`, 2500);
    }
  };
  // 검색 바로가기: 칩·세부 칩을 바꾸거나 패널을 엶
  const onSearchCmd = (a: SearchAct) => {
    setPanel(a.panel ?? "none");
    if (a.cat) {
      setCat(a.cat as CatFilter);
      setSub((a.sub as Sub | undefined) ?? null);
      setKind(a.kind ? { cat: a.cat as CatFilter, id: a.kind } : null);
      setSubOpen(false);
      setSel(null);
      if (a.area && a.area !== area.id) setAreaId(a.area);
    }
    if (a.gtop) setGTop(true);
    if (a.yt) setYtOpen(true);
    if (a.best) setBestOpen(true);
  };
  const onPickKakao = (k: KPlace) => {
    setPanel("none");
    const a = AREAS.find((x) => k.lat >= x.bbox[0] && k.lat <= x.bbox[2] && k.lon >= x.bbox[1] && k.lon <= x.bbox[3]);
    if (!a) {
      window.open(k.url, "_blank", "noopener"); // 지도 지역 밖이면 카카오맵으로
      return;
    }
    setCat("all");
    setSub(null);
    setKplaces((prev) => ({ area: a.id, list: [...(prev.area === a.id ? prev.list.filter((x) => x.id !== k.id) : []), k] }));
    kPickAfter.current = k;
    if (a.id !== area.id) setAreaId(a.id);
  };
  // 앱 셸(/app)의 다른 탭에서 "지도에서 보기" → 이 장소로 이동
  const pickRef = useRef<(h: SearchHit) => void>(() => {});
  const walkRef = useRef<(p: { id: string; lat: number; lon: number; name: string }) => void>(() => {}); // 관광정보 탭의 '걸어보기'
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ id: string; area: string; lat: number; lon: number; name?: string; kind?: "area" | "place"; walk?: boolean }>).detail;
      if (!d) return;
      if (d.walk) return walkRef.current({ id: d.id, lat: d.lat, lon: d.lon, name: d.name ?? "" });
      pickRef.current({ key: `ext-${d.id}`, kind: d.kind === "area" ? "area" : "place", id: d.id, area: d.area, lat: d.lat, lon: d.lon, names: { ko: d.name ?? "" }, icon: "", norm: "", cho: "", boost: 0 } as SearchHit);
    };
    window.addEventListener("kqm-focus", on);
    return () => window.removeEventListener("kqm-focus", on);
  }, []);
  // 앱 셸에서 다른 탭으로 가면 지도 그리기 멈춤
  useEffect(() => {
    const on = (e: Event) => {
      ctrlRef.current?.setPaused(!!(e as CustomEvent<boolean>).detail);
      setMapAway(!!(e as CustomEvent<boolean>).detail);
    };
    window.addEventListener("kqm-pause", on);
    return () => window.removeEventListener("kqm-pause", on);
  }, []);
  // 앱 셸에서 "지도에서 동선 보기" → 그 코스를 그리고 선택
  useEffect(() => {
    const on = (e: Event) => {
      const c = (e as CustomEvent<AnyCourse>).detail;
      if (!c?.stops?.length) return;
      setExtCourse(c);
      routeReq.current = c.id;
      setAreaId(c.area);
    };
    window.addEventListener("kqm-route", on);
    return () => window.removeEventListener("kqm-route", on);
  }, []);
  // 커뮤니티 탭 → 지도의 제보 창·게시판 창 (다른 지역 글이면 그 지역을 먼저 엶)
  const panelRef = useRef<(d: "report" | { community: CommunityOpen; area?: string }) => void>(() => {});
  useEffect(() => {
    const on = (e: Event) => panelRef.current((e as CustomEvent<"report" | { community: CommunityOpen; area?: string }>).detail);
    window.addEventListener("kqm-open-panel", on);
    return () => window.removeEventListener("kqm-open-panel", on);
  }, []);
  // 앱 껍데기의 '내 정보' 탭 → 진짜 계정 패널 열기
  useEffect(() => {
    const on = (e: Event) => {
      setAcctHelp((e as CustomEvent<string | null>).detail === "helper");
      setPanel("account");
    };
    window.addEventListener("kqm-open-account", on);
    return () => window.removeEventListener("kqm-open-account", on);
  }, []);
  useEffect(() => {
    const id = routeReq.current;
    if (!id || loading || loadedArea !== area.id || !areaCourses.some((c) => c.id === id)) return;
    routeReq.current = null;
    const t = window.setTimeout(() => pickCourse(id), 300);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 코스가 준비된 순간 한 번
  }, [areaCourses, loading, loadedArea]);
  const onSearchPick = (h: SearchHit) => {
    setPanel("none");
    if (!h.area) {
      // 지도 지역 밖 (예: 다른 동네 먹자골목) → 카카오맵으로
      window.open(`https://map.kakao.com/link/map/${encodeURIComponent(h.names.ko ?? "")},${h.lat},${h.lon}`, "_blank", "noopener");
      return;
    }
    if (h.kind === "area") {
      if (h.area !== area.id) setAreaId(h.area);
      return;
    }
    if (h.area !== area.id || loading || loadedArea !== area.id) {
      pendingPick.current = h; // 지도가 아직 뜨는 중이면(첫 화면에서 바로 옴) 다 뜬 다음에
      if (h.area !== area.id) setAreaId(h.area);
      return;
    }
    applyPick(h);
  };
  useEffect(() => {
    const h = pendingPick.current;
    if (!h || loading || h.area !== loadedArea || !ctrlRef.current) return;
    pendingPick.current = null;
    // 지도가 다 그려진 다음 프레임에 이동
    const id = window.setTimeout(() => applyPick(h), 300);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 지역이 다 불러와진 순간 한 번
  }, [loading, loadedArea, pins]);

  // ───────── 🔥 인기 장소 (핀 불꽃) + 장소 좋아요
  useEffect(() => {
    if (!ready) return;
    let stop = false;
    const load = () =>
      void hotPlaces({ area: area.id, period: "week", limit: 5 })
        .then((l) => !stop && setHotRank(new Map(l.map((h, i) => [h.place_id, i + 1]))))
        .catch(() => {});
    load();
    // 실시간 구독(접속마다 연결 1개) 대신 3분마다, 보일 때만
    const off = everyVisible(() => {
      load();
      setHotTick((n) => n + 1);
    }, 3 * 60000);
    return () => {
      stop = true;
      off();
    };
  }, [ready, area.id]);
  const [like, setLike] = useState<{ id: string; n: number; mine: boolean; busy?: boolean } | null>(null);
  const likeable = !!sel && !sel.kakao && !sel.event && !sel.id.startsWith("k-") && !sel.id.startsWith("e-");
  useEffect(() => {
    if (!sel || !likeable) return;
    let stop = false;
    const id = sel.id;
    void Promise.all([placeLikeCount(id), uid ? myPlaceLikes([id]) : Promise.resolve(new Set<string>())])
      .then(([n, mine]) => !stop && setLike((prev) => (prev?.busy && prev.id === id ? prev : { id, n, mine: mine.has(id) })))
      .catch(() => {});
    return () => {
      stop = true;
    };
  }, [sel, likeable, uid, hotTick]);
  const toggleLike = async () => {
    if (!sel || !likeable) return;
    if (!uid) {
      flash(`🔒 ${t("likeLogin")}`, 2200);
      showMe("account");
      return;
    }
    const cur0 = like && like.id === sel.id ? like : { id: sel.id, n: 0, mine: false };
    const on = !cur0.mine;
    setLike({ id: sel.id, n: Math.max(0, cur0.n + (on ? 1 : -1)), mine: on, busy: true });
    const e = await likePlace({ id: sel.id, area: area.id, cat: sel.cat, name: { ko: sel.nameKo, [L]: sel.name }, lat: sel.lat, lon: sel.lon }, on);
    if (e) {
      setLike({ ...cur0, busy: false });
      flash(e === "login" ? `🔒 ${t("likeLogin")}` : e === "slowdown" ? "⏳" : "⚠️", 2000);
    } else setLike((x) => (x ? { ...x, busy: false } : x));
  };

  // ───────── 지역 묶음: 제보·쿠폰 상자·주변 여행자·모임·지도 글을 1분에 한 번, 한 번에 (DB 부하 줄이기)
  //          화면이 안 보이면 멈추고, 다시 보일 때 오래됐으면 바로 새로
  useEffect(() => {
    if (!ready) return;
    let stop = false;
    const load = async () => {
      const [live, bl] = await Promise.all([fetchAreaLive(area.id), uid ? myBlocks() : Promise.resolve(new Set<string>())]);
      if (stop) return;
      if (live) {
        setSocial({
          acts: live.acts.filter((a) => !bl.has(a.host)),
          posts: live.posts.filter((p) => !bl.has(p.author) && p.lat != null && p.lon != null).slice(0, 30),
        });
        if (!demo) setDrops(live.drops);
        if (presenceReady) {
          setNeighbors(live.neighbors);
          ctrlRef.current?.setOthers(live.neighbors);
        }
      }
      const list = demoLive ? demoReports(area.id) : live?.reports;
      if (list) setReports((prev) => (demoLive ? [...prev.filter((r) => r.id < 0 && !list.some((x) => x.id === r.id)), ...list] : list));
      if (demo) setDrops(demoDrops(area.id));
    };
    void load().catch(() => {});
    const off = everyVisible(() => void load().catch(() => {}), AREA_LIVE_MS);
    return () => {
      stop = true;
      off();
    };
  }, [ready, area.id, uid, socialTick, reportTick, demo, demoLive]);
  useEffect(() => {
    ctrlRef.current?.setSocial([
      ...social.acts.map((a) => ({ id: `s-a${a.id}`, lat: a.lat, lon: a.lon })),
      ...social.posts.map((p) => ({ id: `s-p${p.id}`, lat: p.lat!, lon: p.lon! })),
      ...reports.map((r) => ({ id: `r-${r.id}`, lat: r.lat, lon: r.lon })),
      ...cityShown.map((x) => ({ id: `c-${x.code}`, lat: x.lat, lon: x.lon })),
    ]);
  }, [social, reports, ready, cityShown]);

  // ───────── 이웃 지역 이름표: 지도 바깥 안개 땅 위, 그 지역 쪽 가장자리 바로 바깥에 (누르면 그 지역으로)
  const edgeTags = useMemo(() => {
    const o = areaOrigin(area);
    const { hw, hd } = areaExtent(area);
    const gapM = (b: number[]) => {
      const dLat = Math.max(0, b[0] - area.bbox[2], area.bbox[0] - b[2]) * 110540;
      const dLon = Math.max(0, b[1] - area.bbox[3], area.bbox[1] - b[3]) * 88300;
      return Math.hypot(dLat, dLon);
    };
    const out: { id: string; area: string; lat: number; lon: number; name: string; x: number; z: number }[] = [];
    const cands = AREAS.filter((a) => a.id !== area.id)
      .map((a) => ({ a, gap: gapM(a.bbox) }))
      .filter((x) => x.gap < 1500)
      .sort((x, y) => x.gap - y.gap);
    for (const { a } of cands) {
      const c = areaOrigin(a);
      const [dx, dz] = toLocal(c[0], c[1], o);
      const len = Math.hypot(dx, dz);
      if (len < 1) continue;
      const k = Math.min(hw / Math.max(1e-6, Math.abs(dx)), hd / Math.max(1e-6, Math.abs(dz)));
      const x = dx * k + (dx / len) * 110;
      const z = dz * k + (dz / len) * 110;
      if (out.some((t) => Math.hypot(t.x - x, t.z - z) < 260)) continue;
      const [lat, lon] = fromLocal(x, z, o);
      out.push({ id: `n-${a.id}`, area: a.id, lat, lon, x, z, name: a.name[L].split(/\s*[·・]\s*/)[0] });
      if (out.length >= 6) break;
    }
    return out;
  }, [area, L]);
  useEffect(() => {
    ctrlRef.current?.setEdgeTags(edgeTags.map(({ id, lat, lon }) => ({ id, lat, lon })));
  }, [edgeTags, ready]);

  // ───────── 둘레길·등산로: 이 지역을 지나는 길을 색 띠와 이름표로, 목록은 TrailPanel
  const [trailData, setTrailData] = useState<TrailData | null>(null);
  const [trailPick, setTrailPick] = useState<{ area: string; id: string } | null>(null);
  const trailRefs = useRef(new Map<string, HTMLButtonElement>());
  useEffect(() => {
    if (!ready) return;
    let stop = false;
    void loadTrails().then((d) => !stop && setTrailData(d));
    return () => {
      stop = true;
    };
  }, [ready]);
  const trails = useMemo(() => (trailData ? trailLines(trailData, area.id) : []), [trailData, area.id]);
  const trailPeaks = useMemo(() => (trailData?.areas[area.id]?.peaks ?? []).map((p, i) => ({ ...p, id: `k-${i}` })), [trailData, area.id]);
  const trailOn = trailPick?.area === area.id ? trailPick.id : null;
  useEffect(() => {
    ctrlRef.current?.setTrails(trails.map((x) => ({ id: x.id, color: x.color, dash: x.dash, p: x.p, ...x.at })), trailPeaks);
  }, [trails, trailPeaks, ready]);
  useEffect(() => {
    ctrlRef.current?.pickTrail(trailOn);
  }, [trailOn, trails, ready]);
  const pickTrail = (x: TrailLine | null) => {
    setTrailPick(x ? { area: area.id, id: x.id } : null);
    if (x) ctrlRef.current?.fitPoints(x.p.flatMap((q) => q.flatMap((v, i) => (i % 2 ? [] : [{ lat: Math.min(area.bbox[2], Math.max(area.bbox[0], v)), lon: Math.min(area.bbox[3], Math.max(area.bbox[1], q[i + 1])) }]))), window.innerWidth < 900 ? 0.3 : 0);
  };

  // ───────── 서울시 실시간 도시데이터: 켜져 있으면 5분마다 새로
  useEffect(() => {
    if (!ready || !cityOn) return;
    let stop = false;
    const load = () =>
      fetchCityLive()
        .then((list) => !stop && setCity(list))
        .catch(() => {});
    void load();
    const id = window.setInterval(() => document.visibilityState === "visible" && void load(), 5 * 60000);
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  }, [ready, cityOn]);
  const toggleCity = () => {
    const v = !cityOn;
    setCityOn(v);
    if (!v) setSelCity(null);
    try {
      localStorage.setItem("kqm-citylive", v ? "1" : "0");
    } catch {}
  };

  // ───────── 지금 여기 제보: 위 지역 묶음으로 1분마다 (끝난 것은 서버가 빼 줌)
  useEffect(() => {
    if (!demoLive) void myReportXp().then(setReportXp);
  }, [demoLive]);
  useEffect(() => {
    reportsRef.current = reports;
    const g = gpsRef.current;
    if (g && meModeRef.current === "gps") checkNearLive(g);
  }, [reports]);

  /** 400m 안 버스킹을 바로 알려 줌 (찾지 않아도 쏟아지는 정보) */
  function checkNearLive(g: { lat: number; lon: number }) {
    const best = reportsRef.current
      .filter((r) => r.kind === "busking" && !dismissedLive.current.has(r.id))
      .map((r) => ({ r, m: nearM(r, g) }))
      .filter((x) => x.m <= 400)
      .sort((a, b) => a.m - b.m)[0];
    setNearLive(best ?? null);
  }

  const RT = RTX[L];

  // ───────── 실시간 소식 띠: 제보 · 오늘 공연·축제 · 새로 생긴 곳 · 요즘 인기 를 번갈아 (지도 아래 가운데)
  const [feedPin, setFeedPin] = useState<string | null>(null);
  const feed = useMemo<FeedItem[]>(() => {
    const FT = {
      ko: { rep: "지금 제보", today: "오늘", fest: "축제 중", fresh: "새로 올라온 곳", hot: (n: number) => `요즘 인기 ${n}위` },
      en: { rep: "Live report", today: "Today", fest: "Festival on", fresh: "New on the map", hot: (n: number) => `Trending #${n}` },
      zh: { rep: "实时报料", today: "今天", fest: "节庆进行中", fresh: "新收录", hot: (n: number) => `热门第${n}` },
      ja: { rep: "いま投稿", today: "今日", fest: "開催中の祭り", fresh: "新しく追加", hot: (n: number) => `人気${n}位` },
    }[L];
    const byId = new Map(pins.map((p) => [p.id, p]));
    const open = (p: Pin | undefined, lat: number, lon: number) => {
      setCat("all");
      setSub(null);
      if (p) pick(p);
      else ctrlRef.current?.focusAt(lat, lon);
    };
    const reps: FeedItem[] = [...reports]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 5)
      .map((r) => ({
        key: `r${r.id}`, icon: reportIcon(r), tag: FT.rep, text: reportLabel(r, RT), sub: agoText(r.created_at, RT), pinId: `r-${r.id}`,
        go: () => {
          setSel(null);
          setSelReport(r);
          ctrlRef.current?.focusAt(r.lat, r.lon);
        },
      }));
    const today = todayKST();
    const evs: FeedItem[] = events
      .filter((e) => e.area === area.id && isOn(e, today))
      .sort((a, b) => Number(b.s === today) - Number(a.s === today) || a.e.localeCompare(b.e))
      .slice(0, 6)
      .map((e) => {
        const pin = byId.get(`e-${e.id}`) ?? (e.venue ? byId.get(`v-${e.venue}`) : undefined) ?? (e.lat && e.lon ? pins.find((p) => p.hallEvents && nearM(p, { lat: e.lat!, lon: e.lon! }) < 40) : undefined);
        return {
          key: `e${e.id}`, icon: e.type === "festival" ? "🎉" : "🎫", tag: e.type === "festival" ? FT.fest : FT.today, text: eventTitle(e, L), sub: eventPlace(e, L), pinId: pin?.id,
          go: () => (pin || (e.lat && e.lon) ? open(pin, e.lat ?? pin!.lat, e.lon ?? pin!.lon) : setPanel("events")),
        };
      });
    const fresh: FeedItem[] = pins
      .filter((p) => p.fresh)
      .sort((a, b) => (b.fresh ?? "").localeCompare(a.fresh ?? ""))
      .slice(0, 4)
      .map((p) => ({ key: `n${p.id}`, icon: "🆕", tag: FT.fresh, text: p.name, sub: p.fresh?.slice(5).replace("-", "/"), pinId: p.id, go: () => open(p, p.lat, p.lon) }));
    const hot: FeedItem[] = [...hotRank.entries()]
      .sort((a, b) => a[1] - b[1])
      .slice(0, 3)
      .map(([id, n]) => ({ id, n, p: byId.get(id) ?? pins.find((x) => x.hall?.id === id) }))
      .filter((x): x is { id: string; n: number; p: Pin } => !!x.p)
      .map(({ n, p }) => ({ key: `h${p.id}`, icon: "🔥", tag: FT.hot(n), text: p.name, pinId: p.id, go: () => open(p, p.lat, p.lon) }));
    // 종류를 번갈아 섞기 (제보가 맨 앞)
    const groups = [reps, evs, fresh, hot];
    const out: FeedItem[] = [];
    for (let k = 0; out.length < 14 && groups.some((g) => g.length > k); k++) for (const g of groups) if (g[k]) out.push(g[k]);
    return out.slice(0, 14);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pick·focus 함수는 매번 새로 만들어지지만 소식 목록은 데이터가 바뀔 때만
  }, [reports, events, pins, hotRank, area.id, L, RT]);
  // 카드·패널이 열려 있으면 띠를 숨기고 핀 깜빡임도 멈춤
  const feedShown = !loading && panel === "none" && !sel && !selReport && !guide && feed.length > 0;
  const feedHi = feedShown ? feedPin : null;
  const reportErr = (e: string | null) => RT.err[(e ?? "").match(/slowdown|already|outside|far|own|gone/)?.[0] ?? "error"];
  const nearPlaceFor = (g: { lat: number; lon: number } | null) => {
    if (!g) return null;
    const best = pins
      .map((p) => [p, nearM(p, g)] as const)
      .filter(([, d]) => d < 80)
      .sort((a, b) => a[1] - b[1])[0];
    return best?.[0] ?? null;
  };

  const doReport = async (kind: ReportKind, detail: ReportDetail) => {
    const g = meModeRef.current === "gps" ? gpsRef.current : null;
    const at = g ?? (demoLive ? ctrlRef.current?.centerLatLon() ?? null : null);
    if (!at) {
      flash(RT.needLoc, 3500);
      return false;
    }
    const place = nearPlaceFor(at);
    let gain = REPORT_XP[kind];
    let merged = false;
    if (demoLive) {
      const now = Date.now();
      const r: LiveReport = {
        id: -now, kind, lat: at.lat, lon: at.lon, place_id: place?.id ?? null, detail, up: 0, down: 0,
        created_at: new Date(now).toISOString(), expires_at: new Date(now + 3600e3).toISOString(),
      };
      dismissedLive.current.add(r.id);
      setReports((l) => [r, ...l]);
    } else {
      const r = await submitReport(kind, area.id, at.lat, at.lon, place?.id ?? null, detail);
      if (r.error) {
        flash(`⚠️ ${reportErr(r.error)}`, 3000);
        return false;
      }
      gain = r.xp;
      merged = r.merged;
      if (r.id != null) dismissedLive.current.add(r.id); // 내가 올린 공연은 "근처 공연" 알림에서 빼기
      setReportTick((n) => n + 1);
    }
    setReportXp((x) => x + gain);
    ctrlRef.current?.cheer();
    flash(`🎉 +${gain} XP · ${merged ? RT.merged : RT.thanks}`, 3200);
    return true;
  };

  const doVote = async (r: LiveReport, v: 1 | -1) => {
    const g = meModeRef.current === "gps" ? gpsRef.current : null;
    if (!demoLive) {
      if (!g) return flash(RT.voteNeedLoc, 3000);
      const res = await voteReport(r.id, v, g.lat, g.lon);
      if (res.error) return flash(`⚠️ ${reportErr(res.error)}`, 3000);
      setReportXp((x) => x + res.xp);
      setReportTick((n) => n + 1);
    } else {
      setReportXp((x) => x + 5);
      setReports((l) => (v === -1 ? l.filter((x) => x.id !== r.id) : l.map((x) => (x.id === r.id ? { ...x, up: x.up + 1 } : x))));
    }
    setSelReport(null);
    flash(`👍 +5 XP`, 2000);
  };
  // 안 읽은 대화 수: 로그인하면 실시간으로
  useEffect(() => {
    if (!uid || !CHAT_ON) return; // 채팅 꺼 두면 실시간 연결도 안 함
    let stop = false;
    let off: (() => void) | null = null;
    const count = () => void myRooms().then((l) => !stop && setUnread(l.reduce((n, r) => n + r.unread, 0)));
    count();
    void onMessages(count).then((f) => (stop ? f() : (off = f)));
    return () => {
      stop = true;
      off?.();
    };
  }, [uid]);
  const openCommunity = (o: CommunityOpen) => {
    setSel(null);
    setCommOpen(o);
    setPanel("community");
  };
  useEffect(() => {
    panelRef.current = (d) => {
      if (d === "report") {
        setSel(null);
        return setPanel("report");
      }
      if (d.area && d.area !== areaId) setAreaId(d.area);
      openCommunity(d.community);
    };
  });
  const onUnreadCb = useCallback((n: number) => setUnread(n), []);

  // ───────── 지도에 떨어진 쿠폰 줍기

  const owned = useMemo(() => new Set(wallet.map((w) => w.coupon_id)), [wallet]);
  const shownDrops = useMemo(() => drops.filter((d) => !owned.has(d.coupon)), [drops, owned]);
  const shownRef = useRef<DropItem[]>([]);

  function checkNearDrop(g: { lat: number; lon: number }) {
    const best = shownRef.current
      .map((d) => [d, nearM(d, g)] as const)
      .filter(([, m]) => m <= PICK_RANGE)
      .sort((a, b) => a[1] - b[1])[0];
    setNearDrop(best?.[0] ?? null);
  }

  // 이 지역 쿠폰: 지역 묶음으로 1분마다 (다른 사람이 주운 상자는 사라짐)
  useEffect(() => {
    if (!demo) void myCoupons().then(setWallet);
  }, [demo]);
  useEffect(() => {
    shownRef.current = shownDrops;
    ctrlRef.current?.setDrops(shownDrops.map((d) => ({ ...d, title: pickName(d.title, L), shop: pickName(d.shop, L) })));
    const g = gpsRef.current;
    if (g && meModeRef.current === "gps") checkNearDrop(g);
    else setNearDrop(null);
  }, [shownDrops, ready, L]);
  useEffect(() => {
    ctrlRef.current?.setDropBag(kept.map((k) => k.coupon), kept.length > 0 || wallet.some((w) => !w.used_at));
  }, [kept, wallet, ready]);
  const keep = (f: (l: KeptDrop[]) => KeptDrop[]) =>
    setKept((l) => {
      const n = f(l);
      saveKept(n);
      return n;
    });

  /** 주운 쿠폰 티켓이 🎒로 날아가는 효과 */
  function flyToWallet(from: { x: number; y: number } | null) {
    const host = hostRef.current?.parentElement;
    const to = walletBtn.current?.getBoundingClientRect();
    if (!host || !from || !to) return;
    const r = host.getBoundingClientRect();
    const el = document.createElement("div");
    el.className = s.flyTicket;
    el.textContent = "🎟️";
    host.appendChild(el);
    const tx = to.left - r.left + to.width / 2, ty = to.top - r.top + to.height / 2;
    el.animate(
      [
        { transform: `translate(${from.x}px, ${from.y}px) translate(-50%,-50%) scale(0.6) rotate(0deg)`, opacity: 1 },
        { transform: `translate(${from.x}px, ${from.y - 70}px) translate(-50%,-50%) scale(1.8) rotate(-12deg)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${tx}px, ${ty}px) translate(-50%,-50%) scale(0.5) rotate(20deg)`, opacity: 0.9 },
      ],
      { duration: 1100, easing: "cubic-bezier(.5,0,.3,1)" },
    ).onfinish = () => {
      el.remove();
      walletBtn.current?.animate([{ transform: "scale(1)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }], { duration: 380 });
    };
  }

  /** 거리에서 줍는 장면을 보여 주고 가방의 화면 자리를 받음 */
  const pickScene = async (d: DropItem) => {
    setPicking(true);
    try {
      return (await ctrlRef.current?.pickDrop(d.id)) ?? null;
    } finally {
      setPicking(false);
    }
  };
  /** 줍거나, gift면 쿠폰 나눠 주는 사람에게서 손으로 받음. 돌려주는 값 = 받았나 */
  const grab = async (d: DropItem, gift = false): Promise<boolean> => {
    const scene = () => (gift ? (ctrlRef.current?.giftDrop({ coupon: d.coupon, title: pickName(d.title, L), shop: pickName(d.shop, L) }) ?? Promise.resolve(null)) : pickScene(d));
    let code: string | null = null;
    const c3 = ctrlRef.current, street = !!c3?.inStreet;
    if (street && c3!.pickingDrop) return false;
    const gps = meModeRef.current === "gps" ? gpsRef.current : null;
    if (!demo && street && (!gps || nearM(d, gps) > PICK_RANGE)) {
      // 화면 속에서만 걷는 중: 주워서 가방에 담아 두고, 실제로 근처에 가면 받음
      const from = await scene();
      if (!from) return false;
      flyToWallet(from);
      keep((l) => [{ ...d, area: area.id }, ...l.filter((x) => x.coupon !== d.coupon)]);
      flash(`🎒 ${BAG_TX.kept[L]}`, 4200);
      return true;
    }
    if (demo) code = Math.random().toString(16).slice(2, 8).toUpperCase();
    else {
      const g = gpsRef.current;
      if (meModeRef.current !== "gps" || !g) {
        ctrlRef.current?.focus(d.id);
        flash(`🎁 ${pickName(d.title, L)} — ${t("dropNeedLoc")}`, 4000);
        return false;
      }
      const m = nearM(d, g);
      if (m > PICK_RANGE) {
        ctrlRef.current?.focus(d.id);
        flash(`🎁 ${t("dropFar")} (≈${Math.round(m)}m)`, 3000);
        return false;
      }
      const r = await claimDrop(d, g.lat, g.lon);
      if (!r.code) {
        const e = r.error ?? "";
        if (/taken|soldout|gone/.test(e)) setDrops((list) => list.filter((x) => (e === "taken" ? x.id !== d.id : x.coupon !== d.coupon)));
        flash(/already/.test(e) ? t("dropAlready") : /taken|soldout|gone/.test(e) ? `😮 ${t("dropTaken")}` : /far/.test(e) ? t("dropFar") : t("dropErr"), 3000);
        return false;
      }
      code = r.code;
    }
    const walked = street ? await scene() : null;
    const from = ctrlRef.current?.collectDrop(d.id) ?? null;
    flyToWallet(walked ?? from);
    keep((l) => (l.some((x) => x.coupon === d.coupon) ? l.filter((x) => x.coupon !== d.coupon) : l));
    setNearDrop(null);
    flash(`🎟️ +1 ${t("gotCoupon")} ${pickName(d.title, L)}`, 3200);
    const mine: MyCoupon = {
      id: Date.now(), coupon_id: d.coupon, code: code!, claimed_at: new Date().toISOString(), used_at: null, title: d.title, body: {},
      valid_to: todayKST(), shop: d.shop, lat: d.lat, lon: d.lon, area: area.id,
    };
    // 지도에서 바로 빼고(같은 쿠폰의 다른 상자도), 쿠폰함은 서버 값으로 다시 읽음
    window.setTimeout(() => {
      setDrops((list) => list.filter((x) => x.id !== d.id));
      if (demo) setWallet((w) => [mine, ...w]);
      else void myCoupons().then(setWallet);
    }, 50);
    return true;
  };
  /** 쿠폰 나눠 주는 사람이 줄 수 있는 쿠폰 (가방에 담아 둔 것 빼고) */
  const giftable = shownDrops.filter((d) => !kept.some((k) => k.coupon === d.coupon));
  const giftPrize = giftable.length ? ("coupon" as const) : ("luck" as const);
  /** 가위바위보를 이겼을 때: 가까운 가게의 쿠폰을 받고, 줄 쿠폰이 없으면 행운 쪽지 */
  const takeGift = async () => {
    const at = (meModeRef.current === "gps" && gpsRef.current) || ctrlRef.current?.walkGeo(), d = at && [...giftable].sort((a, b) => nearM(a, at) - nearM(b, at))[0];
    if (d && (await grab(d, true))) return "coupon" as const;
    await ctrlRef.current?.giftDrop({ coupon: -1 - LOCALES.indexOf(L), title: NOTE.title[L], shop: NOTE.from[L] });
    return "luck" as const;
  };
  useEffect(() => {
    if (ready) ctrlRef.current?.setGiverSign(SIGN[giftPrize][L], SIGN.game[L]);
  }, [ready, giftPrize, L]);

  /** 걸어보기 미니맵: 지금 지역 지도와 이름난 곳 */
  const walkInfo = () => {
    const m = ctrlRef.current?.mapData;
    if (!m) return null;
    const o = areaOrigin(area);
    const names = pins
      .filter((p) => p.curated || p.landmark)
      .sort((a, b) => (a.tier ?? 3) - (b.tier ?? 3))
      .map((p) => [...toLocal(p.lat, p.lon, o), p.name] as [number, number, string]);
    return { ...m, names };
  };

  /** 거리에서 만난 사람이 아는 것: 이 지도의 핀·행사·제보 */
  const talkWorld = (): TalkWorld => {
    const seen = new Set<string>();
    return {
      L, area: area.name[L], pins, reports, today: todayKST(), now: Date.now(), hour: new Date(Date.now() + 9 * 3600e3).getUTCHours(),
      events: [...FEST_EVENTS, ...events].filter((e) => (e.area === area.id || (e.lat != null && e.lon != null && inBbox(e as { lat: number; lon: number }, area.bbox))) && !seen.has(e.id) && !!seen.add(e.id)),
      plans: planLib
        ? plans.map((p) => ({
            id: p.id,
            say: planLib.planSay(p, L),
            items: p.steps
              .filter((x, i, a) => x.inside && a.findIndex((y) => y.id === x.id) === i && pins.some((q) => q.id === x.id))
              .slice(0, 4)
              .map((x) => ({ id: x.id, icon: planLib.ROLE[x.roles[0]].i, name: x.name[L], note: x.roles.map((k) => planLib.ROLE[k].tag[L]).join(" · "), lat: x.lat, lon: x.lon })),
          }))
        : [],
    };
  };
  /** 이야기 속 장소의 카드 (행사는 행사 핀이나 공연장 핀, 제보는 제보 창) */
  const talkCard = (i: TalkItem) => {
    if (i.id.startsWith("rp:")) return setPanel("report");
    const e = i.id.startsWith("ev:") ? [...FEST_EVENTS, ...events].find((x) => x.id === i.id.slice(3)) : undefined;
    const p = pins.find((x) => x.id === (e ? `e-${e.id}` : i.id)) ?? (e ? pins.find((x) => x.id === `v-${e.venue}`) ?? pins.filter((x) => nearM(x, i) < 60).sort((a, b) => nearM(a, i) - nearM(b, i))[0] : undefined);
    if (p) pick(p);
    else if (e?.url) window.open(e.url, "_blank", "noopener");
    else setPanel("events");
  };

  const nextDrop = () => {
    if (!shownDrops.length) return;
    const g = gpsRef.current;
    const list = g ? [...shownDrops].sort((a, b) => nearM(a, g) - nearM(b, g)) : shownDrops;
    const d = list[dropCycle.current++ % list.length];
    setSel(null);
    ctrlRef.current?.focus(d.id);
    flash(`🎁 ${pickName(d.shop, L)} · ${pickName(d.title, L)}${g ? ` (≈${Math.round(nearM(d, g))}m)` : ""}`, 3000);
  };

  // 알림: 구독 중이면 지금 보는 지역(동네)만 갱신
  useEffect(() => {
    if (ready) void updatePushArea(L, area.id);
  }, [ready, area.id, L]);
  useEffect(() => {
    if (panel === "settings") recentNotices(push.ads).then(setNotices);
  }, [panel, push.ads]);

  const togglePush = async (patch: Partial<PushPrefs>) => {
    const want = { ...push, ...patch };
    setPushMsg("…");
    try {
      const r = await applyPush(want, L, area.id, tokenRef.current);
      setPush(r.prefs);
      setPushMsg(r.error === "denied" ? t("notifDenied") : r.error ? t("notifErr") : r.prefs.info || r.prefs.ads ? `✅ ${t("notifOn")}` : "");
    } catch {
      setPushMsg(t("notifErr"));
    }
  };

  // 아바타 모양 반영 (위치를 켰을 때만 지도에 보임)
  useEffect(() => {
    ctrlRef.current?.setAvatar(look, meMode !== "off");
    if (meMode !== "off" && gpsRef.current && meMode === "gps") ctrlRef.current?.setMe(gpsRef.current, true);
    else if (meMode === "traveler") ctrlRef.current?.setMe(travelerSpot(area.id), true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 지역이 바뀔 땐 지역 로딩 쪽에서 처리
  }, [ready, look, meMode]);

  // 주변 여행자: 지역 묶음으로 1분마다

  // 공유 중이면 1분마다 "아직 여기 있어요" (동네 단위)
  useEffect(() => {
    if (meMode !== "gps" || !settings.share) return;
    const id = window.setInterval(() => {
      const g = gpsRef.current;
      if (g && look) {
        lastPub.current.at = 0;
        share(g.lat, g.lon, area.id, look);
      }
    }, 60000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meMode, settings.share, look, area.id]);

  // 페이지를 떠나면 위치 추적 끄기
  useEffect(
    () => () => {
      watchRef.current?.();
    },
    [],
  );

  // 인터넷 연결 끊김 표시 (내려받은 지역은 계속 보임)
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  // 앱 알림을 눌러 들어왔을 때: 그 지역·장소로
  const openNote = useRef<(to: NoteTarget) => void>(() => {});
  useEffect(() => {
    openNote.current = (to) => {
      if (!to.area || !AREAS.some((a) => a.id === to.area)) return;
      if (to.area === area.id) {
        const p = to.pin ? pins.find((x) => x.id === to.pin) : undefined;
        if (p) pick(p);
      } else {
        if (to.pin) pendingSel.current = to.pin;
        setSel(null);
        setAreaId(to.area);
      }
    };
  });
  useEffect(() => onNoteOpen((to) => openNote.current(to)), []);

  const changeLook = (l: AvatarLook) => {
    setLook(l);
    saveLook(l);
    // 계정에도 저장 (꾸미는 동안 너무 자주 보내지 않게 1초 모아서)
    const uid = uidRef.current;
    if (uid) {
      window.clearTimeout(lookSaveTimer.current);
      lookSaveTimer.current = window.setTimeout(() => void saveProfile(uid, { look: l }), 1000);
    }
    const g = gpsRef.current;
    if (g && meMode === "gps") share(g.lat, g.lon, area.id, l, true);
  };

  const toggleShare = (on: boolean) => {
    update({ share: on });
    if (!on) void leavePresence();
    else {
      const g = gpsRef.current;
      if (g && look && meMode === "gps") {
        lastPub.current = { at: 0, cell: "" };
        void publishPresence(area.id, g.lat, g.lon, look);
      }
    }
  };

  // 지도 톡: 카드·창이 열려 있으면 닫고, 아니면 메뉴 숨기기/보이기
  useEffect(() => {
    failRef.current = () => flash(STREET_FAIL[L], 5000);
    tapRef.current = () => {
      if (talking || picking) return;
      if (sel || panel !== "none") {
        setSel(null);
        setPanel("none");
        return;
      }
      setHudOn((v) => !v);
    };
  });

  // ── 지도 위 창과 내 정보 탭이 같이 쓰는 것
  const canClaim = (k: KeptDrop) => meMode === "gps" && !!gpsRef.current && nearM(k, gpsRef.current) <= PICK_RANGE;
  const claimKept = (k: KeptDrop) => {
    setPanel("none");
    void grab(k);
  };
  const whereKept = (k: KeptDrop) => {
    setPanel("none");
    ctrlRef.current?.setWalk(false);
    if (k.area !== area.id) setAreaId(k.area);
    else window.setTimeout(() => ctrlRef.current?.focus(k.id), 60);
  };
  const redeemCoupon = async (c: MyCoupon) => {
    const e = demo ? null : await redeem(c.id);
    if (e) return t("dropErr");
    setWallet((w) => w.map((x) => (x.id === c.id ? { ...x, used_at: new Date().toISOString() } : x)));
    return null;
  };
  const shopOf = (c: MyCoupon) => {
    setPanel("none");
    if (c.area && c.area !== area.id) setAreaId(c.area);
    const pin = pins.find((p) => p.biz && Math.abs(p.lat - c.lat) < 1e-6 && Math.abs(p.lon - c.lon) < 1e-6);
    if (pin) pick(pin);
  };
  const walletLabels = {
    wallet: t("wallet"), walletEmpty: t("walletEmpty"), useAtShop: t("useAtShop"), usedMark: t("usedMark"), showStaff: t("showStaff"),
    markUsed: t("markUsed"), confirmUse: t("confirmUse"), until: t("until"), goShop: t("goShop"), close: t("close"),
  };
  /** 여행 일정. via: 지도로 가는 일을 하는 법 (내 정보 탭에서는 지도 탭으로 옮긴 다음) */
  const tripPlan = (via: (f: () => void) => void, bare = false) => (
    <TripPlan
      bare={bare}
      locale={L}
      t={t}
      events={events}
      yts={yts.items}
      defaultLikes={profile?.interests}
      onPlace={(p) => via(() => goTripPlace(p))}
      onEvent={(e) => via(() => goTripEvent(e))}
      onYt={(y) => via(() => goYt(y))}
      onDay={(d, n) => via(() => goTripDay(d, n))}
    />
  );
  const accountPanel = (bare: boolean) => (
    <AccountPanel
      key={`${email ?? ""}-${profile ? 1 : 0}`}
      locale={L}
      t={t}
      email={email}
      profile={profile}
      helper={bare ? me?.sheet === "helper" : acctHelp}
      bare={bare}
      extra={bare ? undefined : (
        <>
          <AvatarStudio card look={look} locale={L} onChange={changeLook} />
          {tripPlan((f) => f())}
          <StampLog rows={stampRows()} locale={L} onOpen={openStamp} />
        </>
      )}
      onSave={async (info) => {
        const uid = uidRef.current;
        if (!uid) return null;
        const e = await saveProfile(uid, info);
        if (!e) {
          setProfile((p) => (p ? { ...p, ...info } : p));
          if (look) changeLook({ ...look, name: info.nickname || look.name, flag: info.country || undefined });
        }
        return e;
      }}
      onSuggest={(info) => {
        const uid = uidRef.current;
        if (uid) {
          void saveProfile(uid, info);
          setProfile((p) => (p ? { ...p, ...info } : p));
        }
        changeLook(suggestLook(look ?? loadLook() ?? randomLook(""), info));
        showMe("avatar");
      }}
      onSignedUp={onSignedUp}
      recoverySent={recoverySent}
      onEditAvatar={() => {
        ensureLook();
        showMe("avatar");
      }}
      onClose={() => (me ? me.open(null) : setPanel("none"))}
    />
  );
  const avatarPanel = (bare: boolean) => (
    <AvatarEditor
      bare={bare}
      look={look ?? DEFAULT_LOOK}
      locale={L}
      share={presenceReady ? settings.share : undefined}
      onShare={toggleShare}
      labels={{
        title: t("avatar"), name: t("name"), random: t("random"),
        done: t("done"), myLoc: t("myLoc"), privacy: t("locPrivacy"), close: t("close"), share: t("share"), shareHint: t("shareHint"),
      }}
      onChange={changeLook}
      onClose={() => (me ? me.open(null) : setPanel("none"))}
      onLocate={() => {
        const go = () => (meMode === "off" ? locate() : ctrlRef.current?.focusMe());
        setPanel("none");
        if (me) me.toMap(go);
        else go();
      }}
    />
  );

  return (
    <div className={`${s.root} ${dark ? s.night : ""} ${night && clean ? s.nightMap : ""} ${hudOn ? "" : s.hudOff} ${walking && !hudOn ? s.walkOff : ""}`}>
      <div ref={hostRef} className={s.canvasHost} />
      {!online && <div className={ax.offline}>📴 {t("offNow")}</div>}
      {permAsk && (
        <PermissionSheet
          title={t(permAsk === "loc" ? "permLocTitle" : "permNoteTitle")}
          body={t(permAsk === "loc" ? "permLocBody" : "permNoteBody")}
          go={t("permGo")}
          more={permAsk === "loc" ? { href: "/terms/", label: t("permLocMore") } : undefined}
          later={t("permLater")}
          onGo={() => {
            markExplained(permAsk);
            setPermAsk(null);
            permNext.current();
          }}
          onLater={() => setPermAsk(null)}
        />
      )}

      {/* 관광지 핀 */}
      <div className={s.pins} ref={pinsLayerRef} data-top={sub === "top" ? "" : undefined} style={{ "--ls": settings.labelSize ?? 1 } as React.CSSProperties}>
        {visible.map((p) => {
          const done = stamps.includes(p.id);
          return (
            <button
              key={p.id}
              ref={(el) => {
                if (el) pinRefs.current.set(p.id, el);
                else pinRefs.current.delete(p.id);
              }}
              className={`${s.pin} ${p.curated ? "" : s.pinSmall} ${p.tier === 1 ? s.pinMust : ""} ${sel?.id === p.id ? s.pinSel : ""} ${cur && !stepOf.has(p.id) ? s.pinDim : ""} ${p.ended ? s.pinEnded : ""} ${feedHi === p.id ? s.feedOn : ""} ${festMark.has(p.id) ? s.pinFest : ""}`}
              style={{ ["--c" as string]: CAT_COLOR[p.cat] }}
              onClick={() => pick(p)}
              aria-label={p.name}
            >
              <span className={s.pinHead}>
                {done ? "⭐" : <Ico i={(p.event && festMark.get(p.id)) || (p.icon ?? CAT_ICON[p.cat])} />}
                {festMark.has(p.id) && !p.event && <span className={s.pinFestBadge}>{festMark.get(p.id)}</span>}
                {stepOf.has(p.id) && <span className={s.pinStep}>{stepOf.get(p.id)}</span>}
                {!stepOf.has(p.id) && (hotRank.has(p.id) || (p.hall && hotRank.has(p.hall.id))) ? (
                  <span className={s.pinHot}>🔥</span>
                ) : (
                  !stepOf.has(p.id) && p.fresh && <span className={s.pinHot}>🆕</span>
                )}
                {p.mich && <span className={`${s.pinMich} ${p.mich.g ? "" : s.pinBib}`}>{michBadge(p.mich.g)}</span>}
                {p.local && <span className={s.pinLocal}>🗣️</span>}
                {p.top && <span className={s.pinTop}>👑{p.top.r}</span>}
                {p.best && !p.local && <span className={s.pinBest}>💎</span>}
                {p.yt && <span className={s.pinYt}>{ytIcon(p.yt.v)}</span>}
                {p.legacy && <span className={s.pinLegacy}>{p.legacy.k.slice(0, 2).map((k) => LEGACY_ICON[k]).join("")}</span>}
                {p.crowd && cityOn && (() => {
                  const lv = cgLevel(crowdLv.get(p.crowd.code)?.cg);
                  return lv >= 0 ? <span className={s.pinCrowd} style={{ background: CG_COLOR[lv] }} title={cgText(crowdLv.get(p.crowd.code)?.cg, L)} /> : null;
                })()}
              </span>
              {settings.labels && (
                <span className={s.pinLabel}>
                  {p.ended && <span className={s.endedTag}>{t("endedTag")}</span>}
                  {p.name}
                  {talkN.has(p.id) && <span className={s.pinTalk}>💬{talkN.get(p.id)}</span>}
                  {isEat(cat) && p.fk && <PinDish ids={p.fk} name={p.name} L={L} />}
                </span>
              )}
              <span className={s.pinStem} />
            </button>
          );
        })}
        {meMode !== "off" && look && (
          <div ref={meTagRef} className={s.meTag}>
            {flag(look.flag ?? "")} {look.name || t("me")}
            {meMode === "traveler" ? " ✈️" : ""}
          </div>
        )}
        {neighbors.map((n) => (
          <div
            key={n.id}
            className={s.otherTag}
            ref={(el) => {
              if (el) otherTagRefs.current.set(n.id, el);
              else otherTagRefs.current.delete(n.id);
            }}
          >
            👋 {flag(n.look.flag ?? "")} {n.look.name || "🙂"}
          </div>
        ))}
        {reports.map((r) => (
          <button
            key={`r${r.id}`}
            className={`${s.reportPin} ${s[`rp_${r.kind}`] ?? ""} ${r.kind === "crowd" && (r.detail.level ?? 0) >= 2 ? s.rpHot : ""} ${feedHi === `r-${r.id}` ? s.feedOn : ""}`}
            ref={(el) => {
              if (el) reportRefs.current.set(`r-${r.id}`, el);
              else reportRefs.current.delete(`r-${r.id}`);
            }}
            onClick={() => {
              setSel(null);
              setSelReport(r);
            }}
          >
            {r.kind === "busking" && (
              <span className={s.notes} aria-hidden>
                ♪ ♫
              </span>
            )}
            <span>{reportIcon(r)}</span>
            <b>{reportLabel(r, RT)}</b>
            <i>{agoText(r.created_at, RT)}</i>
          </button>
        ))}
        {edgeTags.map((e) => (
          <button
            key={e.id}
            className={s.edgeTag}
            ref={(el) => {
              if (el) edgeRefs.current.set(e.id, el);
              else edgeRefs.current.delete(e.id);
            }}
            onClick={() => flyTo(e.area)}
          >
            {e.name} <i>›</i>
          </button>
        ))}
        {!walking &&
          settings.trails &&
          [...trails]
            .sort((x, y) => Number(y.id === trailOn) - Number(x.id === trailOn))
            .filter((x, i) => x.id === trailOn || panel === "trail" || (x.kind !== "path" ? i < 4 : i < 2))
            .map((x) => (
              <button
                key={`${area.id}${x.id}`}
                className={ts.tag}
                data-on={x.id === trailOn ? "1" : ""}
                style={{ "--c": x.color } as React.CSSProperties}
                ref={(el) => {
                  if (el) trailRefs.current.set(`t-${x.id}`, el);
                  else trailRefs.current.delete(`t-${x.id}`);
                }}
                onClick={() => {
                  setTrailPick({ area: area.id, id: x.id });
                  setPanel("trail");
                }}
              >
                {x.tag[L]}
              </button>
            ))}
        {!walking &&
          settings.trails &&
          trailPeaks.filter((p, i) => panel === "trail" || (i < 3 && (p.m ?? 0) > 200)).map((p) => (
            <button
              key={`${area.id}${p.id}`}
              className={ts.peak}
              ref={(el) => {
                if (el) trailRefs.current.set(p.id, el);
                else trailRefs.current.delete(p.id);
              }}
              onClick={() => setPanel("trail")}
            >
              ▲ {p.n[L]} {p.m ? <small>{p.m}m</small> : null}
            </button>
          ))}
        {social.acts.map((a) => (
          <button
            key={`a${a.id}`}
            className={`${s.socialPin} ${s.socialAct}`}
            ref={(el) => {
              if (el) socialRefs.current.set(`s-a${a.id}`, el);
              else socialRefs.current.delete(`s-a${a.id}`);
            }}
            onClick={() => openCommunity({ tab: "act", act: a.id })}
          >
            🙋 <b>{a.title.length > 14 ? `${a.title.slice(0, 13)}…` : a.title}</b>
            <i>
              {new Date(a.starts_at).toLocaleTimeString(L, { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Seoul" })} · {a.joined}/{a.capacity}
            </i>
          </button>
        ))}
        {social.posts.map((p) => (
          <button
            key={`p${p.id}`}
            className={s.socialPin}
            title={p.title}
            ref={(el) => {
              if (el) socialRefs.current.set(`s-p${p.id}`, el);
              else socialRefs.current.delete(`s-p${p.id}`);
            }}
            onClick={() => openCommunity({ tab: "board", post: p.id })}
          >
            {POST_ICON[p.kind]}
          </button>
        ))}
        {cityShown.map((x) => {
          const lv = cgLevel(x.cg);
          return (
            <button
              key={`c${x.code}`}
              className={`${cl.pin} ${lv === 3 ? cl.pinHot : ""}`}
              ref={(el) => {
                if (el) cityRefs.current.set(`c-${x.code}`, el);
                else cityRefs.current.delete(`c-${x.code}`);
              }}
              onClick={() => {
                setSel(null);
                setSelReport(null);
                setSelCity(x.code);
              }}
              title={`${x.name} · ${cgText(x.cg, L)}`}
            >
              <span className={cl.pinDot} style={{ background: lv >= 0 ? CG_COLOR[lv] : "#999" }} />
              <b>{x.name.length > 11 ? `${x.name.slice(0, 10)}…` : x.name}</b>
              <i style={{ color: lv >= 0 ? CG_COLOR[lv] : undefined }}>{cgText(x.cg, L)}</i>
              {x.acc > 0 && <span className={cl.pinAcc}>⚠️</span>}
            </button>
          );
        })}
        {!walking && shownDrops.map((d) => (
          <button
            key={d.id}
            className={`${s.dropHit} ${nearDrop?.id === d.id ? s.dropReady : ""}`}
            ref={(el) => {
              if (el) dropRefs.current.set(d.id, el);
              else dropRefs.current.delete(d.id);
            }}
            onClick={() => void grab(d)}
            aria-label={`${pickName(d.shop, L)} ${pickName(d.title, L)}`}
          >
            {nearDrop?.id === d.id && <span>{t("pickUp")}</span>}
          </button>
        ))}
      </div>

      {/* 좌상단: 지역·언어, 그 아래 카테고리 (세로로 쌓여 겹치지 않음) */}
      <div className={s.leftCol} style={panel === "search" ? { visibility: "hidden" } : undefined}>
        {/* 1줄: 동네·검색·언어 | 레벨·XP */}
        <div className={`${s.hudRow} ${s.keepRow}`}>
        <header className={`${s.hud} ${s.top} ${s.keep}`}>
          <button className={s.areaBtn} onClick={() => setPanel(panel === "areas" ? "none" : "areas")}>
            <b><span className={s.areaIco}>🗺️ </span>{area.name[L]}</b>
            <span>▾</span>
          </button>
          <button className={s.searchBtn} onClick={() => setPanel(panel === "search" ? "none" : "search")} aria-label={t("search")} title={t("search")}>
            🔍
          </button>
          <nav className={s.langs} aria-label="language">
            {LOCALES.map((l) => (
              <Link key={l} href={`/${l}/${appSeg}?area=${area.id}`} className={l === locale ? s.on : ""} prefetch={false}>
                {LOCALE_LABEL[l]}
              </Link>
            ))}
          </nav>
          {/* 좁은 화면: 언어는 드롭다운 하나로 */}
          <label className={s.langSel}>
            <span aria-hidden>🌐</span>
            <select
              aria-label="language"
              value={locale}
              onChange={(e) => router.push(`/${e.target.value}/${appSeg}?area=${area.id}`)}
            >
              {LOCALES.map((l) => (
                <option key={l} value={l}>
                  {LOCALE_LABEL[l]}
                </option>
              ))}
            </select>
          </label>
        </header>
        <div className={`${s.hud} ${s.xpPill}`} role="button" tabIndex={0} title={t("account")} onClick={() => (me ? me.open() : setPanel(panel === "account" || panel === "avatar" ? "none" : "account"))}>
          <span className={s.xpAv}>{email ? flag(profile?.country ?? "") || "👤" : "🧑‍🎨"}</span>
          <span className={s.xpTxt}>
            <b>
              Lv.{level} <small>⭐{stamps.length}/{PLACES.length}</small>
            </b>
            <i className={s.xpBar}>
              <em style={{ width: `${xp % 100}%` }} />
            </i>
          </span>
        </div>
        </div>

        {/* 2줄: 코스·하루 추천·둘레길 | 장소 메뉴(카테고리) | 날씨 — 휴대폰에선 장소 메뉴만 따로 한 줄로 동네 이름 바로 아래 (CSS .menuRow) */}
        <div className={`${s.hudRow} ${s.menuRow}`}>
        {(areaCourses.length > 0 || !area.city || plans.length > 0 || trails.length > 0 || trailPeaks.length > 2) && (
        <div className={`${s.hud} ${s.chips} ${s.toolChips}`}>
          {(areaCourses.length > 0 || !area.city) && (
            <button className={`${s.row3Btn} ${row3Open || cur ? s.row3BtnOn : ""}`} aria-expanded={row3Open || !!cur} onClick={() => setRow3Open(!row3Open)}>
              🚶 {t("course")}
              {!area.city && " · 🚦"} <span aria-hidden>{row3Open || cur ? "▴" : "▾"}</span>
            </button>
          )}
          {plans.length > 0 && (
            <button className={`${ps.chip} ${panel === "plan" ? s.on : planPoke ? ps.poke : ""}`} aria-expanded={panel === "plan"} onClick={() => setPanel(panel === "plan" ? "none" : "plan")}>
              🧭 {t("dayPlan")}
            </button>
          )}
          {(trails.length > 0 || trailPeaks.length > 2) && (
            <button className={panel === "trail" ? s.on : ""} aria-expanded={panel === "trail"} onClick={() => (setSel(null), setPanel(panel === "trail" ? "none" : "trail"))}>
              🥾 {TRAIL_T.chip[L]}
            </button>
          )}
        </div>
        )}
        <div className={`${s.hud} ${s.chips} ${s.placeChips}`} ref={placeRow}>
          {CATS.map((c) => (
            <button
              key={c}
              className={c === cat ? s.on : ""}
              aria-expanded={c === cat && hasSubRows ? subOpen : undefined}
              onClick={() => {
                if (c === cat && hasSubRows) return setSubOpen(!subOpen);
                setCat(c);
                setSub(null);
                setKind(null);
                setSubOpen(true);
              }}
            >
              {c === "all" ? t("all") : c === "must" ? `⭐ ${t("must")}` : c === "market" ? `${SUBS.market.icon} ${t("marketStreet")}` : <><Ico i={CAT_ICON[c]} /> {t(c === "view" ? "catView" : c === "service" ? "catService" : c === "souvenir" ? "catSouvenir" : c)}</>}
              {c === cat && hasSubRows && (
                <>
                  {picked && <span className={s.pickedSub}>· {picked}</span>}
                  <span aria-hidden>{subOpen ? "▴" : "▾"}</span>
                </>
              )}
            </button>
          ))}
        </div>
        <div className={`${s.hud} ${s.wxPill}`} title={t("weather")}>
          <span className={s.wxIco}>{otherSeason && settings.weather === "auto" ? SEASON_ICON[otherSeason] : WX_ICON[weatherNow]}</span>
          <span className={s.wxTxt}>
            <b>
              {t(otherSeason && settings.weather === "auto" ? otherSeason : weatherNow)}
              {fc?.tmp !== undefined && settings.weather === "auto" && !otherSeason ? ` ${fc.tmp}°` : ""}
            </b>
            <small>
              {t("dust")} <b className={s[`dust${dustNow}`]}>{t(`dust${dustNow}` as DictKey)}</b>
            </small>
          </span>
        </div>
        </div>
        {subOpen && isEat(cat) && (
          <FoodChips
            list={kindList}
            sel={kind}
            chip={cat}
            locale={L}
            onPick={(id) => {
              setKind(id ? { cat, id } : null);
              if (id && !(kind && kindPath(kind).includes(id))) setSubOpen(false); // 새로 고르면 접고, ✕로 한 층 위로 갈 땐 펼친 채로
            }}
          />
        )}
        {subOpen && SUB_OF[cat] && (
          <div className={`${s.hud} ${s.chips} ${s.subChips}`}>
            {SUB_OF[cat]!.filter((k) => (!area.city || !SEOUL_ONLY_SUB.has(k)) && (area.city === "jeju" || !JEJU_ONLY_SUB.has(k))).filter((k) => k !== "best" || hasBest).map((k) => (
              <button
                key={k}
                className={sub === k ? s.on : ""}
                onClick={() => {
                  setSub(sub === k ? null : k);
                  if (sub !== k && !SUB_MORE.has(k)) setSubOpen(false);
                }}
              >
                {SUBS[k].icon} {t(SUB_LABEL[k])}
              </button>
            ))}
            {cat === "food" && sub === "best" && (
              <button className={bestOpen ? s.on : ""} onClick={() => setBestOpen(!bestOpen)}>
                📋 {t("bestList")}
              </button>
            )}
            {(cat === "food" || cat === "cafe") && sub === "yt" && (
              <button className={ytOpen ? s.on : ""} onClick={() => setYtOpen(!ytOpen)}>
                📋 {t("ytList")}
              </button>
            )}
            {/* 유튜버별로 골라 보기: 다시 누르면 모두 */}
            {(cat === "food" || cat === "cafe") &&
              sub === "yt" &&
              ytCreators.length > 1 &&
              ytCreators.map((c) => (
                <button
                  key={c}
                  className={ytWho === c ? s.on : ""}
                  onClick={() => {
                    setYtWho(ytWho === c ? "" : c);
                    if (ytWho !== c) setSubOpen(false);
                  }}
                >
                  {yts.creators[c].icon} {creatorName(yts, c, L).split(" · ")[0]}
                </button>
              ))}
            {cat === "food" && (
              <button className={gTop ? s.on : ""} onClick={() => setGTop(!gTop)}>
                ⭐ {t("gTop")}
              </button>
            )}
            {cat === "food" && (
              <>
                {/* 네이버·카카오 맛집은 저장하지 않고 그 지도 앱 검색을 바로 엶 (약관) */}
                <a className={s.extLink} href={`https://map.naver.com/p/search/${encodeURIComponent(`${area.name.ko.split(/[·(]/)[0].trim()} 맛집`)}`} target="_blank" rel="noopener noreferrer">
                  N {t("naverFood")} ↗
                </a>
                <a className={s.extLink} href={`https://map.kakao.com/?q=${encodeURIComponent(`${area.name.ko.split(/[·(]/)[0].trim()} 맛집`)}`} target="_blank" rel="noopener noreferrer">
                  K {t("kakaoFood")} ↗
                </a>
              </>
            )}
          </div>
        )}
        {/* 실시간 혼잡 토글 | 추천 코스 — 휴대폰에선 '코스 ▾'를 누르거나 코스를 고르면 보임 */}
        <div className={`${s.hudRow} ${row3Open || cur ? "" : s.row3Folded}`}>
        {/* 서울시 실시간 도시데이터라 부산 지역에선 숨김 */}
        <div className={`${s.hud} ${cl.toggleRow}`} style={area.city ? { display: "none" } : undefined}>
          <button className={cl.toggle} role="switch" aria-checked={cityOn} onClick={toggleCity} aria-label={CL[L].toggle} title={CL[L].toggle}>
            <span className={cl.track} aria-hidden />
            🚦 <span className={cl.toggleTxt}>{CL[L].toggle}</span>
          </button>
          {cityOn && cityShown.length > 0 && (
            <div className={cl.legend} aria-hidden>
              {CL[L].cg.map((g, i) => (
                <span key={g}>
                  <i style={{ background: CG_COLOR[i] }} />
                  {g}
                </span>
              ))}
            </div>
          )}
        </div>
        {areaCourses.length > 0 && (
          <div className={`${s.hud} ${s.chips} ${s.courseChips}`}>
            <span className={s.courseLbl}>🚶 {t("courses")}</span>
            {cur && <button onClick={() => pickCourse(null)}>✕ {t("courseOff")}</button>}
            {areaCourses.map((c, i) => (
              <button key={c.id} className={course === c.id ? s.courseOn : ""} onClick={() => pickCourse(course === c.id ? null : c.id)}>
                {c.emoji} {c.kind === "mine" ? "" : `${i + (areaCourses[0]?.kind === "mine" ? 0 : 1)} · `}{pickName(c.name, L)}
              </button>
            ))}
          </div>
        )}
        </div>
        {cur && (() => {
          const st = courseStats(curStops);
          const done = curStops.filter((x) => stamps.includes(x.id)).length;
          const h = String(Math.max(0.5, st.minutes / 60)).replace(/\.0$/, "");
          return (
            <div className={`${s.hud} ${s.courseCard}`}>
              <button className={s.x} onClick={() => pickCourse(null)} aria-label={t("close")}>
                ✕
              </button>
              <b>
                {cur.kind === "mine" ? "❤️" : `${t("course")} ${areaCourses.indexOf(cur) + (areaCourses[0]?.kind === "mine" ? 0 : 1)} ·`} {pickName(cur.name, L)}
                {cur.kind === "kto" && <span className={s.ktoTag}>🏛️ {t("ktoCourse")}</span>}
              </b>
              <small>
                ⏱ {cur.time ? courseTime(cur.time, L) : t("hoursFmt").replace("{h}", h)} · 🚶 {(st.meters / 1000).toFixed(1)}km · ⭐ {done}/{curStops.length}
                {done === curStops.length && ` · 🏅 ${t("courseDone")}`}
              </small>
              {cur.kind === "mine" && (
                <button className={`${s.cmBack} ${s.reorderBtn}`} onClick={() => setReorder(!reorder)}>
                  ↕️ {reorder ? t("reorderDone") : t("reorder")}
                </button>
              )}
              {cur.kind === "mine" && reorder ? (
                <ol className={s.reorderList}>
                  {curStops.map((x, i) => (
                    <li key={x.id}>
                      <span>{pickName(x.name, L)}</span>
                      <button disabled={i === 0} onClick={() => updateSaved((l) => moveSaved(l, x.id, -1))} aria-label="up">↑</button>
                      <button disabled={i === curStops.length - 1} onClick={() => updateSaved((l) => moveSaved(l, x.id, 1))} aria-label="down">↓</button>
                      <button onClick={() => updateSaved((l) => l.filter((y) => y.id !== x.id))} aria-label="remove">✕</button>
                    </li>
                  ))}
                </ol>
              ) : (
              <div className={s.courseStops}>
                {curStops.map((x, i) => (
                  <span key={x.id}>
                    {i > 0 && <i aria-hidden>→</i>}
                    <button
                      className={stamps.includes(x.id) ? s.stopDone : ""}
                      onClick={() => {
                        const p = pins.find((q) => q.id === x.id);
                        if (p) pick(p);
                        else ctrlRef.current?.focusAt(x.lat, x.lon);
                      }}
                    >
                      <em>{stamps.includes(x.id) ? "✓" : i + 1}</em> {pickName(x.name, L)}
                    </button>
                  </span>
                ))}
              </div>
              )}
              {cur.tip && <small className={s.courseTip}>💡 {pickName(cur.tip, L)}</small>}
              {curStops.length > 0 && (
                <div>
                  <CalendarAdd kind="course" locale={L} id={cur.id} name={pickName(cur.name, L)} emoji={cur.emoji} tip={cur.tip ? pickName(cur.tip, L) : undefined} stops={curStops} />
                </div>
              )}
              {cur.kind === "kto" && <small className={s.courseTip}>{t("ktoSrc")}</small>}
            </div>
          );
        })()}
        {/* 도움말·축제 칩·미니지도·나침반: 위 메뉴 바로 아래에 붙여 지도 자리를 넓게 */}
        <div className={`${s.toolRow} ${s.keepRow}`}>
        {/* 도움말·막힐 때 (나침반은 오른쪽 미니지도 아래 locTools로 옮김) */}
        <div className={`${s.sideTools} ${s.keep}`}>
        <button className={`${s.hud} ${s.helpBtn}`} onClick={() => setGuide("legend")} aria-label={GUIDE_LABEL[L]} title={GUIDE_LABEL[L]}>
          ❓
        </button>
        <EssentialsButton locale={L} className={`${s.hud} ${s.helpBtn}`} />
        </div>
        {fest && festSpots.length > 0 && !area.city && (() => {
          const onN = festSpots.filter((x) => x.st.on.length).length;
          const dn = Math.round((Date.parse(fest.s) - Date.parse(festToday)) / 864e5);
          return (
            <button
              className={`${s.hud} ${s.festChip} ${panel === "fest" ? s.on : ""}`}
              onClick={() => setPanel(panel === "fest" ? "none" : "fest")}
              aria-label={`${fest.name[L]} ${dn > 0 ? `D-${dn}` : FEST_ON[L](onN)}`}
              title={fest.name[L]}
            >
              <span aria-hidden>{fest.emoji}</span>
              <b>{fest.name[L]}</b>
              <em>{dn > 0 ? `D-${dn}` : FEST_ON[L](onN)}</em>
            </button>
          );
        })()}
        {/* 오른쪽 끝: 작은 서울 위치 지도 (누르면 지역 고르기) + 그 아래 나침반 (2026-12-23 사용자: 나침반을 미니지도 아래로) */}
        <div className={`${s.locTools} ${s.keep}`}>
        {walking ? <WalkMap info={walkInfo} spot={() => { const w = ctrlRef.current?.walkSpot(); return w ? { ...w, goal: walkGoal?.area === area.id ? toLocal(walkGoal.lat, walkGoal.lon, areaOrigin(area)) : undefined } : null; }} locale={L} night={night} /> : <SeoulLocator area={area} locale={L} onOpen={() => setPanel(panel === "areas" ? "none" : "areas")} />}
        <button className={`${s.hud} ${s.compass}`} onClick={() => ctrlRef.current?.faceNorth()} title={t("north")} aria-label={t("north")}>
          <MapCompass roseRef={compassRef} roseClass={s.rose} night={dark} />
        </button>
        </div>
        </div>
      </div>

      {/* 우상단: 레벨·방위표시 */}
      {/* 오른쪽: 메뉴 막대 (접고 펴기, 5초 동안 안 쓰면 저절로 접힘) */}
      <div className={s.rightCol} onPointerDown={pokeCtl} onPointerMove={pokeCtl} onWheel={pokeCtl} onFocus={pokeCtl}>
      <button
        className={`${s.hud} ${s.ctlToggle}`}
        onClick={toggleCtl}
        aria-expanded={ctlOpen}
        aria-label={MENU_TOGGLE[L][ctlOpen ? 0 : 1]}
        title={MENU_TOGGLE[L][ctlOpen ? 0 : 1]}
      >
        {ctlOpen ? "»" : "☰"}
        {!ctlOpen && ((uid && unread > 0) || wallet.some((w) => !w.used_at)) && <i className={s.ctlDot} />}
      </button>
      {/* 우하단: 조작 */}
      <div className={`${s.hud} ${s.ctl} ${ctlOpen ? "" : s.ctlHidden}`}>
        <div className={s.ctlMenu}>
        <button className={`${s.walletBtn} ${s.reportBtn}`} onClick={() => setPanel(panel === "report" ? "none" : "report")} title={RT.title}>
          📣
        </button>
        <button className={s.walletBtn} onClick={() => setPanel(panel === "hot" ? "none" : "hot")} title={t("hotTitle")}>
          🔥
        </button>
        <button className={s.walletBtn} onClick={() => (panel === "community" ? setPanel("none") : openCommunity({}))} title={t("community")}>
          👥
          {uid && unread > 0 && <i>{unread > 99 ? "99+" : unread}</i>}
        </button>
        <button ref={walletBtn} className={s.walletBtn} onClick={() => setPanel(panel === "wallet" ? "none" : "wallet")} title={t("wallet")}>
          🎒
          {wallet.some((w) => !w.used_at) && <i>{wallet.filter((w) => !w.used_at).length}</i>}
        </button>
        <button className={meMode !== "off" ? s.live : ""} onClick={locate} title={t("myLoc")}>
          📍
        </button>
        <button onClick={() => setPanel(panel === "settings" ? "none" : "settings")} title={t("settings")}>
          ⚙️
        </button>
        <button onClick={() => setPanel(panel === "events" ? "none" : "events")} title={t("events")}>
          🎤
        </button>
        <button onClick={() => (panel === "dex" ? setPanel("none") : openDex())} title={t("dex")}>
          🍲
        </button>
        <button onClick={cycleView} title={t("view")}>
          🎥
        </button>
        </div>
        {/* 회전·확대·축소는 막대가 좁아도 늘 보이게 (위 메뉴만 스크롤) */}
        <button onClick={() => ctrlRef.current?.rotate(-1)}>⟲</button>
        <button onClick={() => ctrlRef.current?.rotate(1)}>⟳</button>
        <button onClick={() => ctrlRef.current?.zoomBy(0.8)}>＋</button>
        <button onClick={() => ctrlRef.current?.zoomBy(1.25)}>－</button>
      </div>
      {/* 내 위치: 오른쪽 아래 모서리에 늘 (메뉴를 숨겨도 남김) */}
      <button className={`${s.hud} ${s.myLoc} ${meMode !== "off" ? s.myLocOn : ""}`} onClick={goMe} aria-label={t("myLoc")} title={t("myLoc")} aria-pressed={meMode !== "off"}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <circle cx="12" cy="12" r="6.2" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="12" cy="12" r="2.8" fill="currentColor" className={s.myLocDot} />
          <path d="M12 1.8v3.4M12 18.8v3.4M1.8 12h3.4M18.8 12h3.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
      </div>

      {panel === "settings" && (
        <section className={`${s.hud} ${s.settings}`}>
          <button className={s.x} onClick={() => setPanel("none")} aria-label={t("close")}>
            ✕
          </button>
          <h4>⚙️ {t("settings")}</h4>
          <div className={s.row}>
            <span>{t("view")}</span>
            <div className={s.seg}>
              {VIEW_ORDER.map((v) => (
                <button key={v} className={settings.view === v ? s.on : ""} onClick={() => {
                  update(v === "dio" && settings.view !== "dio" ? { view: v, style: "real" } : { view: v });
                  if (v === "dio" && settings.view !== "dio") flash(t("dioHint"), 3200);
                }}>
                  {t(v)}
                </button>
              ))}
            </div>
          </div>
          <div className={s.row}>
            <span>{t("time")}</span>
            <div className={s.seg}>
              {(["auto", "morning", "day", "sunset", "night"] as TimeMode[]).map((v) => (
                <button key={v} className={settings.time === v ? s.on : ""} onClick={() => update({ time: v })}>
                  {t(v === "auto" ? "tNow" : v === "night" ? "nightT" : v)}
                </button>
              ))}
            </div>
          </div>
          <div className={s.row}>
            <span>{t("season")}</span>
            <div className={s.seg}>
              {(["auto", "spring", "summer", "autumn", "winter"] as const).map((v) => (
                <button key={v} className={settings.season === v ? s.on : ""} onClick={() => update({ season: v, seasonFx: v !== "auto" && v !== "winter" })}>
                  {v === "auto" ? t("tNow") : `${SEASON_ICON[v]} ${t(v)}`}
                </button>
              ))}
            </div>
          </div>
          <label className={s.row}>
            <span>{t(`fx_${seasonShown}` as DictKey)}</span>
            <input type="checkbox" checked={settings.seasonFx} onChange={(e) => update({ seasonFx: e.target.checked })} />
          </label>
          <div className={s.row}>
            <span>{t("weather")}</span>
            <div className={s.seg}>
              {(["auto", "clear", "cloudy", "rain", "snow"] as const).map((v) => (
                <button key={v} className={settings.weather === v ? s.on : ""} onClick={() => update({ weather: v })}>
                  {v === "auto" ? t("forecast") : `${WX_ICON[v]} ${t(v)}`}
                </button>
              ))}
            </div>
          </div>
          <div className={s.row}>
            <span>{t("dust")}</span>
            <div className={s.seg}>
              {[-1, 0, 1, 2, 3].map((v) => (
                <button key={v} className={settings.dust === v ? s.on : ""} onClick={() => update({ dust: v })}>
                  {v < 0 ? t("forecast") : t(`dust${v}` as DictKey)}
                </button>
              ))}
            </div>
          </div>
          <div className={s.row}>
            <span>{t("style")}</span>
            <div className={s.seg}>
              {(["anime", "real", "game", "toon"] as Style[]).map((v) => (
                <button key={v} className={settings.style === v ? s.on : ""} onClick={() => update({ style: v })}>
                  {t(v)}
                </button>
              ))}
            </div>
          </div>
          <label className={s.row}>
            <span>{t("quality")}</span>
            <input type="checkbox" checked={settings.quality} onChange={(e) => update({ quality: e.target.checked })} />
          </label>
          {settings.quality && (
            <div className={s.row}>
              <span>{t("fx")}</span>
              <div className={s.seg}>
                {(["off", "glow"] as const).map((v) => (
                  <button key={v} className={(settings.fx === "off" ? "off" : "glow") === v ? s.on : ""} onClick={() => update({ fx: v })}>
                    {t(v === "off" ? "fxOff" : "fxGlow")}
                  </button>
                ))}
              </div>
            </div>
          )}
          {settings.quality && (
            <div className={s.fxBox}>
              <span className={s.fxTitle}>{t("fxMore")}</span>
              {FX_KEYS.map((k) => (
                <label key={k} className={s.row}>
                  <span>{t(`fx_${k}` as "fx_sharp")}</span>
                  <input type="checkbox" checked={!!settings.fxs?.[k]} onChange={(e) => update({ fxs: { ...settings.fxs, [k]: e.target.checked } })} />
                </label>
              ))}
              <div className={s.row}>
                <span>{t("fx_grade")}</span>
                <div className={s.seg}>
                  {(["none", "film", "morning", "golden"] as const).map((v) => (
                    <button key={v} className={(settings.fxs?.grade ?? "none") === v ? s.on : ""} onClick={() => update({ fxs: { ...settings.fxs, grade: v } })}>
                      {t(`fxg_${v}` as "fxg_none")}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          <label className={s.row}>
            <span>{t("labels")}</span>
            <input type="checkbox" checked={settings.labels} onChange={(e) => update({ labels: e.target.checked })} />
          </label>
          {settings.labels && (
            <div className={s.row}>
              <span>{t("lblSize")}</span>
              <div className={s.seg}>
                {LABEL_SIZES.map(({ v, k }) => (
                  <button key={k} className={(settings.labelSize ?? 1) === v ? s.on : ""} aria-pressed={(settings.labelSize ?? 1) === v} onClick={() => update({ labelSize: v })}>
                    {t(k)}
                  </button>
                ))}
              </div>
            </div>
          )}
          {(["buildings", "landmarks", "bike", "trails", "shadows"] as const).map((k) => (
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
          {/* 위치: 언제든 켜고 끌 수 있음 */}
          <h4 className={s.subHead}>📍 {t("locSection")}</h4>
          <label className={s.optRow}>
            <input type="checkbox" checked={meMode !== "off"} onChange={() => locate()} />
            <span>
              {t("locNow")}
              <small>{t("locHint")}</small>
            </span>
          </label>
          <label className={s.optRow}>
            <input type="checkbox" checked={settings.autoLoc} onChange={(e) => setLocPrefs({ autoLoc: e.target.checked })} />
            <span>{t("locAuto")}</span>
          </label>
          {presenceReady && (
            <label className={s.optRow}>
              <input type="checkbox" checked={settings.share} onChange={(e) => setLocPrefs({ share: e.target.checked })} />
              <span>
                {t("share")}
                <small>{t("shareHint")}</small>
              </span>
            </label>
          )}
          {/* 알림: 정보성과 광고성은 따로 고름 */}
          <h4 className={s.subHead}>🔔 {t("notif")}</h4>
          {pushSupport() === "ok" ? (
            <>
              <label className={s.optRow}>
                <input type="checkbox" checked={push.info} onChange={(e) => togglePush({ info: e.target.checked })} />
                <span>
                  {t("notifInfo")}
                  <small>{t("notifInfoHint")}</small>
                </span>
              </label>
              <label className={`${s.optRow} ${s.optAd}`}>
                <input type="checkbox" checked={push.ads} onChange={(e) => togglePush({ ads: e.target.checked })} />
                <span>
                  {t("notifAds")}
                  <small>{t("notifAdsHint")}</small>
                </span>
              </label>
              {pushMsg && <p className={s.note}>{pushMsg}</p>}
            </>
          ) : pushSupport() === "app" ? (
            <p className={s.note}>{t("notifAppInfo")}</p>
          ) : (
            <p className={s.note}>{pushSupport() === "ios-install" ? t("notifIos") : t("notifNo")}</p>
          )}
          {/* 기기 알림: 근처 퀘스트·스탬프 (앱이 화면 밖일 때만) */}
          {notifyCap() !== "none" && (
            <label className={s.optRow}>
              <input type="checkbox" checked={questAlerts} onChange={(e) => toggleQuestAlerts(e.target.checked)} />
              <span>
                {t("alertsQuest")}
                <small>
                  {t("alertsQuestHint")}
                  {notifyCap() === "web" ? ` ${t("alertsWeb")}` : ""}
                </small>
              </span>
            </label>
          )}
          {alertMsg && <p className={s.note}>{alertMsg}</p>}
          {notices.length > 0 && (
            <div className={s.inbox}>
              <b>{t("inbox")}</b>
              {notices.map((n) => (
                <a key={n.id} href={n.url ?? undefined} className={n.kind === "ad" ? s.inboxAd : ""}>
                  <span>
                    {n.kind === "ad" ? `${t("adMark")} ` : ""}
                    {n.title[L] || n.title.en || n.title.ko}
                  </span>
                  <small>{n.body[L] || n.body.en || n.body.ko}</small>
                </a>
              ))}
            </div>
          )}
          <OfflineMaps locale={L} t={t} areaId={area.id} />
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
          badges={new Map(festSpots.filter((x) => x.st.on.length).map((x) => [x.sp.area, fest?.emoji ?? "🎉"]))}
          onPick={flyTo}
          onClose={() => setPanel("none")}
        />
      )}

      {planLib && planBub === area.id && planClear && (
        <PlanBubble key={area.id} lib={planLib} plans={plans} area={area.id} today={todayKST()} locale={L} onDraw={(p) => drawPlan(p.id)} onAll={() => setPanel("plan")} onClose={foldPlan} />
      )}
      {planLib && panel === "plan" && (
        <PlanPanel
          key={area.id}
          lib={planLib}
          plans={plans}
          area={area.id}
          today={todayKST()}
          locale={L}
          food={(at) =>
            pins
              .filter((p) => p.cat === "food" && !p.kakao && !p.street && p.sub !== "market" && p.id !== at.id && nearM(p, at) < 600)
              .sort((a, b) => (a.top?.r ?? 99) - (b.top?.r ?? 99) || Number(!!b.mich) - Number(!!a.mich) || Number(!!b.legacy) - Number(!!a.legacy) || nearM(a, at) - nearM(b, at))
              .slice(0, 3)
              .map((p) => ({ id: p.id, name: p.name, icon: p.top ? "👑" : p.mich ? "🎖️" : "🍚" }))
          }
          onDraw={(p) => drawPlan(p.id)}
          onStep={(x) => {
            const p = x.inside ? pins.find((q) => q.id === x.id) : undefined;
            if (p) return pick(p);
            setPanel("none");
            if (x.inside) ctrlRef.current?.focusAt(x.lat, x.lon);
            else if (x.area) onSearchPick({ key: `plan-${x.id}`, kind: "place", id: x.id, area: x.area, lat: x.lat, lon: x.lon, names: x.name, icon: "", norm: "", cho: "", boost: 0 } as SearchHit);
          }}
          onFood={(id) => {
            const p = pins.find((q) => q.id === id);
            if (p) pick(p);
          }}
          onClose={() => setPanel("none")}
        />
      )}
      {panel === "trail" && trailData && !walking && (
        <TrailPanel
          key={area.id}
          data={trailData}
          lines={trails}
          area={area.id}
          locale={L}
          pick={trailOn}
          onPick={pickTrail}
          onPeak={(la, lo) => ctrlRef.current?.focusAt(la, lo)}
          onArea={(id) => flyTo(id)}
          onClose={() => {
            setPanel("none");
            setTrailPick(null);
          }}
        />
      )}
      {panel === "fest" && fest && (
        <FestivalPanel fest={fest} today={festToday} locale={L} areaId={area.id} onGo={goFestSpot} onClose={() => setPanel("none")} />
      )}

      {panel === "events" && (
        <EventsPanel
          locale={L}
          events={events}
          labels={evLabels}
          onGo={goEvent}
          onClose={() => setPanel("none")}
          remindFor={canSchedule() ? remindFor : undefined}
        />
      )}

      {panel === "dex" && (
        <FoodDex
          key={dexAt ?? "all"}
          locale={L}
          foods={foods}
          eaten={eaten}
          initial={dexAt}
          labels={{ title: t("dex"), ate: t("ate"), ateDone: t("ateDone"), empty: t("dexEmpty"), eaten: t("eaten"), all: t("allFoods"), src: t("foodSrc"), close: t("close") }}
          onToggle={toggleFood}
          onClose={() => setPanel("none")}
        />
      )}

      {settings.view === "dio" && !walking && !sel && hudOn && panel === "none" && (
        <WalkStart
          locale={L}
          onStart={() => {
            setPanel("none");
            startWalkHere();
          }}
        />
      )}
      {walking && <WalkVeil key={area.id} k={streetLoad} area={area.id} name={area.name[L]} over={warp?.name} locale={L} onStop={() => ctrlRef.current?.setWalk(false)} />}
      {walking && walkEdge && (
        <WalkNext
          locale={L}
          name={getArea(walkEdge.id).name[L]}
          fly={!!walkEdge.fly}
          onGo={() => {
            walkNext.current = { lat: walkEdge.lat, lon: walkEdge.lon, face: walkEdge.face, fly: walkEdge.fly && Math.max(8, ctrlRef.current?.flyState?.alt ?? walkEdge.fly) };
            setWalkEdge(null);
            setWarp(null);
            setAreaId(walkEdge.id);
          }}
        />
      )}
      {dio && (
        <DioramaView
          placeId={dio.id}
          name={dio.name}
          nameKo={dio.nameKo}
          locale={L}
          initialNight={dio.night}
          onClose={() => {
            setDio(null);
            ctrlRef.current?.setPaused(false);
          }}
        />
      )}
      {walking && <WalkPad locale={L} onMove={(x, y) => ctrlRef.current?.setWalkInput(x, y)} pace={() => ctrlRef.current?.pace ?? 2} onPace={(d) => ctrlRef.current?.setPace(d)} onStop={() => ctrlRef.current?.setWalk(false)} onJump={(on) => ctrlRef.current?.jump(on)} hint={() => ctrlRef.current?.jumpHint ?? 0} hidden={picking || talking || !!sel} slim={!hudOn} flying={flying} />}
      {walking && streetLoad === null && <FlyPad locale={L} state={() => ctrlRef.current?.flyState ?? null} hint={() => ctrlRef.current?.flyHint ?? 0} onFly={() => ctrlRef.current?.fly()} onLift={(v) => ctrlRef.current?.setLift(v)} hidden={picking || talking || !!sel} slim={!hudOn} warp={warp?.name} warping={warp?.on} night={night} />}
      {walking && streetLoad === null && !sel && panel === "none" && (hudOn || talking) && (
        <WalkTalk
          locale={L}
          near={() => ctrlRef.current?.nearTalk() ?? null}
          head={() => ctrlRef.current?.talkHead() ?? null}
          start={() => !!ctrlRef.current?.startTalk()}
          end={() => ctrlRef.current?.endTalk()}
          talking={() => !!ctrlRef.current?.talking}
          speak={(on) => ctrlRef.current?.talkSpeak(on)}
          geo={() => ctrlRef.current?.walkGeo() ?? null}
          world={talkWorld}
          busy={() => !!ctrlRef.current?.pickingDrop || !!ctrlRef.current?.nearStreetDrop()}
          onOpen={setTalking}
          onCard={talkCard}
          onGo={(i) => setWalkGoal({ area: area.id, name: i.name, lat: i.lat, lon: i.lon })}
          prize={giftPrize}
          gift={takeGift}
        />
      )}
      {walking && streetLoad === null && !talking && walkGoal?.area === area.id && <WalkGoal key={`${walkGoal.lat},${walkGoal.lon}`} goal={walkGoal} geo={() => ctrlRef.current?.walkGeo() ?? null} locale={L} onClose={() => setWalkGoal(null)} />}
      {walking && streetLoad === null && <WalkPick near={() => ctrlRef.current?.nearStreetDrop() ?? null} busy={() => !!ctrlRef.current?.pickingDrop} drops={shownDrops} locale={L} onPick={(d) => void grab(d)} />}
      {dist && (
        <DistrictView
          districtId={dist.id}
          place={dist.place}
          locale={L}
          initialNight={dist.night}
          onClose={() => {
            setDist(null);
            ctrlRef.current?.setPaused(false);
          }}
        />
      )}

      {sel && (
        <section className={`${s.hud} ${s.detail}`}>
          <button className={s.x} onClick={() => setSel(null)} aria-label={t("close")}>
            ✕
          </button>
          {sel.img && (
            // eslint-disable-next-line @next/next/no-img-element -- 정적 내보내기라 next/image 최적화 미사용
            <img className={s.photo} src={sel.img} alt="" loading="lazy" referrerPolicy="no-referrer" />
          )}
          <h3>
            <Ico i={sel.icon ?? CAT_ICON[sel.cat]} /> {sel.name}
          </h3>
          {(() => {
            // 요리 종류: 한식 · 돼지국밥, 수육 — 누르면 지도에 같은 요리만
            const k = kindSay(sel.fk, L);
            if (!k) return null;
            const go = (id: string) => () => {
              setCat(sel.cat);
              setSub(null);
              setKind({ cat: sel.cat, id });
              setSubOpen(false);
            };
            return (
              <p className={s.kindLine} title={KIND_TEXT[L].same}>
                <button onClick={go(k.top)}>{k.name}</button>
                {k.dishes.map((d) => (
                  <button key={d.id} onClick={go(d.id)}>
                    <b>{d.name}</b>
                  </button>
                ))}
                {catOfKind(k.top) === "bar" && <small className={s.ageNote}>{AGE_NOTE[L]}</small>}
              </p>
            );
          })()}
          {(() => {
            // 걸어보기 · 동네 디오라마(없으면 디오라마로 보기) · 평점 보기를 한 줄로
            const d = districtAt(sel.lat, sel.lon);
            return (
              <div className={s.cardRow}>
                {/* 길찾기·막힐 때도 같은 줄에 같은 모양으로 (출시 다듬기: 이름 옆 칩 모양이 제각각이던 것) */}
                <DirectionsChip name={sel.nameKo} label={sel.name} lat={sel.lat} lon={sel.lon} locale={L} />
                <EssentialsChip locale={L} place={{ name: sel.name, nameKo: sel.nameKo, addrKo: sel.addrKo ?? (sel.tourId ? undefined : sel.addr), lat: sel.lat, lon: sel.lon }} />
                <button className={s.walkAt} onClick={() => (flying ? warpToPlace : walkAtPlace)({ lat: sel.lat, lon: sel.lon, name: sel.name })}>
                  {t(flying ? "warpAt" : "walkAt")}
                </button>
                {DIORAMA_PLACES.has(sel.id) && (!d || DISTRICT_TOO.has(sel.id)) && (
                  <button
                    className={s.dioBtn}
                    onClick={() => {
                      ctrlRef.current?.setPaused(true); // 디오라마 보는 동안 지도는 멈춤
                      setDio({ id: sel.id, name: sel.name, nameKo: sel.nameKo, night });
                    }}
                  >
                    🏝️ {t("dioOpen")}
                  </button>
                )}
                {d && (
                  <button
                    className={s.dioBtn}
                    onClick={() => {
                      ctrlRef.current?.setPaused(true); // 동네 디오라마 보는 동안 지도는 멈춤
                      setDist({ id: d.id, place: { name: sel.name, lat: sel.lat, lon: sel.lon }, night });
                    }}
                  >
                    {DISTRICT_OPEN[L]}
                  </button>
                )}
                {!sel.street && !sel.biz && <GoogleRating name={sel.nameKo} lat={sel.lat} lon={sel.lon} locale={L} fallbackUrl={mapLinks(sel).google} />}
              </div>
            );
          })()}
          {app && (app.openPosts || app.write || app.openInfo) && (
            <div className={`${s.cardRow} ${s.appLinks}`}>
              {app.openPosts && (
                <button onClick={() => app.openPosts!(pinPlace(sel))}>{APP_LINK[L].talk(app.postCount?.(pinPlace(sel)) ?? 0)}</button>
              )}
              {app.write && <button onClick={() => app.write!(pinPlace(sel))}>{APP_LINK[L].write}</button>}
              {app.openInfo && <button onClick={() => app.openInfo!(pinPlace(sel))}>{APP_LINK[L].info}</button>}
            </div>
          )}
          {sel.best && (
            <p className={s.topLine}>
              <span className={s.topTag}>💎 {t("subBest")}</span> {!sel.top && sel.best.why.map((w) => whyName(w, L)).join(" · ")}
            </p>
          )}
          {sel.top && (
            <p className={s.topLine}>
              <span className={s.topTag}>👑 {topLine(area.name[L], sel.top.r, L)}</span> {sel.top.why.map((w) => whyName(w, L)).join(" · ")}
              <small className={s.topSrc}>{t("topSrc")}</small>
            </p>
          )}
          {sel.mich && (
            <p className={s.michLine}>
              <span className={`${s.michTag} ${sel.mich.g ? "" : s.pinBib}`}>{michBadge(sel.mich.g)}</span> {sel.mich.line}
            </p>
          )}
          {sel.mich && <MichCareer run={sel.mich.run} l={L} />}
          {sel.michPast && !sel.mich && <MichCareer run={sel.michPast.run} l={L} head={sel.michPast.line} />}
          {sel.legacy?.k.map((k) => (
            <p key={k} className={s.legacyLine}>
              <span className={s.legacyTag}>{LEGACY_ICON[k]} {LEGACY_NAME[k][L]}</span> {legacyLine(k, sel.legacy!, L, legs.ed[k])}
            </p>
          ))}
          {sel.yt && (
            <div className={s.localBox}>
              <p className={s.legacyLine}>
                <span className={s.ytTag}>📺 {t("ytTag")}</span>
              </p>
              <ul className={s.localLinks}>
                {sel.yt.v.map((x) => (
                  <li key={x.c + x.id}>
                    <a href={ytUrl(x.id)} target="_blank" rel="noopener noreferrer">
                      <small className={s.ytWho}>{yts.creators[x.c]?.icon} {creatorName(yts, x.c, L)}</small> {x.t} ↗
                    </a>{" "}
                    <a className={s.ytCh} href={channelUrl(yts, x.c)} target="_blank" rel="noopener noreferrer" title={t("ytChannel")}>
                      📺 {channelName(yts, x.c, L)} ↗
                    </a>
                  </li>
                ))}
              </ul>
              <small className={s.src}>{t("ytSrc")}</small>
            </div>
          )}
          {sel.local && (
            <div className={s.localBox}>
              <p className={s.legacyLine}>
                <span className={s.localTag}>🗣️ {t("localTag")}</span> {localLine(sel.local, L)}
              </p>
              <ul className={s.localLinks}>
                {sel.local.l.map((x) => (
                  <li key={x.u}>
                    <a href={x.u} target="_blank" rel="noopener noreferrer">
                      <small>{srcName(x.s, L)}</small> {x.t}
                    </a>
                    {x.d && <small> · {x.d.slice(2)}</small>}
                  </li>
                ))}
              </ul>
              {!!lps.lists[sel.local.area]?.length && (
                <details className={s.localLists}>
                  <summary>📝 {t("localLists")} ({lps.lists[sel.local.area].length})</summary>
                  <ul className={s.localLinks}>
                    {lps.lists[sel.local.area].map((x) => (
                      <li key={x.u}>
                        <a href={x.u} target="_blank" rel="noopener noreferrer">
                          <small>{srcName(x.s, L)}</small> {x.t}
                        </a>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              <small className={s.src}>{t("localSrc")}</small>
            </div>
          )}
          {sel.goods && (
            <p className={s.goodsLine}>
              🎁 <b>{t("goodsShop")} · {sel.goods.shop[L]}</b> {sel.goods.d[L]}
            </p>
          )}
          {(sel.venue || sel.event || sel.hallEvents) && (
            <VenueEvents
              list={sel.event ? [sel.event] : sel.venue ? events.filter((e) => e.venue === sel.venue) : events.filter((e) => !e.venue && e.lat && e.lon && nearM(sel, { lat: e.lat, lon: e.lon }) < 60)}
              locale={L}
              labels={evLabels}
            />
          )}
          {sel.fresh && <p className={s.freshLine}>🆕 {t("freshPlace").replace("{d}", sel.fresh.slice(5).replace("-", "/"))}</p>}
          {sel.desc && <p>{sel.desc}</p>}
          {sel.crowd && (() => {
            const c = crowdLv.get(sel.crowd.code);
            const lv = cgLevel(c?.cg);
            return (
              <p className={s.crowdLine}>
                <span className={s.crowdDot} style={{ background: lv >= 0 ? CG_COLOR[lv] : "#bbb" }} />
                {t("hgCrowd").replace("{park}", sel.crowd.park)} <b>{lv >= 0 ? cgText(c?.cg, L) : t("hgCrowdNone")}</b>
                {c?.pMin != null && c?.pMax != null && <small> · {t("hgPeople").replace("{a}", c.pMin.toLocaleString()).replace("{b}", c.pMax.toLocaleString())}</small>}
                <small className={s.src}> {t("hgCrowdSrc")}</small>
              </p>
            );
          })()}
          {sel.cvs && (
            <p className={s.crowdLine}>
              🏪 {t("hgStore").replace("{park}", sel.cvs.park)}
              {sel.cvs.hours && <small> · {sel.cvs.hours === "24/7" ? t("hg247") : sel.cvs.hours}</small>}
            </p>
          )}
          {/* 소개 글을 먼저 읽고 AI 질문으로 (출시 다듬기: AI 상자가 소개 글보다 위에 있던 것) */}
          {!sel.biz && <AskAI name={sel.name} nameKo={sel.nameKo} area={area.name[L]} city={cityShape(cityOf(area)).name[L]} lat={sel.lat} lon={sel.lon} locale={L} />}
          {!sel.biz && <PlaceBuzz id={sel.id} locale={L} />}
          {!sel.biz && !sel.event && <LocalTips area={areaId} id={sel.id} locale={L} />}
          {!sel.biz && !sel.event && <TravelerView name={sel.name} nameKo={sel.nameKo} lat={sel.lat} lon={sel.lon} locale={L} google={!sel.street && !sel.cvs} />}
          {sel.hall && (
            <div className={s.hallBox}>
              {sel.hall.g && <p className={s.meta}>🎶 {t("liveGenre")}: {sel.hall.g}</p>}
              <p className={s.hallLinks}>
                {sel.hall.ig && (
                  <a href={indiegoUrl(sel.hall.ig)} target="_blank" rel="noopener noreferrer">🎫 {t("liveSchedule")}</a>
                )}
                {sel.hall.web && /^https?:\/\//.test(sel.hall.web) && (
                  <a href={sel.hall.web} target="_blank" rel="noopener noreferrer">🔗 {t("liveWeb")}</a>
                )}
              </p>
              <p className={s.src}>{t("liveSrc")}</p>
            </div>
          )}
          {sel.kcat && <p className={s.meta}>🏷️ {sel.kcat}</p>}
          {sel.addr && <p className={s.meta}>📍 {sel.addr}</p>}
          <PlaceInfo
            locale={L}
            pin={{ id: sel.id, name: sel.name, nameKo: sel.nameKo, culture: sel.cat === "culture" || !!sel.also?.includes("culture"), tourId: sel.tourId, enCid: sel.enCid }}
            tick={socialTick}
            onBoard={() => openCommunity({ place: { id: sel.id, name: sel.name, lat: sel.lat, lon: sel.lon, ext: !!sel.kakao, food: isEat(sel.cat) } })}
          />
          {sel.biz && (
            <div className={s.bizBox}>
              <small>🤝 {t("partner")}</small>
              {!sel.biz.adsOk && <small> · {t("medicalNote")}</small>}
              {sel.biz.coupons.map((cp) => (
                <div key={cp.id} className={s.coupon}>
                  <b>🎟️ {pickName(cp.title, L)}</b>
                  {pickName(cp.body, L) && <span>{pickName(cp.body, L)}</span>}
                  <small>~ {cp.valid_to}</small>
                </div>
              ))}
            </div>
          )}
          {sel.tel && (
            <p className={s.meta}>
              📞 <a href={`tel:${sel.tel.split(/[,~]/)[0].trim()}`}>{sel.tel}</a>
            </p>
          )}
          {sel.cat === "food" && dishesFor(sel.nameKo, foods).length > 0 && (
            <div className={s.dishes}>
              <span>🍲 {t("tryHere")}</span>
              {dishesFor(sel.nameKo, foods).map((f) => (
                <button key={f.k} onClick={() => openDex(f.k)}>
                  {foodName(f, L)}
                </button>
              ))}
            </div>
          )}
          {questPlaces.some((q) => q.id === sel.id) && (
            <div className={ax.questProg}>
              <span>
                🗺️ {t("ciArea")} {questPlaces.filter((q) => stamps.includes(q.id)).length}/{questPlaces.length}
              </span>
              <span className={ax.offBar}>
                <i style={{ transform: `scaleX(${questPlaces.filter((q) => stamps.includes(q.id)).length / questPlaces.length})` }} />
              </span>
            </div>
          )}
          <div className={s.actions}>
            <button className={s.primary} disabled={stamps.includes(sel.id)} onClick={() => tryCheckIn(sel)}>
              {stamps.includes(sel.id) ? `⭐ ${t("stamped")}${checkins[sel.id] ? ` · ${checkins[sel.id].slice(5).replace("-", "/")}` : ""}` : ciLabel(sel)}
            </button>
            {likeable && (
              <button className={`${s.saveBtn} ${s.likeBtn}`} aria-pressed={!!(like?.id === sel.id && like.mine)} onClick={() => void toggleLike()}>
                {like?.id === sel.id && like.mine ? "♥" : "♡"} {like?.id === sel.id && like.n > 0 ? like.n.toLocaleString() : t("likeIt")}
              </button>
            )}
            {!sel.kakao && (
              <button
                className={s.saveBtn}
                aria-pressed={saved.some((x) => x.id === sel.id)}
                aria-label={t(saved.some((x) => x.id === sel.id) ? "savedPlace" : "savePlace")}
                onClick={() => {
                  const on = saved.some((x) => x.id === sel.id);
                  updateSaved((l) => (on ? l.filter((x) => x.id !== sel.id) : [...l, { id: sel.id, area: area.id, name: sel.name, nameKo: sel.nameKo, lat: sel.lat, lon: sel.lon }]));
                  if (!on) flash(`❤️ ${t("savedHint")}`, 2200);
                }}
              >
                {saved.some((x) => x.id === sel.id) ? "❤️" : "🤍"} <span className={s.saveTxt}>{t(saved.some((x) => x.id === sel.id) ? "savedPlace" : "savePlace")}</span>
              </button>
            )}
          </div>
          <div className={s.maps}>
            <span>{t("openIn")}</span>
            <a href={mapLinks(sel).google} target="_blank" rel="noreferrer">Google</a>
            <a href={mapLinks(sel).naver} target="_blank" rel="noreferrer">NAVER</a>
            <a href={mapLinks(sel).kakao} target="_blank" rel="noreferrer">Kakao</a>
          </div>
          {sel.kakao && (
            <div className={s.maps}>
              <a href={sel.kakao} target="_blank" rel="noopener noreferrer">
                🗺️ {t("openKakao")}
              </a>
            </div>
          )}
          {!sel.curated && !sel.biz && !sel.local?.own && !sel.yt?.own && sel.hall?.id !== sel.id && <small className={s.src}>{sel.mich?.own ? t("michSrc") : sel.legacy?.own ? t("legacySrc") : sel.kakao ? t("kakaoSrc") : sel.id.startsWith("sh-") ? t("shopRegSrc") : sel.id.startsWith("at-") ? t("newShopSrc") : sel.osmShop ? t("souvenirSrc") : t("tourSrc")}</small>}
        </section>
      )}

      {shownDrops.length > 0 && !nearDrop && !walking && (
        <button className={`${s.hud} ${s.dropChip}`} onClick={nextDrop}>
          🎁 <b>{t("dropsHere")}</b> {new Set(shownDrops.map((d) => d.coupon)).size > 1 ? `${shownDrops.length}` : `×${shownDrops.length}`} ›
        </button>
      )}
      {demo && <div className={`${s.hud} ${s.sample}`}>🧪 {t("demoDrops")}</div>}
      {demoLive && <div className={`${s.hud} ${s.sample}`}>🧪 {RT.demo}</div>}

      {nearDrop && !sel && !walking && (
        <div className={`${s.hud} ${s.nearBar} ${s.dropBar}`}>
          <span>
            🎁 <b>{t("dropNear")}</b>
            <br />
            <small>
              {pickName(nearDrop.shop, L)} · {pickName(nearDrop.title, L)}
            </small>
          </span>
          <button className={s.primary} onClick={() => void grab(nearDrop)}>
            {t("pickUp")}
          </button>
        </div>
      )}

      {panel === "report" && (
        <ReportPanel
          locale={L}
          canReport={meMode === "gps" && !!gpsRef.current}
          weak={(gpsRef.current?.acc ?? 0) > 150}
          demo={demoLive}
          nearPlace={(() => {
            const p = nearPlaceFor(meMode === "gps" ? gpsRef.current : null);
            return p ? p.name : null;
          })()}
          onLocate={locate}
          onSubmit={doReport}
          onClose={() => setPanel("none")}
        />
      )}
      {selCity && cityOn && !sel && !selReport && <CityLiveCard code={selCity} locale={L} onClose={() => setSelCity(null)} />}
      {guide && <MapGuide locale={L} tab={guide} onClose={closeGuide} night={dark} />}
      {ytOpen && (
        <YoutuberPanel
          data={yts}
          locale={L}
          areaId={area.id}
          areaName={(id) => AREAS.find((a) => a.id === id)?.name[L] ?? ""}
          night={dark}
          T={{ title: t("ytTitle"), note: t("ytSrc"), here: t("ytHere"), all: t("ytAll"), video: t("ytVideo"), channel: t("ytChannel"), close: t("close"), every: t("ytEvery") }}
          who={ytWho}
          onWho={setYtWho}
          onGo={goYt}
          onClose={() => setYtOpen(false)}
        />
      )}
      {bestOpen && sub === "best" && !sel && (
        <BestPanel
          key={area.id}
          locale={L}
          areaName={area.name[L]}
          list={bestList}
          T={{ title: t("subBest"), note: `${t("bestNote")}${bestIds.size ? ` ${t("bestPickNote")}` : ""}`, close: t("close") }}
          onGo={(id) => {
            const p = pins.find((x) => x.id === id);
            if (p) pick(p);
          }}
          onClose={() => setBestOpen(false)}
        />
      )}
      {gTop && (
        <GoogleTopFood
          key={area.id}
          locale={L}
          T={{ title: t("gTopTitle"), note: t("gTopNote"), empty: t("gTopEmpty"), noKey: t("gTopNoKey"), more: t("gTopMore"), close: t("close"), reviews: t("gTopReviews"), ten: t("gTopTen"), all: t("gTopAll"), tenTitle: t("gTopTenTitle"), tenNote: t("gTopTenNote") }}
          areaName={area.name[L]}
          box={area.bbox}
          streets={FOOD_STREETS.filter((f) => inBbox(f, area.bbox)).map((f) => ({ name: f.name.ko, lat: f.lat, lon: f.lon }))}
          night={dark}
          onClose={() => setGTop(false)}
        />
      )}
      {selReport && (
        <ReportCard
          locale={L}
          r={selReport}
          distance={meMode === "gps" && gpsRef.current ? nearM(selReport, gpsRef.current) : null}
          onVote={(v) => void doVote(selReport, v)}
          onClose={() => setSelReport(null)}
        />
      )}
      {nearLive && !sel && !selReport && !nearDrop && (
        <button
          className={`${s.hud} ${s.liveBar}`}
          onClick={() => {
            ctrlRef.current?.focus(`r-${nearLive.r.id}`);
            setSelReport(nearLive.r);
            dismissedLive.current.add(nearLive.r.id);
            setNearLive(null);
          }}
        >
          <span className={s.notes}>♪</span> 🎸 <b>{Math.round(nearLive.m)}m {RT.nearBusk}</b> <small>{reportLabel(nearLive.r, RT)} · {agoText(nearLive.r.created_at, RT)}</small> ›
        </button>
      )}

      {panel === "hot" && (
        <HotPanel
          locale={L}
          area={area.id}
          signedIn={!!uid}
          onPlace={(h) => {
            setPanel("none");
            onSearchPick({ key: `hot-${h.place_id}`, kind: "place", id: h.place_id, area: h.area, lat: h.lat, lon: h.lon, names: h.name, icon: "", norm: "", cho: "", boost: 0 } as SearchHit);
          }}
          onPost={(p) => openCommunity({ post: p.id })}
          onClose={() => setPanel("none")}
        />
      )}

      {panel === "community" && (
        <CommunityPanel
          locale={L}
          area={area.id}
          areaName={area.name[L]}
          uid={uid}
          nickname={profile?.nickname ?? ""}
          open={commOpen}
          center={() => ctrlRef.current?.centerLatLon() ?? null}
          onLogin={() => showMe("account")}
          onFocus={(lat, lon) => {
            ctrlRef.current?.focusAt(lat, lon);
            if (window.innerWidth < 700) setPanel("none");
          }}
          onChanged={() => setSocialTick((n) => n + 1)}
          onUnread={onUnreadCb}
          onClose={() => setPanel("none")}
        />
      )}

      {panel === "wallet" && (
        <CouponWallet
          list={wallet}
          kept={kept}
          canClaim={canClaim}
          onClaim={claimKept}
          onKeptWhere={whereKept}
          onDiscard={(k) => keep((l) => l.filter((x) => x.id !== k.id))}
          locale={L}
          labels={walletLabels}
          onUse={redeemCoupon}
          onShop={shopOf}
          onClose={() => setPanel("none")}
        />
      )}

      {near && !sel && !nearDrop && (
        <div className={`${s.hud} ${s.nearBar}`}>
          <span>
            📍 <b>{near.name}</b> {t("nearPlace")}
          </span>
          <button
            className={s.primary}
            onClick={() => {
              stamp(near);
              setNear(null);
            }}
          >
            {t("stamp")}
          </button>
        </div>
      )}

      {panel === "account" && accountPanel(false)}
      {panel === "avatar" && look && avatarPanel(false)}
      {me?.el &&
        createPortal(
          <MeScreen
            me={me}
            name={profile?.nickname || look?.name || ""}
            level={level}
            signedIn={!!email}
            look={look}
            onLook={changeLook}
            baseLook={() => loadLook() ?? randomLook("")}
            stamps={stampRows()}
            onStamp={(r) => me.toMap(() => openStamp(r))}
            onGoal={(id) => {
              const p = PLACES.find((x) => x.id === id);
              if (p) me.toMap(() => goTripPlace(p));
            }}
            wallet={wallet}
            kept={kept}
            canClaim={canClaim}
            onClaim={(k) => me.toMap(() => claimKept(k))}
            onWhere={(k) => me.toMap(() => whereKept(k))}
            onDiscard={(k) => keep((l) => l.filter((x) => x.id !== k.id))}
            onUse={redeemCoupon}
            onShop={(c) => me.toMap(() => shopOf(c))}
            walletLabels={walletLabels}
            sheets={{
              account: () => accountPanel(true),
              helper: () => accountPanel(true),
              look: () => avatarPanel(true),
              trip: () => <div className={`${s.hud} ${s.flat}`}>{tripPlan((f) => me.toMap(f), true)}</div>,
            }}
            onStyle={changeStyle}
            onSettings={() => me.toMap(() => setPanel("settings"))}
            trip={{ events, yts: yts.items, onPlace: (p) => me.toMap(() => goTripPlace(p)), onDay: (d, n) => me.toMap(() => goTripDay(d, n)) }}
            langHref={(x) => `/${x}/${appSeg}?area=${area.id}`}
          />,
          me.el,
        )}

      {toast && <div className={`${s.hud} ${s.toast}`}>{toast}</div>}
      {fly && <AreaFlyIn key={fly.n} areaId={fly.id} locale={L} onDone={() => setFly(null)} />}
      {loading && !mapFail && <div className={`${s.hud} ${s.loading}`}>{t("loading")}</div>}
      {mapFail && (
        <div className={`${s.hud} ${s.mapFail}`} role="alert">
          <b>{MAP_FAIL[mapFail][L][0]}</b>
          <p>{MAP_FAIL[mapFail][L][1]}</p>
          <button className={s.primary} onClick={() => window.location.reload()}>
            {RETRY[L]}
          </button>
        </div>
      )}
      {sample && !loading && <div className={`${s.hud} ${s.sample}`}>{t("sample")}</div>}
      {panel === "search" && (
        <SearchPanel
          locale={L}
          area={area.id}
          events={events}
          shops={shops.list.map((m) => ({
            id: m.id, area: m.area ?? area.id, lat: m.lat, lon: m.lon, name: m.name, icon: BIZ_ICON[m.category], cat: BIZ_TO_CAT[m.category] ?? "service",
          }))}
          today={todayKST()}
          onPick={onSearchPick}
          onPickKakao={onPickKakao}
          onClose={() => setPanel("none")}
          mich={mich}
          onCommand={onSearchCmd}
          yts={yts}
          ytT={{ title: t("ytTitle"), video: t("ytVideo"), channel: t("ytChannel"), src: t("ytSrc"), from: t("ytFrom") }}
          onPickYt={goYt}
        />
      )}

      {feedShown && !walking && hudOn && (
        <LiveTicker items={feed} locale={L} onShow={setFeedPin} />
      )}

      <div className={s.bottomLeft}>
        <div className={s.scale} aria-hidden>
          <span ref={scaleText}>100 m</span>
          <div ref={scaleBar} />
        </div>
        <footer className={s.attr}>
          {t("osm")}
          {` · ${t("bldSrc")}`}
          {area.dem && ` · ${t("demSrc")}`}
          {tour.length > 0 && ` · ${t("tourSrc")}`}
          {cityShown.length > 0 && ` · ${CL[L].src.replace(/^[^:：]*[:：]\s*/, "")}`}
        </footer>
      </div>
    </div>
  );
}

/** 공연장 상세: 지금 진행 중 / 곧 시작 */
function VenueEvents({ list, locale, labels }: { list: CultureEvent[]; locale: Locale; labels: EventLabels }) {
  const today = todayKST();
  const now = list.filter((e) => isOn(e, today));
  const soon = list.filter((e) => e.s > today).sort((a, b) => a.s.localeCompare(b.s)).slice(0, 5);
  if (!now.length && !soon.length) return <p className={s.meta}>{labels.empty}</p>;
  return (
    <div className={s.venueEvents}>
      {now.length > 0 && <h5>🔴 {labels.nowOn}</h5>}
      <ul className={s.events}>
        {now.slice(0, 8).map((e) => (
          <EventRow key={e.id} e={e} locale={locale} labels={labels} />
        ))}
      </ul>
      {soon.length > 0 && <h5>⏳ {labels.soon}</h5>}
      <ul className={s.events}>
        {soon.map((e) => (
          <EventRow key={e.id} e={e} locale={locale} labels={labels} />
        ))}
      </ul>
    </div>
  );
}
