// 디자인·언어마다의 글꼴 (Google Fonts, 깔끔은 앱 안에 넣은 Pretendard: scripts/fonts.mjs). 앱 틀(AppShell)과 따로 여는 안내 쪽(go/GoPage)이 같이 씀
import type { Locale } from "@/lib/i18n";
import type { Look } from "@/lib/look";

const F = (...n: string[]) => n.map((x) => `family=${x.replaceAll(" ", "+")}`).join("&");
const KR = ["Hahmlet:wght@700;800", "IBM Plex Sans KR:wght@400;500;600;700"], MIX = ["Gasoek One", "Noto Sans KR:wght@400;500;700;900"], LINE = ["Gothic A1:wght@400;600;900"], SKY = ["Gowun Batang:wght@400;700", "Gowun Dodum"];
/** 깔끔: 400·500만 받아 더 굵게 그려지지 않음 */
const CLEAN = { ko: "", en: "", zh: F("Noto Sans SC:wght@400;500"), ja: F("Noto Sans JP:wght@400;500") };
const FONT: Record<Look, Record<Locale, string>> = {
  clean: CLEAN,
  basic: { ko: F(...KR), en: F(...KR), zh: F("Noto Serif SC:wght@700;800"), ja: F("Shippori Mincho:wght@700;800", "IBM Plex Sans JP:wght@400;500;600;700") },
  mix: { ko: F(...MIX), en: F(...MIX), zh: F("Noto Sans SC:wght@400;500;700;900"), ja: F("Dela Gothic One", "Noto Sans JP:wght@400;500;700;900") },
  line: { ko: F(...LINE), en: F(...LINE), zh: F("Noto Sans SC:wght@400;600;900"), ja: F("Zen Kaku Gothic New:wght@400;500;900") },
  sky: { ko: F(...SKY), en: F(...SKY), zh: F("Noto Serif SC:wght@400;700"), ja: F("Zen Old Mincho:wght@400;700") },
};
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "", V = process.env.NEXT_PUBLIC_BUILD_ID ?? "1";
export const Font = ({ look, locale }: { look: Look; locale: Locale }) => (
  <>
    {look === "clean" && <link rel="stylesheet" href={`${BASE}/fonts/pretendard/${locale === "ko" || locale === "en" ? "clean" : "clean-latin"}.css?v=${V}`} precedence="default" />}
    {FONT[look][locale] && <link rel="stylesheet" href={`https://fonts.googleapis.com/css2?${FONT[look][locale]}&display=swap`} precedence="default" />}
  </>
);
