"use client";

import Link from "next/link";
import q from "./QuestMap.module.css";
import s from "./AppExtras.module.css";

/**
 * 운영체제 권한 창을 띄우기 전에 왜 필요한지 먼저 알려 주는 안내 (정보통신망법 접근권한 고지, 스토어 심사 권장).
 * '계속'을 눌러야 실제 권한 창으로 넘어감.
 */
export default function PermissionSheet(props: { title: string; body: string; go: string; later: string; /** 자세한 조건 (위치기반서비스 약관) */ more?: { href: string; label: string }; onGo: () => void; onLater: () => void }) {
  return (
    <div className={s.sheetBack} role="dialog" aria-modal="true" aria-labelledby="perm-title" onClick={props.onLater}>
      <div className={s.sheet} onClick={(e) => e.stopPropagation()}>
        <h3 id="perm-title">{props.title}</h3>
        <p>{props.body}</p>
        {props.more && (
          <Link className={s.sheetMore} href={props.more.href} prefetch={false}>
            {props.more.label}
          </Link>
        )}
        <div className={s.sheetBtns}>
          <button className={q.alt} onClick={props.onLater}>
            {props.later}
          </button>
          <button className={q.primary} onClick={props.onGo} autoFocus>
            {props.go}
          </button>
        </div>
      </div>
    </div>
  );
}
