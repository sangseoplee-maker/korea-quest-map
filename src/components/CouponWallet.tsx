"use client";

import { useEffect, useState } from "react";
import { BAG_TX } from "@/lib/bagText";
import type { KeptDrop, MyCoupon } from "@/lib/drops";
import type { Locale } from "@/lib/i18n";
import type { Txt } from "@/lib/biz";
import s from "./QuestMap.module.css";

export interface WalletLabels {
  wallet: string;
  walletEmpty: string;
  useAtShop: string;
  usedMark: string;
  showStaff: string;
  markUsed: string;
  confirmUse: string;
  until: string;
  goShop: string;
  close: string;
}

const pick = (t: Txt, l: Locale) => t[l] || t.en || t.ko || "";

/** 🎒 내 쿠폰함: 주운 쿠폰 목록 → 가게에서 사용하기 (큰 코드 화면) */
export default function CouponWallet({
  list,
  kept,
  canClaim,
  onClaim,
  onKeptWhere,
  onDiscard,
  locale,
  labels,
  onUse,
  onShop,
  onClose,
}: {
  list: MyCoupon[];
  /** 걸어보기에서 가방에 담아 둔 쿠폰 */
  kept: KeptDrop[];
  canClaim: (k: KeptDrop) => boolean;
  onClaim: (k: KeptDrop) => void;
  onKeptWhere: (k: KeptDrop) => void;
  onDiscard: (k: KeptDrop) => void;
  locale: Locale;
  labels: WalletLabels;
  onUse: (c: MyCoupon) => Promise<string | null>;
  onShop: (c: MyCoupon) => void;
  onClose: () => void;
}) {
  const [open, setOpen] = useState<MyCoupon | null>(null);
  const live = list.filter((c) => !c.used_at);
  const used = list.filter((c) => c.used_at);
  return (
    <>
      <section className={`${s.hud} ${s.wallet}`}>
        <header>
          <h4>🎒 {labels.wallet}</h4>
          <button onClick={onClose} aria-label={labels.close}>
            ✕
          </button>
        </header>
        {!list.length && !kept.length && <p className={s.meta}>{labels.walletEmpty}</p>}
        <ul>
          {[...live, ...used].map((c) => (
            <li key={c.id} className={c.used_at ? s.ticketUsed : s.ticket}>
              <div>
                <small>{pick(c.shop, locale)}</small>
                <b>{pick(c.title, locale)}</b>
                <small>
                  ~{c.valid_to} {labels.until}
                </small>
              </div>
              {c.used_at ? (
                <span className={s.usedStamp}>{labels.usedMark}</span>
              ) : (
                <div className={s.ticketBtns}>
                  <button className={s.primary} onClick={() => setOpen(c)}>
                    {labels.useAtShop}
                  </button>
                  <button onClick={() => onShop(c)}>{labels.goShop}</button>
                </div>
              )}
            </li>
          ))}
        </ul>
        {kept.length > 0 && (
          <>
            <p className={s.meta}>
              🎒 <b>{BAG_TX.title[locale]}</b> · {BAG_TX.hint[locale]}
            </p>
            <ul>
              {kept.map((k) => (
                <li key={k.id} className={s.ticket}>
                  <div>
                    <small>{pick(k.shop, locale)}</small>
                    <b>{pick(k.title, locale)}</b>
                  </div>
                  <div className={s.ticketBtns}>
                    {canClaim(k) ? (
                      <button className={s.primary} onClick={() => onClaim(k)}>
                        {BAG_TX.claim[locale]}
                      </button>
                    ) : (
                      <button onClick={() => onKeptWhere(k)}>{BAG_TX.where[locale]}</button>
                    )}
                    <button onClick={() => onDiscard(k)}>{BAG_TX.drop[locale]}</button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      {open && <CodeScreen c={open} locale={locale} labels={labels} onUse={onUse} onClose={() => setOpen(null)} />}
    </>
  );
}

/** 가게에서 보여 주는 큰 코드 화면 (내 정보 탭에서도 씀) */
export function CodeScreen({
  c,
  locale,
  labels,
  onUse,
  onClose,
}: {
  c: MyCoupon;
  locale: Locale;
  labels: WalletLabels;
  onUse: (c: MyCoupon) => Promise<string | null>;
  onClose: () => void;
}) {
  // 화면 캡처 돌려쓰기를 막기 위해 초 단위 시계를 함께 보여 줌
  const [now, setNow] = useState(() => new Date());
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className={s.codeBack} onClick={onClose}>
      <div className={s.codeCard} onClick={(e) => e.stopPropagation()}>
        <p className={s.meta}>{labels.showStaff}</p>
        <h3>{pick(c.shop, locale)}</h3>
        <p className={s.codeTitle}>🎟️ {pick(c.title, locale)}</p>
        {pick(c.body, locale) && <p className={s.meta}>{pick(c.body, locale)}</p>}
        <div className={s.code}>{c.code}</div>
        <div className={s.clock}>
          <span className={s.clockDot} />
          {now.toLocaleTimeString("ko-KR", { hour12: false })}
        </div>
        <small className={s.meta}>
          ~{c.valid_to} {labels.until}
        </small>
        {!ask ? (
          <button className={s.primary} onClick={() => setAsk(true)}>
            {labels.markUsed}
          </button>
        ) : (
          <div className={s.confirm}>
            <p>{labels.confirmUse}</p>
            <button
              className={s.primary}
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const e = await onUse(c);
                setBusy(false);
                if (e) setErr(e);
                else onClose();
              }}
            >
              ✅ OK
            </button>
            <button onClick={() => setAsk(false)}>{labels.close}</button>
          </div>
        )}
        {err && <p className={s.meta}>⚠️ {err}</p>}
        <button className={s.codeClose} onClick={onClose} aria-label={labels.close}>
          ✕
        </button>
      </div>
    </div>
  );
}
