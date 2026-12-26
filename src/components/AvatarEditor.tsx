"use client";

import { randomLook, type AvatarLook } from "@/lib/avatar";
import type { Locale } from "@/lib/i18n";
import AvatarStudio from "./AvatarStudio";
import s from "./QuestMap.module.css";

export interface AvatarLabels {
  title: string; name: string; random: string; done: string; myLoc: string;
  privacy: string; close: string; share: string; shareHint: string;
}

/** 아바타 꾸미기: 큰 미리보기로 고르기(AvatarStudio) + 이름·내 위치·위치 공유 */
export default function AvatarEditor({
  look, locale, labels, onChange, onClose, onLocate, share, onShare, bare,
}: {
  bare?: boolean; // 내 정보 탭 안에 넣을 때 (창 틀·제목·✕ 없이)
  share?: boolean; // undefined면 공유 기능 없음
  onShare: (on: boolean) => void;
  look: AvatarLook;
  locale: Locale;
  labels: AvatarLabels;
  onChange: (l: AvatarLook) => void;
  onClose: () => void;
  onLocate: () => void;
}) {
  return (
    <section className={`${s.hud} ${s.avatarPanel} ${bare ? s.flat : ""}`}>
      {!bare && (
        <>
          <button className={s.x} onClick={onClose} aria-label={labels.close}>
            ✕
          </button>
          <h4>🧑‍🎨 {labels.title}</h4>
        </>
      )}
      <AvatarStudio look={look} locale={locale} onChange={onChange} />
      <div className={s.avSide}>
        <label className={s.col}>
          <span>{labels.name}</span>
          <input value={look.name} maxLength={12} onChange={(e) => onChange({ ...look, name: e.target.value })} placeholder="🙂" />
        </label>
        <button className={s.wide} onClick={() => onChange({ ...randomLook(look.name), flag: look.flag })}>
          🎲 {labels.random}
        </button>
        <button className={s.primary} onClick={onLocate}>
          📍 {labels.myLoc}
        </button>
      </div>
      {share !== undefined && (
        <label className={s.shareRow}>
          <input type="checkbox" checked={share} onChange={(e) => onShare(e.target.checked)} />
          <span>
            {labels.share}
            <small>{labels.shareHint}</small>
          </span>
        </label>
      )}
      <small className={s.src}>🔒 {labels.privacy}</small>
      <button className={s.wide} onClick={onClose}>
        {labels.done}
      </button>
    </section>
  );
}
