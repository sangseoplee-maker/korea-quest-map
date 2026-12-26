"use client";
// 사진 한 장. 주소가 없거나 못 받으면 이름을 크게 적은 색판으로 (깨진 그림을 보이지 않게)
import { useState } from "react";
import u from "./ui.module.css";

export function Photo({ src, name, alt = "", className = "", tone }: { src?: string; name: string; alt?: string; className?: string; tone?: string }) {
  const [bad, setBad] = useState("");
  if (!src || bad === src)
    return (
      <span className={`${u.plate} ${className}`} style={tone ? { background: tone } : undefined} data-plate data-long={name.length > 26 ? "" : undefined}>
        <span>{name}</span>
      </span>
    );
  // eslint-disable-next-line @next/next/no-img-element -- 바깥 주소라 next/image 최적화가 없음
  return <img src={src} alt={alt} className={className} loading="lazy" decoding="async" draggable={false} onError={() => setBad(src)} />;
}
