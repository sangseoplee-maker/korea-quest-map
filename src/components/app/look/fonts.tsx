// 디자인·언어마다의 글꼴 (Google Fonts). 앱 틀(AppShell)과 따로 여는 안내 쪽(go/GoPage)이 같이 씀
import type { Locale } from "@/lib/i18n";
import type { Look } from "@/lib/look";

const F = (...n: string[]) => n.map((x) => `family=${x.replaceAll(" ", "+")}`).join("&");
const KR = ["Hahmlet:wght@700;800", "IBM Plex Sans KR:wght@400;500;600;700"], MIX = ["Gasoek One", "Noto Sans KR:wght@400;500;700;900"], LINE = ["Gothic A1:wght@400;600;900"], SKY = ["Gowun Batang:wght@400;700", "Gowun Dodum"];
export const FONT: Record<Look, Record<Locale, string>> = {
  basic: { ko: F(...KR), en: F(...KR), zh: F("Noto Serif SC:wght@700;800"), ja: F("Shippori Mincho:wght@700;800", "IBM Plex Sans JP:wght@400;500;600;700") },
  mix: { ko: F(...MIX), en: F(...MIX), zh: F("Noto Sans SC:wght@400;500;700;900"), ja: F("Dela Gothic One", "Noto Sans JP:wght@400;500;700;900") },
  line: { ko: F(...LINE), en: F(...LINE), zh: F("Noto Sans SC:wght@400;600;900"), ja: F("Zen Kaku Gothic New:wght@400;500;900") },
  sky: { ko: F(...SKY), en: F(...SKY), zh: F("Noto Serif SC:wght@400;700"), ja: F("Zen Old Mincho:wght@400;700") },
};
export const Font = ({ q }: { q: string }) => <link rel="stylesheet" href={`https://fonts.googleapis.com/css2?${q}&display=swap`} precedence="default" />;
