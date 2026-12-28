// 관광정보 탭 '가는 방법' 목록의 글. 탭이 가볍게 열리도록 안내 글(all.ts)과 따로 둠
import type { Locale } from "@/lib/i18n";
import { EXBUS as E, JEJU, RAIL as R, TRAIN as T, type GoId } from "./facts";
import { HM, WON } from "./fmt";

/** 안내 쪽 주소 (언어는 앞에 붙임) */
export const goPath = (l: Locale, id: GoId) => `/${l}/go/${id}/`;

const fast = R.express.t1.min, low = R.local.to.seoul.t1[1], ktx = T.suseo.min[0], bus = E.busan.fare[0], gn = T.gangneungCheong.min[0], sc = E.sokcho.min, fly = JEJU.fly[0];
const { ko, en, zh, ja } = HM, W = WON;
/** 제목과 한 줄 */
export const GO_LIST: Record<Locale, { h: string; row: Record<GoId, [string, string]> }> = {
  ko: {
    h: "가는 방법",
    row: {
      airport: ["인천공항에서 서울까지", `공항철도로 ${ko(fast)}부터, ${W.ko(low)}부터`],
      busan: ["서울에서 부산까지", `KTX로 ${ko(ktx)}부터, 버스는 ${W.ko(bus)}부터`],
      east: ["서울에서 동해안까지", `강릉은 KTX로 ${ko(gn)}부터, 속초는 버스로 ${ko(sc)}쯤`],
      jeju: ["서울에서 제주까지", `김포공항에서 비행기로 ${ko(fly)}쯤`],
    },
  },
  en: {
    h: "Getting there",
    row: {
      airport: ["Incheon Airport to Seoul", `Airport train from ${en(fast)}, or from ${W.en(low)}`],
      busan: ["Seoul to Busan", `KTX from ${en(ktx)}, bus from ${W.en(bus)}`],
      east: ["Seoul to the east coast", `Gangneung by KTX from ${en(gn)}, Sokcho by bus in about ${en(sc)}`],
      jeju: ["Seoul to Jeju", `About ${en(fly)} by plane from Gimpo Airport`],
    },
  },
  zh: {
    h: "怎么去",
    row: {
      airport: ["从仁川机场到首尔", `机场铁路最快${zh(fast)}，${W.zh(low)}起`],
      busan: ["从首尔到釜山", `KTX最快${zh(ktx)}，巴士${W.zh(bus)}起`],
      east: ["从首尔到东海岸", `江陵坐KTX最快${zh(gn)}，束草坐巴士约${zh(sc)}`],
      jeju: ["从首尔到济州", `从金浦机场坐飞机约${zh(fly)}`],
    },
  },
  ja: {
    h: "行き方",
    row: {
      airport: ["仁川空港からソウルへ", `空港鉄道で最短${ja(fast)}、${W.ja(low)}から`],
      busan: ["ソウルから釜山へ", `KTXで最短${ja(ktx)}、バスは${W.ja(bus)}から`],
      east: ["ソウルから東海岸へ", `江陵はKTXで最短${ja(gn)}、束草はバスで約${ja(sc)}`],
      jeju: ["ソウルから済州へ", `金浦空港から飛行機で約${ja(fly)}`],
    },
  },
};
