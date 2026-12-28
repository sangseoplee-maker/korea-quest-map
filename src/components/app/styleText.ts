"use client";
// 내 여행 스타일의 글, 4개 언어
import { useContext } from "react";
import type { Locale } from "@/lib/i18n";
import type { StyleType, StyleWith } from "@/lib/travelStyle";
import { AppLocale } from "./appText";

interface ST {
  h: string;
  ask: string;
  pick: string;
  change: string;
  typeH: string;
  typeP: string;
  main: string;
  sub: string;
  /** 부캐로 고른 것 */
  subOn: string;
  subMax: string;
  spicyH: string;
  spicy: string[];
  stepsH: string;
  steps: string[];
  withH: string;
  with: Record<StyleWith, string>;
  bioH: string;
  bioPh: string;
  done: string;
  saved: string;
  type: Record<StyleType, [name: string, line: string]>;
}
const TX: Record<Locale, ST> = {
  ko: {
    h: "내 여행 스타일",
    ask: "나는 어떤 여행자일까요? 열두 가지 가운데 골라 보세요.",
    pick: "여행 스타일 고르기",
    change: "바꾸기",
    typeH: "나의 여행 유형",
    typeP: "가장 나다운 것 하나가 본캐, 부캐는 둘까지 고를 수 있어요.",
    main: "본캐",
    sub: "부캐로",
    subOn: "부캐",
    subMax: "부캐는 둘까지 고를 수 있어요",
    spicyH: "매운맛 레벨",
    spicy: ["케첩도 살짝 매워요", "신라면이 딱 좋아요", "떡볶이는 보통맛", "불닭은 그냥 간식", "청양고추는 채소일 뿐"],
    stepsH: "하루 걸음 수",
    steps: ["5천 보, 택시 사랑", "1만 보, 적당히", "2만 보, 튼튼", "3만 보 넘게, 발바닥이 지도"],
    withH: "주로 누구랑",
    with: { solo: "혼자", friends: "친구", couple: "연인", family: "가족", pet: "반려동물" },
    bioH: "한 줄 소개",
    bioPh: "떡볶이 지도 완성하러 왔어요",
    done: "저장하기",
    saved: "여행 스타일을 저장했어요",
    type: {
      go: ["무조건 나가는 형", "숙소는 짐 두는 곳. 해 뜨면 출발, 달 뜨면 2차."],
      slow: ["느긋느긋 형", "오늘 일정: 카페 한 곳. 내일 일정: 카페 두 곳."],
      serendip: ["무계획 세렌디피티 형", "계획은 없는데 이상하게 늘 좋은 데 도착함."],
      excel: ["엑셀 플래너 형", "10:05 출발, 10:17 환승. 화장실 위치까지 조사 완료."],
      eat: ["먹으러 왔다 형", "관광지는 맛집 가는 길에 있는 것."],
      photo: ["인생샷 사냥꾼", "같은 자리에서 237장. 그중 1장 건짐."],
      shop: ["지갑이 먼저 여행하는 형", "캐리어 하나로 왔다가 두 개로 돌아감."],
      night: ["야행성 탐험가", "낮에는 충전 중. 서울은 밤 9시부터 시작."],
      local: ["현지인 코스프레 형", "줄 서는 맛집 말고 동네 아저씨들 가는 국밥집."],
      alley: ["골목 산책러", "지도 끄고 고양이 따라가다 보면 거기가 명소."],
      healing: ["힐링 수집가", "목표는 하나. 공원 벤치에서 멍 때리기 1시간."],
      culture: ["역사 덕후", "안내판은 끝까지 읽는다. 해설 투어는 두 번 듣는다."],
    },
  },
  en: {
    h: "My travel style",
    ask: "What kind of traveler are you? Pick from twelve.",
    pick: "Choose my style",
    change: "Change",
    typeH: "Your type",
    typeP: "Pick the one that's most you, then up to two more.",
    main: "Main",
    sub: "Add",
    subOn: "Added",
    subMax: "You can add up to two",
    spicyH: "Spice level",
    spicy: ["Even ketchup has a kick", "Shin Ramyun is just right", "Tteokbokki is mild", "Buldak is a snack", "Cheongyang chili is a vegetable"],
    stepsH: "Steps a day",
    steps: ["5,000, I love taxis", "10,000, a fair bit", "20,000, strong legs", "30,000+, my feet are the map"],
    withH: "Usually with",
    with: { solo: "Just me", friends: "Friends", couple: "Partner", family: "Family", pet: "My pet" },
    bioH: "One line about you",
    bioPh: "Here to finish my tteokbokki map",
    done: "Save",
    saved: "Travel style saved",
    type: {
      go: ["Always out the door", "The hotel is for bags. Out at sunrise, round two at moonrise."],
      slow: ["Slow traveler", "Today's plan: one café. Tomorrow's plan: two cafés."],
      serendip: ["No plan, good luck", "No plan, yet somehow always ends up somewhere good."],
      excel: ["Spreadsheet planner", "Leave at 10:05, transfer at 10:17. Restrooms already mapped."],
      eat: ["Here to eat", "Sights are what you pass on the way to lunch."],
      photo: ["Photo hunter", "237 shots from one spot. One keeper."],
      shop: ["Wallet goes first", "Arrives with one suitcase, leaves with two."],
      night: ["Night explorer", "Charging by day. Seoul starts at 9 p.m."],
      local: ["Undercover local", "Skips the long line for the soup place the neighbors use."],
      alley: ["Alley wanderer", "Map off, follow the cat. That's the sight."],
      healing: ["Rest collector", "One goal: an hour of nothing on a park bench."],
      culture: ["History buff", "Reads every sign to the end. Takes the guided tour twice."],
    },
  },
  zh: {
    h: "我的旅行风格",
    ask: "你是哪一种旅行者？从十二种里选选看。",
    pick: "选择旅行风格",
    change: "更改",
    typeH: "我的旅行类型",
    typeP: "选一个最像自己的作主型，还可以加两个副型。",
    main: "主型",
    sub: "加为副型",
    subOn: "副型",
    subMax: "副型最多选两个",
    spicyH: "吃辣程度",
    spicy: ["番茄酱都有点辣", "辛拉面刚刚好", "辣炒年糕是普通味", "火鸡面只是零食", "青阳辣椒只是蔬菜"],
    stepsH: "一天走多少步",
    steps: ["5千步，爱打车", "1万步，适中", "2万步，脚力好", "3万步以上，脚底就是地图"],
    withH: "通常和谁一起",
    with: { solo: "自己", friends: "朋友", couple: "恋人", family: "家人", pet: "宠物" },
    bioH: "一句话介绍",
    bioPh: "我来完成我的炒年糕地图",
    done: "保存",
    saved: "旅行风格已保存",
    type: {
      go: ["一定要出门型", "酒店只是放行李的地方。日出就出发，月亮出来再续一摊。"],
      slow: ["慢悠悠型", "今天的行程：一家咖啡馆。明天的行程：两家咖啡馆。"],
      serendip: ["没计划的好运型", "没有计划，却总能走到好地方。"],
      excel: ["表格规划型", "10:05出发，10:17换乘。连洗手间位置都查好了。"],
      eat: ["为吃而来型", "景点就是去餐馆路上经过的地方。"],
      photo: ["人生照猎人", "同一个位置拍237张，留下1张。"],
      shop: ["钱包先出发型", "带一个行李箱来，带两个回去。"],
      night: ["夜行探险家", "白天在充电，首尔从晚上9点开始。"],
      local: ["假装本地人型", "不去排队名店，去街坊大叔常去的汤饭馆。"],
      alley: ["小巷散步者", "关掉地图跟着猫走，走到哪里哪里就是景点。"],
      healing: ["疗愈收集家", "目标只有一个：在公园长椅上发呆一小时。"],
      culture: ["历史迷", "说明牌一定读到最后，讲解团要听两遍。"],
    },
  },
  ja: {
    h: "わたしの旅スタイル",
    ask: "あなたはどんな旅人？12タイプから選んでみてください。",
    pick: "旅スタイルを選ぶ",
    change: "変える",
    typeH: "旅のタイプ",
    typeP: "いちばん自分らしいものがメイン。サブは2つまで選べます。",
    main: "メイン",
    sub: "サブに",
    subOn: "サブ",
    subMax: "サブは2つまで選べます",
    spicyH: "辛さレベル",
    spicy: ["ケチャップもちょっと辛い", "辛ラーメンがちょうどいい", "トッポッキはふつう", "ブルダックはただのおやつ", "青陽唐辛子はただの野菜"],
    stepsH: "1日の歩数",
    steps: ["5千歩、タクシー大好き", "1万歩、ほどほど", "2万歩、健脚", "3万歩以上、足の裏が地図"],
    withH: "だいたい誰と",
    with: { solo: "ひとり", friends: "友だち", couple: "恋人", family: "家族", pet: "ペット" },
    bioH: "ひとこと紹介",
    bioPh: "トッポッキ地図を完成させに来ました",
    done: "保存する",
    saved: "旅スタイルを保存しました",
    type: {
      go: ["とにかく外に出る派", "宿は荷物置き場。日の出に出発、月が出たら二次会。"],
      slow: ["のんびり派", "今日の予定：カフェ1軒。明日の予定：カフェ2軒。"],
      serendip: ["無計画の幸運派", "計画はないのに、なぜかいつもいい所に着く。"],
      excel: ["エクセル計画派", "10:05出発、10:17乗り換え。トイレの場所まで調査済み。"],
      eat: ["食べに来た派", "観光地は、おいしい店へ行く途中にあるもの。"],
      photo: ["ベストショットハンター", "同じ場所で237枚。使えるのは1枚。"],
      shop: ["財布が先に旅する派", "スーツケース1つで来て、2つで帰る。"],
      night: ["夜型探検家", "昼は充電中。ソウルは夜9時から。"],
      local: ["なりきり地元民", "行列店より、近所のおじさんが通うクッパ屋。"],
      alley: ["路地さんぽ派", "地図を閉じて猫についていけば、そこが名所。"],
      healing: ["癒やしコレクター", "目標はひとつ。公園のベンチで1時間ぼーっとすること。"],
      culture: ["歴史好き", "案内板は最後まで読む。解説ツアーは2回聞く。"],
    },
  },
};
export const useSt = () => TX[useContext(AppLocale)];
