"use client";
// 사진 한 장. 못 받으면 대신할 사진(back)으로, 그것도 없으면 이름을 크게 적은 색판으로 (깨진 그림을 보이지 않게)
import { useState } from "react";
import u from "./ui.module.css";

export function Photo({ src: first, back, name, alt = "", className = "", tone, onBack }: { src?: string; back?: string; name: string; alt?: string; className?: string; tone?: string; onBack?: () => void }) {
  const [bad, setBad] = useState<string[]>([]);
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
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => {
        setBad((b) => [...b, src]);
        if (src === first && back) onBack?.();
      }}
    />
  );
}
