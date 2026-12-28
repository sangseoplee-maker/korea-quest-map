/**
 * 앱 프로토타입(/app)용 더미 데이터 — 게시글·댓글·쿠폰·프로필.
 * 장소 id는 실제 지도 데이터(src/lib/places.ts)의 큐레이션 장소를 가리킨다.
 * 서버에 올라가지 않고, 이 브라우저 안에서만 바뀐다 (localStorage).
 */

export type PostKind = "review" | "tip" | "meetup" | "question";
export interface ProtoComment {
  id: string;
  author: string;
  flag: string;
  body: string;
  at: string; // ISO
  mine?: boolean;
}
/** 커뮤니티 게시판 (lib/boards.ts) */
export type BoardKey = "trip" | "food" | "spot" | "ask" | "meet" | "now" | "tip";
/** 여행기에서 들른 곳 하나 */
export interface TripStop {
  id?: string;
  name: string; // 한국어 이름 (화면에선 이 언어 이름으로)
  note?: string;
}
export interface ProtoPost {
  id: string;
  kind: PostKind;
  /** 여기부터는 새 게시판이 쓰는 칸 (예전 글에는 없음) */
  board?: BoardKey;
  /** 말머리 (boards.ts SUBS의 열쇠) */
  sub?: string;
  /** 여행기: 하루마다 들른 곳 */
  days?: TripStop[][];
  cost?: string;
  /** 맛집: 먹은 것·값·기다린 정도(0~3)·혼자 먹기 편한지 */
  ate?: string;
  won?: number;
  wait?: number;
  solo?: boolean;
  /** 명소: 머문 시간(0~3) */
  stay?: number;
  /** 같이 가요: 만나는 때(ISO)·곳 */
  when?: string;
  meetAt?: string;
  /** 질문: 물어본 사람이 고른 답 (comments 차례) */
  ans?: number;
  /** 서버에 있는 글(post)·모임(act). 글이면 내가 쓴 것인지(mine), 내가 누른 '도움 됐어요'(liked), 답 수(n), 고른 답 번호(best)도 같이. author는 로그인했을 때만 (차단하기에 씀) */
  srv?: { post?: number; act?: number; author?: string; liked?: boolean; n?: number; best?: number };
  /** 쓴 말 (다른 말이면 번역 링크를 보임) */
  lang?: string;
  area: string;
  placeId?: string;
  placeName?: string;
  author: string;
  flag: string;
  title: string;
  body: string;
  rating?: number;
  likes: number;
  at: string;
  joined?: number; // 같이 가요: 모인 인원
  cap?: number;
  comments: ProtoComment[];
  mine?: boolean;
}
export interface ProtoCoupon {
  id: string;
  shop: string;
  area: string;
  deal: string; // 큰 글씨 (10%, 1+1 …)
  title: string;
  until: string; // YYYY-MM-DD
  left?: number; // 남은 수량
  dist: number; // m
  cat: "shop" | "food" | "cafe" | "beauty";
}

const ago = (min: number) => new Date(Date.now() - min * 60000).toISOString();
const daysLater = (d: number) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);

export const KIND_LABEL: Record<PostKind, string> = { review: "리뷰", tip: "팁", meetup: "같이 가요", question: "질문" };
export const KIND_COLOR: Record<PostKind, [string, string]> = {
  review: ["#b4441f", "#fdeae5"],
  tip: ["#8a6410", "#fff3cf"],
  meetup: ["#1f6f4a", "#e2f4ea"],
  question: ["#1f5fae", "#e3eefc"],
};

export const SEED_POSTS: ProtoPost[] = [
  {
    id: "p1", kind: "review", area: "hongdae", placeName: "롤링홀", author: "지수", flag: "🇰🇷", rating: 5, likes: 23, at: ago(12),
    title: "금요일 인디 공연, 스탠딩 앞줄 강추해요",
    body: "공연 30분 전에 도착했는데 앞줄 잡을 수 있었어요. 음향이 생각보다 훨씬 좋고, 끝나고 밴드랑 사진도 찍었어요. 짐은 입구 옆 보관함에 맡기면 돼요.",
    comments: [
      { id: "c1", author: "Mina", flag: "🇺🇸", body: "Is it okay if I don't speak Korean?", at: ago(9) },
      { id: "c2", author: "지수", flag: "🇰🇷", body: "네! 티켓만 있으면 문제없어요 :)", at: ago(7) },
    ],
  },
  {
    id: "p2", kind: "meetup", area: "mangwon", placeName: "망원시장", author: "Emma", flag: "🇬🇧", likes: 9, at: ago(64), joined: 2, cap: 4,
    title: "토요일 오후 시장 먹방 투어 같이 하실 분",
    body: "토요일 2시에 망원시장 입구에서 만나요. 고로케, 닭강정, 칼국수 순서로 돌 계획이에요. 한국어 조금 할 수 있어요!",
    comments: [{ id: "c3", author: "하늘", flag: "🇰🇷", body: "저도 갈게요! 고로케 맛집 알아요", at: ago(40) }],
  },
  {
    id: "p3", kind: "question", area: "hongdae", placeName: "홍대입구역", author: "Yuki", flag: "🇯🇵", likes: 4, at: ago(180),
    title: "비 오는 날 홍대에서 실내로 갈 만한 곳?",
    body: "내일 비 예보가 있어서요. 2~3시간 정도 실내에서 놀 수 있는 곳 추천 부탁드려요.",
    comments: [
      { id: "c4", author: "도윤", flag: "🇰🇷", body: "KT&G 상상마당 전시 보고 지하 공연장 일정 확인해 보세요", at: ago(150) },
      { id: "c5", author: "Leo", flag: "🇫🇷", body: "Board game cafés near exit 9 are fun!", at: ago(120) },
    ],
  },
  {
    id: "p4", kind: "tip", area: "gyeongbok", placeId: "gyeongbokgung", placeName: "경복궁", author: "서연", flag: "🇰🇷", likes: 57, at: ago(300),
    title: "한복 입으면 경복궁 입장 무료예요",
    body: "한복 대여점은 경복궁역 4번 출구 쪽이 많고, 2시간 대여면 충분해요. 수문장 교대식은 10시·14시라 시간 맞춰 가면 사진이 예뻐요.",
    comments: [{ id: "c6", author: "Anna", flag: "🇩🇪", body: "Danke! Very helpful 🙏", at: ago(250) }],
  },
  {
    id: "p5", kind: "review", area: "dongdaemun", placeId: "dongmyo-market", placeName: "동묘 벼룩시장", author: "민호", flag: "🇰🇷", rating: 4, likes: 31, at: ago(720),
    title: "주말 오후 동묘, 구경만 해도 반나절 순삭",
    body: "옷 더미에서 3천 원짜리 빈티지 셔츠 건졌어요. 카드 안 되는 곳이 많으니 현금 꼭 챙기세요. 풍물시장까지 이어서 보면 딱 좋아요.",
    comments: [],
  },
  {
    id: "p6", kind: "tip", area: "myeongdong", placeName: "명동 길거리 음식", author: "Chen", flag: "🇨🇳", likes: 18, at: ago(1440),
    title: "명동 노점은 오후 5시 이후가 제일 많아요",
    body: "낮에는 반 정도만 열려 있어요. 계란빵, 회오리감자, 랍스터 치즈구이가 인기. 현금보다 카드·간편결제 되는 곳도 늘었어요.",
    comments: [{ id: "c7", author: "유나", flag: "🇰🇷", body: "딸기 찹쌀떡도 꼭 드세요!", at: ago(1300) }],
  },
  {
    id: "p7", kind: "meetup", area: "dongdaemun", placeId: "naksan", placeName: "낙산공원·한양도성", author: "Sophie", flag: "🇨🇦", likes: 12, at: ago(2000), joined: 3, cap: 6,
    title: "금요일 밤 낙산 성곽길 야경 산책 같이 해요",
    body: "혜화역 2번 출구 7시 30분 집합, 1시간 반 정도 걸어요. 편한 신발 필수!",
    comments: [],
  },
  {
    id: "p8", kind: "review", area: "seongsu", placeName: "성수 카페거리", author: "다은", flag: "🇰🇷", rating: 5, likes: 44, at: ago(2600),
    title: "성수 팝업 투어 코스 짜 봤어요",
    body: "연무장길 팝업 2곳 → 대림창고 → 서울숲 산책 코스 추천해요. 팝업은 평일 오전이 웨이팅이 거의 없어요.",
    comments: [],
  },
];

export const SEED_COUPONS: ProtoCoupon[] = [
  { id: "k1", shop: "연남 소품가게 '모모'", area: "hongdae", deal: "10%", title: "전 품목 10% 할인", until: daysLater(0), dist: 120, cat: "shop" },
  { id: "k2", shop: "상수 로스터리 카페", area: "hongdae", deal: "1+1", title: "아메리카노 1+1", until: daysLater(3), left: 20, dist: 350, cat: "cafe" },
  { id: "k3", shop: "동묘 빈티지 '하루'", area: "dongdaemun", deal: "3천원", title: "2만 원 이상 3,000원 할인", until: daysLater(6), dist: 80, cat: "shop" },
  { id: "k4", shop: "명동 K뷰티 스토어", area: "myeongdong", deal: "15%", title: "외국인 여권 제시 시 15%", until: daysLater(10), dist: 210, cat: "beauty" },
  { id: "k5", shop: "광장시장 빈대떡집", area: "dongdaemun", deal: "음료", title: "빈대떡 주문 시 음료 1병", until: daysLater(2), left: 35, dist: 450, cat: "food" },
  { id: "k6", shop: "익선동 한옥 디저트", area: "gyeongbok", deal: "20%", title: "오후 3~5시 디저트 20%", until: daysLater(5), dist: 300, cat: "cafe" },
];

export const ME = { name: "서울탐험가", flag: "🇰🇷", level: 4, xp: 62, stamps: 12 };

export const fmtAgo = (iso: string) => {
  const m = Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (m < 60) return `${m}분 전`;
  if (m < 1440) return `${Math.round(m / 60)}시간 전`;
  return `${Math.round(m / 1440)}일 전`;
};
