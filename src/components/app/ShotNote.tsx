"use client";
// 사진 밑 한 줄(무엇을 찍은 사진인지, 자유 이용 사진의 작가·라이선스)과 화면 맨 아래 사진 출처
import { FREE_PHOTOS, type PhotoNote } from "@/lib/photos";
import { useUi } from "./uiText";
import u from "./ui.module.css";

export function ShotNote({ note }: { note: PhotoNote }) {
  const { l, v } = useUi();
  return (
    <p className={`${u.fine} ${u.shot}`}>
      {note.of && <span>{v.shotOf(note.of[l] || note.of.ko)}</span>}
      {note.free && (
        <a href={note.free.href} target="_blank" rel="noopener noreferrer">
          {v.shotBy(note.free.by, note.free.lic)}
        </a>
      )}
    </p>
  );
}

/** 화면 맨 아래: 사진 출처 한 줄 + 펼치면 자유 이용 사진의 작가 목록 */
export function PhotoCredits({ className = "", before }: { className?: string; before?: string }) {
  const { v } = useUi();
  return (
    <div className={`${u.fine} ${u.pad} ${className}`}>
      <p>
        {before} {v.photoBy}
      </p>
      <details className={u.credits}>
        <summary>{v.freeH}</summary>
        <ul>
          {FREE_PHOTOS.map((f) => (
            <li key={f.t}>
              <a href={f.href} target="_blank" rel="noopener noreferrer">
                {f.t.replace(/\.[a-z]+$/i, "")}
              </a>
              <span>
                {f.by}, {f.lic}
              </span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
