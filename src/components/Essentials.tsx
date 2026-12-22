"use client";
// 🆘 막힐 때 · 여행 필수 정보 (리포트 '출시 전 추가 기능' 1순위)
// - 지도 ❓ 옆 🆘 버튼(EssentialsButton): 긴급 번호·교통카드·결제·택시·예약·길찾기를 한 화면에
// - 장소 카드 🆘 칩(EssentialsChip): 그 장소의 한국어 이름·주소 복사, 택시 기사에게 보여 주는 큰 글씨 화면,
//   네이버 지도·카카오맵을 한국어 이름으로 열기 + 아래에 같은 필수 정보
// 글은 src/lib/essentials.ts (출처·확인 날짜는 그 파일 주석). 문구는 이 파일 안에서 4개 언어로 (i18n.ts를 건드리지 않음)
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ESSENTIALS, ESSENTIALS_CHECKED } from "@/lib/essentials";
import type { Locale } from "@/lib/i18n";
import { naverWebUrl } from "./Directions";
import e from "./Essentials.module.css";

export interface HelpPlace {
  name: string;
  nameKo: string;
  addrKo?: string;
  lat: number;
  lon: number;
}

const T: Record<
  Locale,
  { chip: string; title: string; placeTitle: string; taxi: string; copyName: string; copyAddr: string; copied: string; naver: string; kakao: string; checked: string; taxiAsk: string; taxiClose: string; noAddr: string }
> = {
  ko: { chip: "막힐 때", title: "여행 필수 정보", placeTitle: "이곳 한국어 정보", taxi: "택시 기사에게 보여 주기", copyName: "이름 복사", copyAddr: "주소 복사", copied: "복사했어요", naver: "네이버 지도", kakao: "카카오맵", checked: "{d} 확인. 서비스는 바뀔 수 있어요.", taxiAsk: "이곳으로 가 주세요", taxiClose: "닫기", noAddr: "주소가 없어 이름만 보여 줘요" },
  en: { chip: "Help", title: "Travel essentials", placeTitle: "This place in Korean", taxi: "Show the taxi driver", copyName: "Copy name", copyAddr: "Copy address", copied: "Copied", naver: "NAVER Map", kakao: "KakaoMap", checked: "Checked {d}. Services may change.", taxiAsk: "Please take me here", taxiClose: "Close", noAddr: "No address on file, showing the name only" },
  zh: { chip: "求助", title: "旅行必备信息", placeTitle: "此地的韩文信息", taxi: "给出租车司机看", copyName: "复制名称", copyAddr: "复制地址", copied: "已复制", naver: "NAVER地图", kakao: "KakaoMap", checked: "{d} 确认，服务可能变动。", taxiAsk: "请带我去这里", taxiClose: "关闭", noAddr: "没有地址，只显示名称" },
  ja: { chip: "困ったら", title: "旅の必須情報", placeTitle: "この場所の韓国語情報", taxi: "運転手さんに見せる", copyName: "名前をコピー", copyAddr: "住所をコピー", copied: "コピーしました", naver: "NAVERマップ", kakao: "カカオマップ", checked: "{d} 確認。サービスは変わることがあります。", taxiAsk: "ここへ行ってください", taxiClose: "閉じる", noAddr: "住所がないため名前だけ表示します" },
};

/** 클립보드 복사 (권한이 없거나 오래된 웹뷰면 숨긴 글상자로) */
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {}
    ta.remove();
    return ok;
  }
}

export const kakaoMapUrl = (name: string, lat: number, lon: number) => `https://map.kakao.com/link/map/${encodeURIComponent(name)},${lat},${lon}`;

/** 택시 기사에게 보여 주는 큰 글씨 화면 (한국어만) */
function TaxiCard({ place, locale, onClose }: { place: HelpPlace; locale: Locale; onClose: () => void }) {
  const t = T[locale] ?? T.ko;
  return (
    <div
      className={e.taxi}
      role="dialog"
      aria-label={t.taxi}
      onClick={(ev) => {
        ev.stopPropagation();
        onClose();
      }}
    >
      <p className={e.taxiAsk} lang="ko">
        {T.ko.taxiAsk}
      </p>
      <p className={e.taxiName} lang="ko">
        {place.nameKo}
      </p>
      {place.addrKo ? (
        <p className={e.taxiAddr} lang="ko">
          {place.addrKo}
        </p>
      ) : (
        <p className={e.taxiNote}>{t.noAddr}</p>
      )}
      {locale !== "ko" && <p className={e.taxiNote}>{t.taxiAsk}</p>}
      <button className={e.taxiClose} onClick={onClose}>
        ✕ {t.taxiClose}
      </button>
    </div>
  );
}

/** 필수 정보 창 (place가 있으면 위에 그 장소의 한국어 정보) */
export function EssentialsSheet({ locale, place, onClose }: { locale: Locale; place?: HelpPlace; onClose: () => void }) {
  const t = T[locale] ?? T.ko;
  const secs = ESSENTIALS[locale] ?? ESSENTIALS.en;
  const [toast, setToast] = useState("");
  const [taxi, setTaxi] = useState(false);
  useEffect(() => {
    const k = (ev: KeyboardEvent) => ev.key === "Escape" && (taxi ? setTaxi(false) : onClose());
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose, taxi]);
  const doCopy = (s: string) =>
    void copy(s).then((ok) => {
      if (!ok) return;
      setToast(t.copied);
      window.setTimeout(() => setToast(""), 1600);
    });
  const stop = (ev: React.SyntheticEvent) => ev.stopPropagation();
  return createPortal(
    <div className={e.backdrop} onClick={onClose} onPointerDown={stop} onPointerUp={stop}>
      <div className={e.sheet} role="dialog" aria-label={place ? `${place.name} · ${t.chip}` : t.title} onClick={stop}>
        <div className={e.head}>
          <b>🆘 {place ? place.name : t.title}</b>
          <button className={e.close} onClick={onClose} aria-label="close">
            ✕
          </button>
        </div>
        <div className={e.body}>
          {place && (
            <section className={e.place}>
              <h4>📍 {t.placeTitle}</h4>
              <p className={e.ko} lang="ko">
                <b>{place.nameKo}</b>
                {place.addrKo && <small>{place.addrKo}</small>}
              </p>
              <button className={e.taxiBtn} onClick={() => setTaxi(true)}>
                🚕 {t.taxi}
              </button>
              <div className={e.row}>
                <button onClick={() => doCopy(place.nameKo)}>📋 {t.copyName}</button>
                {place.addrKo && <button onClick={() => doCopy(place.addrKo!)}>📋 {t.copyAddr}</button>}
              </div>
              <div className={e.row}>
                <a className={e.naver} href={naverWebUrl(place.nameKo, place.lat, place.lon)} target="_blank" rel="noreferrer">
                  N {t.naver}
                </a>
                <a className={e.kakao} href={kakaoMapUrl(place.nameKo, place.lat, place.lon)} target="_blank" rel="noreferrer">
                  K {t.kakao}
                </a>
              </div>
            </section>
          )}
          {place && <h4 className={e.allTitle}>🧳 {t.title}</h4>}
          {secs.map((s) => (
            <section key={s.title} className={e.sec}>
              <h4>
                {s.icon} {s.title}
              </h4>
              <ul>
                {s.items.map((it) => (
                  <li key={it.b}>
                    {it.tel ? (
                      <a className={e.tel} href={`tel:${it.tel}`}>
                        📞 {it.b}
                      </a>
                    ) : it.url ? (
                      <a className={e.tel} href={it.url} target="_blank" rel="noreferrer">
                        🔗 {it.b}
                      </a>
                    ) : (
                      <b>{it.b}</b>
                    )}
                    <span>{it.t}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <small className={e.checked}>{t.checked.replace("{d}", ESSENTIALS_CHECKED)}</small>
        </div>
        {toast && (
          <div className={e.toast} role="status">
            {toast}
          </div>
        )}
      </div>
      {taxi && place && <TaxiCard place={place} locale={locale} onClose={() => setTaxi(false)} />}
    </div>,
    document.body,
  );
}

/** 지도 ❓ 옆에 두는 🆘 버튼 (className은 지도 쪽 버튼 모양) */
export function EssentialsButton({ locale, className }: { locale: Locale; className?: string }) {
  const [open, setOpen] = useState(false);
  const t = T[locale] ?? T.ko;
  return (
    <>
      <button className={className} onClick={() => setOpen(true)} aria-label={t.title} title={t.title} aria-haspopup="dialog">
        🆘
      </button>
      {open && <EssentialsSheet locale={locale} onClose={() => setOpen(false)} />}
    </>
  );
}

/** 장소 카드 이름 옆 '🆘 막힐 때' 칩 */
export function EssentialsChip({ locale, place }: { locale: Locale; place: HelpPlace }) {
  const [open, setOpen] = useState(false);
  const t = T[locale] ?? T.ko;
  return (
    <>
      <button
        type="button"
        className={e.chip}
        aria-haspopup="dialog"
        onPointerDown={(ev) => ev.stopPropagation()}
        onClick={(ev) => {
          ev.stopPropagation();
          setOpen(true);
        }}
      >
        🆘 {t.chip}
      </button>
      {open && <EssentialsSheet locale={locale} place={place} onClose={() => setOpen(false)} />}
    </>
  );
}
