"use client";
// 웹툰 보기: 에피소드를 세로로 내려 읽는 컷 묶음 + 끝에 선택지
import { useEffect, useMemo, useRef, useState } from "react";
import { portraitSVG, type Expr } from "@/game/bunker/portrait";
import { CHARS, type CharId } from "@/game/bunker/data";
import { choiceOff, type Choice, type Episode, type G, type Panel, type SceneKind } from "@/game/bunker/state";

const K = "#171515";
const tone = `<defs><pattern id="tn" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.1" fill="rgba(0,0,0,.25)"/></pattern><pattern id="tnw" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.1" fill="rgba(255,255,255,.18)"/></pattern></defs>`;

function skyline(fill: string, y = 150): string {
  let d = `M0 230 L0 ${y}`;
  let x = 0;
  const hs = [40, 70, 30, 90, 55, 110, 45, 80, 35, 100, 60, 75];
  for (let i = 0; i < hs.length; i++) { const w = 34; d += ` L${x} ${y - hs[i]} L${x + w * 0.8} ${y - hs[i] + (i % 3 === 0 ? 12 : 0)} L${x + w} ${y - hs[i]} L${x + w} ${y}`; x += w; }
  d += ` L400 ${y} L400 230 Z`;
  return `<path d="${d}" fill="${fill}" stroke="${K}" stroke-width="2.5"/>`;
}

export function vignette(k: SceneKind): string {
  const S = (inner: string, bg: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice">${tone}<rect width="400" height="230" fill="${bg}"/>${inner}</svg>`;
  switch (k) {
    case "door": return S(`<rect width="400" height="230" fill="url(#tn)"/><circle cx="200" cy="118" r="92" fill="#7d8790" stroke="${K}" stroke-width="4"/><circle cx="200" cy="118" r="72" fill="#929ca4" stroke="${K}" stroke-width="3"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<circle cx="${200 + Math.cos(i * 0.785) * 82}" cy="${118 + Math.sin(i * 0.785) * 82}" r="5" fill="#c9b27a" stroke="${K}" stroke-width="2"/>`).join("")}<circle cx="200" cy="118" r="20" fill="#c9b27a" stroke="${K}" stroke-width="3"/><path d="M200 118 L250 90 M200 118 L150 90 M200 118 L200 172" stroke="${K}" stroke-width="7" stroke-linecap="round"/><path d="M262 60 L300 30" stroke="#fff" stroke-width="5" opacity=".6"/>`, "#5f686e");
    case "horde": return S(`<circle cx="300" cy="60" r="38" fill="#f3efe0" stroke="${K}" stroke-width="3"/>${skyline("#2a2f3d", 170)}${Array.from({ length: 14 }, (_, i) => { const x = 20 + i * 28 + (i % 3) * 6, y = 190 + (i % 2) * 10; return `<path d="M${x} ${y} q-8 -20 0 -44 q8 -10 16 0 q8 24 0 44 Z" fill="#101218" stroke="${K}" stroke-width="2"/><circle cx="${x + 5}" cy="${y - 34}" r="2.2" fill="#ff3b2f"/><circle cx="${x + 11}" cy="${y - 34}" r="2.2" fill="#ff3b2f"/>`; }).join("")}<rect width="400" height="230" fill="url(#tnw)"/>`, "#2b3352");
    case "spore": return S(`${skyline("#5d605b", 190)}${Array.from({ length: 70 }, (_, i) => `<circle cx="${(i * 53) % 400}" cy="${(i * 37) % 200}" r="${1.5 + (i % 4)}" fill="#e8e8e2" opacity="${0.3 + (i % 5) * 0.12}"/>`).join("")}<rect width="400" height="230" fill="url(#tnw)"/>`, "#7d807a");
    case "city": return S(`<rect width="400" height="230" fill="url(#tn)"/>${skyline("#8f857a", 200)}<path d="M40 200 L120 130 L150 140 L190 90 L210 200 Z" fill="#a99c8c" stroke="${K}" stroke-width="3"/><rect x="230" y="70" width="90" height="34" fill="#e8364f" stroke="${K}" stroke-width="3" transform="rotate(8 275 87)"/><text x="244" y="96" font-size="20" font-weight="900" fill="#fff" transform="rotate(8 275 87)">MART</text><path d="M0 214 L400 206" stroke="${K}" stroke-width="3"/>`, "#e7b48e");
    case "raid": return S(`<rect width="400" height="230" fill="url(#tn)"/><path d="M60 180 L60 130 L150 130 L170 100 L230 100 L240 130 L260 180 Z" fill="#e0a12a" stroke="${K}" stroke-width="3.5"/><path d="M230 104 L300 40 L360 60 L340 76 L300 66 L252 118" fill="#e0a12a" stroke="${K}" stroke-width="3.5"/><path d="M340 60 L380 100 L350 112" fill="#5d5d5d" stroke="${K}" stroke-width="3"/><circle cx="100" cy="190" r="20" fill="#333" stroke="${K}" stroke-width="3"/><circle cx="220" cy="190" r="20" fill="#333" stroke="${K}" stroke-width="3"/><path d="M60 150 L0 120 L0 190 Z" fill="#fff8b0" opacity=".7"/><rect x="180" y="110" width="40" height="18" fill="#a8d8f0" stroke="${K}" stroke-width="2"/>`, "#3a3030");
    case "radio": return S(`<rect x="110" y="80" width="180" height="110" rx="10" fill="#6a5a45" stroke="${K}" stroke-width="4"/><circle cx="160" cy="135" r="30" fill="#2c2620" stroke="${K}" stroke-width="3"/><circle cx="160" cy="135" r="30" fill="url(#tnw)"/><rect x="205" y="110" width="66" height="22" fill="#ffcf3a" stroke="${K}" stroke-width="2.5"/><circle cx="222" cy="160" r="9" fill="#ccc" stroke="${K}" stroke-width="2"/><circle cx="254" cy="160" r="9" fill="#ccc" stroke="${K}" stroke-width="2"/><path d="M270 80 L320 10" stroke="${K}" stroke-width="4"/>${[30, 55, 80].map((r) => `<path d="M${320 - r * 0.6} ${10 + r * 0.8} A${r} ${r} 0 0 1 ${320 + r * 0.8} ${10 + r * 0.6}" fill="none" stroke="#7ff0d8" stroke-width="3"/>`).join("")}`, "#173a3e");
    case "storage": return S(`<rect width="400" height="230" fill="url(#tn)"/>${[40, 100, 160].map((y) => `<rect x="30" y="${y}" width="340" height="8" fill="#6b6155" stroke="${K}" stroke-width="2.5"/>`).join("")}${[[60, 22], [100, 22], [300, 82], [200, 142]].map(([x, y]) => `<rect x="${x}" y="${y}" width="30" height="18" fill="#c9463d" stroke="${K}" stroke-width="2"/>`).join("")}<text x="210" y="80" font-size="28" fill="${K}" font-weight="900">텅…</text>`, "#a39886");
    case "vent": return S(`<rect x="90" y="40" width="220" height="150" fill="#5d6366" stroke="${K}" stroke-width="4"/>${Array.from({ length: 7 }, (_, i) => `<rect x="100" y="${52 + i * 19}" width="200" height="9" fill="#2b2e30" stroke="${K}" stroke-width="2"/>`).join("")}<ellipse cx="180" cy="118" rx="7" ry="5" fill="#fff"/><ellipse cx="216" cy="118" rx="7" ry="5" fill="#fff"/><circle cx="181" cy="118" r="3" fill="${K}"/><circle cx="217" cy="118" r="3" fill="${K}"/>`, "#2a2a2a");
    case "generator": return S(`<rect x="100" y="80" width="200" height="110" fill="#4e6a52" stroke="${K}" stroke-width="4"/><rect x="100" y="80" width="200" height="110" fill="url(#tn)"/><circle cx="150" cy="135" r="28" fill="#6c7478" stroke="${K}" stroke-width="3"/><rect x="210" y="105" width="70" height="30" fill="#222" stroke="${K}" stroke-width="2.5"/><text x="218" y="128" font-size="20" fill="#ff3b2f" font-weight="900">0%</text><path d="M300 100 L360 60" stroke="${K}" stroke-width="5"/>`, "#2a1414");
    case "lab": return S(`<rect width="400" height="230" fill="url(#tn)"/><path d="M60 200 L90 120 L90 60 L130 60 L130 120 L160 200 Z" fill="#b7f0c7" stroke="${K}" stroke-width="3.5"/><path d="M70 180 L150 180 L160 200 L60 200 Z" fill="#5fd38a"/><circle cx="290" cy="110" r="56" fill="#ffd23f" stroke="${K}" stroke-width="4"/><path d="M290 110 m-8 -40 a40 40 0 0 1 16 0 M260 130 a40 40 0 0 1 -8 -14 M320 130 a40 40 0 0 0 8 -14" stroke="${K}" stroke-width="7" fill="none"/><circle cx="290" cy="110" r="10" fill="${K}"/>`, "#d6e8d2");
    case "factory": return S(`<rect width="400" height="230" fill="url(#tn)"/><path d="M20 210 L20 120 L80 90 L80 120 L140 90 L140 120 L200 90 L200 210 Z" fill="#8a6a52" stroke="${K}" stroke-width="3.5"/><rect x="240" y="40" width="26" height="170" fill="#6c5a4c" stroke="${K}" stroke-width="3"/><rect x="290" y="70" width="22" height="140" fill="#6c5a4c" stroke="${K}" stroke-width="3"/><path d="M253 40 q20 -30 50 -20 q20 -20 40 0" fill="none" stroke="#555" stroke-width="10" opacity=".5"/>`, "#e9a55c");
    case "farm": return S(`<rect width="400" height="230" fill="url(#tn)"/>${[30, 150, 270].map((x) => `<path d="M${x} 200 L${x} 140 A50 50 0 0 1 ${x + 100} 140 L${x + 100} 200 Z" fill="rgba(240,250,255,.6)" stroke="${K}" stroke-width="3"/><path d="M${x + 50} 90 L${x + 50} 200" stroke="${K}" stroke-width="1.5"/>`).join("")}<path d="M0 205 L400 205" stroke="${K}" stroke-width="3"/><path d="M200 160 q30 -40 60 -10" fill="none" stroke="#fff" stroke-width="4"/>`, "#cfe0a0");
    case "armory": return S(`<rect width="400" height="230" fill="url(#tn)"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 50} 200 L${i * 50} 120" stroke="${K}" stroke-width="4"/>`).join("")}${[130, 150, 170].map((y) => `<path d="M0 ${y} ${Array.from({ length: 20 }, (_, i) => `L${i * 20 + 10} ${y + (i % 2 ? -6 : 6)}`).join(" ")}" fill="none" stroke="${K}" stroke-width="2"/>`).join("")}<circle cx="320" cy="60" r="18" fill="#ff3b2f" stroke="${K}" stroke-width="3"/><circle cx="320" cy="60" r="34" fill="#ff3b2f" opacity=".25"/>`, "#9aa07a");
    case "port": return S(`<rect width="400" height="230" fill="url(#tn)"/><path d="M0 180 L400 180 L400 230 L0 230 Z" fill="#4d90b8" stroke="${K}" stroke-width="3"/><path d="M40 180 L70 140 L300 140 L330 180 Z" fill="#b8432f" stroke="${K}" stroke-width="3.5"/><rect x="200" y="100" width="70" height="40" fill="#e8e4d8" stroke="${K}" stroke-width="3"/><path d="M330 180 L330 30 L250 30 L250 44" fill="none" stroke="${K}" stroke-width="6"/><path d="M250 44 L250 90" stroke="${K}" stroke-width="2"/>`, "#a8d0e4");
    case "moon": return S(`<circle cx="290" cy="70" r="40" fill="#f3efe0" stroke="${K}" stroke-width="3"/><circle cx="276" cy="62" r="8" fill="#d8d2be"/>${skyline("#1a1f33", 180)}<rect x="160" y="185" width="80" height="16" fill="#6e7a80" stroke="${K}" stroke-width="3"/><rect width="400" height="230" fill="url(#tnw)"/>`, "#232b4a");
    case "table": return S(`<rect width="400" height="230" fill="url(#tn)"/><ellipse cx="200" cy="160" rx="170" ry="44" fill="#9a6b3f" stroke="${K}" stroke-width="4"/><ellipse cx="200" cy="150" rx="30" ry="12" fill="#fff" stroke="${K}" stroke-width="3"/>`, "#e8c9a0");
    case "key": return S(`<circle cx="200" cy="115" r="80" fill="#ffd23f" opacity=".25"/><circle cx="150" cy="115" r="38" fill="none" stroke="#e8c44a" stroke-width="14"/><circle cx="150" cy="115" r="38" fill="none" stroke="${K}" stroke-width="3"/><rect x="186" y="106" width="150" height="18" fill="#e8c44a" stroke="${K}" stroke-width="3"/><rect x="300" y="124" width="14" height="24" fill="#e8c44a" stroke="${K}" stroke-width="3"/><rect x="270" y="124" width="12" height="18" fill="#e8c44a" stroke="${K}" stroke-width="3"/>`, "#141414");
  }
}

export function Portrait({ id, ex }: { id: CharId; ex?: Expr }) {
  const html = useMemo(() => portraitSVG(id, ex || "neutral"), [id, ex]);
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}

function shout(text: string) { return /!|！/.test(text) && text.length < 34; }

function PanelView({ p, i, player }: { p: Panel; i: number; player: CharId }) {
  switch (p.k) {
    case "title": return <div className="bk-eptitle"><div className="ep">EPISODE</div><h2>{p.text}</h2>{p.sub && <p>{p.sub}</p>}</div>;
    case "narr": return <div className={`bk-pnl ${p.bg ? "bg-" + p.bg : "bg-white"} ${i % 3 === 1 ? "bleed" : ""}`}><div className="bk-narr"><span className="cap">{p.text}</span></div></div>;
    case "talk": {
      const right = (i % 2 === 0) !== (p.who === player);
      const side = right ? "r" : "l";
      const bubbleSide = right ? "l" : "r";
      const cls = p.think ? "think" : shout(p.text) ? "shout" : "";
      return (
        <div className={`bk-pnl talk bg-${p.bg || (p.think ? "white" : "bunker")} ${i % 4 === 3 ? "bleed" : ""}`}>
          <div className={`art ${side} ${right ? "flip" : ""} ${p.think ? "small" : ""}`}><Portrait id={p.who} ex={p.ex} /></div>
          <div className={`bk-say ${bubbleSide} ${cls}`}>{p.text}</div>
          <div className={`bk-who ${side}`}>{CHARS[p.who].name}</div>
        </div>
      );
    }
    case "duo": return (
      <div className={`bk-pnl duo bg-${p.bg || "bunker"}`}>
        <div className={`art d1 ${p.who === "b" ? "dim" : ""}`}><Portrait id={p.a} ex={p.ea} /></div>
        <div className={`art d2 ${p.who === "a" ? "dim" : ""}`}><Portrait id={p.b} ex={p.eb} /></div>
        {p.text && <div className={`bk-say ${p.who === "a" ? "l" : "r"}`} style={{ maxWidth: "54%" }}>{p.text}</div>}
      </div>
    );
    case "sfx": return <div className={`bk-pnl sfx bleed bg-${p.bg || "speed"}`}><div className="bk-sfxt">{p.text}</div>{p.sub && <div className="bk-sfxs">{p.sub}</div>}</div>;
    case "scene": return <div className="bk-pnl scene bk-scene"><div dangerouslySetInnerHTML={{ __html: vignette(p.scene) }} />{p.text && <div className="bk-cap">{p.text}</div>}</div>;
    case "stat": return <div className={`bk-statp ${p.tone || ""}`}>{p.lines.map((l, k) => <div key={k}>{l}</div>)}</div>;
  }
}

export default function Comic({ g, ep, idx, total, onChoose, onNext }: {
  g: G; ep: Episode; idx: number; total: number;
  onChoose: (c: Choice) => Panel[]; onNext: () => void;
}) {
  const [extra, setExtra] = useState<Panel[] | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.scrollTo({ top: 0 }); }, [ep]);
  useEffect(() => { if (extra && ref.current) ref.current.scrollTo({ top: ref.current.scrollHeight }); }, [extra]);
  const m = ep.title.match(/^EP\.(\d+)\s+(.*)$/);
  return (
    <div className="bk-comic" ref={ref}>
      <div className="bk-strip">
        <div className="bk-ephead">
          <h3>{ep.title}</h3>
          {ep.tag && <span className="tag">{ep.tag}</span>}
          <span className="cnt">{idx + 1}/{total}</span>
        </div>
        {m && <div className="bk-eptitle"><div className="ep">EP. {m[1]}</div><h2>{m[2]}</h2></div>}
        {ep.panels.map((p, i) => <PanelView key={i} p={p} i={i} player={g.player} />)}
        {extra && extra.map((p, i) => <PanelView key={"x" + i} p={p} i={i + 1} player={g.player} />)}
        {ep.choices && !extra ? (
          <div className="bk-choices">
            <div className="lead">— 어떻게 할까? —</div>
            {ep.choices.map((c, i) => {
              const off = choiceOff(g, c);
              return (
                <button key={i} className="bk-ch" disabled={!!off} onClick={() => setExtra(onChoose(c))}>
                  {c.label}
                  {(c.sub || off) && <small>{off ? `🔒 ${off}` : c.sub}</small>}
                </button>
              );
            })}
          </div>
        ) : (
          <button className="bk-btn pri big bk-next" onClick={() => { setExtra(null); onNext(); }}>{idx + 1 < total ? "다음 화 ▶" : "계속 ▶"}</button>
        )}
      </div>
    </div>
  );
}
