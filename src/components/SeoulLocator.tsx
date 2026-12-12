import type { AreaMeta } from "@/lib/areas";
import { areaOrigin } from "@/lib/areas";
import type { Locale } from "@/lib/i18n";
import { HAN_PTS, SEOUL_H, SEOUL_PTS, SEOUL_W, seoulPx } from "@/lib/seoulShape";
import s from "./QuestMap.module.css";

const TX: Record<Locale, string> = {
  ko: "서울에서 지금 지역 · 누르면 지역 고르기",
  en: "Where this area is in Seoul · tap to pick an area",
  zh: "当前区域在首尔的位置 · 点击选择区域",
  ja: "ソウルの中の現在地域・タップで地域を選ぶ",
};

/** 구석의 작은 서울 지도: 지금 보는 지역이 서울 어디쯤인지 (누르면 지역 고르기) */
export default function SeoulLocator({ area, locale, onOpen }: { area: AreaMeta; locale: Locale; onOpen: () => void }) {
  const [x0, y0] = seoulPx(area.bbox[2], area.bbox[1]);
  const [x1, y1] = seoulPx(area.bbox[0], area.bbox[3]);
  const [cx, cy] = seoulPx(...areaOrigin(area));
  return (
    <button className={`${s.hud} ${s.locator}`} onClick={onOpen} title={TX[locale]} aria-label={TX[locale]}>
      <svg viewBox={`-6 -6 ${SEOUL_W + 12} ${SEOUL_H + 12}`} aria-hidden>
        <polygon points={SEOUL_PTS} className={s.locLand} />
        <polyline points={HAN_PTS} className={s.locRiver} />
        <circle cx={cx} cy={cy} r={34} className={s.locPulse} />
        <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={4} className={s.locRect} />
      </svg>
    </button>
  );
}
