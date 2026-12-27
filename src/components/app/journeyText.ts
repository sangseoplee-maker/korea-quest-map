"use client";
// 내 여행(준비 → 여행 중 → 돌아와서)의 글, 4개 언어
import { useContext } from "react";
import type { Locale } from "@/lib/i18n";
import { AppLocale } from "./appText";

export type Phase = "pre" | "on" | "after";
interface J {
  h: string;
  ph: Record<Phase, string>;
  none: string;
  noneP: string;
  make: string;
  title: (city: string, days: number) => string;
  from: (d: string, n: number) => string;
  today: string;
  past: (d: string) => string;
  day: (n: number) => string;
  draw: string;
  all: string;
  checkH: string;
  checkN: (n: number, all: number) => string;
  check: string[];
  next: string;
  done: string;
  doneP: (n: number) => string;
  see: string;
  left: string;
  stampTip: string;
  notYet: (d: string) => string;
  backH: string;
  backP: string;
  backNone: string;
  write: string;
  talkH: Record<Phase, string>;
}
const TX: Record<Locale, J> = {
  ko: {
    h: "내 여행",
    ph: { pre: "준비", on: "여행 중", after: "돌아와서" },
    none: "여행 날짜만 알려 주세요",
    noneP: "어디로, 언제 가는지 넣으면 날마다 갈 곳을 짜 드려요. 쉬는 날은 알아서 빼요.",
    make: "여행 날짜 넣기",
    title: (c, n) => (n > 1 ? `${c} ${n}일` : `${c} 하루`),
    from: (d, n) => `${d}부터. ${n}일 남았어요`,
    today: "오늘은 여행 중이에요",
    past: (d) => `${d}에 돌아왔어요`,
    day: (n) => `${n}일째`,
    draw: "지도에 그리기",
    all: "일정 고치기",
    checkH: "가기 전에 할 것",
    checkN: (n, a) => `${a}개 가운데 ${n}개 했어요`,
    check: ["교통카드 정하기", "창덕궁 후원 예약하기", "궁궐 쉬는 날 보기", "시장에서 쓸 현금 준비하기", "여권과 숙소 주소 적어 두기"],
    next: "다음은",
    done: "오늘 갈 곳을 다 돌았어요",
    doneP: (n) => `도장 ${n}개를 찍었어요`,
    see: "지도에서 보기",
    left: "오늘 남은 곳",
    stampTip: "그곳에 가서 도장을 찍으면 다음 곳으로 넘어가요.",
    notYet: (d) => `여행은 ${d}에 시작해요. 첫날은 이렇게 보여요.`,
    backH: "도장을 여행기로",
    backP: "찍은 도장을 날짜별로 나눠 두었어요. 제목과 한 줄이면 여행기가 됩니다.",
    backNone: "찍은 도장이 아직 없어요. 간 곳을 적어서 여행기를 써도 돼요.",
    write: "여행기 쓰기",
    talkH: { pre: "가기 전에 읽을 글", on: "걷다가 볼 글", after: "남기고 싶은 이야기" },
  },
  en: {
    h: "My trip",
    ph: { pre: "Before", on: "On the trip", after: "Back home" },
    none: "Just tell us your dates",
    noneP: "Say where and when, and we lay out each day for you. Closed days are left out.",
    make: "Add my dates",
    title: (c, n) => (n > 1 ? `${n} days in ${c}` : `A day in ${c}`),
    from: (d, n) => `From ${d}. ${n} ${n > 1 ? "days" : "day"} to go`,
    today: "You're on your trip today",
    past: (d) => `You came back on ${d}`,
    day: (n) => `Day ${n}`,
    draw: "Draw on map",
    all: "Edit my trip",
    checkH: "To do before you go",
    checkN: (n, a) => `${n} of ${a} done`,
    check: ["Pick a transit card", "Book the Secret Garden", "Check palace closing days", "Bring some cash for markets", "Note your passport and hotel address"],
    next: "Next up",
    done: "You've been everywhere for today",
    doneP: (n) => `${n} ${n === 1 ? "stamp" : "stamps"} collected`,
    see: "See on map",
    left: "Still to visit today",
    stampTip: "Stamp a place when you get there and the next one comes up.",
    notYet: (d) => `Your trip starts on ${d}. Day one will look like this.`,
    backH: "Turn stamps into a story",
    backP: "Your stamps are already sorted by day. Add a title and a line, and it's a trip story.",
    backNone: "No stamps yet. You can still type in where you went and write a story.",
    write: "Write my trip story",
    talkH: { pre: "Good to read before you go", on: "Handy while you walk", after: "Stories to leave behind" },
  },
  zh: {
    h: "我的旅行",
    ph: { pre: "准备", on: "旅行中", after: "回来后" },
    none: "只要告诉我们日期",
    noneP: "填写去哪里、什么时候去，我们就排好每天的行程，并自动避开休息日。",
    make: "填写旅行日期",
    title: (c, n) => (n > 1 ? `${c}${n}天` : `${c}一日`),
    from: (d, n) => `${d}出发，还有${n}天`,
    today: "今天正在旅行",
    past: (d) => `${d}回来的`,
    day: (n) => `第${n}天`,
    draw: "画在地图上",
    all: "修改行程",
    checkH: "出发前要做的事",
    checkN: (n, a) => `${a}项中已完成${n}项`,
    check: ["选好交通卡", "预约昌德宫后苑", "查看宫殿休息日", "准备逛市场的现金", "记下护照和住宿地址"],
    next: "下一站",
    done: "今天的地方都走完了",
    doneP: (n) => `盖了${n}个章`,
    see: "在地图上看",
    left: "今天还没去的",
    stampTip: "到了那里盖章，就会显示下一站。",
    notYet: (d) => `旅行从${d}开始。第一天会这样显示。`,
    backH: "把印章变成游记",
    backP: "印章已经按日期分好。写上标题和一句话，就是一篇游记。",
    backNone: "还没有印章。也可以直接写下去过的地方。",
    write: "写游记",
    talkH: { pre: "出发前读一读", on: "边走边看", after: "想留下的故事" },
  },
  ja: {
    h: "わたしの旅",
    ph: { pre: "準備", on: "旅行中", after: "帰ってから" },
    none: "旅行の日だけ教えてください",
    noneP: "どこへ、いつ行くかを入れると、毎日の行き先を組みます。休みの日は外します。",
    make: "旅行の日を入れる",
    title: (c, n) => (n > 1 ? `${c} ${n}日間` : `${c} 1日`),
    from: (d, n) => `${d}から。あと${n}日`,
    today: "今日は旅行中です",
    past: (d) => `${d}に帰りました`,
    day: (n) => `${n}日目`,
    draw: "地図に描く",
    all: "予定を直す",
    checkH: "行く前にすること",
    checkN: (n, a) => `${a}個のうち${n}個済み`,
    check: ["交通カードを決める", "昌徳宮の後苑を予約する", "宮殿の休みの日を見る", "市場で使う現金を用意する", "パスポートと宿の住所を控える"],
    next: "次は",
    done: "今日の行き先はすべて回りました",
    doneP: (n) => `スタンプ${n}個を押しました`,
    see: "地図で見る",
    left: "今日の残り",
    stampTip: "着いてスタンプを押すと、次の場所に進みます。",
    notYet: (d) => `旅行は${d}に始まります。初日はこう見えます。`,
    backH: "スタンプを旅行記に",
    backP: "押したスタンプを日ごとに分けておきました。題名と一行で旅行記になります。",
    backNone: "まだスタンプがありません。行った場所を書いて旅行記にもできます。",
    write: "旅行記を書く",
    talkH: { pre: "行く前に読みたい", on: "歩きながら見る", after: "残したい話" },
  },
};
export function useJt(): J {
  const l = useContext(AppLocale);
  return TX[l] ?? TX.ko;
}
