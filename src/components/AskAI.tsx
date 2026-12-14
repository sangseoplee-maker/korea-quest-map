"use client";
import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import s from "./QuestMap.module.css";

/**
 * 장소 카드: '내 AI에게 물어보기' — 그 장소에 맞춘 질문을 미리 채워 사용자의 AI(ChatGPT·Claude·Perplexity)를 새 창으로 엶.
 * 질문에는 장소 이름·지역·좌표와 지금 날짜·시간대만 넣음 (사용자 개인 정보는 넣지 않음, 우리 서버를 거치지 않음).
 * Gemini 등 링크로 질문을 못 넘기는 AI는 '질문 복사'로.
 */
type Mode = "info" | "plan";

const AIS = [
  { id: "chatgpt", label: "ChatGPT", url: (q: string) => `https://chatgpt.com/?q=${q}` },
  { id: "claude", label: "Claude", url: (q: string) => `https://claude.ai/new?q=${q}` },
  { id: "perplexity", label: "Perplexity", url: (q: string) => `https://www.perplexity.ai/search?q=${q}` },
] as const;

const TX = {
  ko: { title: "내 AI에게 물어보기", info: "자세한 관광 정보", plan: "나에게 맞춘 방문 팁", copy: "질문 복사", copied: "복사했어요", note: "질문이 미리 채워진 채로 열려요. 영업 시간·요금은 공식 안내로 한 번 더 확인하세요." },
  en: { title: "Ask your AI", info: "Detailed guide", plan: "Tips just for me", copy: "Copy prompt", copied: "Copied", note: "Opens with the question filled in. Double-check hours and prices with official sources." },
  zh: { title: "问问我的AI", info: "详细旅游信息", plan: "为我定制的建议", copy: "复制问题", copied: "已复制", note: "打开时会自动填好问题。营业时间和价格请再向官方确认。" },
  ja: { title: "自分のAIに聞く", info: "詳しい観光情報", plan: "自分向けの訪問のコツ", copy: "質問をコピー", copied: "コピーしました", note: "質問が入力された状態で開きます。営業時間・料金は公式情報で確認してください。" },
} satisfies Record<Locale, Record<string, string>>;

function when(locale: Locale) {
  const d = new Date();
  const date = d.toLocaleDateString(locale === "zh" ? "zh-CN" : locale, { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric", weekday: "long" });
  const time = d.toLocaleTimeString(locale === "zh" ? "zh-CN" : locale, { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit" });
  return `${date} ${time}`;
}

const PROMPT: Record<Locale, { at: (w: string) => string; info: string; plan: (now: string) => string; visit: (w: string) => string }> = {
  ko: {
    at: (w) => `한국 여행 지도에서 이 장소를 보고 있어요: ${w}`,
    info: "여행자에게 맞게 자세히 알려 주세요: 어떤 곳인지와 이야기·역사, 놓치면 안 될 볼거리, 보통 운영 시간·입장료(최신 정보는 공식 안내로 확인하라고 알려 주세요), 대중교통으로 가는 법, 머물 시간, 함께 들르기 좋은 근처 장소.",
    visit: (w) => `한국 여행 중 이곳에 가 보려고 해요: ${w}`,
    plan: (now) => `지금은 한국 시간으로 ${now}이에요.\n답하기 전에 누구와 가는지, 예산, 좋아하는 것을 2~3개 짧게 먼저 물어봐 주세요. 그다음 저에게 맞춘 팁을 주세요: 지금 가기 좋은지(계절·날씨·붐빔), 가기 좋은 시간대, 머물 시간, 짧은 동선, 근처 먹거리·카페, 사진 찍기 좋은 곳.`,
  },
  en: {
    at: (w) => `I'm looking at this place on a Korea travel map: ${w}`,
    info: "Please give me a detailed travel guide: what it is and its story or history, highlights not to miss, typical opening hours and fees (remind me to check official sources for the latest), how to get there by public transport, how long to spend, and good places nearby to combine with it.",
    visit: (w) => `I'm planning to visit this place in Korea: ${w}`,
    plan: (now) => `It is now ${now} (Korea time).\nBefore answering, ask me 2–3 short questions about who I'm with, my budget and what I enjoy. Then give me tips tailored to me: whether now is a good time to go (season, weather, crowds), the best time of day, how long to stay, a short route around it, food and cafés nearby, and photo spots.`,
  },
  zh: {
    at: (w) => `我在韩国旅游地图上看到这个地方：${w}`,
    info: "请从游客角度详细介绍：这是什么地方及其故事和历史、不可错过的看点、一般开放时间和门票（提醒我以官方最新信息为准）、乘公共交通怎么去、建议停留多久、附近值得顺路去的地方。",
    visit: (w) => `我在韩国旅行，打算去这个地方：${w}`,
    plan: (now) => `现在是韩国时间 ${now}。\n回答前请先简短问我2～3个问题：和谁同行、预算、喜好。然后给我量身定制的建议：现在去是否合适（季节、天气、人流）、最佳时段、停留时间、简短路线、附近美食和咖啡馆、拍照好去处。`,
  },
  ja: {
    at: (w) => `韓国の旅行マップでこの場所を見ています：${w}`,
    info: "旅行者向けに詳しく教えてください：どんな場所か・由来や歴史、見逃せない見どころ、一般的な営業時間・料金（最新情報は公式で確認するよう添えてください）、公共交通での行き方、滞在時間の目安、一緒に寄りたい近くの場所。",
    visit: (w) => `韓国旅行中、この場所に行こうと思っています：${w}`,
    plan: (now) => `今は韓国時間で ${now} です。\n答える前に、同行者・予算・好みについて短い質問を2〜3個してください。そのうえで私に合わせたコツを教えてください：今行くのに良いか（季節・天気・混雑）、おすすめの時間帯、滞在時間、短いルート、近くのグルメ・カフェ、写真スポット。`,
  },
};

export function buildPrompt(mode: Mode, p: { name: string; nameKo: string; area: string; city: string; lat: number; lon: number }, locale: Locale) {
  const place = p.name === p.nameKo ? p.nameKo : `${p.name} (${p.nameKo})`;
  const where = `${place} — ${p.city} ${p.area} (${p.lat.toFixed(5)}, ${p.lon.toFixed(5)})`;
  const P = PROMPT[locale];
  return mode === "info" ? `${P.at(where)}\n${P.info}` : `${P.visit(where)}\n${P.plan(when(locale))}`;
}

export default function AskAI(p: { name: string; nameKo: string; area: string; city: string; lat: number; lon: number; locale: Locale }) {
  const T = TX[p.locale];
  const [mode, setMode] = useState<Mode>("info");
  const [copied, setCopied] = useState(false);
  const open = (url: (q: string) => string) => window.open(url(encodeURIComponent(buildPrompt(mode, p, p.locale))), "_blank", "noopener,noreferrer");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(buildPrompt(mode, p, p.locale));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* 복사 권한 없음 */
    }
  };
  return (
    <div className={s.askAi}>
      <div className={s.askHead}>
        <b>🤖 {T.title}</b>
        <span className={s.askModes} role="radiogroup">
          {(["info", "plan"] as const).map((m) => (
            <button key={m} role="radio" aria-checked={mode === m} className={mode === m ? s.on : ""} onClick={() => setMode(m)}>
              {T[m]}
            </button>
          ))}
        </span>
      </div>
      <div className={s.askBtns}>
        {AIS.map((a) => (
          <button key={a.id} className={s.askBtn} onClick={() => open(a.url)}>
            {a.label} <span className={s.gGo}>›</span>
          </button>
        ))}
        <button className={`${s.askBtn} ${s.askCopy}`} onClick={copy}>
          📋 {copied ? T.copied : T.copy}
        </button>
      </div>
      <p className={s.askNote}>{T.note}</p>
    </div>
  );
}
