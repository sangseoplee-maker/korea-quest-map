"use client";
// 지도 사용 안내(처음 한 번 자동으로) + 범례(지도 기호 설명). 오른쪽 ❓ 버튼으로 언제든 다시 열기
import { useState } from "react";
import { DICT, type DictKey, type Locale } from "@/lib/i18n";
import { CAT_COLOR, CAT_ICON, type Category } from "@/lib/places";
import { CG_COLOR } from "@/lib/cityLive";
import { Ico } from "./Ico";
import g from "./MapGuide.module.css";

export type GuideTab = "how" | "legend";
type Tx = {
  title: string; how: string; legend: string; next: string; prev: string; start: string; close: string;
  steps: { icon: string; h: string; p: string[] }[];
  sec: { cats: string; marks: string; live: string; reports: string; social: string; venues: string; etc: string; menu: string };
  marks: [string, string][]; // [표시 종류, 설명]
  live: string[]; acc: string;
  reports: [string, string][]; social: [string, string][]; venues: [string, string][]; etc: [string, string][]; menu: [string, string][];
};
const CATS: Category[] = ["culture", "food", "cafe", "bar", "shop", "fun", "view", "nature", "hiking", "outdoor", "souvenir", "show", "service"];
const CAT_KEY: Record<Category, DictKey> = { culture: "culture", view: "catView", nature: "nature", hiking: "hiking", outdoor: "outdoor", food: "food", cafe: "cafe", bar: "bar", shop: "shop", souvenir: "catSouvenir", fun: "fun", show: "show", service: "catService" } as Record<Category, DictKey>;

const T: Record<Locale, Tx> = {
  ko: {
    title: "마이투어맵 사용법", how: "사용법", legend: "범례 (기호 설명)", next: "다음", prev: "이전", start: "지도 보러 가기", close: "닫기",
    steps: [
      { icon: "🖐️", h: "지도 움직이기", p: ["구글 지도처럼(모든 보기): 한 손가락으로 끌면 옮기기, 벌리거나 오므리면 확대·축소, 두 손가락을 비틀면 돌리기, 두 손가락을 나란히 위아래로 밀면 기울이기", "PC: 왼쪽 끌기 옮기기 · 오른쪽(또는 Shift) 끌기 돌리기·기울이기 · 휠 확대", "나침반을 누르면 북쪽이 위로 와요"] },
      { icon: "📍", h: "장소 핀 누르기", p: ["핀을 누르면 설명·가이드 해설·사진이 나와요", "장소 이름 옆 🧭 길찾기로 Google·네이버 지도 길안내", "⭐ 금색 테두리는 꼭 가볼 곳, 🔥는 요즘 인기, 🆕는 새로 생긴 곳"] },
      { icon: "🗂️", h: "위쪽 메뉴", p: ["맨 위: 🗺️ 동네 바꾸기 · 🔍 검색 · 언어 · 내 레벨", "장소 메뉴: ⭐ 꼭 가볼 곳 · 먹거리 · 카페처럼 보고 싶은 핀만 (옆으로 밀면 더 있고, 켜진 칸을 다시 누르면 아래 줄이 접혀요)", "그 밖에: 🚶 추천 코스 · 🚦 실시간 혼잡 · 🧭 하루 추천 · 🥾 둘레길·등산로 · 오늘 날씨·미세먼지"] },
      { icon: "☰", h: "오른쪽 메뉴", p: ["📣 지금 여기 제보 · 🔥 인기 · 👥 커뮤니티 · 🎒 쿠폰함", "📍 내 위치 · ⚙️ 설정 · 🎤 공연·축제 · 🍲 음식 도감 · 🎥 보는 각도", "» 를 누르면 메뉴가 숨겨지고 ☰ 로 다시 꺼내요"] },
      { icon: "🎮", h: "여행을 게임처럼", p: ["장소에 가까이 가서 스탬프를 찍으면 XP가 쌓이고 레벨이 올라요", "지도 위 🎁 상자를 누르면 동네 가게 쿠폰", "언제든 오른쪽 위 ❓ 를 누르면 이 안내와 범례를 다시 볼 수 있어요"] },
    ],
    sec: { cats: "장소 핀 색깔 (분류)", marks: "핀에 붙는 표시", live: "🚦 실시간 혼잡 (서울시)", reports: "📣 여행자 실시간 제보", social: "👥 커뮤니티", venues: "🎤 홍대 공연장·클럽", etc: "그 밖의 표시", menu: "오른쪽 메뉴 버튼" },
    marks: [["must", "꼭 가볼 곳 (금색 테두리·별)"], ["hot", "요즘 좋아요가 많은 인기 장소"], ["new", "최근 새로 생긴·등록된 곳"], ["step", "추천 코스를 고르면 도는 순서"], ["eat", "먹거리 핀 그림은 요리 종류 (국밥·고기구이·초밥·빵 …)"], ["best", "💎 핀: 종합평점 우수식당"], ["small", "작은 핀: 관광공사 장소 (확대하면 이름이 보여요)"], ["ended", "흐린 핀 '종료': 끝난 행사 (30일까지 표시)"], ["done", "⭐ 핀: 스탬프를 찍은 곳"]],
    live: ["여유", "보통", "약간 붐빔", "붐빔"], acc: "사고·집회 등 통제 있음",
    reports: [["🎸", "버스킹 중"], ["🎪", "팝업 스토어"], ["👥", "줄·인파 (색: 한산→붐빔)"], ["🚪", "영업 중/휴무 확인"]],
    social: [["🙋", "같이 가요 모임 (시간·인원)"], ["💡", "팁"], ["❓", "질문"], ["⭐", "리뷰"], ["💬", "자유글"]],
    venues: [["🎸", "라이브 공연장"], ["🪩", "클럽"], ["🎭", "소극장·공연장"]],
    etc: [["🎁", "쿠폰 상자 (가까이 가면 받기)"], ["🧑‍🎨", "나 (내 위치 켰을 때)"], ["👋", "근처의 다른 여행자"], ["┅", "붉은 점선: 고른 코스의 걷는 길"]],
    menu: [["📣", "지금 여기 제보"], ["🔥", "실시간 인기"], ["👥", "커뮤니티"], ["🎒", "쿠폰함"], ["📍", "내 위치"], ["⚙️", "설정"], ["🎤", "공연·축제"], ["🍲", "음식 도감"], ["🎥", "보는 각도"], ["⟲ ⟳", "회전"], ["＋ －", "확대·축소"]],
  },
  en: {
    title: "How to use Live Tourist Map", how: "How to use", legend: "Legend", next: "Next", prev: "Back", start: "Explore the map", close: "Close",
    steps: [
      { icon: "🖐️", h: "Move the map", p: ["Like Google Maps (all views): drag with one finger to move, pinch to zoom, twist two fingers to rotate, slide two fingers up or down together to tilt", "PC: left-drag to move · right-drag (or Shift) to rotate and tilt · scroll to zoom", "Tap the compass to face north"] },
      { icon: "📍", h: "Tap a pin", p: ["See the description, audio-guide text and photos", "🧭 Directions next to the name opens Google or NAVER Maps", "⭐ gold ring = must-see, 🔥 = trending, 🆕 = newly added"] },
      { icon: "🗂️", h: "Menus on top", p: ["Top: 🗺️ change area · 🔍 search · language · your level", "Places: show only the pins you want, like ⭐ must-see, food or cafés (swipe for more; tap the lit one again to fold the rows below)", "Also: 🚶 suggested routes · 🚦 live crowds · 🧭 day plans · 🥾 trails · today's weather & air"] },
      { icon: "☰", h: "Right-side menu", p: ["📣 report what's happening · 🔥 trending · 👥 community · 🎒 coupons", "📍 my location · ⚙️ settings · 🎤 shows & festivals · 🍲 food dex · 🎥 view angle", "Tap » to hide the menu, ☰ to bring it back"] },
      { icon: "🎮", h: "Travel like a game", p: ["Get close to a place and stamp it to earn XP and level up", "Tap 🎁 boxes on the map for local shop coupons", "Tap ❓ at the top right anytime to see this guide and the legend"] },
    ],
    sec: { cats: "Pin colors (categories)", marks: "Marks on pins", live: "🚦 Live crowds (Seoul City)", reports: "📣 Live traveler reports", social: "👥 Community", venues: "🎤 Hongdae venues & clubs", etc: "Other marks", menu: "Right-side menu buttons" },
    marks: [["must", "Must-see (gold ring & star)"], ["hot", "Trending — lots of likes lately"], ["new", "Newly opened or added"], ["step", "Stop order when a route is chosen"], ["eat", "Food pin icons show the cuisine (soup, BBQ, sushi, bakery…)"], ["best", "💎 pin: top-rated restaurant"], ["small", "Small pin: KTO listing (name shows when zoomed in)"], ["ended", "Faded pin 'Ended': past event (shown 30 days)"], ["done", "⭐ pin: you stamped it"]],
    live: ["Relaxed", "Normal", "Busy", "Crowded"], acc: "Accident, rally or road closure",
    reports: [["🎸", "Busking now"], ["🎪", "Pop-up store"], ["👥", "Queue / crowd (color: quiet→packed)"], ["🚪", "Open / closed check"]],
    social: [["🙋", "Meetup (time & spots)"], ["💡", "Tip"], ["❓", "Question"], ["⭐", "Review"], ["💬", "Free talk"]],
    venues: [["🎸", "Live music venue"], ["🪩", "Club"], ["🎭", "Theater / stage"]],
    etc: [["🎁", "Coupon box (collect when nearby)"], ["🧑‍🎨", "You (location on)"], ["👋", "Other travelers nearby"], ["┅", "Red dashes: walking path of the chosen route"]],
    menu: [["📣", "Report"], ["🔥", "Trending"], ["👥", "Community"], ["🎒", "Coupons"], ["📍", "My location"], ["⚙️", "Settings"], ["🎤", "Shows & festivals"], ["🍲", "Food dex"], ["🎥", "View angle"], ["⟲ ⟳", "Rotate"], ["＋ －", "Zoom"]],
  },
  zh: {
    title: "Live Tourist Map 使用方法", how: "使用方法", legend: "图例", next: "下一步", prev: "上一步", start: "开始看地图", close: "关闭",
    steps: [
      { icon: "🖐️", h: "移动地图", p: ["像谷歌地图一样(所有视图)：单指拖动移动，双指张合缩放，双指扭转旋转，双指一起上下滑动倾斜", "电脑：左键拖动移动 · 右键(或Shift)拖动旋转·倾斜 · 滚轮缩放", "点指南针让北方朝上"] },
      { icon: "📍", h: "点击地点图钉", p: ["查看介绍、语音导览文字和照片", "名称旁的 🧭 路线 可用谷歌或 NAVER 地图导航", "⭐ 金边 = 必去，🔥 = 热门，🆕 = 新开"] },
      { icon: "🗂️", h: "顶部菜单", p: ["最上面：🗺️ 切换区域 · 🔍 搜索 · 语言 · 等级", "地点菜单：⭐ 必去、美食、咖啡·甜品等，只看想看的图标（向左滑动查看更多，再点一次已选项可收起下面的菜单）", "其他：🚶 推荐路线 · 🚦 实时人流 · 🧭 一日推荐 · 🥾 步道·登山路 · 今日天气与空气"] },
      { icon: "☰", h: "右侧菜单", p: ["📣 现场报告 · 🔥 热门 · 👥 社区 · 🎒 优惠券", "📍 我的位置 · ⚙️ 设置 · 🎤 演出·庆典 · 🍲 美食图鉴 · 🎥 视角", "点 » 收起菜单，点 ☰ 再展开"] },
      { icon: "🎮", h: "像游戏一样旅行", p: ["走近地点盖章即可获得 XP 升级", "点地图上的 🎁 宝箱领取商店优惠券", "随时点右上角 ❓ 再看本指南和图例"] },
    ],
    sec: { cats: "图钉颜色（类别）", marks: "图钉上的标记", live: "🚦 实时人流（首尔市）", reports: "📣 游客实时报告", social: "👥 社区", venues: "🎤 弘大演出场所·俱乐部", etc: "其他标记", menu: "右侧菜单按钮" },
    marks: [["must", "必去景点（金边·星）"], ["hot", "最近点赞多的热门地点"], ["new", "最近新开或新增"], ["step", "选择路线后的游览顺序"], ["eat", "美食图钉的图案表示菜系（汤饭·烤肉·寿司·面包…）"], ["best", "💎图钉：综合评分优秀餐厅"], ["small", "小图钉：观光公社地点（放大后显示名称）"], ["ended", "淡色图钉“已结束”：结束的活动（显示30天）"], ["done", "⭐ 图钉：已盖章"]],
    live: ["宽松", "一般", "稍拥挤", "拥挤"], acc: "有事故·集会等管制",
    reports: [["🎸", "街头表演中"], ["🎪", "快闪店"], ["👥", "排队·人流（颜色：少→多）"], ["🚪", "营业确认"]],
    social: [["🙋", "结伴活动（时间·人数）"], ["💡", "贴士"], ["❓", "提问"], ["⭐", "评价"], ["💬", "自由帖"]],
    venues: [["🎸", "现场演出场所"], ["🪩", "俱乐部"], ["🎭", "小剧场"]],
    etc: [["🎁", "优惠券宝箱（靠近领取）"], ["🧑‍🎨", "我（开启位置时）"], ["👋", "附近的其他游客"], ["┅", "红色虚线：所选路线的步行路径"]],
    menu: [["📣", "现场报告"], ["🔥", "热门"], ["👥", "社区"], ["🎒", "优惠券"], ["📍", "我的位置"], ["⚙️", "设置"], ["🎤", "演出·庆典"], ["🍲", "美食图鉴"], ["🎥", "视角"], ["⟲ ⟳", "旋转"], ["＋ －", "缩放"]],
  },
  ja: {
    title: "Live Tourist Mapの使い方", how: "使い方", legend: "凡例", next: "次へ", prev: "戻る", start: "地図を見る", close: "閉じる",
    steps: [
      { icon: "🖐️", h: "地図を動かす", p: ["Googleマップのように(全表示)：1本指ドラッグで移動、ピンチで拡大・縮小、2本指をひねって回転、2本指をそろえて上下に動かすと傾き", "PC：左ドラッグで移動 · 右ドラッグ(またはShift)で回転・傾き · ホイールで拡大", "コンパスを押すと北が上に"] },
      { icon: "📍", h: "ピンを押す", p: ["説明・ガイド解説・写真が見られます", "名前の横の 🧭 行き方 でGoogle・NAVERマップの経路案内", "⭐ 金の縁は必見、🔥 は人気、🆕 は新しくできた場所"] },
      { icon: "🗂️", h: "上のメニュー", p: ["一番上：🗺️ エリア変更 · 🔍 検索 · 言語 · レベル", "スポットのメニュー：⭐ 必見・グルメ・カフェなど、見たいピンだけ表示（横にスワイプ。選択中の項目をもう一度押すと下の行が閉じます）", "その他：🚶 コース · 🚦 リアルタイム混雑 · 🧭 おすすめコース · 🥾 トレイル・登山道 · 今日の天気・PM"] },
      { icon: "☰", h: "右のメニュー", p: ["📣 いまここ投稿 · 🔥 人気 · 👥 コミュニティ · 🎒 クーポン", "📍 現在地 · ⚙️ 設定 · 🎤 公演・祭り · 🍲 グルメ図鑑 · 🎥 視点", "» でメニューを隠し、☰ で再表示"] },
      { icon: "🎮", h: "ゲームのように旅する", p: ["場所に近づいてスタンプを押すとXPが貯まりレベルアップ", "地図上の 🎁 箱で近くのお店のクーポン", "右上の ❓ でいつでもこの案内と凡例を表示"] },
    ],
    sec: { cats: "ピンの色（分類）", marks: "ピンの印", live: "🚦 リアルタイム混雑（ソウル市）", reports: "📣 旅行者のリアルタイム投稿", social: "👥 コミュニティ", venues: "🎤 弘大のライブハウス・クラブ", etc: "その他の印", menu: "右メニューのボタン" },
    marks: [["must", "必見スポット（金の縁・星）"], ["hot", "最近いいねが多い人気スポット"], ["new", "最近オープン・登録"], ["step", "コースを選んだときの順番"], ["eat", "グルメのピンの絵は料理の種類（クッパ・焼肉・寿司・パン…）"], ["best", "💎ピン: 総合評価の優良店"], ["small", "小さいピン：観光公社の情報（拡大で名前表示）"], ["ended", "薄いピン「終了」：終わったイベント（30日表示）"], ["done", "⭐ ピン：スタンプ済み"]],
    live: ["ゆったり", "普通", "やや混雑", "混雑"], acc: "事故・集会などの規制あり",
    reports: [["🎸", "路上ライブ中"], ["🎪", "ポップアップ"], ["👥", "行列・人出（色：少→多）"], ["🚪", "営業中/休業の確認"]],
    social: [["🙋", "一緒に行こう（時間・人数）"], ["💡", "ヒント"], ["❓", "質問"], ["⭐", "レビュー"], ["💬", "フリー"]],
    venues: [["🎸", "ライブハウス"], ["🪩", "クラブ"], ["🎭", "小劇場・ステージ"]],
    etc: [["🎁", "クーポン箱（近づくと受け取り）"], ["🧑‍🎨", "自分（現在地オン時）"], ["👋", "近くの旅行者"], ["┅", "赤い点線：選んだコースの歩く道"]],
    menu: [["📣", "いまここ投稿"], ["🔥", "人気"], ["👥", "コミュニティ"], ["🎒", "クーポン"], ["📍", "現在地"], ["⚙️", "設定"], ["🎤", "公演・祭り"], ["🍲", "グルメ図鑑"], ["🎥", "視点"], ["⟲ ⟳", "回転"], ["＋ －", "拡大・縮小"]],
  },
};

function MiniPin({ c, children, mark, faded, small }: { c: string; children: React.ReactNode; mark?: React.ReactNode; faded?: boolean; small?: boolean }) {
  return (
    <span className={`${g.pin} ${faded ? g.faded : ""} ${small ? g.small : ""}`} style={{ ["--c" as string]: c }}>
      <span className={g.head}>
        {children}
        {mark}
      </span>
      <span className={g.stem} />
    </span>
  );
}

export function MapGuide({ locale, tab: tab0, onClose, night = false }: { locale: Locale; tab: GuideTab; onClose: () => void; night?: boolean }) {
  const t = T[locale] ?? T.ko;
  const d = DICT[locale] ?? DICT.ko;
  const [tab, setTab] = useState<GuideTab>(tab0);
  const [step, setStep] = useState(0);
  const st = t.steps[step];
  const last = step === t.steps.length - 1;
  const markPin = (k: string) => {
    const c = CAT_COLOR.culture;
    const icon = <Ico i={CAT_ICON.culture} />;
    switch (k) {
      case "must":
        return (
          <span className={g.mustWrap}>
            <MiniPin c={c}>{icon}</MiniPin>
            <i>⭐</i>
          </span>
        );
      case "hot":
        return <MiniPin c={CAT_COLOR.food} mark={<i className={g.badge}>🔥</i>}><Ico i={CAT_ICON.food} /></MiniPin>;
      case "new":
        return <MiniPin c={CAT_COLOR.food} mark={<i className={g.badge}>🆕</i>}><Ico i={CAT_ICON.food} /></MiniPin>;
      case "best":
        return <MiniPin c={CAT_COLOR.food} mark={<i className={g.badge}>💎</i>}><Ico i={CAT_ICON.food} /></MiniPin>;
      case "eat":
        return <MiniPin c={CAT_COLOR.food}>🍲</MiniPin>;
      case "step":
        return <MiniPin c={c} mark={<i className={g.step}>1</i>}>{icon}</MiniPin>;
      case "small":
        return <MiniPin c={CAT_COLOR.shop} small><Ico i={CAT_ICON.shop} /></MiniPin>;
      case "ended":
        return <MiniPin c={CAT_COLOR.show} faded>🎤</MiniPin>;
      default:
        return <MiniPin c={c}>⭐</MiniPin>;
    }
  };
  return (
    <div className={g.backdrop} onClick={onClose}>
      <section className={`${g.box} ${night ? g.dark : ""}`} role="dialog" aria-label={t.title} onClick={(e) => e.stopPropagation()}>
        <button className={g.x} onClick={onClose} aria-label={t.close}>
          ✕
        </button>
        <h3 className={g.title}>{t.title}</h3>
        <div className={g.tabs} role="tablist">
          <button role="tab" aria-selected={tab === "how"} className={tab === "how" ? g.on : ""} onClick={() => setTab("how")}>
            🧭 {t.how}
          </button>
          <button role="tab" aria-selected={tab === "legend"} className={tab === "legend" ? g.on : ""} onClick={() => setTab("legend")}>
            🗺️ {t.legend}
          </button>
        </div>

        {tab === "how" ? (
          <div className={g.how}>
            <div className={g.stepCard}>
              <span className={g.big}>{st.icon}</span>
              <h4>
                {step + 1}. {st.h}
              </h4>
              <ul>
                {st.p.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <div className={g.dots}>
              {t.steps.map((_, i) => (
                <button key={i} className={i === step ? g.dotOn : ""} onClick={() => setStep(i)} aria-label={`${i + 1}`} />
              ))}
            </div>
            <div className={g.nav}>
              <button onClick={() => setStep(step - 1)} disabled={step === 0}>
                ‹ {t.prev}
              </button>
              {last ? (
                <button className={g.primary} onClick={onClose}>
                  {t.start}
                </button>
              ) : (
                <button className={g.primary} onClick={() => setStep(step + 1)}>
                  {t.next} ›
                </button>
              )}
            </div>
            <button className={g.link} onClick={() => setTab("legend")}>
              🗺️ {t.legend} ›
            </button>
          </div>
        ) : (
          <div className={g.legend}>
            <h5>{t.sec.cats}</h5>
            <div className={g.grid}>
              {CATS.map((c) => (
                <span key={c} className={g.item}>
                  <MiniPin c={CAT_COLOR[c]}>
                    <Ico i={CAT_ICON[c]} />
                  </MiniPin>
                  {d[CAT_KEY[c]] ?? c}
                </span>
              ))}
            </div>
            <h5>{t.sec.marks}</h5>
            <div className={g.rows}>
              {t.marks.map(([k, label]) => (
                <span key={k} className={g.row}>
                  {markPin(k)}
                  <span>{label}</span>
                </span>
              ))}
            </div>
            <h5>{t.sec.live}</h5>
            <div className={g.grid}>
              {t.live.map((l, i) => (
                <span key={l} className={g.item}>
                  <span className={g.livePill}>
                    <i style={{ background: CG_COLOR[i] }} />
                    <b style={{ color: CG_COLOR[i] }}>{l}</b>
                  </span>
                </span>
              ))}
              <span className={g.item}>
                <span className={g.livePill}>⚠️</span>
                {t.acc}
              </span>
            </div>
            {(
              [
                [t.sec.reports, t.reports],
                [t.sec.social, t.social],
                [t.sec.venues, t.venues],
                [t.sec.etc, t.etc],
                [t.sec.menu, t.menu],
              ] as [string, [string, string][]][]
            ).map(([h, list]) => (
              <div key={h}>
                <h5>{h}</h5>
                <div className={g.grid}>
                  {list.map(([icon, label]) => (
                    <span key={label} className={g.item}>
                      <span className={g.emo}>{icon}</span>
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
