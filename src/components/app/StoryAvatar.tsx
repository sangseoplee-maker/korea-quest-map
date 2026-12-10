"use client";
// 손그림 애니메이션 느낌의 아바타 초상화 (SVG). 수채 배경 + 따뜻한 갈색 선 + 볼터치.
import { useId, type ReactNode } from "react";
import { myProfile, useProto } from "@/lib/protoStore";
import { CLOTH, FURS, HAIR_COLORS, SKINS, lookFor, type Animal, type StoryLook } from "@/lib/storyAvatar";

const LINE = "#5b3b28";
const SW = 2.2;

/** 색을 밝게(+)/어둡게(-) */
function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amt > 0 ? c + (255 - c) * amt : c * (1 + amt))));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, "0")).join("")}`;
}

export default function StoryAvatar({ look, size = 120, round = true, className }: { look: StoryLook; size?: number; round?: boolean; className?: string }) {
  const tiny = size < 48; // 작은 아이콘은 손떨림·종이 질감 효과를 빼서 가볍게
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (s: string) => `${s}${uid}`;
  const person = look.kind === "person";
  const fur = person ? null : (FURS[look.kind as Animal][look.fur] ?? FURS[look.kind as Animal][0]);
  const base = person ? SKINS[look.skin] ?? SKINS[1] : fur![0];
  const light = person ? shade(base, 0.35) : fur![1];
  const dark = person ? shade(base, -0.25) : fur![2];
  const hair = HAIR_COLORS[look.hairColor] ?? HAIR_COLORS[0];
  const cloth = CLOTH[look.outfitColor] ?? CLOTH[0];
  const hatC = CLOTH[look.hatColor] ?? CLOTH[0];
  const owl = look.kind === "owl";

  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className={className} role="img" aria-label="내 아바타" style={{ borderRadius: round ? "50%" : 18, display: "block" }}>
      <defs>
        <filter id={id("wob")} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="2.4" />
        </filter>
        <filter id={id("paper")}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="3" />
          <feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0.55 0" />
        </filter>
        <filter id={id("soft")}>
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <radialGradient id={id("cheek")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff8d8d" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff8d8d" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("face")} cx="0.42" cy="0.35" r="0.75">
          <stop offset="0" stopColor={light} />
          <stop offset="0.55" stopColor={base} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
        <linearGradient id={id("cloth")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(cloth, 0.15)} />
          <stop offset="1" stopColor={shade(cloth, -0.18)} />
        </linearGradient>
        <clipPath id={id("clip")}>
          <rect width="200" height="200" rx={round ? 100 : 18} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id("clip")})`}>
        <Background scene={look.scene} id={id} />
        <g filter={tiny ? undefined : `url(#${id("wob")})`} strokeLinejoin="round" strokeLinecap="round">
          {/* 몸·옷 */}
          {!owl && (
            <path d="M88 116 L88 146 L112 146 L112 116 Z" fill={person ? base : fur![0]} stroke={LINE} strokeWidth={SW} />
          )}
          <Outfit kind={look.outfit} c={cloth} grad={`url(#${id("cloth")})`} />
          {/* 뒷머리 */}
          {person && <HairBack style={look.hair} c={hair} />}
          {/* 머리 */}
          {person ? (
            <PersonHead grad={`url(#${id("face")})`} base={base} />
          ) : (
            <AnimalHead a={look.kind as Animal} grad={`url(#${id("face")})`} base={base} light={light} dark={dark} hatOn={look.hat !== "none"} />
          )}
          {/* 얼굴 */}
          <Face look={look} cheek={`url(#${id("cheek")})`} hair={hair} person={person} dark={dark} />
          {person && <HairFront style={look.hair} c={hair} />}
          <HatEl hat={look.hat} c={hatC} animal={person ? null : (look.kind as Animal)} />
          {look.kind === "rabbit" && look.hat !== "none" && <RabbitEars base={base} light={light} />}
          <AccEl acc={look.acc} kind={look.kind} />
        </g>
        {!tiny && <rect width="200" height="200" filter={`url(#${id("paper")})`} opacity="0.16" style={{ mixBlendMode: "multiply" }} />}
      </g>
      {round && !tiny && <circle cx="100" cy="100" r="98.5" fill="none" stroke="#fff" strokeWidth="3" opacity="0.7" />}
    </svg>
  );
}

// ───────── 배경 (수채화 느낌)

function Cloud({ x, y, s = 1, c = "#fff" }: { x: number; y: number; s?: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="6" rx="34" ry="9" fill="#bcd9ea" opacity="0.6" />
      <circle cx="-16" cy="0" r="11" fill={c} />
      <circle cx="0" cy="-8" r="15" fill={c} />
      <circle cx="17" cy="-1" r="11" fill={c} />
      <ellipse cx="0" cy="4" rx="30" ry="7" fill={c} />
    </g>
  );
}

function Background({ scene, id }: { scene: StoryLook["scene"]; id: (s: string) => string }) {
  const g = id(`bg-${scene}`);
  if (scene === "meadow")
    return (
      <>
        <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7ec4ec" />
          <stop offset="0.7" stopColor="#d9f0fa" />
        </linearGradient>
        <rect width="200" height="200" fill={`url(#${g})`} />
        <Cloud x={40} y={50} s={1.2} />
        <Cloud x={160} y={34} s={0.9} />
        <Cloud x={150} y={95} s={0.6} />
        <path d="M0 150 Q50 120 100 140 Q150 118 200 136 L200 200 L0 200Z" fill="#9cc97f" />
        <path d="M0 170 Q60 148 120 166 Q170 150 200 160 L200 200 L0 200Z" fill="#78ae5f" />
        {[18, 34, 160, 178, 190].map((x, i) => (
          <circle key={x} cx={x} cy={172 + (i % 2) * 8} r="2.4" fill={i % 2 ? "#fff6c9" : "#ffd1dc"} />
        ))}
      </>
    );
  if (scene === "forest")
    return (
      <>
        <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cfe6b8" />
          <stop offset="1" stopColor="#7fae6a" />
        </linearGradient>
        <rect width="200" height="200" fill={`url(#${g})`} />
        {[[10, 40, 40], [60, 10, 36], [150, 20, 44], [195, 70, 34], [0, 110, 30]].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? "#4f8a5a" : "#3f7a4e"} opacity="0.85" />
        ))}
        <path d="M70 0 L95 0 L150 200 L110 200Z" fill="#fffbe0" opacity="0.28" />
        <path d="M120 0 L132 0 L178 200 L160 200Z" fill="#fffbe0" opacity="0.2" />
        <path d="M0 168 Q100 150 200 168 L200 200 L0 200Z" fill="#5d8f4c" />
        {[[30, 30], [140, 60], [170, 130], [24, 120]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2" fill="#fff8c2" opacity="0.9" />
        ))}
      </>
    );
  if (scene === "seaside")
    return (
      <>
        <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe4bd" />
          <stop offset="0.55" stopColor="#bfe2ef" />
        </linearGradient>
        <rect width="200" height="200" fill={`url(#${g})`} />
        <Cloud x={150} y={40} s={0.8} c="#fffaf0" />
        <rect y="112" width="200" height="88" fill="#69aed0" />
        {[120, 134, 150].map((y, i) => (
          <path key={y} d={`M${10 + i * 30} ${y} h26 M${110 + i * 20} ${y + 6} h30`} stroke="#e8f7ff" strokeWidth="2" strokeLinecap="round" />
        ))}
        <path d="M0 140 Q30 108 70 120 L70 200 L0 200Z" fill="#94bf79" />
        <rect x="10" y="112" width="18" height="14" fill="#fff6e8" stroke={LINE} strokeWidth="1.2" />
        <path d="M8 113 L19 103 L30 113Z" fill="#d9604c" stroke={LINE} strokeWidth="1.2" />
        <rect x="34" y="118" width="16" height="12" fill="#fff6e8" stroke={LINE} strokeWidth="1.2" />
        <path d="M32 119 L42 110 L52 119Z" fill="#5e8fc4" stroke={LINE} strokeWidth="1.2" />
        <path d="M150 70 q4 -4 8 0 q4 -4 8 0" stroke="#5b3b28" strokeWidth="1.5" fill="none" />
      </>
    );
  if (scene === "sunset")
    return (
      <>
        <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b9a3d6" />
          <stop offset="0.45" stopColor="#ffb38a" />
          <stop offset="0.8" stopColor="#ffe0a3" />
        </linearGradient>
        <rect width="200" height="200" fill={`url(#${g})`} />
        <circle cx="150" cy="120" r="26" fill="#fff1c4" opacity="0.9" />
        <path d="M0 140 Q60 112 120 136 Q160 120 200 130 L200 200 L0 200Z" fill="#8b6fa3" opacity="0.8" />
        <path d="M0 166 Q80 146 200 164 L200 200 L0 200Z" fill="#6c5788" />
        <path d="M30 50 q5 -5 10 0 q5 -5 10 0 M60 34 q4 -4 8 0 q4 -4 8 0" stroke="#5b3b28" strokeWidth="1.5" fill="none" />
      </>
    );
  return (
    <>
      <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1f2c57" />
        <stop offset="1" stopColor="#4b6aa0" />
      </linearGradient>
      <rect width="200" height="200" fill={`url(#${g})`} />
      <circle cx="152" cy="46" r="26" fill="#fff4c9" opacity="0.25" />
      <circle cx="152" cy="46" r="17" fill="#fff4c9" />
      {[[20, 20], [50, 60], [90, 18], [120, 70], [30, 100], [180, 110], [70, 40], [190, 20]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 ? 1.4 : 2.2} fill="#fff" opacity="0.9" />
      ))}
      <path d="M0 160 Q100 140 200 160 L200 200 L0 200Z" fill="#2c3f6b" />
      {[[30, 150], [170, 140], [56, 176]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.6" fill="#ffe98a" opacity="0.95" />
      ))}
    </>
  );
}

// ───────── 옷

function Outfit({ kind, c, grad }: { kind: StoryLook["outfit"]; c: string; grad: string }) {
  const body = "M20 204 Q22 160 62 148 Q100 138 138 148 Q178 160 180 204 Z";
  const d = shade(c, -0.3);
  const parts: Record<StoryLook["outfit"], ReactNode> = {
    sweater: (
      <>
        <path d={body} fill={grad} stroke={LINE} strokeWidth={SW} />
        <path d="M80 144 Q100 158 120 144 L118 140 Q100 152 82 140Z" fill={shade(c, 0.25)} stroke={LINE} strokeWidth={1.6} />
        {[52, 66, 134, 148].map((x) => (
          <path key={x} d={`M${x} 168 q3 -4 6 0 q3 4 6 0`} stroke={d} strokeWidth="1.4" fill="none" />
        ))}
      </>
    ),
    overalls: (
      <>
        <path d={body} fill="#f6f1e6" stroke={LINE} strokeWidth={SW} />
        <path d="M30 172 Q32 164 40 166 L44 204 L28 204Z M170 172 Q168 164 160 166 L156 204 L172 204Z" fill="#e2d6c2" />
        <path d="M70 172 L130 172 L134 204 L66 204Z" fill={grad} stroke={LINE} strokeWidth={SW} />
        <path d="M70 172 L64 146 M130 172 L136 146" stroke={c} strokeWidth="7" />
        <path d="M70 172 L64 146 M130 172 L136 146" stroke={LINE} strokeWidth="1.2" fill="none" opacity="0.6" />
        <circle cx="74" cy="178" r="3" fill="#f1d36b" stroke={LINE} strokeWidth="1.2" />
        <circle cx="126" cy="178" r="3" fill="#f1d36b" stroke={LINE} strokeWidth="1.2" />
      </>
    ),
    raincoat: (
      <>
        <path d={body} fill={grad} stroke={LINE} strokeWidth={SW} />
        <path d="M70 146 L100 170 L130 146" fill="none" stroke={d} strokeWidth="2.4" />
        <path d="M100 170 L100 204" stroke={d} strokeWidth="1.8" />
        {[178, 192].map((y) => (
          <rect key={y} x="105" y={y} width="8" height="4" rx="2" fill="#f4efe3" stroke={LINE} strokeWidth="1" />
        ))}
      </>
    ),
    apron: (
      <>
        <path d={body} fill={grad} stroke={LINE} strokeWidth={SW} />
        <path d="M78 150 Q100 162 122 150 L126 204 L74 204Z" fill="#fbf8f1" stroke={LINE} strokeWidth={SW} />
        <path d="M80 150 Q100 166 120 150" fill="none" stroke={shade(c, 0.3)} strokeWidth="3" />
        <path d="M86 186 h28" stroke="#e9a3a6" strokeWidth="2" />
      </>
    ),
    scarf: (
      <>
        <path d={body} fill={shade(c, -0.05)} stroke={LINE} strokeWidth={SW} />
        <path d="M66 142 Q100 160 134 142 Q138 152 132 158 Q100 172 68 158 Q62 152 66 142Z" fill="#f1d36b" stroke={LINE} strokeWidth={SW} />
        <path d="M110 160 L118 196 L104 196 L100 164Z" fill="#f1d36b" stroke={LINE} strokeWidth={SW} />
        {[76, 90, 104, 118].map((x) => (
          <path key={x} d={`M${x} 150 l0 10`} stroke="#d9604c" strokeWidth="2" opacity="0.7" />
        ))}
        <circle cx="82" cy="186" r="3" fill={d} />
      </>
    ),
    hanbok: (
      <>
        <path d={body} fill={grad} stroke={LINE} strokeWidth={SW} />
        {/* 깃·동정 */}
        <path d="M76 144 L104 176 L112 168 L88 142Z" fill="#fbf8f1" stroke={LINE} strokeWidth={1.6} />
        <path d="M124 144 L100 172" stroke={LINE} strokeWidth={1.6} />
        {/* 고름 */}
        <path d="M104 176 Q120 178 126 204 L116 204 Q112 186 104 180Z" fill="#d9604c" stroke={LINE} strokeWidth={1.4} />
        <path d="M104 178 Q110 192 104 204 L96 204 Q102 190 100 178Z" fill="#d9604c" stroke={LINE} strokeWidth={1.4} />
        <path d="M30 186 Q40 176 52 178 M170 186 Q160 176 148 178" stroke={shade(c, 0.35)} strokeWidth="4" fill="none" />
      </>
    ),
  };
  return <>{parts[kind]}</>;
}

// ───────── 사람

function PersonHead({ grad, base }: { grad: string; base: string }) {
  return (
    <>
      <circle cx="63" cy="100" r="8" fill={base} stroke={LINE} strokeWidth={SW} />
      <circle cx="137" cy="100" r="8" fill={base} stroke={LINE} strokeWidth={SW} />
      <path d="M64 92 Q64 56 100 55 Q136 56 136 92 Q136 124 100 132 Q64 124 64 92Z" fill={grad} stroke={LINE} strokeWidth={SW} />
    </>
  );
}

function HairBack({ style, c }: { style: StoryLook["hair"]; c: string }) {
  const p: Partial<Record<StoryLook["hair"], ReactNode>> = {
    bob: <path d="M58 96 Q54 48 100 46 Q146 48 142 96 L144 126 Q132 132 122 124 L78 124 Q68 132 56 126Z" fill={c} stroke={LINE} strokeWidth={SW} />,
    long: <path d="M60 94 Q54 46 100 44 Q146 46 140 94 Q150 140 148 172 Q132 174 124 150 L76 150 Q68 174 52 172 Q50 140 60 94Z" fill={c} stroke={LINE} strokeWidth={SW} />,
    braids: (
      <>
        {[66, 134].map((x) => (
          <g key={x}>
            {[112, 126, 140].map((y) => (
              <ellipse key={y} cx={x} cy={y} rx="7" ry="8" fill={c} stroke={LINE} strokeWidth={1.8} />
            ))}
            <circle cx={x} cy="151" r="3.5" fill="#d9604c" stroke={LINE} strokeWidth="1.2" />
            <path d={`M${x - 3} 155 l-2 8 M${x + 3} 155 l2 8`} stroke={c} strokeWidth="3" />
          </g>
        ))}
      </>
    ),
    bun: <circle cx="100" cy="46" r="15" fill={c} stroke={LINE} strokeWidth={SW} />,
    curly: (
      <>
        {[[62, 100], [60, 84], [140, 100], [142, 84], [66, 116], [134, 116]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="10" fill={c} stroke={LINE} strokeWidth={1.8} />
        ))}
      </>
    ),
  };
  return <>{p[style] ?? null}</>;
}

function HairFront({ style, c }: { style: StoryLook["hair"]; c: string }) {
  const shine = shade(c, 0.35);
  const p: Record<StoryLook["hair"], ReactNode> = {
    short: <path d="M62 94 Q58 52 100 50 Q142 52 138 94 Q132 76 120 70 Q114 80 100 72 Q88 82 78 72 Q68 80 62 94Z" fill={c} stroke={LINE} strokeWidth={SW} />,
    bob: <path d="M64 90 Q60 52 100 51 Q140 52 136 90 Q134 82 130 79 L70 79 Q66 82 64 90Z" fill={c} stroke={LINE} strokeWidth={SW} />,
    long: <path d="M64 98 Q58 52 104 50 Q142 54 138 92 Q128 70 108 66 Q92 80 64 98Z" fill={c} stroke={LINE} strokeWidth={SW} />,
    braids: <path d="M64 92 Q60 52 100 51 Q140 52 136 92 Q126 72 104 70 L100 60 L96 70 Q74 72 64 92Z" fill={c} stroke={LINE} strokeWidth={SW} />,
    bun: <path d="M64 92 Q62 54 100 53 Q138 54 136 92 Q128 66 100 65 Q72 66 64 92Z" fill={c} stroke={LINE} strokeWidth={SW} />,
    curly: (
      <>
        {[[70, 70], [84, 60], [100, 56], [116, 60], [130, 70], [76, 80], [124, 80], [100, 68]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i === 7 ? 9 : 11} fill={c} stroke={LINE} strokeWidth={1.8} />
        ))}
      </>
    ),
    elder: (
      <>
        <path d="M62 100 Q60 80 70 72 Q74 86 70 104Z M138 100 Q140 80 130 72 Q126 86 130 104Z" fill={c} stroke={LINE} strokeWidth={1.8} />
        <path d="M84 60 Q100 54 116 60" stroke={c} strokeWidth="3" fill="none" />
      </>
    ),
  };
  return (
    <>
      {p[style]}
      {style !== "elder" && style !== "curly" && <path d="M80 62 Q92 56 106 58" stroke={shine} strokeWidth="2.4" fill="none" opacity="0.8" />}
    </>
  );
}

// ───────── 동물

function AnimalHead({ a, grad, base, light, dark, hatOn }: { a: Animal; grad: string; base: string; light: string; dark: string; hatOn: boolean }) {
  const ear = (d: string, inner: string, innerC = "#f3b8b0") => (
    <>
      <path d={d} fill={base} stroke={LINE} strokeWidth={SW} />
      <path d={inner} fill={innerC} />
    </>
  );
  switch (a) {
    case "fox":
      return (
        <>
          {ear("M62 82 L58 40 L92 64Z", "M66 74 L63 50 L84 64Z", light)}
          {ear("M138 82 L142 40 L108 64Z", "M134 74 L137 50 L116 64Z", light)}
          <path d="M60 50 L58 40 L68 46Z M140 50 L142 40 L132 46Z" fill={dark} />
          <path d="M64 90 Q66 58 100 57 Q134 58 136 90 Q146 108 150 112 Q124 116 112 128 Q100 134 88 128 Q76 116 50 112 Q54 108 64 90Z" fill={grad} stroke={LINE} strokeWidth={SW} />
          <path d="M66 104 Q84 102 94 116 Q100 126 106 116 Q116 102 134 104 Q124 114 112 126 Q100 132 88 126 Q76 114 66 104Z" fill={light} />
        </>
      );
    case "tanuki":
      return (
        <>
          <circle cx="70" cy="66" r="13" fill={base} stroke={LINE} strokeWidth={SW} />
          <circle cx="130" cy="66" r="13" fill={base} stroke={LINE} strokeWidth={SW} />
          <circle cx="70" cy="66" r="6" fill={dark} />
          <circle cx="130" cy="66" r="6" fill={dark} />
          <path d="M62 94 Q62 58 100 57 Q138 58 138 94 Q140 124 100 130 Q60 124 62 94Z" fill={grad} stroke={LINE} strokeWidth={SW} />
          <ellipse cx="84" cy="100" rx="14" ry="10" transform="rotate(20 84 100)" fill={dark} opacity="0.85" />
          <ellipse cx="116" cy="100" rx="14" ry="10" transform="rotate(-20 116 100)" fill={dark} opacity="0.85" />
          <ellipse cx="100" cy="116" rx="17" ry="12" fill={light} />
          <path d="M92 70 Q100 66 108 70" stroke={light} strokeWidth="4" fill="none" />
        </>
      );
    case "cat":
      return (
        <>
          {ear("M66 82 L66 46 L94 64Z", "M70 76 L70 54 L88 66Z")}
          {ear("M134 82 L134 46 L106 64Z", "M130 76 L130 54 L112 66Z")}
          <path d="M62 96 Q62 60 100 59 Q138 60 138 96 Q138 126 100 130 Q62 126 62 96Z" fill={grad} stroke={LINE} strokeWidth={SW} />
          <path d="M92 64 l2 9 M100 62 l0 10 M108 64 l-2 9" stroke={dark} strokeWidth="2.6" opacity="0.7" />
          <ellipse cx="100" cy="116" rx="14" ry="9" fill={light} opacity="0.85" />
        </>
      );
    case "rabbit":
      return (
        <>
          {!hatOn && <RabbitEars base={base} light={light} />}
          <path d="M64 98 Q64 62 100 61 Q136 62 136 98 Q136 128 100 131 Q64 128 64 98Z" fill={grad} stroke={LINE} strokeWidth={SW} />
          <ellipse cx="100" cy="116" rx="13" ry="9" fill={light} />
        </>
      );
    case "owl":
      return (
        <>
          <path d="M50 158 Q40 118 62 82 L58 54 L80 70 Q100 62 120 70 L142 54 L138 82 Q160 118 150 158 Q100 170 50 158Z" fill={grad} stroke={LINE} strokeWidth={SW} />
          <path d="M66 100 Q66 74 100 76 Q134 74 134 100 Q134 124 100 126 Q66 124 66 100Z" fill={light} stroke={LINE} strokeWidth={1.6} />
          <circle cx="84" cy="98" r="13" fill="#fff" stroke={dark} strokeWidth="2" />
          <circle cx="116" cy="98" r="13" fill="#fff" stroke={dark} strokeWidth="2" />
          <circle cx="84" cy="98" r="8.5" fill="#f3c04a" />
          <circle cx="116" cy="98" r="8.5" fill="#f3c04a" />
          <path d="M84 138 q5 5 10 0 q5 5 10 0 q5 5 10 0" stroke={dark} strokeWidth="1.6" fill="none" opacity="0.7" />
          <path d="M58 116 Q48 136 56 156 M142 116 Q152 136 144 156" stroke={dark} strokeWidth="2" fill="none" opacity="0.6" />
        </>
      );
    case "deer":
      return (
        <>
          <path d="M80 62 L74 40 L68 44 M74 40 L80 34 M120 62 L126 40 L132 44 M126 40 L120 34" stroke="#8a6a4e" strokeWidth="4" fill="none" />
          <ellipse cx="56" cy="84" rx="18" ry="9" transform="rotate(-24 56 84)" fill={base} stroke={LINE} strokeWidth={SW} />
          <ellipse cx="144" cy="84" rx="18" ry="9" transform="rotate(24 144 84)" fill={base} stroke={LINE} strokeWidth={SW} />
          <ellipse cx="57" cy="84" rx="10" ry="4" transform="rotate(-24 57 84)" fill="#f3b8b0" />
          <ellipse cx="143" cy="84" rx="10" ry="4" transform="rotate(24 143 84)" fill="#f3b8b0" />
          <path d="M66 92 Q66 58 100 58 Q134 58 134 92 Q134 112 118 128 Q100 138 82 128 Q66 112 66 92Z" fill={grad} stroke={LINE} strokeWidth={SW} />
          <ellipse cx="100" cy="120" rx="14" ry="10" fill={light} />
          {[[88, 70], [112, 70], [100, 66]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2.4" fill={light} />
          ))}
        </>
      );
    case "dog":
      return (
        <>
          {ear("M66 84 L64 50 L92 64Z", "M70 78 L68 58 L86 66Z", light)}
          {ear("M134 84 L136 50 L108 64Z", "M130 78 L132 58 L114 66Z", light)}
          <path d="M62 96 Q62 60 100 59 Q138 60 138 96 Q138 126 100 131 Q62 126 62 96Z" fill={grad} stroke={LINE} strokeWidth={SW} />
          <path d="M72 108 Q86 100 96 110 L100 106 L104 110 Q114 100 128 108 Q122 126 100 130 Q78 126 72 108Z" fill={light} />
          <circle cx="84" cy="84" r="3" fill={light} />
          <circle cx="116" cy="84" r="3" fill={light} />
        </>
      );
    case "bear":
      return (
        <>
          <circle cx="68" cy="66" r="13" fill={base} stroke={LINE} strokeWidth={SW} />
          <circle cx="132" cy="66" r="13" fill={base} stroke={LINE} strokeWidth={SW} />
          <circle cx="68" cy="66" r="6" fill={light} />
          <circle cx="132" cy="66" r="6" fill={light} />
          <path d="M60 96 Q60 58 100 57 Q140 58 140 96 Q140 128 100 132 Q60 128 60 96Z" fill={grad} stroke={LINE} strokeWidth={SW} />
          <ellipse cx="100" cy="114" rx="17" ry="13" fill={light} />
        </>
      );
    case "redpanda":
      return (
        <>
          {ear("M62 80 L64 50 L92 62Z", "M66 76 L68 56 L86 64Z", "#fbf2e6")}
          {ear("M138 80 L136 50 L108 62Z", "M134 76 L132 56 L114 64Z", "#fbf2e6")}
          <path d="M60 96 Q60 58 100 57 Q140 58 140 96 Q140 128 100 132 Q60 128 60 96Z" fill={grad} stroke={LINE} strokeWidth={SW} />
          <path d="M68 104 Q82 96 94 112 Q100 122 106 112 Q118 96 132 104 Q126 126 100 131 Q74 126 68 104Z" fill={light} />
          <ellipse cx="84" cy="84" rx="7" ry="4" fill={light} />
          <ellipse cx="116" cy="84" rx="7" ry="4" fill={light} />
          <path d="M82 104 Q80 112 84 118 M118 104 Q120 112 116 118" stroke={dark} strokeWidth="3" fill="none" />
        </>
      );
  }
}

function RabbitEars({ base, light }: { base: string; light: string }) {
  return (
    <>
      <ellipse cx="84" cy="46" rx="10" ry="30" transform="rotate(-8 84 46)" fill={base} stroke={LINE} strokeWidth={SW} />
      <ellipse cx="116" cy="46" rx="10" ry="30" transform="rotate(8 116 46)" fill={base} stroke={LINE} strokeWidth={SW} />
      <ellipse cx="84" cy="48" rx="4.5" ry="20" transform="rotate(-8 84 48)" fill="#f3b8b0" />
      <ellipse cx="116" cy="48" rx="4.5" ry="20" transform="rotate(8 116 48)" fill="#f3b8b0" />
      <path d="M82 22 q2 -2 4 0" stroke={light} strokeWidth="2" fill="none" />
    </>
  );
}

// ───────── 얼굴

function Face({ look, cheek, hair, person, dark }: { look: StoryLook; cheek: string; hair: string; person: boolean; dark: string }) {
  const owl = look.kind === "owl";
  const ey = owl ? 98 : 98;
  const ex = owl ? 16 : 15;
  const eye = (x: number) => {
    switch (look.eyes) {
      case "smile":
        return <path d={`M${x - 5} ${ey + 1} Q${x} ${ey - 6} ${x + 5} ${ey + 1}`} stroke="#2b1d16" strokeWidth="2.6" fill="none" />;
      case "sleepy":
        return (
          <>
            <path d={`M${x - 5} ${ey} Q${x} ${ey + 4} ${x + 5} ${ey}`} stroke="#2b1d16" strokeWidth="2.6" fill="none" />
            <path d={`M${x - 6} ${ey - 3} h12`} stroke="#2b1d16" strokeWidth="1.2" opacity="0.4" />
          </>
        );
      case "sparkle":
        return (
          <>
            <ellipse cx={x} cy={ey} rx="5.6" ry="6.8" fill="#2b1d16" />
            <ellipse cx={x} cy={ey + 3} rx="3.6" ry="2.6" fill="#6b4a33" />
            <circle cx={x + 1.8} cy={ey - 2.6} r="2" fill="#fff" />
            <circle cx={x - 2} cy={ey + 2} r="1" fill="#fff" />
          </>
        );
      default:
        return (
          <>
            <ellipse cx={x} cy={ey} rx="4.4" ry="5.4" fill="#2b1d16" />
            <circle cx={x + 1.4} cy={ey - 2} r="1.5" fill="#fff" />
          </>
        );
    }
  };
  const nose = person ? (
    <path d="M100 104 q-2 4 1 5" stroke={LINE} strokeWidth="1.6" fill="none" opacity="0.8" />
  ) : owl ? (
    <path d="M95 108 L100 118 L105 108Z" fill="#e8a33d" stroke={LINE} strokeWidth="1.4" />
  ) : (
    <ellipse cx="100" cy="109" rx={look.kind === "bear" || look.kind === "tanuki" ? 5.5 : 4} ry="3.2" fill={look.kind === "cat" || look.kind === "rabbit" ? "#e88d8d" : "#3a2a22"} />
  );
  const my = person ? 115 : 117;
  const mouth = owl ? null : (() => {
    switch (look.mouth) {
      case "open":
        return <path d={`M93 ${my - 1} Q100 ${my + 10} 107 ${my - 1}Z`} fill="#b5473a" stroke={LINE} strokeWidth="1.6" />;
      case "cat":
        return <path d={`M93 ${my} q3.5 4 7 0 q3.5 4 7 0`} stroke={LINE} strokeWidth="1.8" fill="none" />;
      case "o":
        return <ellipse cx="100" cy={my + 1} rx="3" ry="3.6" fill="#b5473a" stroke={LINE} strokeWidth="1.4" />;
      default:
        return <path d={`M94 ${my} Q100 ${my + 5} 106 ${my}`} stroke={LINE} strokeWidth="1.8" fill="none" />;
    }
  })();
  return (
    <>
      <ellipse cx={100 - 22} cy="110" rx="9" ry="5.5" fill={cheek} />
      <ellipse cx={100 + 22} cy="110" rx="9" ry="5.5" fill={cheek} />
      {!owl && (
        <>
          <path d={`M${100 - ex - 5} 87 q5 -3 10 0`} stroke={person ? shade(hair, -0.1) : dark} strokeWidth="2" fill="none" opacity="0.8" />
          <path d={`M${100 + ex - 5} 87 q5 -3 10 0`} stroke={person ? shade(hair, -0.1) : dark} strokeWidth="2" fill="none" opacity="0.8" />
        </>
      )}
      {eye(100 - ex)}
      {eye(100 + ex)}
      {nose}
      {mouth}
      {!person && !owl && look.kind !== "bear" && (
        <path d="M70 110 l-14 -2 M70 114 l-14 3 M130 110 l14 -2 M130 114 l14 3" stroke={LINE} strokeWidth="1.1" opacity="0.55" />
      )}
      {person && look.facial === "freckles" && [[80, 106], [84, 110], [76, 110], [120, 106], [116, 110], [124, 110]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.1" fill="#a8643f" />)}
      {person && look.facial === "wrinkles" && <path d="M70 96 l-4 -2 M70 100 l-4 1 M130 96 l4 -2 M130 100 l4 1 M90 72 q10 -3 20 0" stroke={LINE} strokeWidth="1.2" fill="none" opacity="0.6" />}
      {person && look.facial === "mustache" && <path d="M100 111 Q90 106 84 113 Q92 116 100 112 Q108 116 116 113 Q110 106 100 111Z" fill={hair} stroke={LINE} strokeWidth="1.2" />}
      {person && look.facial === "beard" && (
        <path d="M70 108 Q72 132 100 136 Q128 132 130 108 Q124 120 112 120 Q100 126 88 120 Q76 120 70 108Z" fill={hair} stroke={LINE} strokeWidth="1.6" />
      )}
    </>
  );
}

// ───────── 모자·소품

function HatEl({ hat, c, animal }: { hat: StoryLook["hat"]; c: string; animal: Animal | null }) {
  const y = animal === "owl" ? 10 : animal === "rabbit" ? 6 : animal ? 2 : 0;
  const t = `translate(0 ${y})`;
  switch (hat) {
    case "straw":
      return (
        <g transform={t}>
          <ellipse cx="100" cy="64" rx="58" ry="13" fill="#e8c77d" stroke={LINE} strokeWidth={SW} />
          <path d="M70 64 Q70 34 100 33 Q130 34 130 64Z" fill="#efd28d" stroke={LINE} strokeWidth={SW} />
          <path d="M71 56 Q100 62 129 56 L130 64 Q100 70 70 64Z" fill={c} stroke={LINE} strokeWidth="1.4" />
          {[56, 76, 124, 144].map((x) => (
            <path key={x} d={`M${x} 62 l4 6`} stroke="#c49a4e" strokeWidth="1.2" />
          ))}
        </g>
      );
    case "beret":
      return (
        <g transform={t}>
          <ellipse cx="96" cy="58" rx="40" ry="15" transform="rotate(-8 96 58)" fill={c} stroke={LINE} strokeWidth={SW} />
          <path d="M98 43 l2 -6" stroke={LINE} strokeWidth="2.4" />
        </g>
      );
    case "knit":
      return (
        <g transform={t}>
          <path d="M63 74 Q62 32 100 30 Q138 32 137 74Z" fill={c} stroke={LINE} strokeWidth={SW} />
          <rect x="60" y="64" width="80" height="13" rx="6" fill={shade(c, 0.2)} stroke={LINE} strokeWidth={SW} />
          {[70, 80, 90, 100, 110, 120, 130].map((x) => (
            <path key={x} d={`M${x} 66 v9`} stroke={shade(c, -0.2)} strokeWidth="1.2" />
          ))}
          <circle cx="100" cy="28" r="9" fill="#f4efe3" stroke={LINE} strokeWidth={SW} />
        </g>
      );
    case "flowers":
      return (
        <g transform={t}>
          <path d="M64 72 Q100 52 136 72" stroke="#6f9a52" strokeWidth="3" fill="none" />
          {[[66, 70], [78, 63], [90, 59], [102, 58], [114, 60], [126, 64], [136, 71]].map(([x, yy], i) => (
            <g key={i}>
              <circle cx={x} cy={yy} r="5.6" fill={["#ffd1dc", "#fff6c9", c, "#ffffff", "#ffd1dc", "#c9e6ff", "#fff6c9"][i]} stroke={LINE} strokeWidth="1" />
              <circle cx={x} cy={yy} r="1.8" fill="#e8a33d" />
            </g>
          ))}
        </g>
      );
    case "cap":
      return (
        <g transform={t}>
          <path d="M64 70 Q64 40 100 38 Q136 40 136 70Z" fill={c} stroke={LINE} strokeWidth={SW} />
          <path d="M64 70 Q100 62 136 70 Q122 80 96 78 Q72 78 64 70Z" fill={shade(c, -0.2)} stroke={LINE} strokeWidth={SW} />
          <path d="M80 46 Q100 40 120 46" stroke={shade(c, 0.25)} strokeWidth="2" fill="none" />
        </g>
      );
    default:
      return null;
  }
}

function AccEl({ acc, kind }: { acc: StoryLook["acc"]; kind: StoryLook["kind"] }) {
  const ey = 98;
  switch (acc) {
    case "glasses":
      return (
        <g fill="none" stroke="#4a3426" strokeWidth="2.2">
          <circle cx="85" cy={ey} r={kind === "owl" ? 15 : 10} fill="#ffffff" fillOpacity="0.15" />
          <circle cx="115" cy={ey} r={kind === "owl" ? 15 : 10} fill="#ffffff" fillOpacity="0.15" />
          <path d={`M95 ${ey} h10`} />
        </g>
      );
    case "camera":
      return (
        <>
          <path d="M66 148 L92 176 M134 148 L108 176" stroke="#6b4a33" strokeWidth="3" />
          <rect x="82" y="168" width="36" height="24" rx="4" fill="#4a4a52" stroke={LINE} strokeWidth={SW} />
          <rect x="86" y="164" width="10" height="5" rx="1" fill="#4a4a52" stroke={LINE} strokeWidth="1.2" />
          <circle cx="100" cy="180" r="8" fill="#2c2c33" stroke="#cfd2d8" strokeWidth="2" />
          <circle cx="102" cy="178" r="2" fill="#fff" opacity="0.7" />
        </>
      );
    case "basket":
      return (
        <>
          <path d="M138 172 Q156 150 174 172" stroke="#a9773f" strokeWidth="3" fill="none" />
          <ellipse cx="150" cy="170" rx="9" ry="6" transform="rotate(-30 150 170)" fill="#e0a85c" stroke={LINE} strokeWidth="1.4" />
          <ellipse cx="162" cy="168" rx="10" ry="5" transform="rotate(20 162 168)" fill="#d9954a" stroke={LINE} strokeWidth="1.4" />
          <path d="M134 172 L178 172 L172 200 L140 200Z" fill="#c98d4c" stroke={LINE} strokeWidth={SW} />
          <path d="M138 182 h36 M140 191 h33" stroke="#9a6532" strokeWidth="1.4" />
          <path d="M134 172 l8 8 l8 -8 l8 8 l8 -8 l8 8 l4 -8" fill="#f4efe3" stroke="#d9604c" strokeWidth="1" />
        </>
      );
    case "bouquet":
      return (
        <>
          <path d="M40 200 L52 166 L70 200Z" fill="#f4efe3" stroke={LINE} strokeWidth="1.6" />
          {[[44, 164, "#ffd1dc"], [54, 158, "#fff6c9"], [64, 164, "#c9e6ff"], [50, 170, "#e9a3a6"], [60, 172, "#ffffff"]].map(([x, y, c], i) => (
            <g key={i}>
              <circle cx={x as number} cy={y as number} r="6" fill={c as string} stroke={LINE} strokeWidth="1" />
              <circle cx={x as number} cy={y as number} r="1.8" fill="#e8a33d" />
            </g>
          ))}
        </>
      );
    case "map":
      return (
        <>
          <path d="M70 172 L90 166 L110 172 L130 166 L130 200 L70 200Z" fill="#f6ecd4" stroke={LINE} strokeWidth={SW} />
          <path d="M90 166 V200 M110 172 V200" stroke="#cdb88f" strokeWidth="1.2" />
          <path d="M76 192 Q90 178 104 188 T124 176" stroke="#d9604c" strokeWidth="1.6" strokeDasharray="3 3" fill="none" />
          <path d="M121 172 l6 6 M127 172 l-6 6" stroke="#d9604c" strokeWidth="2" />
        </>
      );
    case "satchel":
      return (
        <>
          <path d="M62 148 L146 196" stroke="#8a5a33" strokeWidth="5" />
          <rect x="136" y="176" width="34" height="26" rx="5" fill="#a8693c" stroke={LINE} strokeWidth={SW} />
          <path d="M136 184 Q153 192 170 184" stroke={LINE} strokeWidth="1.6" fill="#94592f" />
          <circle cx="153" cy="190" r="2.2" fill="#f1d36b" />
        </>
      );
    default:
      return null;
  }
}

/** 글·댓글 작성자 옆 작은 얼굴 (내 글이면 내 아바타) */
export function AuthorFace({ name, mine, size = 22 }: { name: string; mine?: boolean; size?: number }) {
  const st = useProto();
  const look = mine ? myProfile(st).look : lookFor(name);
  return (
    <span style={{ display: "inline-block", verticalAlign: "middle", marginRight: 4, lineHeight: 0 }}>
      <StoryAvatar look={look} size={size} />
    </span>
  );
}
