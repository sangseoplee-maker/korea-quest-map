"use client";
// 벙커 단면 그림 (2D 웹툰 배경) — 3D 대신 가볍게 SVG 한 장
import { useMemo } from "react";
import { type CharId } from "@/game/bunker/data";
import { spriteSVG, svgUrl, voidSVG } from "@/game/bunker/portrait";
import { members, type G } from "@/game/bunker/state";

const K = "#171515";
const ROOMS = [
  { id: "airlock", x: 70, y: 205, w: 250, name: "B1 입구", wall: "#8d9497", floor: "#5d6366" },
  { id: "work", x: 410, y: 205, w: 520, name: "작업실", wall: "#c3b293", floor: "#6f5b45" },
  { id: "bed", x: 70, y: 345, w: 250, name: "B2 침실", wall: "#a7b4b9", floor: "#6c5a4b" },
  { id: "living", x: 410, y: 345, w: 520, name: "거실", wall: "#e0cdaa", floor: "#8a6a4c" },
  { id: "storage", x: 70, y: 485, w: 250, name: "B3 창고", wall: "#a39a8c", floor: "#5f5a52" },
  { id: "gen", x: 410, y: 485, w: 230, name: "발전기", wall: "#959a92", floor: "#55595a" },
  { id: "grow", x: 650, y: 485, w: 280, name: "재배실", wall: "#b0c2a6", floor: "#5d6a55" },
];
const RH = 130;

function skyline(): string {
  let d = "M0 152 L0 110";
  let x = 0;
  const hs = [40, 78, 30, 96, 58, 120, 44, 86, 36, 104, 62, 80, 50, 92, 40, 70, 88, 46, 66, 100, 54, 74, 38, 90, 60, 82, 48, 96, 42];
  for (let i = 0; i < hs.length; i++) {
    const w = 36;
    const top = 150 - hs[i];
    d += ` L${x} ${top} L${x + w * 0.7} ${top + (i % 3 === 0 ? 14 : 0)} L${x + w} ${top} L${x + w} 150`;
    x += w;
  }
  return d + " L1000 150 L1000 152 Z";
}
const SKY = skyline();

export default function BunkerArt({ g, night = false, onPerson }: { g: G; night?: boolean; onPerson?: (id: CharId) => void }) {
  const ms = members(g).filter((id) => g.people[id].stage !== "dead");
  const sprites = useMemo(() => Object.fromEntries(ms.map((id) => [id, svgUrl(spriteSVG(id, "stand"))])), [ms]);
  const voidImg = useMemo(() => [svgUrl(voidSVG(0)), svgUrl(voidSVG(1))], []);
  const dark = g.res.fuel <= 0;
  const nVoid = Math.min(7, 2 + Math.floor(g.day / 5));
  const food = Math.min(28, Math.ceil(g.res.food));
  const water = Math.min(14, Math.ceil(g.res.water));
  const drums = Math.min(8, Math.ceil(g.res.fuel / 4));
  const meds = Math.min(6, Math.ceil(g.res.meds));
  return (
    <svg className="bk-art" viewBox="0 0 1000 640" preserveAspectRatio="xMidYMid meet">
      <defs>
        <pattern id="art-tone" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.1" fill="rgba(0,0,0,.2)" /></pattern>
        <pattern id="art-earth" width="40" height="40" patternUnits="userSpaceOnUse">
          <rect width="40" height="40" fill="#6b5443" />
          <circle cx="8" cy="10" r="2" fill="#5a4537" /><circle cx="28" cy="24" r="3" fill="#7a6250" /><circle cx="18" cy="34" r="1.6" fill="#4f3d31" />
          <path d="M0 20 Q10 16 20 20 T40 20" fill="none" stroke="#5a4537" strokeWidth="1.4" />
        </pattern>
        <radialGradient id="art-lamp"><stop offset="0" stopColor="#ffe9a8" stopOpacity=".8" /><stop offset="1" stopColor="#ffe9a8" stopOpacity="0" /></radialGradient>
      </defs>
      {/* 하늘·폐허 */}
      <rect width="1000" height="160" fill={night ? "#1c2236" : "#e6cfa8"} />
      {!night && <circle cx="840" cy="58" r="34" fill="#fff3d0" stroke={K} strokeWidth="3" />}
      {night && <circle cx="840" cy="58" r="26" fill="#f3efe0" stroke={K} strokeWidth="3" />}
      <path d={SKY} fill={night ? "#2c3346" : "#9b8d7c"} stroke={K} strokeWidth="3" strokeLinejoin="round" />
      <path d={SKY} fill="url(#art-tone)" />
      {[150, 420, 700].map((x, i) => <path key={i} d={`M${x} 150 L${x + 4} 96 M${x + 4} 112 L${x + 22} 96 M${x + 3} 124 L${x - 14} 108`} stroke={K} strokeWidth="5" strokeLinecap="round" />)}
      {/* 지상 */}
      <rect x="0" y="150" width="1000" height="22" fill={night ? "#3a3a40" : "#8a7a66"} stroke={K} strokeWidth="3" />
      <ellipse cx="150" cy="156" rx="40" ry="8" fill="#6f7579" stroke={K} strokeWidth="3" />
      {g.built.solar ? [560, 640, 720].map((x) => <path key={x} d={`M${x} 150 L${x + 10} 124 L${x + 70} 124 L${x + 62} 150 Z`} fill="#2a3f6a" stroke={K} strokeWidth="3" />) : null}
      {g.built.fence ? <path d="M0 140 L1000 140 M0 128 L1000 128" stroke="#e8d24a" strokeWidth="3" strokeDasharray="14 6" /> : null}
      {Array.from({ length: nVoid }, (_, i) => (
        <image key={i} className={`bk-void v${i % 3}`} href={voidImg[i % 2]} x={260 + i * 105 + (i % 2) * 30} y={night ? 92 : 104} width={night ? 26 : 20} height={night ? 64 : 50} opacity={night ? 1 : 0.75} />
      ))}
      {/* 땅 */}
      <rect x="0" y="172" width="1000" height="468" fill="url(#art-earth)" />
      <rect x="54" y="192" width="892" height="436" fill="#9a958c" stroke={K} strokeWidth="5" />
      {/* 계단 */}
      {[205, 345, 485].map((y, f) => (
        <g key={y}>
          <rect x="330" y={y} width="70" height={RH} fill="#6e675d" stroke={K} strokeWidth="4" />
          {f < 2 && Array.from({ length: 7 }, (_, i) => <rect key={i} x={336 + i * 8} y={y + 20 + i * 15} width="40" height="8" fill="#a39d92" stroke={K} strokeWidth="2" />)}
        </g>
      ))}
      {/* 방 */}
      {ROOMS.map((r) => (
        <g key={r.id}>
          <rect x={r.x} y={r.y} width={r.w} height={RH} fill={r.wall} stroke={K} strokeWidth="4" />
          <rect x={r.x} y={r.y + RH - 22} width={r.w} height="22" fill={r.floor} stroke={K} strokeWidth="3" />
          <rect x={r.x} y={r.y} width={r.w} height={RH - 22} fill="url(#art-tone)" opacity=".35" />
          <rect x={r.x + 8} y={r.y + 8} width={r.name.length * 15 + 16} height="24" fill="#fff" stroke={K} strokeWidth="2.5" />
          <text x={r.x + 16} y={r.y + 26} fontSize="15" fontWeight="900" fill={K}>{r.name}</text>
          {!dark && <ellipse cx={r.x + r.w / 2} cy={r.y + 20} rx={r.w / 2.6} ry="50" fill="url(#art-lamp)" />}
          <rect x={r.x + r.w / 2 - 14} y={r.y + 2} width="28" height="7" fill={dark ? "#552" : "#fff6c8"} stroke={K} strokeWidth="2" />
        </g>
      ))}
      {/* B1 입구: 금고문 */}
      <circle cx="120" cy="270" r="42" fill="#7d8790" stroke={K} strokeWidth="4" />
      <circle cx="120" cy="270" r="12" fill="#c9b27a" stroke={K} strokeWidth="3" />
      <path d="M120 270 L150 252 M120 270 L92 252 M120 270 L120 302" stroke={K} strokeWidth="5" strokeLinecap="round" />
      {g.built.lock ? <text x="160" y="250" fontSize="22">🔒</text> : null}
      {g.defense > 0 && Array.from({ length: Math.min(6, g.defense) }, (_, i) => <rect key={i} x={190 + (i % 3) * 38} y={268 + Math.floor(i / 3) * 18} width="34" height="15" fill="#8a7d6a" stroke={K} strokeWidth="2" />)}
      {g.built.trap ? <text x="280" y="316" fontSize="20">🪤</text> : null}
      {/* 작업실 */}
      <rect x="470" y="276" width="250" height="16" fill="#9c7650" stroke={K} strokeWidth="3" />
      <rect x="480" y="292" width="10" height="21" fill="#6c5034" stroke={K} strokeWidth="2" /><rect x="700" y="292" width="10" height="21" fill="#6c5034" stroke={K} strokeWidth="2" />
      {["#d9506b", "#ffd23f", "#12b5a6", "#e48a2c", "#8b7dc9"].map((c, i) => <rect key={c} x={490 + i * 30} y={236} width="8" height="30" fill={c} stroke={K} strokeWidth="2" />)}
      {g.built.radio ? <g><rect x="760" y="250" width="70" height="42" rx="5" fill="#6a5a45" stroke={K} strokeWidth="3" /><circle cx="782" cy="271" r="10" fill="#2c2620" stroke={K} strokeWidth="2" /><rect x="798" y="262" width="24" height="10" fill="#ffcf3a" stroke={K} strokeWidth="2" /><path d="M822 250 L842 218" stroke={K} strokeWidth="3" /></g> : null}
      {g.built.camera ? <text x="880" y="250" fontSize="22">📹</text> : null}
      {/* 침실 */}
      {[90, 200].map((x) => (
        <g key={x}>
          <rect x={x} y="366" width="96" height="10" fill="#7b6a5a" stroke={K} strokeWidth="3" />
          <rect x={x} y="410" width="96" height="10" fill="#7b6a5a" stroke={K} strokeWidth="3" />
          <rect x={x + 4} y="356" width="88" height="10" fill="#f2efe6" stroke={K} strokeWidth="2" />
          <rect x={x + 4} y="400" width="88" height="10" fill="#e8c5c9" stroke={K} strokeWidth="2" />
          <path d={`M${x} 356 L${x} 453 M${x + 96} 356 L${x + 96} 453`} stroke={K} strokeWidth="4" />
        </g>
      ))}
      {/* 거실 */}
      <rect x="440" y="418" width="150" height="35" rx="6" fill="#a2545e" stroke={K} strokeWidth="3" />
      <rect x="440" y="398" width="150" height="26" rx="6" fill="#b8636e" stroke={K} strokeWidth="3" />
      <ellipse cx="730" cy="455" rx="120" ry="10" fill="#c9463d" opacity=".7" />
      <rect x="680" y="420" width="110" height="10" fill="#c88a4a" stroke={K} strokeWidth="3" />
      <rect x="840" y="372" width="70" height="44" fill="#2a2a2a" stroke={K} strokeWidth="3" />
      {/* 창고: 통조림·물·약 */}
      {[386, 418, 450].map((y) => <rect key={y} x="80" y={y + 120} width="225" height="6" fill="#6b6155" stroke={K} strokeWidth="2" />)}
      {Array.from({ length: food }, (_, i) => <rect key={"f" + i} x={86 + (i % 14) * 15} y={506 + Math.floor(i / 14) * 32 - 0} width="12" height="14" fill={["#c9463d", "#e0a12a", "#3f8f5a"][i % 3]} stroke={K} strokeWidth="1.5" />)}
      {Array.from({ length: water }, (_, i) => <rect key={"w" + i} x={86 + (i % 14) * 15} y={558} width="11" height="22" rx="3" fill="#7fc6ec" stroke={K} strokeWidth="1.5" />)}
      {Array.from({ length: meds }, (_, i) => <g key={"m" + i}><rect x={240 + (i % 3) * 20} y={584 + Math.floor(i / 3) * 0} width="16" height="12" fill="#fff" stroke={K} strokeWidth="1.5" /><path d={`M${248 + (i % 3) * 20} 586 V594 M${244 + (i % 3) * 20} 590 H252`} stroke="#d22" strokeWidth="2" /></g>)}
      {/* 발전기·연료 */}
      <rect x="430" y="530" width="90" height="62" rx="6" fill={dark ? "#555" : "#3f6a4a"} stroke={K} strokeWidth="3" />
      <circle cx="475" cy="561" r="16" fill="#2a2a2a" stroke={K} strokeWidth="3" />
      {!dark && <circle className="bk-gen" cx="475" cy="561" r="6" fill="#ffd23f" />}
      {Array.from({ length: drums }, (_, i) => <rect key={"d" + i} x={530 + (i % 4) * 24} y={560 - Math.floor(i / 4) * 34} width="20" height="32" rx="3" fill="#e8504f" stroke={K} strokeWidth="2" />)}
      <text x="430" y="522" fontSize="13" fontWeight="900" fill={K}>필터 {g.filterLife}일</text>
      {/* 재배실 */}
      {[680, 760, 840].map((x) => (
        <g key={x} opacity={g.built.hydro ? 1 : 0.45}>
          <rect x={x} y="530" width="60" height="62" fill="none" stroke={K} strokeWidth="3" />
          {[540, 562].map((y) => <rect key={y} x={x} y={y} width="60" height="5" fill="#7b6a5a" />)}
          {g.built.hydro ? [0, 1, 2].map((k) => <path key={k} d={`M${x + 10 + k * 18} 540 q-6 -10 0 -16 q6 6 0 16`} fill="#5fbf4a" stroke={K} strokeWidth="1.5" />) : null}
        </g>
      ))}
      {g.built.purifier ? <g><rect x="900" y="525" width="22" height="64" rx="8" fill="#9fd8f0" stroke={K} strokeWidth="3" /><text x="896" y="520" fontSize="16">💧</text></g> : null}
      {/* 사람들 (거실·작업실에 나눠 섬) */}
      {ms.map((id, i) => {
        const inWork = i % 3 === 2;
        const x = inWork ? 560 + i * 40 : 460 + i * 92;
        const y = inWork ? 205 + RH - 22 - 104 : 345 + RH - 22 - 112;
        const p = g.people[id];
        const st = p.infected >= 0 ? "☣️" : p.injured > 0 ? "🩸" : p.starve > 0 ? "😣" : p.hp < 40 ? "💦" : "";
        return (
          <g key={id} className={`bk-mem-sp b${i % 3}`} onClick={() => onPerson?.(id)} style={{ cursor: onPerson ? "pointer" : "default" }}>
            <ellipse cx={x + 22} cy={y + 110} rx="22" ry="5" fill="#000" opacity=".25" />
            <image href={sprites[id]} x={x} y={y} width="44" height="110" />
            {id === g.player && <g><rect x={x + 6} y={y - 22} width="32" height="18" rx="4" fill="#ff3d6e" stroke={K} strokeWidth="2" /><text x={x + 22} y={y - 8} fontSize="12" fontWeight="900" fill="#fff" textAnchor="middle">나</text></g>}
            {st && <text x={x + 36} y={y + 8} fontSize="18">{st}</text>}
          </g>
        );
      })}
      {/* 밤·정전 */}
      {night && <rect x="0" y="0" width="1000" height="640" fill="#0c1430" opacity=".42" pointerEvents="none" />}
      {dark && <rect x="54" y="192" width="892" height="436" fill="#c0102a" opacity=".18" pointerEvents="none" />}
    </svg>
  );
}
