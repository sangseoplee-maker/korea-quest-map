"use client";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { loadBuzz, type Buzz } from "@/lib/buzz";
import s from "./QuestMap.module.css";

const TAG: Record<string, [string, string, string, string, string]> = {
  wait: ["⏳", "웨이팅 많음", "Long waits", "常需排队", "行列あり"],
  reserve: ["📅", "예약 추천", "Book ahead", "建议预约", "予約推奨"],
  night: ["🌃", "야경·노을", "Night views", "夜景·晚霞", "夜景・夕焼け"],
  photo: ["📸", "사진 명소", "Photo spot", "拍照圣地", "写真スポット"],
  popup: ["🎪", "팝업", "Pop-up stores", "快闪店", "ポップアップ"],
  exhibit: ["🖼️", "전시", "Exhibitions", "展览", "展示"],
  event: ["🎉", "행사·공연", "Events", "活动·演出", "イベント"],
  date: ["💑", "데이트", "Date spot", "约会", "デート"],
  kids: ["🧒", "아이와 함께", "Good with kids", "适合带孩子", "子連れ向け"],
  pet: ["🐶", "반려견 동반", "Pet-friendly", "可带宠物", "ペット同伴"],
  indoor: ["☔", "비 오는 날", "Rainy-day pick", "雨天好去处", "雨の日向け"],
  value: ["💸", "가성비·무료", "Good value", "性价比·免费", "コスパ・無料"],
  parking: ["🅿️", "주차 정보", "Parking tips", "停车信息", "駐車情報"],
  blossom: ["🌸", "벚꽃", "Cherry blossoms", "樱花", "桜"],
  foliage: ["🍁", "단풍", "Autumn leaves", "红叶", "紅葉"],
  xmas: ["🎄", "크리스마스", "Christmas", "圣诞", "クリスマス"],
  new: ["✨", "새로 생김", "Newly opened", "新开", "新オープン"],
  foreigner: ["🌏", "외국인 친구와", "With foreign friends", "适合外国朋友", "外国人の友人と"],
};
const LI: Record<Locale, number> = { ko: 1, en: 2, zh: 3, ja: 4 };
const TX: Record<Locale, { head: string; n: string; hot: string; warn: string; ko: string; src: string }> = {
  ko: { head: "요즘 이야기", n: "최근 7일 글 {n}건", hot: "요즘 뜨는 중", warn: "최근 '휴무·공사·폐업' 이야기가 있어요. 가기 전에 확인하세요.", ko: "", src: "네이버·다음 블로그·카페·커뮤니티 글을 자동으로 모아 정리 (광고 글 제외)" },
  en: { head: "What locals are saying", n: "{n} posts in the last 7 days", hot: "Trending now", warn: "Recent posts mention closures or construction—check before you go.", ko: " (Korean)", src: "Auto-collected from Korean blogs, cafés and communities via NAVER & Daum (ads excluded)" },
  zh: { head: "最近的评价", n: "近7天 {n} 篇", hot: "最近很火", warn: "最近有关于休业·施工·关门的帖子，出发前请确认。", ko: "（韩语）", src: "通过NAVER·Daum自动收集韩国博客、论坛帖子（排除广告）" },
  ja: { head: "最近の話題", n: "直近7日 {n}件", hot: "いま話題", warn: "最近「休業・工事・閉店」の投稿があります。行く前に確認を。", ko: "（韓国語）", src: "NAVER・Daumの韓国のブログ・カフェ・掲示板を自動集計（広告除外）" },
};

/** 장소 카드의 '요즘 이야기': 블로그·카페·커뮤니티 글 수, 자주 나오는 말, 최근 글 링크 */
export default function PlaceBuzz({ id, locale }: { id: string; locale: Locale }) {
  const [b, setB] = useState<{ id: string; v: Buzz | null } | null>(null);
  useEffect(() => {
    let dead = false;
    loadBuzz().then((f) => !dead && setB({ id, v: f?.places[id] ?? null }));
    return () => {
      dead = true;
    };
  }, [id]);
  const v = b?.id === id ? b.v : null;
  if (!v || (!v.n7 && !v.tags.length && !v.links.length)) return null;
  const T = TX[locale];
  return (
    <div className={s.buzz}>
      <p className={s.buzzHead}>
        💬 <b>{T.head}</b>
        {v.n7 > 0 && <span> · {T.n.replace("{n}", `${v.n7}${v.more ? "+" : ""}`)}</span>}
        {v.hot && <span className={s.buzzHot}> 🔥 {T.hot}</span>}
      </p>
      {v.warn && <p className={s.buzzWarn}>⚠️ {T.warn}</p>}
      {v.tags.length > 0 && (
        <p className={s.buzzTags}>
          {v.tags
            .filter((k) => TAG[k])
            .map((k) => (
              <span key={k}>
                {TAG[k][0]} {TAG[k][LI[locale]]}
              </span>
            ))}
        </p>
      )}
      {v.links.length > 0 && (
        <ul className={s.buzzLinks}>
          {v.links.map((l) => (
            <li key={l.u}>
              <a href={l.u} target="_blank" rel="noopener noreferrer nofollow">
                {l.t}
              </a>
              <small>
                {" "}
                {l.s}
                {l.d ? ` · ${l.d.slice(5).replace("-", "/")}` : ""}
                {T.ko}
              </small>
            </li>
          ))}
        </ul>
      )}
      <p className={s.src}>{T.src}</p>
    </div>
  );
}
