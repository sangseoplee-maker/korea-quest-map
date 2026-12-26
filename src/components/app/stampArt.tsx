"use client";
// 도장 그림: 곳마다 다른 작은 그림 + 네 가지 테두리. 특정 상표·작품 그림 없이 새로 그림
import type { Locale } from "@/lib/i18n";
import u from "./ui.module.css";

export type Pic = "gate" | "hanok" | "stream" | "tower" | "market" | "beach" | "houses" | "pavilion" | "crater" | "bridge" | "halla" | "light";
const F = { fill: "currentColor", stroke: "none" } as const;
const PIC: Record<Pic, React.ReactNode> = {
  gate: <><path {...F} d="M-33-2Q-24-6-20-12H20Q24-6 33-2ZM-27-17Q-18-21-14-27H14Q18-21 27-17Z" /><path d="M-28 22V3H28V22M-19 22v-7a5 5 0 0 1 10 0v7M-6 22v-9a6 6 0 0 1 12 0v9M9 22v-7a5 5 0 0 1 10 0v7" /></>,
  hanok: <><path {...F} d="M-33-3Q-14-9-7-23H13Q19-9 33-3Z" /><path d="M-25-3V20H25V-3M-9 20V4H9V20M0 4V20" /></>,
  stream: <path d="M-32 6Q0-24 32 6M-32-5Q0-35 32-5M-16-1V-15M0-10V-20M16-1V-15M-31 14q6-6 12 0t12 0t12 0t12 0t12 0M-24 22q6-6 12 0t12 0t12 0t12 0" />,
  tower: <><path {...F} d="M-34 22Q0 0 34 22ZM-10-15H10L7-4H-7Z" /><path d="M0-31V-15M-3-4V11M3-4V11" /></>,
  market: <><path {...F} d="M-28-22H28V-9a7 7 0 0 1-14 0a7 7 0 0 1-14 0a7 7 0 0 1-14 0a7 7 0 0 1-14 0Z" /><path d="M-24 2V21H24V2M-24 11H24" /></>,
  beach: <><circle {...F} cx="0" cy="-13" r="10" /><path d="M-30 5q7.5-7 15 0t15 0t15 0t15 0M-30 14q7.5-7 15 0t15 0t15 0t15 0M-30 23q7.5-7 15 0t15 0t15 0t15 0" /></>,
  houses: <><path d="M-31 21V5H-12V21M-12 21V-5H8V21M8 21V3H30V21ZM-24 5V-12H-6V-5M0-5V-23H17V3" /><path {...F} d="M-25 10h6v5h-6zM-5 2h6v6h-6zM16 9h7v5h-7zM6-17h6v6h-6z" /></>,
  pavilion: <><path {...F} d="M-33-4Q-9-10-4-24H4Q9-10 33-4Z" /><path d="M-22-4V15M-8-4V15M8-4V15M22-4V15M-28 15H28M-24 22H24" /></>,
  crater: <><path {...F} d="M-34 21Q-26-7-19-10L-10-5L-1-11L9-5L18-10Q27-6 34 21Z" /><path d="M-9-19a9 9 0 0 1 18 0M0-34v-1M-16-28l-1-1M16-28l1-1" /></>,
  bridge: <path d="M-34 9H34M-15 21V-21M15 21V-21M-34 3Q-20 0-15-20Q0 18 15-20Q20 0 34 3M-7 9V-3M0 9V0M7 9V-3" />,
  halla: <><path {...F} d="M-36 21L-11-15Q-6-19-2-13Q4-9 9-15L13-16L36 21Z" /><path d="M-28-22h9M18-26h11" /></>,
  light: <><path {...F} d="M-9 21L-5-10H5L9 21ZM-7-22H7L4-30H-4Z" /><path d="M-6-21V-11M6-21V-11M-10-10H10M-28-20L-14-17M28-20L14-17M-30 21H30" /></>,
};
const FRAME = [
  <g key={0}><circle cx="60" cy="60" r="55" /><circle cx="60" cy="60" r="49" strokeWidth="1.6" /></g>,
  <rect key={1} x="8" y="8" width="104" height="104" rx="12" />,
  <path key={2} d="M38 6H82L114 38V82L82 114H38L6 82V38Z" />,
  <g key={3}><path d="M60 4C92 4 114 30 114 60S92 116 60 116S6 90 6 60S28 4 60 4Z" /><path strokeWidth="1.6" strokeDasharray="2 5" d="M60 11C88 11 107 34 107 60S88 109 60 109S13 86 13 60S32 11 60 11Z" /></g>,
];
const PEN = { fill: "none", stroke: "currentColor", strokeWidth: 3.6, strokeLinejoin: "round", strokeLinecap: "round" } as const;

/** 글자 너비 어림 (한글·한자 1, 로마자 0.56) */
const wide = (s: string) => [...s].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e7f ? 1 : 0.58), 0);
/** 도장 안에 들어가는 글씨 크기. 너무 길면 0 → 도장 밖에 적음 */
export const stampFont = (name: string) => {
  const px = Math.min(15, 78 / wide(name));
  return px < 9.6 ? 0 : px;
};
const idx = (id: string) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7);

export function Stamp({ pic, name, date, id, className }: { pic: Pic; name: string; date: string; id: string; className?: string }) {
  const px = stampFont(name);
  return (
    <svg viewBox="0 0 120 120" role="img" aria-label={`${name} ${date}`} className={className} {...PEN}>
      {FRAME[idx(id) % 4]}
      <g transform={px ? "translate(60 48) scale(.86)" : "translate(60 54)"}>{PIC[pic]}</g>
      <g {...F} textAnchor="middle" className={u.stampTxt}>
        {px > 0 && (
          <text x="60" y="87" fontSize={px} fontWeight={800}>
            {name}
          </text>
        )}
        <text x="60" y={px ? 100 : 97} fontSize={px ? 9.5 : 12} fontWeight={700}>
          {date}
        </text>
      </g>
    </svg>
  );
}
export const StampIcon = ({ pic }: { pic: Pic }) => (
  <svg viewBox="-38 -36 76 64" aria-hidden="true" {...PEN}>
    {PIC[pic]}
  </svg>
);

/** 도장첩에 자리를 잡아 둔 대표 열두 곳 (장소 id, 그림, 짧은 이름) */
export const GOALS: { id: string; pic: Pic; n: Record<Locale, string> }[] = (
  [
    ["gyeongbokgung", "gate", "경복궁|Gyeongbokgung|景福宫|景福宮"],
    ["bukchon", "hanok", "북촌|Bukchon|北村|北村"],
    ["cheonggyecheon", "stream", "청계천|Cheonggyecheon|清溪川|清渓川"],
    ["nseoultower", "tower", "N서울타워|N Seoul Tower|N首尔塔|Nソウルタワー"],
    ["gwangjang", "market", "광장시장|Gwangjang|广藏市场|広蔵市場"],
    ["haeundae-beach", "beach", "해운대|Haeundae|海云台|海雲台"],
    ["gamcheon", "houses", "감천마을|Gamcheon|甘川村|甘川村"],
    ["gwangan-bridge", "bridge", "광안대교|Gwangan Bridge|广安大桥|広安大橋"],
    ["gyeongpodae", "pavilion", "경포대|Gyeongpodae|镜浦台|鏡浦台"],
    ["seongsan-ilchulbong", "crater", "성산일출봉|Seongsan|城山日出峰|城山日出峰"],
    ["baengnokdam", "halla", "한라산|Hallasan|汉拿山|漢拏山"],
    ["udobong", "light", "우도|Udo|牛岛|牛島"],
  ] as const
).map(([id, pic, s]) => {
  const [ko, en, zh, ja] = s.split("|");
  return { id, pic, n: { ko, en, zh, ja } };
});

const RULE: [RegExp, Pic][] = [
  [/대교|잠수교|출렁다리|[가-힣]교$/, "bridge"],
  [/등대|항$|포구|섬$|우도|가파도|마라도/, "light"],
  [/해수욕장|해변|바다|해안|비치|모래/, "beach"],
  [/오름|분화구|일출봉|산굼부리/, "crater"],
  [/시장|상가|백화점|면세|아울렛|거리|골목|쇼핑|길$/, "market"],
  [/궁$|문$|종묘|성곽|산성|도성|왕릉|광장/, "gate"],
  [/정$|대$|누각|정자|루$/, "pavilion"],
  [/한옥|고택|서원|향교|사$|암$|절$|가옥|생가/, "hanok"],
  [/천$|계곡|폭포|호수|강|연못|공원|숲/, "stream"],
  [/마을|동$/, "houses"],
  [/타워|전망대|스카이|빌딩/, "tower"],
  [/산$|봉$|바위|능선|고개/, "halla"],
];
/** 한국어 이름으로 어울리는 그림 고르기 */
export function picOf(id: string, ko = "", cat = ""): Pic {
  const g = GOALS.find((x) => x.id === id);
  if (g) return g.pic;
  const hit = RULE.find(([r]) => r.test(ko.replace(/\s*\(.*\)$/, "").trim()));
  return hit ? hit[1] : /food|cafe|shop/.test(cat) ? "market" : /nature|hiking/.test(cat) ? "halla" : "houses";
}
