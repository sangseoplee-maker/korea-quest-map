"use client";

import type { Ref } from "react";

/*
 * 지도 나침반 (SVG, 직접 그림)
 * - 두꺼운 은색 금속 테두리(고정: 빛 반사가 돌지 않게)
 * - 아이보리 문자판·눈금·8방위(N·E·S·W 글자 + 사이 방위 별 모양, 작은 크기라 NE 같은 글자는 뺌)·빨강(북)/파랑(남) 바늘·은색 가운데 단추
 *   → 문자판(rose)이 지도 방향(onBearing)에 맞춰 통째로 돎
 * 작은 크기(32~44px)에서도 읽히게 글자는 굵게, 눈금은 가늘고 옅게.
 */

const TICKS = Array.from({ length: 72 }, (_, i) => i * 5);

export default function MapCompass({ roseRef, roseClass, night }: { roseRef: Ref<HTMLDivElement>; roseClass: string; night: boolean }) {
  return (
    <>
      {/* 금속 테두리 (돌지 않음) */}
      <svg className="kqmCompassRim" viewBox="0 0 100 100" aria-hidden>
        <defs>
          <linearGradient id="kqmcRim" x1="0.15" y1="0.05" x2="0.85" y2="0.95">
            <stop offset="0" stopColor="#fbfcfd" />
            <stop offset="0.22" stopColor="#b9bec6" />
            <stop offset="0.48" stopColor="#6c727c" />
            <stop offset="0.7" stopColor="#3b4048" />
            <stop offset="0.86" stopColor="#8e949d" />
            <stop offset="1" stopColor="#d6dade" />
          </linearGradient>
          <linearGradient id="kqmcRimIn" x1="0.85" y1="0.95" x2="0.15" y2="0.05">
            <stop offset="0" stopColor="#f2f4f6" />
            <stop offset="0.45" stopColor="#9aa0a8" />
            <stop offset="1" stopColor="#4a4f57" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="49.5" fill="#2b2f35" />
        <circle cx="50" cy="50" r="48.5" fill="url(#kqmcRim)" />
        <circle cx="50" cy="50" r="41.5" fill="#30343a" />
        <circle cx="50" cy="50" r="40.6" fill="url(#kqmcRimIn)" />
        <circle cx="50" cy="50" r="38.4" fill="#5d636c" />
      </svg>

      {/* 문자판·바늘 (지도와 함께 돎) */}
      <div ref={roseRef} className={roseClass}>
        <svg viewBox="0 0 100 100" aria-hidden>
          <defs>
            <radialGradient id="kqmcDial" cx="0.42" cy="0.38" r="0.7">
              <stop offset="0" stopColor={night ? "#efe9d6" : "#fffdf6"} />
              <stop offset="0.7" stopColor={night ? "#ddd5bd" : "#f3eedf"} />
              <stop offset="1" stopColor={night ? "#c4bba0" : "#ded6bf"} />
            </radialGradient>
            <linearGradient id="kqmcRedL" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#ff6b6b" />
              <stop offset="1" stopColor="#d81f2a" />
            </linearGradient>
            <linearGradient id="kqmcRedR" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#b3121c" />
              <stop offset="1" stopColor="#8c0c14" />
            </linearGradient>
            <linearGradient id="kqmcBlueL" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#5aa2ff" />
              <stop offset="1" stopColor="#1f63d6" />
            </linearGradient>
            <linearGradient id="kqmcBlueR" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#1a4fb0" />
              <stop offset="1" stopColor="#123b85" />
            </linearGradient>
            <radialGradient id="kqmcCap" cx="0.38" cy="0.32" r="0.75">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.45" stopColor="#c9cdd3" />
              <stop offset="1" stopColor="#5f656e" />
            </radialGradient>
          </defs>

          {/* 문자판 */}
          <circle cx="50" cy="50" r="38" fill="url(#kqmcDial)" />
          {/* 눈금 띠 */}
          <circle cx="50" cy="50" r="35.2" fill="none" stroke="#a39a82" strokeWidth="0.45" />
          <circle cx="50" cy="50" r="30.4" fill="none" stroke="#b9b09a" strokeWidth="0.35" />
          {TICKS.map((d) => {
            const major = d % 90 === 0;
            const mid = !major && d % 45 === 0;
            const long = major || mid || d % 15 === 0;
            return (
              <line
                key={d}
                x1="50"
                y1={major ? 12.6 : 12.9}
                x2="50"
                y2={major ? 19 : mid ? 18 : long ? 17 : 15.6}
                stroke={major ? "#3c3a35" : "#8a826d"}
                strokeWidth={major ? 1.6 : mid ? 1 : long ? 0.7 : 0.45}
                transform={`rotate(${d} 50 50)`}
              />
            );
          })}

          {/* 사이 방위(NE·SE·SW·NW): 짙은 회색 별 모양 */}
          {[45, 135, 225, 315].map((d) => (
            <g key={d} transform={`rotate(${d} 50 50)`}>
              <polygon points="50,26 52.4,45.5 50,50" fill="#4a4e55" />
              <polygon points="50,26 47.6,45.5 50,50" fill="#2a2d32" />
            </g>
          ))}
          {/* 동·서 회색 바늘 */}
          {[90, 270].map((d) => (
            <g key={d} transform={`rotate(${d} 50 50)`}>
              <polygon points="50,31 52.8,46 50,50" fill="#9aa0a8" />
              <polygon points="50,31 47.2,46 50,50" fill="#6b717a" />
            </g>
          ))}

          {/* 4방위 글자: 글자는 늘 바깥을 향해 섬 (진짜 나침반처럼) */}
          {(
            [
              ["N", 0],
              ["E", 90],
              ["S", 180],
              ["W", 270],
            ] as const
          ).map(([tx, d]) => (
            <text
              key={tx}
              x="50"
              y="29.6"
              transform={`rotate(${d} 50 50)`}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fontFamily="Georgia, 'Times New Roman', serif"
              fill={tx === "N" ? "#c8141e" : "#26241f"}
            >
              {tx}
            </text>
          ))}

          {/* 북쪽 바늘 (빨강, 왼쪽 밝고 오른쪽 그늘) */}
          <polygon points="50,30.5 50,50 45.6,50" fill="url(#kqmcRedL)" />
          <polygon points="50,30.5 54.4,50 50,50" fill="url(#kqmcRedR)" />
          {/* 남쪽 바늘 (파랑) */}
          <polygon points="50,69.5 50,50 45.6,50" fill="url(#kqmcBlueL)" />
          <polygon points="50,69.5 54.4,50 50,50" fill="url(#kqmcBlueR)" />
          <path d="M50 30.5 L54.4 50 L50 69.5 L45.6 50 Z" fill="none" stroke="#1d1f24" strokeOpacity="0.35" strokeWidth="0.5" />

          {/* 가운데 은색 단추 */}
          <circle cx="50" cy="50" r="7.2" fill="#3d4148" />
          <circle cx="50" cy="50" r="6.4" fill="url(#kqmcCap)" />
          <circle cx="50" cy="50" r="3.2" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="0.6" />
        </svg>
      </div>
    </>
  );
}
