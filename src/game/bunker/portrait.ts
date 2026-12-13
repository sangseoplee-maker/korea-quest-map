// 웹툰풍 캐릭터 그림 (SVG 문자열 생성) — 특정 작품 캐릭터가 아닌, 이 게임을 위해 새로 그린 인물들
// 흉상: viewBox 0 0 200 240 / 전신 스프라이트: viewBox 0 0 100 250

export type PId =
  | "taesan" | "marco" | "doyun" | "eunbi" | "harin" | "miran"
  | "malsun" | "jun" | "mujeok" | "namgung" | "sera";
export type Expr = "neutral" | "smile" | "angry" | "shock" | "sad" | "sly" | "hurt";

type Face = "m" | "f" | "kid" | "old" | "heavy";
type Hair =
  | "crop" | "curly" | "sidepart" | "wavy" | "straight" | "bob"
  | "perm" | "messy" | "buzz" | "slick" | "bun";
type EyeT = "round" | "sharp" | "narrow" | "tired" | "soft";
type Cloth =
  | "fire" | "peacoat" | "hoodie" | "blazer" | "furcoat" | "trench"
  | "vest" | "workvest" | "robe" | "labcoat" | "kidhoodie";
type Acc =
  | "glasses" | "thinglasses" | "earring" | "stubble" | "beard" | "scar"
  | "bandaid" | "wrinkle" | "mole" | "badge" | "lips" | "necklace" | "dirt";

export interface Look {
  face: Face;
  skin: string; shade: string;
  hair: Hair; hc: string; hs: string; hl: string;
  eye: EyeT; iris: string; brow: number;
  cloth: Cloth; c1: string; c2: string; c3: string; c4?: string;
  acc: Acc[];
}

const INK = "#171515";

export const LOOKS: Record<PId, Look> = {
  taesan: { face: "m", skin: "#efc9a8", shade: "#d49f7e", hair: "crop", hc: "#1d1d24", hs: "#0b0b10", hl: "#4a4f63", eye: "sharp", iris: "#3b2a22", brow: 4, cloth: "fire", c1: "#243049", c2: "#e9c43a", c3: "#2b2b33", acc: ["stubble", "scar"] },
  marco: { face: "heavy", skin: "#b07a52", shade: "#8b5a38", hair: "curly", hc: "#1f1714", hs: "#0e0a08", hl: "#4d3a30", eye: "soft", iris: "#2e1c12", brow: 4, cloth: "peacoat", c1: "#1f2b3d", c2: "#e8dcc4", c3: "#2a2a30", acc: ["beard"] },
  doyun: { face: "m", skin: "#f3d4b8", shade: "#d9ab8b", hair: "sidepart", hc: "#22222b", hs: "#101016", hl: "#5a6078", eye: "sharp", iris: "#2a2622", brow: 2.6, cloth: "hoodie", c1: "#6d727c", c2: "#4b4f57", c3: "#30333a", acc: ["glasses"] },
  eunbi: { face: "f", skin: "#f6d8c2", shade: "#e0ad94", hair: "wavy", hc: "#8a6a55", hs: "#5c4334", hl: "#c9a68b", eye: "sharp", iris: "#7a4a2a", brow: 2.2, cloth: "blazer", c1: "#1d1b22", c2: "#f4f1ec", c3: "#1d1b22", acc: ["earring", "mole", "lips", "necklace"] },
  harin: { face: "f", skin: "#f8e0cf", shade: "#e7b7a0", hair: "straight", hc: "#141218", hs: "#050407", hl: "#4b4d63", eye: "round", iris: "#3a2a28", brow: 2.2, cloth: "furcoat", c1: "#c9a789", c2: "#f7f3ee", c3: "#7a5d4a", acc: ["lips"] },
  miran: { face: "f", skin: "#f1cfb4", shade: "#d9a688", hair: "bob", hc: "#2c1f1b", hs: "#160e0c", hl: "#6b4d40", eye: "round", iris: "#3c2a20", brow: 2.8, cloth: "trench", c1: "#c4a46f", c2: "#8c7148", c3: "#3a3a40", acc: ["badge"] },
  malsun: { face: "old", skin: "#e9c09e", shade: "#c99474", hair: "perm", hc: "#b9b6b2", hs: "#8d8a87", hl: "#e6e3df", eye: "soft", iris: "#3a2a20", brow: 2.4, cloth: "vest", c1: "#d9708c", c2: "#7b5aa6", c3: "#5b5068", c4: "#fff2a8", acc: ["wrinkle"] },
  jun: { face: "kid", skin: "#f7dcc6", shade: "#e3b39a", hair: "messy", hc: "#2a2220", hs: "#120e0d", hl: "#6a564c", eye: "round", iris: "#3e2c22", brow: 2.4, cloth: "kidhoodie", c1: "#e2843a", c2: "#f3f0e8", c3: "#3d4a66", acc: ["bandaid", "dirt"] },
  mujeok: { face: "heavy", skin: "#d9ab86", shade: "#b17f5c", hair: "buzz", hc: "#2a2a2a", hs: "#141414", hl: "#555", eye: "tired", iris: "#2a1e18", brow: 4.4, cloth: "workvest", c1: "#ef7a22", c2: "#1f1f22", c3: "#3a3d44", acc: ["scar", "stubble"] },
  namgung: { face: "m", skin: "#f1dccb", shade: "#d3b19a", hair: "slick", hc: "#1a1a1f", hs: "#08080a", hl: "#55586a", eye: "narrow", iris: "#5a1d1d", brow: 2, cloth: "robe", c1: "#f2efe8", c2: "#c9a443", c3: "#d9d4c8", acc: [] },
  sera: { face: "f", skin: "#f7ddd0", shade: "#e2b2a2", hair: "bun", hc: "#3a2a2e", hs: "#1c1215", hl: "#7a5e66", eye: "round", iris: "#4a3a3a", brow: 2, cloth: "labcoat", c1: "#f6f7f8", c2: "#7ea3c9", c3: "#3b3f4a", acc: ["thinglasses", "badge", "lips"] },
};

/* ---------- 얼굴 모양 ---------- */
function facePath(f: Face): string {
  switch (f) {
    case "f": return "M64 92 C64 120 73 142 92 162 Q100 169 108 162 C127 142 136 120 136 92 C136 60 120 45 100 45 C80 45 64 60 64 92 Z";
    case "kid": return "M60 100 C60 132 76 154 100 159 C124 154 140 132 140 100 C140 64 122 50 100 50 C78 50 60 64 60 100 Z";
    case "old": return "M63 94 C63 124 72 146 92 160 Q100 166 108 160 C128 146 137 124 137 94 C137 60 120 46 100 46 C80 46 63 60 63 94 Z";
    case "heavy": return "M59 92 C59 124 66 146 84 160 Q100 170 116 160 C134 146 141 124 141 92 C141 58 122 43 100 43 C78 43 59 58 59 92 Z";
    default: return "M62 92 C62 122 71 144 90 164 Q100 173 110 164 C129 144 138 122 138 92 C138 58 121 44 100 44 C79 44 62 58 62 92 Z";
  }
}

function eyeY(f: Face) { return f === "kid" ? 112 : 106; }

/* ---------- 머리카락 ---------- */
interface HairParts { dim?: boolean; back?: string; front: string; strands: string[]; shine?: string; extra?: (l: Look) => string }

function circles(list: [number, number, number][], fill: string, stroke: string): string {
  return list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`).join("");
}

const HAIR: Record<Hair, HairParts> = {
  crop: {
    front: "M58 98 C54 72 58 52 70 44 L67 33 L80 38 L83 25 L96 33 L104 21 L112 33 L125 27 L124 40 L139 39 L134 50 C144 60 146 78 142 98 L137 82 C134 74 130 70 124 68 L118 75 L112 64 L104 73 L96 62 L88 71 L80 64 L74 75 L66 70 L62 84 Z",
    strands: ["M84 30 L88 50", "M104 26 L104 46", "M120 32 L116 50", "M70 50 L76 62", "M134 56 L128 64"],
    shine: "M76 46 Q100 34 128 46 L126 50 Q100 40 78 50 Z",
  },
  curly: {
    front: "M58 94 C56 50 78 34 100 34 C124 34 144 50 142 94 L132 76 C114 66 86 66 68 76 Z",
    strands: [],
    extra: (l) => circles([[62, 84, 11], [64, 64, 13], [76, 48, 14], [93, 38, 14], [110, 37, 14], [126, 45, 14], [138, 62, 13], [139, 83, 11], [72, 72, 9], [128, 72, 9], [100, 60, 10], [84, 60, 10], [116, 60, 10]], l.hc, INK),
  },
  sidepart: {
    front: "M60 100 C56 66 70 40 100 38 C128 38 144 58 142 96 L138 80 C136 72 132 66 126 62 C120 76 104 84 82 82 C92 77 98 71 100 64 C90 73 76 78 63 80 Z",
    strands: ["M100 42 C96 52 90 63 84 73", "M116 44 C112 58 104 70 92 79", "M128 52 C126 60 122 66 118 71", "M84 44 C78 52 72 62 68 74"],
    shine: "M78 52 Q100 42 124 50 L122 54 Q100 47 80 56 Z",
  },
  wavy: {
    back: "M58 78 C44 120 40 170 48 206 Q60 214 72 204 Q64 186 74 170 L74 120 L126 120 L126 170 Q136 186 128 204 Q140 214 152 206 C160 170 156 120 142 78 Z",
    front: "M60 106 C53 64 72 37 102 37 C131 37 149 62 141 110 C137 93 132 81 124 71 C120 84 110 92 95 94 C103 85 107 77 107 69 C97 81 81 89 66 91 C64 96 62 101 60 106 Z",
    strands: ["M104 41 C100 56 94 70 84 82", "M120 46 C118 58 114 70 108 80", "M80 48 C74 60 70 72 68 84", "M134 60 C136 70 138 80 139 92"],
    shine: "M74 54 Q100 40 128 52 L126 57 Q100 46 76 59 Z",
    extra: (l) => `<path d="M62 94 C56 122 58 146 66 166 C60 180 66 190 70 196 C70 176 72 156 70 136 C68 120 68 108 70 98 Z" fill="${l.hc}" stroke="${INK}" stroke-width="2"/><path d="M138 94 C144 122 142 146 134 166 C140 180 134 190 130 196 C130 176 128 156 130 136 C132 120 132 108 130 98 Z" fill="${l.hc}" stroke="${INK}" stroke-width="2"/>`,
  },
  straight: {
    back: "M58 78 C49 130 47 190 52 238 L80 238 L74 120 L126 120 L120 238 L148 238 C153 190 151 130 142 78 Z",
    front: "M60 104 C56 60 74 37 100 37 C126 37 144 60 140 104 L136 90 L128 86 L120 91 L110 86 L100 91 L90 86 L80 91 L71 86 L64 91 Z",
    strands: ["M90 42 L86 84", "M104 40 L104 86", "M118 43 L122 84", "M76 52 L72 86", "M130 54 L132 86"],
    shine: "M72 56 Q100 42 128 56 L127 61 Q100 49 73 61 Z",
    extra: (l) => `<path d="M63 90 L59 160 L73 162 L73 96 Z" fill="${l.hc}" stroke="${INK}" stroke-width="2"/><path d="M137 90 L141 160 L127 162 L127 96 Z" fill="${l.hc}" stroke="${INK}" stroke-width="2"/>`,
  },
  bob: {
    back: "M56 82 C48 118 50 148 60 162 L140 162 C150 148 152 118 144 82 Z",
    front: "M58 110 C51 64 72 37 100 37 C128 37 149 64 142 110 C140 96 136 84 128 74 C116 81 100 83 85 78 C79 87 70 93 62 97 Z",
    strands: ["M96 41 C92 56 88 68 84 78", "M112 42 C114 56 120 66 128 74", "M78 50 C72 62 66 76 64 92"],
    shine: "M74 54 Q100 41 128 54 L126 59 Q100 47 76 59 Z",
    extra: (l) => `<path d="M62 92 C59 122 63 148 76 162 C70 140 70 118 72 100 Z" fill="${l.hc}" stroke="${INK}" stroke-width="2"/><path d="M138 92 C141 122 137 148 124 162 C130 140 130 118 128 100 Z" fill="${l.hc}" stroke="${INK}" stroke-width="2"/>`,
  },
  perm: {
    front: "M60 92 C58 54 78 38 100 38 C122 38 142 54 140 92 L132 78 C116 70 84 70 68 78 Z",
    strands: [],
    extra: (l) => circles([[62, 90, 9], [62, 74, 10], [68, 58, 10], [80, 46, 10], [94, 40, 10], [108, 40, 10], [121, 45, 10], [132, 56, 10], [138, 72, 10], [139, 88, 9], [74, 70, 8], [90, 58, 8], [106, 58, 8], [122, 66, 8], [86, 70, 7], [114, 70, 7]], l.hc, "#5b5753"),
  },
  messy: {
    front: "M58 106 C52 66 72 44 100 44 C128 44 148 66 142 106 L136 90 L131 99 L126 82 L117 93 L110 78 L101 91 L92 76 L85 90 L78 80 L71 95 L64 86 Z",
    strands: ["M96 48 L92 32 L104 44 L112 32 L110 48", "M80 54 L78 66", "M120 54 L124 68", "M100 52 L100 64"],
    shine: "M76 60 Q100 48 126 60 L124 64 Q100 54 78 65 Z",
  },
  buzz: {
    front: "M60 94 C56 56 76 38 100 38 C124 38 144 56 140 94 C134 76 120 64 100 64 C80 64 66 76 60 94 Z",
    dim: true,
    strands: [],
    extra: () => {
      let d = "";
      for (let i = 0; i < 46; i++) {
        const a = Math.PI * (1.08 + (i % 23) / 23 * 0.84);
        const r = 44 - Math.floor(i / 23) * 8;
        d += `<circle cx="${(100 + Math.cos(a) * r).toFixed(1)}" cy="${(92 + Math.sin(a) * r * 1.05).toFixed(1)}" r="0.9" fill="#0d0d0d"/>`;
      }
      return d;
    },
  },
  slick: {
    back: "M60 84 C52 120 54 162 62 184 L138 184 C146 162 148 120 140 84 Z",
    front: "M60 96 C56 57 76 37 100 37 C124 37 144 57 140 96 C136 76 128 62 112 58 C106 56 100 60 100 60 C100 60 94 56 88 58 C72 62 64 76 60 96 Z",
    strands: ["M88 58 C90 50 96 44 106 41", "M112 58 C116 50 122 46 131 48", "M74 66 C78 56 84 50 92 46", "M126 64 C132 58 136 56 140 60"],
    shine: "M78 50 Q100 40 124 48 L122 52 Q100 45 80 54 Z",
    extra: (l) => `<path d="M80 62 C72 80 74 98 80 112 C78 96 80 80 86 66" fill="none" stroke="${l.hc}" stroke-width="2.4"/><path d="M80 62 C72 80 74 98 80 112" fill="none" stroke="${INK}" stroke-width="1"/>`,
  },
  bun: {
    back: "M58 84 C52 112 56 134 66 146 L134 146 C144 134 148 112 142 84 Z",
    front: "M60 102 C53 60 74 37 100 37 C126 37 147 60 140 100 C138 86 134 76 126 68 C112 72 96 70 84 63 C80 76 72 89 62 99 Z",
    strands: ["M96 41 C92 50 88 56 84 63", "M112 41 C116 52 120 60 126 68", "M80 48 C74 60 68 76 64 92"],
    shine: "M74 52 Q100 40 128 52 L126 57 Q100 46 76 57 Z",
    extra: (l) => `<path d="M64 92 C59 114 61 134 69 150 C68 130 68 112 71 96 Z" fill="${l.hc}" stroke="${INK}" stroke-width="2"/>`,
  },
};

/* ---------- 눈·눈썹·입 ---------- */
function eye(l: Look, ex: Expr, pid: string, cx: number, cy: number, s: 1 | -1, fem: boolean): string {
  const kid = l.face === "kid";
  const k = (kid ? 1.22 : 1) * 1.22;
  let rot = 0;
  if (ex === "angry") rot = 9;
  if (ex === "sad" || ex === "hurt") rot = -7;
  const t = `translate(${cx} ${cy}) scale(${s * k} ${k}) rotate(${rot})`;
  let white = "M-11 1 Q-3 -8.5 10 -2 Q2 7 -11 1 Z";
  let lid = "M-12.5 2 Q-4 -9.5 11 -2";
  let irisR = 6.3;
  if (l.eye === "sharp") { white = "M-11 0 Q-3 -7 10 -1.5 Q2 5.5 -11 0 Z"; lid = "M-13 -0.5 Q-4 -8 11 -1.5"; irisR = 5.6; }
  if (l.eye === "narrow") { white = "M-11 0 Q0 -4.6 10 0 Q0 3.6 -11 0 Z"; lid = "M-12 0.8 Q-2 -6 11 0"; irisR = 4.2; }
  if (l.eye === "tired") { white = "M-11 0 Q-2 -6 10 -1 Q2 5 -11 0 Z"; lid = "M-13 -1.5 Q-2 -6 11 -2.5"; irisR = 5; }
  if (l.eye === "soft") { white = "M-10 1 Q-2 -6.5 9 -1 Q2 5.5 -10 1 Z"; lid = "M-11 1.5 Q-3 -7.5 10 -1"; irisR = 5.2; }
  if (ex === "shock") irisR *= 0.68;
  const close = ex === "smile" && (l.eye === "soft" || l.eye === "round");
  if (close || (l.eye === "narrow" && ex !== "angry" && ex !== "shock")) {
    // 웃어서 감은 눈 (초승달)
    return `<g transform="${t}"><path d="M-11 1.5 Q0 -7 10 0.5" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>${fem ? `<path d="M-11 1.5 L-14.5 -0.5" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>` : ""}</g>`;
  }
  const id = `${pid}-eye`;
  let g = `<g transform="${t}">`;
  g += `<clipPath id="${id}" clipPathUnits="userSpaceOnUse"><path d="${white}"/></clipPath>`;
  g += `<path d="${white}" fill="#fbfaf7"/>`;
  g += `<g clip-path="url(#${id})">`;
  g += `<circle cx="0" cy="0.6" r="${irisR}" fill="${l.iris}"/>`;
  g += `<circle cx="0" cy="1.4" r="${(irisR * 0.62).toFixed(2)}" fill="${l.iris}" opacity=".55" style="mix-blend-mode:screen"/>`;
  g += `<circle cx="0" cy="0.6" r="${(irisR * 0.48).toFixed(2)}" fill="#0c0a0a"/>`;
  g += `<path d="M-12 -9 L12 -9 L12 -1.6 Q0 -5.4 -12 -1.6 Z" fill="#1a1414" opacity=".55"/>`;
  if (ex !== "shock") {
    g += `<circle cx="${(irisR * 0.36).toFixed(2)}" cy="-1.8" r="${(irisR * 0.32).toFixed(2)}" fill="#fff"/>`;
    g += `<circle cx="${(-irisR * 0.4).toFixed(2)}" cy="2.6" r="${(irisR * 0.15).toFixed(2)}" fill="#fff"/>`;
  } else {
    g += `<circle cx="1" cy="-0.6" r="0.9" fill="#fff"/>`;
  }
  g += `</g>`;
  g += `<path d="${lid}" fill="none" stroke="${INK}" stroke-width="${l.eye === "soft" ? 2.4 : 3.2}" stroke-linecap="round"/>`;
  if (fem) g += `<path d="M-12.5 1 L-16 -1.6 M-11 -1.5 L-14 -4.8" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`;
  g += `<path d="M-8 ${l.eye === "narrow" ? 3 : 5} Q0 ${l.eye === "narrow" ? 4.5 : 7} 8 ${l.eye === "narrow" ? 2 : 3.6}" fill="none" stroke="${INK}" stroke-width="${ex === "smile" ? 1.6 : 0.9}" opacity=".75"/>`;
  if (l.eye !== "narrow") g += `<path d="M-8 -7.8 Q0 -11 9 -5.4" fill="none" stroke="${INK}" stroke-width="0.9" opacity=".7"/>`;
  if (l.eye === "tired") g += `<path d="M-7 8.5 Q0 10.5 7 7.5" fill="none" stroke="${INK}" stroke-width="0.8" opacity=".55"/>`;
  if (l.face === "old") g += `<path d="M-13 0 L-17.5 -2.5 M-13 2.5 L-17.5 3.4 M-12 4.6 L-16 7" stroke="${INK}" stroke-width="0.8" opacity=".6"/>`;
  g += `</g>`;
  return g;
}

function brow(l: Look, ex: Expr, cx: number, cy: number, s: 1 | -1): string {
  let d = "M-12 2 Q-2 -3.6 11 -0.6";
  if (ex === "angry") d = "M-12 -3.5 Q-1 -2.4 11 4.5";
  else if (ex === "sad" || ex === "hurt") d = "M-12 2.6 Q0 -1.5 11 -5.5";
  else if (ex === "shock") d = "M-12 -1 Q-2 -7 11 -4";
  else if (ex === "sly") d = s === 1 ? "M-12 0 Q-2 -5 11 -2.4" : "M-12 3 Q-2 -0.6 11 1.4";
  const w = l.brow;
  return `<g transform="translate(${cx} ${cy}) scale(${s} 1)"><path d="${d}" fill="none" stroke="${l.hs === "#8d8a87" ? "#6e6a66" : INK}" stroke-width="${w}" stroke-linecap="round"/></g>`;
}

function mouth(l: Look, ex: Expr): string {
  const y = l.face === "kid" ? 140 : 140;
  const lip = l.acc.includes("lips") ? "#c4535f" : INK;
  switch (ex) {
    case "smile":
      return `<path d="M89 ${y - 3} Q100 ${y + 7} 111 ${y - 3} Q100 ${y + 2} 89 ${y - 3} Z" fill="#7a2c2c" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M92 ${y - 1.5} Q100 ${y + 1.2} 108 ${y - 1.5}" fill="#fff" />`;
    case "angry":
      return `<path d="M90 ${y + 1} Q100 ${y - 5} 110 ${y + 1} L108 ${y + 4} Q100 ${y + 1} 92 ${y + 4} Z" fill="#5a1d1d" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M92 ${y} Q100 ${y - 3} 108 ${y}" fill="none" stroke="#fff" stroke-width="2"/>`;
    case "shock":
      return `<ellipse cx="100" cy="${y + 1}" rx="5" ry="6.5" fill="#4a1818" stroke="${INK}" stroke-width="1.8"/>`;
    case "sad":
      return `<path d="M91 ${y + 2} Q100 ${y - 3} 109 ${y + 2}" fill="none" stroke="${lip}" stroke-width="1.8" stroke-linecap="round"/>`;
    case "hurt":
      return `<path d="M90 ${y} L95 ${y - 2} L100 ${y + 1} L105 ${y - 2} L110 ${y}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
    case "sly":
      return `<path d="M90 ${y - 1} Q102 ${y + 4} 112 ${y - 5}" fill="none" stroke="${lip}" stroke-width="2" stroke-linecap="round"/>`;
    default:
      return `<path d="M92 ${y} Q100 ${y + 1.6} 108 ${y - 0.6}" fill="none" stroke="${lip}" stroke-width="1.8" stroke-linecap="round"/>${l.acc.includes("lips") ? `<path d="M94 ${y + 3} Q100 ${y + 5} 106 ${y + 3}" fill="none" stroke="#c4535f" stroke-width="1.2" opacity=".6"/>` : ""}`;
  }
}

/* ---------- 옷 ---------- */
function clothes(l: Look): string {
  const S = `stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"`;
  const shoulders = "M16 240 C20 204 44 188 82 178 L100 190 L118 178 C156 188 180 204 184 240 Z";
  const shadeR = `<path d="M118 178 C156 188 180 204 184 240 L132 240 C136 214 130 194 118 178 Z" fill="#000" opacity=".2"/>`;
  switch (l.cloth) {
    case "fire":
      return `<path d="${shoulders}" fill="${l.c1}" ${S}/><path d="M24 222 L176 222 L178 232 L22 232 Z" fill="${l.c2}" stroke="${INK}" stroke-width="1.6"/><path d="M26 226 L174 226" stroke="#d9dde3" stroke-width="2"/>${shadeR}<path d="M78 170 L72 198 L100 208 L128 198 L122 170 L100 182 Z" fill="${l.c3}" ${S}/><path d="M100 190 L100 240" stroke="${INK}" stroke-width="2"/>`;
    case "peacoat":
      return `<path d="${shoulders}" fill="${l.c1}" ${S}/><path d="M80 166 L80 190 Q100 200 120 190 L120 166 Q100 174 80 166 Z" fill="${l.c2}" ${S}/><path d="M84 176 L100 174 M84 184 L116 182" stroke="#b8ab92" stroke-width="1.2"/><path d="M80 190 L64 240 M120 190 L136 240" stroke="${INK}" stroke-width="2"/><path d="M80 190 L96 206 L80 214 Z M120 190 L104 206 L120 214 Z" fill="#17202e" ${S}/><circle cx="74" cy="226" r="3" fill="#c9b27a" stroke="${INK}"/><circle cx="126" cy="226" r="3" fill="#c9b27a" stroke="${INK}"/>${shadeR}`;
    case "hoodie":
    case "kidhoodie":
      return `<path d="${shoulders}" fill="${l.c1}" ${S}/><path d="M62 190 C70 166 130 166 138 190 C124 182 112 180 100 186 C88 180 76 182 62 190 Z" fill="${l.cloth === "kidhoodie" ? "#c46e2c" : l.c2}" ${S}/><path d="M92 190 L90 222 M108 190 L110 222" stroke="${l.cloth === "kidhoodie" ? l.c2 : "#d8dade"} " stroke-width="2.4"/><circle cx="90" cy="223" r="2.2" fill="#ddd" stroke="${INK}"/><circle cx="110" cy="223" r="2.2" fill="#ddd" stroke="${INK}"/>${shadeR}`;
    case "blazer":
      return `<path d="${shoulders}" fill="${l.c1}" ${S}/><path d="M82 178 L100 226 L118 178 L100 190 Z" fill="${l.c2}" ${S}/><path d="M82 178 L74 200 L96 222 Z M118 178 L126 200 L104 222 Z" fill="#2c2932" ${S}/><path d="M88 182 Q100 204 112 182" fill="none" stroke="#e0c066" stroke-width="1.4"/><circle cx="100" cy="203" r="2.6" fill="#f4e7a0" stroke="${INK}" stroke-width="1"/>${shadeR}`;
    case "furcoat": {
      let fur = "";
      for (let i = 0; i < 9; i++) { const x = 66 + i * 8.5; fur += `<circle cx="${x}" cy="${188 + Math.sin(i) * 3}" r="8" fill="${l.c2}" stroke="${INK}" stroke-width="1.6"/>`; }
      return `<path d="${shoulders}" fill="${l.c1}" ${S}/><path d="M100 196 L100 240" stroke="${INK}" stroke-width="1.6"/>${shadeR}${fur}`;
    }
    case "trench":
      return `<path d="${shoulders}" fill="${l.c1}" ${S}/><path d="M82 176 L66 206 L92 214 L100 192 Z M118 176 L134 206 L108 214 L100 192 Z" fill="${l.c2}" ${S}/><path d="M86 180 Q100 192 114 180 L112 196 Q100 204 88 196 Z" fill="#e9e6df" ${S}/><circle cx="84" cy="228" r="2.6" fill="#3d2b1a"/><circle cx="116" cy="228" r="2.6" fill="#3d2b1a"/>${shadeR}`;
    case "vest": {
      let dots = "";
      for (let i = 0; i < 16; i++) { const x = 34 + (i % 8) * 18 + (Math.floor(i / 8) % 2) * 9; const y = 206 + Math.floor(i / 8) * 18; if (x > 84 && x < 116) continue; dots += `<circle cx="${x}" cy="${y}" r="3.4" fill="${l.c4}" stroke="${INK}" stroke-width=".8"/><circle cx="${x}" cy="${y}" r="1.1" fill="#e2563c"/>`; }
      return `<path d="${shoulders}" fill="${l.c2}" ${S}/><path d="M22 240 C26 210 46 196 78 186 L92 240 Z M178 240 C174 210 154 196 122 186 L108 240 Z" fill="${l.c1}" ${S}/>${dots}<path d="M84 176 Q100 190 116 176 L112 190 Q100 198 88 190 Z" fill="#efe7d6" ${S}/>${shadeR}`;
    }
    case "workvest":
      return `<path d="M10 240 C14 200 40 182 80 172 L100 184 L120 172 C160 182 186 200 190 240 Z" fill="${l.c2}" ${S}/><path d="M30 240 C34 210 52 196 80 186 L90 240 Z M170 240 C166 210 148 196 120 186 L110 240 Z" fill="${l.c1}" ${S}/><path d="M38 220 L84 220 M116 220 L162 220" stroke="#e7e9ec" stroke-width="5"/><path d="M38 220 L84 220 M116 220 L162 220" stroke="${INK}" stroke-width="1" opacity=".4"/>${shadeR}`;
    case "robe":
      return `<path d="${shoulders}" fill="${l.c1}" ${S}/><path d="M80 162 L80 190 Q100 198 120 190 L120 162 Q100 170 80 162 Z" fill="${l.c3}" ${S}/><path d="M80 190 Q100 226 120 190" fill="none" stroke="${l.c2}" stroke-width="3"/><path d="M100 198 L100 240" stroke="${l.c2}" stroke-width="3"/><path d="M96 214 L104 214 M100 208 L100 222" stroke="${l.c2}" stroke-width="2.4"/>${shadeR}`;
    case "labcoat":
      return `<path d="${shoulders}" fill="${l.c1}" ${S}/><path d="M84 178 L100 214 L116 178 L100 190 Z" fill="${l.c2}" ${S}/><path d="M82 178 L70 214 L96 232 Z M118 178 L130 214 L104 232 Z" fill="#e6e9ec" ${S}/><path d="M92 186 L100 196 L108 186" fill="none" stroke="#2d4a6b" stroke-width="2"/>${shadeR}`;
  }
}

function accessories(l: Look): string {
  let s = "";
  const ey = eyeY(l.face);
  for (const a of l.acc) {
    if (a === "glasses") s += `<g fill="none" stroke="${INK}" stroke-width="2.8"><rect x="67" y="${ey - 10}" width="28" height="19" rx="4"/><rect x="105" y="${ey - 10}" width="28" height="19" rx="4"/><path d="M95 ${ey - 3} Q100 ${ey - 6} 105 ${ey - 3} M67 ${ey - 5} L60 ${ey - 7} M133 ${ey - 5} L140 ${ey - 7}"/></g><path d="M72 ${ey - 7} L80 ${ey - 7} M110 ${ey - 7} L118 ${ey - 7}" stroke="#fff" stroke-width="2" opacity=".8"/>`;
    if (a === "thinglasses") s += `<g fill="none" stroke="#6b5a5a" stroke-width="1.4"><ellipse cx="82" cy="${ey}" rx="14" ry="11"/><ellipse cx="118" cy="${ey}" rx="14" ry="11"/><path d="M96 ${ey - 2} Q100 ${ey - 5} 104 ${ey - 2}"/></g><path d="M74 ${ey - 6} L80 ${ey - 8} M110 ${ey - 6} L116 ${ey - 8}" stroke="#fff" stroke-width="1.6" opacity=".9"/>`;
    if (a === "earring") s += `<circle cx="62" cy="124" r="3.4" fill="#e8c95a" stroke="${INK}" stroke-width="1.2"/><circle cx="138" cy="124" r="3.4" fill="#e8c95a" stroke="${INK}" stroke-width="1.2"/>`;
    if (a === "mole") s += `<circle cx="113" cy="128" r="1.4" fill="#3a2a22"/>`;
    if (a === "stubble") { for (let i = 0; i < 40; i++) { const t = i / 40; const x = 78 + t * 44; const yy = 142 + Math.sin(t * Math.PI) * 18 + ((i * 7) % 5); s += `<circle cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r=".75" fill="#2a2222" opacity=".55"/>`; } }
    if (a === "beard") s += `<path d="M64 116 C66 142 80 164 100 170 C120 164 134 142 136 116 C130 132 122 142 113 146 Q100 138 87 146 C78 142 70 132 64 116 Z" fill="${l.hc}" stroke="${INK}" stroke-width="2"/><path d="M87 136 Q100 128 113 136 Q100 133 87 136 Z" fill="${l.hc}" stroke="${INK}" stroke-width="1.6"/>`;
    if (a === "scar") s += `<path d="M120 86 L130 112 M122 94 L127 92 M124 101 L129 99" stroke="#9d4a43" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
    if (a === "bandaid") s += `<g transform="rotate(-18 122 128)"><rect x="112" y="123" width="20" height="8" rx="3" fill="#f2c9a0" stroke="${INK}" stroke-width="1.3"/><rect x="119" y="123" width="6" height="8" fill="#e5b388"/></g>`;
    if (a === "dirt") s += `<path d="M74 128 q4 -2 7 1 M126 140 q3 2 6 0" stroke="#8a6a5a" stroke-width="1.6" fill="none" opacity=".6"/>`;
    if (a === "wrinkle") s += `<path d="M84 72 Q100 68 116 72 M88 78 Q100 75 112 78 M86 126 Q82 136 86 146 M114 126 Q118 136 114 146" fill="none" stroke="${INK}" stroke-width="1" opacity=".5"/>`;
    if (a === "badge") s += `<path d="M86 186 L94 214 M114 186 L106 214" stroke="#2d6fb3" stroke-width="2"/><rect x="90" y="212" width="20" height="16" rx="2" fill="#fff" stroke="${INK}" stroke-width="1.4"/><rect x="93" y="215" width="6" height="7" fill="#9bb4cf"/><path d="M101 217 L107 217 M101 221 L106 221" stroke="${INK}" stroke-width="1"/>`;
    if (a === "necklace") s += "";
  }
  return s;
}

let pidSeq = 0;

/** 흉상 초상화 (웹툰 컷용) */
export function portraitSVG(id: PId, ex: Expr = "neutral", opt: { bg?: string; noClothes?: boolean } = {}): string {
  const l = LOOKS[id];
  const pid = `p${id}${pidSeq++}`;
  const fem = l.face === "f";
  const fp = facePath(l.face);
  const H = HAIR[l.hair];
  const ey = eyeY(l.face);
  const ex1 = l.face === "kid" ? 80 : 82;
  const ex2 = l.face === "kid" ? 120 : 118;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240">`;
  s += `<defs><clipPath id="${pid}-f"><path d="${fp}"/></clipPath></defs>`;
  if (opt.bg) s += `<rect width="200" height="240" fill="${opt.bg}"/>`;
  // 뒷머리
  if (H.back) s += `<path d="${H.back}" fill="${l.hs}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
  // 목
  const neckW = l.face === "heavy" ? 20 : l.face === "kid" ? 11 : l.face === "f" ? 12 : 15;
  if (!opt.noClothes) s += `<path d="M${100 - neckW} 146 L${100 - neckW - 2} 186 L${100 + neckW + 2} 186 L${100 + neckW} 146 Z" fill="${l.skin}" stroke="${INK}" stroke-width="2.2"/>`;
  s += `<path d="M${100 - neckW} 150 Q100 ${l.face === "kid" ? 172 : 176} ${100 + neckW} 150 L${100 + neckW + 1} 172 Q100 182 ${100 - neckW - 1} 172 Z" fill="${l.shade}"/>`;
  if (!opt.noClothes) s += clothes(l);
  // 머리 전체를 살짝 좁혀 웹툰 비례로
  s += `<g transform="translate(100 0) scale(${l.face === "kid" ? 0.96 : 0.9} 1) translate(-100 0)">`;
  // 귀
  s += `<ellipse cx="${l.face === "kid" ? 60 : 62}" cy="${ey + 4}" rx="6.5" ry="11" fill="${l.skin}" stroke="${INK}" stroke-width="2"/><ellipse cx="${l.face === "kid" ? 140 : 138}" cy="${ey + 4}" rx="6.5" ry="11" fill="${l.skin}" stroke="${INK}" stroke-width="2"/>`;
  // 얼굴
  s += `<path d="${fp}" fill="${l.skin}"/>`;
  s += `<g clip-path="url(#${pid}-f)">`;
  s += `<path d="M126 60 C142 86 142 122 130 142 C123 152 114 160 104 166 L150 170 L150 60 Z" fill="${l.shade}" opacity=".9"/>`;
  s += `<path d="${H.front}" transform="translate(3 7)" fill="${l.shade}"/>`;
  if (ex === "angry" || ex === "hurt") s += `<path d="M60 40 L140 40 L140 ${ey - 12} Q100 ${ey - 22} 60 ${ey - 12} Z" fill="#3a2a5a" opacity=".22"/>`;
  if (ex === "shock") { for (let i = 0; i < 7; i++) s += `<path d="M${76 + i * 8} 56 L${74 + i * 8} 80" stroke="#3a3a6a" stroke-width="1.2" opacity=".5"/>`; }
  s += `</g>`;
  s += `<path d="${fp}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`;
  // 볼터치
  if (fem || l.face === "kid" || ex === "smile") {
    s += `<ellipse cx="78" cy="${ey + 17}" rx="9" ry="4" fill="#ef8a8a" opacity=".35"/><ellipse cx="122" cy="${ey + 17}" rx="9" ry="4" fill="#ef8a8a" opacity=".35"/>`;
    s += `<path d="M73 ${ey + 18} l3 -4 M78 ${ey + 18} l3 -4 M83 ${ey + 18} l3 -4 M117 ${ey + 18} l3 -4 M122 ${ey + 18} l3 -4 M127 ${ey + 18} l3 -4" stroke="#d86a6a" stroke-width="1.1" opacity=".7"/>`;
  }
  // 눈·눈썹
  s += eye(l, ex, pid + "a", ex1, ey, 1, fem);
  s += eye(l, ex, pid + "b", ex2, ey, -1, fem);
  s += brow(l, ex, ex1 - 1, ey - 15, 1);
  s += brow(l, ex, ex2 + 1, ey - 15, -1);
  // 코
  const ny = l.face === "kid" ? 4 : 0;
  s += `<path d="M103 ${112 + ny} L108 ${125 + ny} L103 ${126 + ny} Z" fill="${l.shade}" opacity=".8"/><path d="M102 ${113 + ny} Q100 ${120 + ny} 97 ${124 + ny} Q100 ${127 + ny} ${l.face === "kid" ? 103 : 105} ${125 + ny}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
  // 입
  s += mouth(l, ex);
  if (ex === "hurt") s += `<path d="M126 ${ey + 6} q3 8 0 12 q-3 -4 0 -12 Z" fill="#9ad3f2" stroke="${INK}" stroke-width="1"/>`;
  if (ex === "sad") s += `<path d="M86 ${ey + 8} q2 6 0 10" stroke="#9ad3f2" stroke-width="2" fill="none"/>`;
  s += accessories(l);
  // 앞머리
  s += `<path d="${H.front}" fill="${l.hc}" ${H.dim ? 'fill-opacity=".55"' : ""} stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
  if (H.extra) s += H.extra(l);
  if (H.shine) s += `<path d="${H.shine}" fill="${l.hl}" opacity=".85"/>`;
  for (const d of H.strands) s += `<path d="${d}" fill="none" stroke="${l.hs}" stroke-width="1.5" stroke-linecap="round"/>`;
  if (ex === "angry") s += `<path d="M138 60 l6 -6 m-2 8 l8 -2 m-10 -8 l2 -8" stroke="#c22" stroke-width="2.4" stroke-linecap="round"/>`;
  if (ex === "shock") s += `<path d="M146 76 q4 10 0 14 q-4 -4 0 -14Z" fill="#a8dcf5" stroke="${INK}" stroke-width="1.2"/>`;
  s += `</g></svg>`;
  return s;
}

/* ---------- 전신 스프라이트 (3D 벙커 안 인물) ---------- */
export type Pose = "stand" | "walkA" | "walkB" | "work";

export function spriteSVG(id: PId, pose: Pose = "stand"): string {
  const l = LOOKS[id];
  const kid = l.face === "kid";
  const old = l.face === "old";
  const heavy = l.face === "heavy";
  const head = portraitSVG(id, "neutral", { noClothes: true }).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  const hs = kid ? 0.4 : 0.34;
  const headX = 50 - 100 * hs;
  const headY = kid ? 66 : 4;
  const top = kid ? headY + 56 : headY + 52;
  const bot = 242;
  const H = bot - top;
  const sw = heavy ? 26 : kid ? 17 : l.face === "f" ? 19 : 22; // 어깨 반폭
  const waist = top + H * (kid ? 0.42 : 0.4);
  const hip = waist + 6;
  const S = `stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;
  const coat = l.cloth === "trench" || l.cloth === "labcoat" || l.cloth === "furcoat" || l.cloth === "robe" || l.cloth === "peacoat";
  const pants = l.cloth === "robe" ? l.c1 : l.cloth === "vest" ? l.c3 : l.cloth === "blazer" ? "#1f1d24" : l.c3;
  const legSw = pose === "walkA" ? 7 : pose === "walkB" ? -7 : 0;
  const armSw = pose === "walkA" ? -6 : pose === "walkB" ? 6 : 0;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 250">`;
  // 그림자
  s += `<ellipse cx="50" cy="${bot + 3}" rx="${sw + 4}" ry="4" fill="#000" opacity=".25"/>`;
  // 다리
  const lx = 50 - sw * 0.45, rx = 50 + sw * 0.45;
  s += `<path d="M${lx - 6} ${hip} L${lx - 5 + legSw} ${bot - 6} L${lx + 5 + legSw} ${bot - 6} L${50} ${hip + 8} Z" fill="${pants}" ${S}/>`;
  s += `<path d="M${rx + 6} ${hip} L${rx + 5 - legSw} ${bot - 6} L${rx - 5 - legSw} ${bot - 6} L${50} ${hip + 8} Z" fill="${pants}" ${S}/>`;
  s += `<path d="M${rx + 6} ${hip} L${rx + 5 - legSw} ${bot - 6} L${rx - 1 - legSw} ${bot - 6} L${rx + 1} ${hip} Z" fill="#000" opacity=".18"/>`;
  s += `<ellipse cx="${lx + legSw - 1}" cy="${bot - 3}" rx="8" ry="4.5" fill="#26221f" ${S}/><ellipse cx="${rx - legSw + 1}" cy="${bot - 3}" rx="8" ry="4.5" fill="#26221f" ${S}/>`;
  // 몸통
  const torsoBottom = coat ? hip + H * 0.3 : hip + 4;
  s += `<path d="M${50 - sw} ${top + 6} Q50 ${top - 3} ${50 + sw} ${top + 6} L${50 + sw - 2 + (coat ? 4 : 0)} ${torsoBottom} Q50 ${torsoBottom + 4} ${50 - sw + 2 - (coat ? 4 : 0)} ${torsoBottom} Z" fill="${l.cloth === "vest" ? l.c2 : l.cloth === "workvest" ? l.c2 : l.c1}" ${S}/>`;
  if (l.cloth === "vest") s += `<path d="M${50 - sw + 1} ${top + 8} L${50 - 5} ${top + 4} L${50 - 6} ${hip} L${50 - sw + 2} ${hip} Z M${50 + sw - 1} ${top + 8} L${50 + 5} ${top + 4} L${50 + 6} ${hip} L${50 + sw - 2} ${hip} Z" fill="${l.c1}" ${S}/>`;
  if (l.cloth === "workvest") s += `<path d="M${50 - sw + 1} ${top + 8} L${50 - 6} ${top + 4} L${50 - 7} ${hip} L${50 - sw + 2} ${hip} Z M${50 + sw - 1} ${top + 8} L${50 + 6} ${top + 4} L${50 + 7} ${hip} L${50 + sw - 2} ${hip} Z" fill="${l.c1}" ${S}/><path d="M${50 - sw + 3} ${waist - 4} L${50 - 8} ${waist - 4} M${50 + 8} ${waist - 4} L${50 + sw - 3} ${waist - 4}" stroke="#eee" stroke-width="3"/>`;
  if (l.cloth === "fire") s += `<path d="M${50 - sw + 1} ${waist} L${50 + sw - 1} ${waist}" stroke="${l.c2}" stroke-width="4"/><path d="M50 ${top + 2} L50 ${hip + 2}" stroke="${INK}" stroke-width="1.4"/>`;
  if (l.cloth === "blazer" || l.cloth === "labcoat" || l.cloth === "trench" || l.cloth === "peacoat") s += `<path d="M${50 - 8} ${top + 1} L50 ${top + 18} L${50 + 8} ${top + 1} Z" fill="${l.cloth === "peacoat" ? l.c2 : l.cloth === "labcoat" ? l.c2 : "#f1eee8"}" ${S}/><path d="M50 ${top + 18} L50 ${torsoBottom}" stroke="${INK}" stroke-width="1.4"/>`;
  if (l.cloth === "robe") s += `<path d="M50 ${top + 6} L50 ${torsoBottom}" stroke="${l.c2}" stroke-width="2.4"/><path d="M${50 - sw + 3} ${torsoBottom - 4} L${50 + sw - 3} ${torsoBottom - 4}" stroke="${l.c2}" stroke-width="2"/>`;
  if (l.cloth === "furcoat") { for (let i = 0; i < 5; i++) s += `<circle cx="${50 - 12 + i * 6}" cy="${top + 3 + Math.abs(i - 2)}" r="4.4" fill="${l.c2}" ${S} stroke-width="1.2"/>`; }
  if (l.cloth === "hoodie" || l.cloth === "kidhoodie") s += `<path d="M${50 - 11} ${top + 3} Q50 ${top + 12} ${50 + 11} ${top + 3}" fill="none" stroke="${INK}" stroke-width="1.6"/><path d="M${50 - 9} ${waist + 4} L${50 + 9} ${waist + 4} L${50 + 7} ${waist + 12} L${50 - 7} ${waist + 12} Z" fill="#000" opacity=".15"/>`;
  s += `<path d="M${50 + sw * 0.35} ${top + 4} Q${50 + sw} ${top + 8} ${50 + sw - 1} ${torsoBottom - 1} L${50 + sw * 0.45} ${torsoBottom + 2} Z" fill="#000" opacity=".18"/>`;
  // 팔
  const armLen = H * (kid ? 0.42 : 0.4);
  const work = pose === "work";
  const la = work ? `M${50 - sw + 2} ${top + 8} L${50 - sw + 10} ${top + armLen * 0.7} L${50 - 4} ${top + armLen * 0.8}` : `M${50 - sw + 2} ${top + 8} L${50 - sw - 3 + armSw} ${top + armLen}`;
  const ra = work ? `M${50 + sw - 2} ${top + 8} L${50 + sw - 10} ${top + armLen * 0.7} L${50 + 4} ${top + armLen * 0.8}` : `M${50 + sw - 2} ${top + 8} L${50 + sw + 3 - armSw} ${top + armLen}`;
  const sleeve = l.cloth === "vest" ? l.c2 : l.cloth === "workvest" ? l.c2 : l.c1;
  for (const d of [la, ra]) {
    s += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${heavy ? 12 : 10.4}" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += `<path d="${d}" fill="none" stroke="${sleeve}" stroke-width="${heavy ? 8 : 6.6}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  const hand = (d: string) => { const m = d.match(/([-\d.]+) ([-\d.]+)$/); return m ? `<circle cx="${m[1]}" cy="${m[2]}" r="${kid ? 3.6 : 4}" fill="${l.skin}" stroke="${INK}" stroke-width="1.6"/>` : ""; };
  s += hand(la) + hand(ra);
  if (work) s += `<rect x="40" y="${top + armLen * 0.8 - 6}" width="20" height="9" rx="2" fill="#8a8f98" stroke="${INK}" stroke-width="1.6"/>`;
  // 머리
  s += `<g transform="translate(${headX} ${headY}) scale(${hs})">${head}</g>`;
  if (old) s += "";
  s += `</svg>`;
  return s;
}

/** 공허체 (감염자) 실루엣 스프라이트 */
export function voidSVG(variant = 0): string {
  const lean = variant % 2 ? -6 : 6;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 250">
<ellipse cx="50" cy="245" rx="26" ry="4" fill="#000" opacity=".3"/>
<path d="M${42 + lean} 40 C${30 + lean} 40 ${28 + lean} 70 ${40 + lean} 78 L30 90 C22 120 26 150 34 160 L30 240 L44 240 L50 170 L56 240 L70 240 L66 160 C76 150 80 120 70 90 L${60 + lean} 78 C${72 + lean} 70 ${70 + lean} 40 ${58 + lean} 40 Z" fill="#3d4146" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
<path d="M30 96 L14 150 L20 176 M70 96 L88 140 L84 170" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
<path d="M30 96 L14 150 L20 176 M70 96 L88 140 L84 170" fill="none" stroke="#4a4f55" stroke-width="5" stroke-linecap="round"/>
<path d="M36 100 Q50 110 64 100 M38 120 Q50 128 62 120" fill="none" stroke="#25282c" stroke-width="2"/>
<circle cx="${44 + lean}" cy="58" r="3.4" fill="#ff3b2f"/><circle cx="${56 + lean}" cy="58" r="3.4" fill="#ff3b2f"/>
<circle cx="${44 + lean}" cy="58" r="7" fill="#ff3b2f" opacity=".25"/><circle cx="${56 + lean}" cy="58" r="7" fill="#ff3b2f" opacity=".25"/>
<path d="M${43 + lean} 68 L${46 + lean} 72 L${50 + lean} 68 L${54 + lean} 72 L${57 + lean} 68" fill="none" stroke="#c9c2b0" stroke-width="1.6"/>
<path d="M${44 + lean} 30 L${40 + lean} 42 M${52 + lean} 28 L${50 + lean} 42 M${60 + lean} 32 L${58 + lean} 42" stroke="#888" stroke-width="2"/>
</svg>`;
}

export function svgUrl(svg: string): string {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
