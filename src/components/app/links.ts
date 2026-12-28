// 앱 셸의 탭(커뮤니티·관광정보) ↔ 지도(QuestMap)를 잇는 약속
// - 탭 → 지도: goMap(Focus) → kqm-focus 이벤트 (shared.tsx)
// - 지도 → 탭: QuestMap에 app(AppLinks)을 넘기면 장소 카드에 '이곳 이야기·글쓰기·주변 관광정보' 줄이 생김
// 탭 없는 지도(/ko 등)에서는 app을 넘기지 않으므로 아무것도 안 보임
import type { BoardKey, ProtoPost, TripStop } from "@/lib/protoData";
import { distM } from "./route";
import { findPlace } from "./shared";

/** 지도 핀·글·관광정보가 함께 가리키는 장소 하나 */
export interface PlaceRef {
  id?: string; // 큐레이션 장소 id 또는 지도 핀 id
  name: string; // 한국어 이름
  area: string;
  lat?: number;
  lon?: number;
  /** 먹는 곳 (맛집 후기로) */
  food?: boolean;
  /** 카카오 실시간 장소: 약관 때문에 이름·id를 우리 글에 저장하지 않음 (쓰는 사람이 직접 적음) */
  ext?: boolean;
}

/** 내 정보 탭 안에서 위로 열리는 화면 */
export type MeSheet = "account" | "helper" | "look" | "trip" | "style";
/** 새 탭 화면(AppShell)이 지도에 넘김: 내 정보는 지도가 가진 자료(로그인·도장·쿠폰)로 그 탭 자리(el)에 그림 */
export interface MeLink {
  el: HTMLElement | null;
  /** 내 정보 탭을 보는 중 */
  on: boolean;
  sheet: MeSheet | null;
  open: (s?: MeSheet | null) => void;
  /** 지도 탭으로 간 다음 할 일 */
  toMap: (then?: () => void) => void;
  toast: (m: string) => void;
  /** 인트로 다시 보기 */
  replay: () => void;
  /** 커뮤니티의 이 게시판으로 */
  board?: (k: BoardKey) => void;
  /** 도장으로 여행기 쓰기 (날짜별로 미리 채움) */
  story?: (days: TripStop[][]) => void;
}

export interface AppLinks {
  /** 없으면(예전 화면·탭 없는 지도) 내 정보·아바타는 지도 안 창으로 */
  me?: MeLink;
  /** 이 장소 이야기(커뮤니티 글) 수 */
  postCount?: (p: PlaceRef) => number;
  /** 커뮤니티 탭을 이 장소 글만 걸러서 열기 */
  openPosts?: (p: PlaceRef) => void;
  /** 이 장소를 붙여 글쓰기 */
  write?: (p: PlaceRef) => void;
  /** 관광정보 탭을 이 장소 주변으로 열기 */
  openInfo?: (p: PlaceRef) => void;
  /** 지도 지역이 바뀜 → 관광정보 탭 지역도 따라감 */
  onArea?: (id: string) => void;
  /** 언어를 바꿀 때 갈 화면 (/ko/뒤에 붙는 부분, 기본 "app/") — 구경용 주소는 "demo/" */
  seg?: string;
}

const nk = (s: string) => s.replace(/[\s·()\-]/g, "").toLowerCase();

/** 글 하나가 가리키는 자리 (짝짓기를 빨리 하려고 미리 계산) */
interface Anchor {
  id: string; // 글 id
  placeId?: string;
  key: string; // 정규화한 장소 이름
  area: string;
  lat?: number;
  lon?: number;
}

export function postIndex(posts: ProtoPost[]): Anchor[] {
  return posts
    .filter((p) => p.placeId || p.placeName)
    .map((p) => {
      const pl = findPlace(p.placeName, p.area, p.placeId);
      return { id: p.id, placeId: p.placeId ?? pl?.id, key: nk(p.placeName ?? pl?.name.ko ?? ""), area: p.area, lat: pl?.lat, lon: pl?.lon };
    });
}

/** 이름이 같은 곳인지 (짧은 이름은 똑같을 때만, 3자 넘으면 한쪽이 다른 쪽을 품어도 같음: '경복궁' ↔ '경복궁 근정전') */
function sameKey(a: string, b: string) {
  if (a.length < 2 || b.length < 2) return false;
  if (a === b) return true;
  return (a.length >= 3 && b.includes(a)) || (b.length >= 3 && a.includes(b));
}

function about(x: Anchor, r: PlaceRef) {
  if (r.id && x.placeId === r.id) return true;
  if (!sameKey(x.key, nk(r.name))) return false;
  // 이름이 같아도 멀리 떨어진 동명 장소는 빼기
  if (x.lat != null && x.lon != null && r.lat != null && r.lon != null) return distM({ lat: x.lat, lon: x.lon }, { lat: r.lat, lon: r.lon }) < 500;
  return x.area === r.area;
}

/** 이 장소 이야기인 글 id들 */
export function postsAbout(idx: Anchor[], r: PlaceRef): Set<string> {
  return new Set(idx.filter((x) => about(x, r)).map((x) => x.id));
}
