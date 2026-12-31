"use client";

import { Ico } from "./Ico";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { COUNTRIES, deleteAccount, emailToId, flag, signOut, type Profile, type Resident } from "@/lib/account";
import { AUTH_TX, LoginForm, RecoveryBox, SignupFlow } from "./AuthForms";
import { HelperBox, LG_TX } from "./LocalGuide";
import type { DictKey, Locale } from "@/lib/i18n";
import { CAT_ICON } from "@/lib/places";
import s from "./QuestMap.module.css";

const INTERESTS = ["culture", "food", "cafe", "shop", "show", "nature", "hiking", "outdoor", "fun"] as const;

type Info = Pick<Profile, "nickname" | "country" | "interests" | "resident">;
export type SignedUp = { location: boolean; share: boolean; nickname: string; country: string; interests: string[]; recovery: "sent" | "saved" | null };

/** 계정: 로그아웃 상태면 아이디 로그인·가입, 로그인 상태면 내 정보 + 아바타 연결 */
export default function AccountPanel({
  locale, t, email, profile, recoverySent, onSave, onSuggest, onEditAvatar, onSignedUp, onClose, extra, helper, bare,
}: {
  locale: Locale;
  t: (k: DictKey) => string;
  email: string | null; // null이면 로그아웃 상태
  profile: Profile | null;
  recoverySent?: boolean; // 가입 직후 인증 코드를 보낸 상태
  onSave: (p: Info) => Promise<string | null>;
  onSuggest: (p: Info) => void;
  onEditAvatar: () => void;
  onSignedUp: (r: SignedUp) => void;
  onClose: () => void;
  extra?: ReactNode; // 내 스탬프 기록 등
  helper?: boolean; // 관광정보의 '동네 정보 쓰기'로 들어옴 → 그 상자로 바로
  bare?: boolean; // 내 정보 탭 안에 넣을 때 (창 틀·제목·✕ 없이)
}) {
  const A = AUTH_TX[locale];
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [resident, setResident] = useState<Resident | null>(profile?.resident ?? null);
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

  const info: Info = { nickname: nick.trim().slice(0, 20), country, interests: likes, resident };

  return (
    <section className={`${s.hud} ${s.avatarPanel} ${bare ? s.flat : ""}`}>
      {!bare && (
        <>
          <button className={s.x} onClick={onClose} aria-label={t("close")}>
            ✕
          </button>
          <h4>👤 {t("account")}</h4>
        </>
      )}
      {extra}

      {!email ? (
        <>
          <p className={s.note} ref={helper ? (e) => e?.scrollIntoView({ block: "start" }) : undefined}>
            {helper ? `🏡 ${LG_TX[locale].loginFirst}` : t("loginWhy")}
          </p>
          <div className={s.authTabs}>
            <button className={mode === "login" ? s.on : ""} onClick={() => setMode("login")}>
              {A.login}
            </button>
            <button className={mode === "signup" ? s.on : ""} onClick={() => setMode("signup")}>
              ✨ {A.signup}
            </button>
          </div>
          {mode === "login" ? <LoginForm locale={locale} /> : <SignupFlow locale={locale} onDone={onSignedUp} />}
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
            ✅ {t("signedIn")} · {emailToId(email) ? `${A.id}: ${emailToId(email)}` : email}
          </p>
          <label className={s.col}>
            <span>{t("nickname")}</span>
            <input className={s.field} value={nick} maxLength={20} onChange={(e) => setNick(e.target.value)} />
          </label>
          <div className={s.col}>
            <span>{A.whoQ}</span>
            <div className={s.avChips} style={{ flexWrap: "wrap" }}>
              <button className={resident === "local" ? s.on : ""} onClick={() => setResident("local")}>
                🏠 {A.local}
              </button>
              <button className={resident === "visitor" ? s.on : ""} onClick={() => setResident("visitor")}>
                🧳 {A.visitor}
              </button>
            </div>
          </div>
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
          <HelperBox locale={locale} focus={helper} />
          {emailToId(email) && <RecoveryBox locale={locale} justSent={recoverySent} />}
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
      <p className={s.note}>
        <Link href="/privacy/">{LEGAL[locale][0]}</Link> · <Link href="/terms/">{LEGAL[locale][1]}</Link> · <Link href="/licenses/">{LEGAL[locale][2]}</Link>
      </p>
    </section>
  );
}

const LEGAL: Record<Locale, [string, string, string]> = {
  ko: ["개인정보처리방침", "이용약관", "자료 출처"],
  en: ["Privacy Policy", "Terms of Use", "Sources"],
  zh: ["隐私政策", "使用条款", "资料来源"],
  ja: ["プライバシーポリシー", "利用規約", "データの出典"],
};
