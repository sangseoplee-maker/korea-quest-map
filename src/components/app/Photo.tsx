"use client";
// 사진 한 장. 한 번 못 받으면 잠깐 뒤 다시 받아 보고(느린 통신), 그래도 안 되면 대신할 사진(back)으로, 그것도 없으면 이름을 크게 적은 색판으로 (깨진 그림을 보이지 않게)
import { useState } from "react";
import u from "./ui.module.css";

export function Photo({ src: first, back, name, alt = "", className = "", tone, onBack }: { src?: string; back?: string; name: string; alt?: string; className?: string; tone?: string; onBack?: () => void }) {
  const [bad, setBad] = useState<string[]>([]);
  const [again, setAgain] = useState<string[]>([]); // 다시 받아 본 주소
  const [wait, setWait] = useState("");
  const src = [first, back].find((x) => x && !bad.includes(x));
  if (!src)
    return (
      <span className={`${u.plate} ${className}`} style={tone ? { background: tone } : undefined} data-plate data-long={name.length > 26 ? "" : undefined}>
        <span>{name}</span>
      </span>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element -- 바깥 주소라 next/image 최적화가 없음
    <img
      key={src + again.includes(src)}
      src={src}
      style={wait === src ? { visibility: "hidden" } : undefined}
      alt={alt}
      className={className}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => {
        if (!again.includes(src)) {
          setWait(src);
          window.setTimeout(() => {
            setAgain((a) => [...a, src]);
            setWait("");
          }, 1200);
          return;
        }
        setBad((b) => [...b, src]);
        if (src === first && back) onBack?.();
      }}
    />
  );
}
