"use client";

import { Ico } from "./Ico";
import Link from "next/link";
import { useState } from "react";
import { COUNTRIES, deleteAccount, flag, sendLogin, signOut, verifyCode, type Profile } from "@/lib/account";
import type { DictKey, Locale } from "@/lib/i18n";
import { CAT_ICON } from "@/lib/places";
import s from "./QuestMap.module.css";

const INTERESTS = ["culture", "food", "shop", "show", "nature", "outdoor", "fun"] as const;

/** 계정: 로그아웃 상태면 이메일 로그인, 로그인 상태면 내 정보 + 아바타 연결 */
export default function AccountPanel({
  locale, t, email, profile, onSave, onSuggest, onEditAvatar, onClose,
}: {
  locale: Locale;
  t: (k: DictKey) => string;
  email: string | null; // null이면 로그아웃 상태
  profile: Profile | null;
  onSave: (p: Pick<Profile, "nickname" | "country" | "interests">) => Promise<string | null>;
  onSuggest: (p: Pick<Profile, "nickname" | "country" | "interests">) => void;
  onEditAvatar: () => void;
  onClose: () => void;
}) {
  const [mail, setMail] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [nick, setNick] = useState(profile?.nickname ?? "");
  const [country, setCountry] = useState(profile?.country ?? "");
  const [likes, setLikes] = useState<string[]>(profile?.interests ?? []);
  const [confirmDel, setConfirmDel] = useState(false);

  const names = (() => {
    try {
      return new Intl.DisplayNames([locale], { type: "region" });
    } catch {
      return null;
    }
  })();
  const err = (m: string | null) => {
    if (!m) return "";
    return /rate|seconds|limit/i.test(m) ? t("tooMany") : `${t("loginErr")} ${m}`;
  };

  const send = async () => {
    if (!/^\S+@\S+\.\S+$/.test(mail)) return;
    setBusy(true);
    const e = await sendLogin(mail.trim());
    setBusy(false);
    if (e) setMsg(err(e));
    else {
      setSent(true);
      setMsg("");
    }
  };
  const verify = async () => {
    setBusy(true);
    const e = await verifyCode(mail.trim(), code.trim());
    setBusy(false);
    setMsg(err(e));
  };
  const info = { nickname: nick.trim().slice(0, 20), country, interests: likes };

  return (
    <section className={`${s.hud} ${s.avatarPanel}`}>
      <button className={s.x} onClick={onClose} aria-label={t("close")}>
        ✕
      </button>
      <h4>👤 {t("account")}</h4>

      {!email ? (
        <>
          <p className={s.note}>{t("loginWhy")}</p>
          <label className={s.col}>
            <span>{t("email")}</span>
            <input
              className={s.field}
              type="email"
              autoComplete="email"
              value={mail}
              onChange={(e) => setMail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="you@example.com"
            />
          </label>
          <button className={s.primary} disabled={busy} onClick={send}>
            ✉️ {t("sendLink")}
          </button>
          {sent && (
            <>
              <p className={s.note}>{t("mailSent")}</p>
              <div className={s.codeRow}>
                <input
                  className={s.field}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={8}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  placeholder={t("code")}
                />
                <button className={s.primary} disabled={busy || code.length < 6} onClick={verify}>
                  {t("verify")}
                </button>
              </div>
            </>
          )}
          {msg && <p className={s.warn}>{msg}</p>}
          <button className={s.wide} onClick={onEditAvatar}>
            {t("noLogin")}
          </button>
          <Link className={s.bizLink} href="/biz/">
            🏪 {t("bizLink")}
          </Link>
        </>
      ) : (
        <>
          <p className={s.note}>
            ✅ {t("signedIn")} · {email}
          </p>
          <label className={s.col}>
            <span>{t("nickname")}</span>
            <input className={s.field} value={nick} maxLength={20} onChange={(e) => setNick(e.target.value)} />
          </label>
          <label className={s.col}>
            <span>{t("country")}</span>
            <select className={s.field} value={country} onChange={(e) => setCountry(e.target.value)}>
              <option value="">—</option>
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {flag(c)} {names?.of(c) ?? c}
                </option>
              ))}
              <option value="ZZ">🌐 {t("other")}</option>
            </select>
          </label>
          <div className={s.col}>
            <span>{t("interests")}</span>
            <div className={s.avChips} style={{ flexWrap: "wrap" }}>
              {INTERESTS.map((c) => (
                <button
                  key={c}
                  className={likes.includes(c) ? s.on : ""}
                  onClick={() => setLikes(likes.includes(c) ? likes.filter((x) => x !== c) : [...likes, c])}
                >
                  <Ico i={CAT_ICON[c]} /> {t(c)}
                </button>
              ))}
            </div>
          </div>
          <div className={s.actions}>
            <button
              className={s.alt}
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const e = await onSave(info);
                setBusy(false);
                setMsg(e ? err(e) : `✅ ${t("saved")}`);
              }}
            >
              💾 {t("save")}
            </button>
            <button className={s.primary} onClick={() => onSuggest(info)}>
              {t("suggest")}
            </button>
          </div>
          {msg && <p className={s.note}>{msg}</p>}
          <button className={s.wide} onClick={onEditAvatar}>
            {t("editAvatar")}
          </button>
          <Link className={s.bizLink} href="/biz/">
            🏪 {t("bizLink")}
          </Link>
          <div className={s.acctFoot}>
            <button onClick={() => signOut()}>{t("logout")}</button>
            {!confirmDel ? (
              <button onClick={() => setConfirmDel(true)}>{t("deleteAcc")}</button>
            ) : (
              <span className={s.warn}>
                {t("deleteConfirm")}{" "}
                <button
                  className={s.danger}
                  onClick={async () => {
                    const e = await deleteAccount();
                    if (e) setMsg(err(e));
                  }}
                >
                  {t("deleteYes")}
                </button>
              </span>
            )}
          </div>
        </>
      )}
    </section>
  );
}
