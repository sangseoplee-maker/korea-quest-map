import { careerSay, gradeName, type CareerYear } from "@/lib/michelin";
import type { Locale } from "@/lib/i18n";
import s from "./MichCareer.module.css";

const T = {
  title: { ko: "미쉐린 연도별 기록", en: "MICHELIN record by year", zh: "米其林历年记录", ja: "ミシュランの年ごとの記録" },
  bib: { ko: "빕", en: "Bib", zh: "必比登", ja: "ビブ" },
  none: { ko: "별·빕 구르망 없음", en: "no Star or Bib Gourmand", zh: "无星级、无必比登", ja: "星・ビブなし" },
  dunno: { ko: "확인하지 못한 해", en: "not confirmed", zh: "未能确认", ja: "未確認" },
};

/** 장소 카드의 미쉐린 연도별 기록: 해마다 한 칸, 등급이 오를수록 높아짐 (별은 글자, 미쉐린 그림은 안 씀). head = 지금 명단에 없는 곳의 머리말 */
export default function MichCareer({ run, l, head }: { run: CareerYear[]; l: Locale; head?: string }) {
  const say = careerSay(run, l);
  if (!say) return null;
  const word = (x: CareerYear) => (typeof x.g === "number" ? gradeName(x.g, l) : x.g === null ? T.none[l] : T.dunno[l]);
  return (
    <div className={s.box}>
      {head && <p className={s.head}>{head}</p>}
      <ol className={s.run} aria-label={T.title[l]}>
        {run.map((x) => (
          <li key={x.y} title={`${x.y} ${word(x)}`}>
            <span className={s.cell} data-g={typeof x.g === "number" ? x.g : x.g === null ? "none" : "dunno"} aria-hidden>
              {x.g ? Array.from({ length: x.g }, (_, i) => <i key={i}>★</i>) : x.g === 0 ? <i>{T.bib[l]}</i> : x.g === undefined ? "?" : ""}
            </span>
            <small aria-hidden>{x.y.slice(2)}</small>
            <span className={s.sr}>{`${x.y} ${word(x)}`}</span>
          </li>
        ))}
      </ol>
      <p className={s.say}>{say}</p>
    </div>
  );
}
