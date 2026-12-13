import type { AreaMeta } from "@/lib/areas";
import { areaOrigin } from "@/lib/areas";
import type { Locale } from "@/lib/i18n";
import { cityOf, cityShape } from "@/lib/cities";
import s from "./QuestMap.module.css";

const TX: Record<Locale, (city: string) => string> = {
  ko: (c) => `${c}에서 지금 지역 · 누르면 지역 고르기`,
  en: (c) => `Where this area is in ${c} · tap to pick an area`,
  zh: (c) => `当前区域在${c}的位置 · 点击选择区域`,
  ja: (c) => `${c}の中の現在地域・タップで地域を選ぶ`,
};

/** 구석의 작은 도시 지도(서울·부산): 지금 보는 지역이 서울 어디쯤인지 (누르면 지역 고르기) */
export default function SeoulLocator({ area, locale, onOpen }: { area: AreaMeta; locale: Locale; onOpen: () => void }) {
  const c = cityShape(cityOf(area));
  const [x0, y0] = c.px(area.bbox[2], area.bbox[1]);
  const [x1, y1] = c.px(area.bbox[0], area.bbox[3]);
  const [cx, cy] = c.px(...areaOrigin(area));
  const tip = TX[locale](c.name[locale]);
  return (
    <button className={`${s.hud} ${s.locator}`} onClick={onOpen} title={tip} aria-label={tip}>
      <svg viewBox={`-6 -6 ${c.W + 12} ${c.H + 12}`} aria-hidden>
        {c.land.map((pts, i) => (
          <polygon key={i} points={pts} className={s.locLand} />
        ))}
        {c.river && <polyline points={c.river} className={s.locRiver} />}
        <circle cx={cx} cy={cy} r={34} className={s.locPulse} />
        <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={4} className={s.locRect} />
      </svg>
    </button>
  );
}
