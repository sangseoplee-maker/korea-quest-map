/**
 * 콤포트 서울의 재질 — scripts/blender/comfort_seoul.py 가 붙인 이름 CF_*를 여기서 입힘.
 * 무늬는 모두 캔버스에 직접 그림(사진·상표·전시 포스터를 쓰지 않음). 무늬 좌표는 미터라 repeat = 1 / 한 장 크기(m).
 */
import * as THREE from "three";
import { brickCourse, grainTex, graniteTex, mixHex, rand, type Ctx } from "./cheongunMaterials";
import { canvasTex, nightSky, skyTex } from "./glbModel";

const SANS = "'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

/** 한 장이 m 미터 */
const rep = (t: THREE.Texture, w: number, h = w) => {
  t.repeat.set(1 / w, 1 / h);
  return t;
};

function speck(x: Ctx, w: number, h: number, n: number, seed: number, dark: string, light: string, a = 0.16, s = 2) {
  const r = rand(seed);
  for (let i = 0; i < n; i++) {
    x.globalAlpha = 0.04 + r() * a;
    x.fillStyle = r() < 0.55 ? dark : light;
    x.fillRect(r() * w, r() * h, 1 + r() * s, 1 + r() * s);
  }
  x.globalAlpha = 1;
}

/** 가장자리가 이어지는 옅은 얼룩 */
function blot(x: Ctx, S: number, n: number, seed: number, dark: string, light: string, a: number, lo = 30, hi = 110) {
  const r = rand(seed);
  for (let i = 0; i < n; i++) {
    const px = r() * S, py = r() * S, q = lo + r() * (hi - lo), c = r() < 0.5 ? dark : light, k = a * (0.4 + r() * 0.6);
    for (const dx of [-S, 0, S])
      for (const dy of [-S, 0, S]) {
        if (px + dx < -q || px + dx > S + q || py + dy < -q || py + dy > S + q) continue;
        const g = x.createRadialGradient(px + dx, py + dy, 0, px + dx, py + dy, q);
        const C = new THREE.Color(c).convertLinearToSRGB();
        const rgb = `${(C.r * 255) | 0},${(C.g * 255) | 0},${(C.b * 255) | 0}`;
        g.addColorStop(0, `rgba(${rgb},${k})`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        x.fillStyle = g;
        x.fillRect(px + dx - q, py + dy - q, q * 2, q * 2);
      }
  }
}

/** 매끈한 밝은 콘크리트 (3m): 옅은 얼룩과 거푸집 이음 */
function concTex(base: string, seed: number, joint: boolean) {
  return rep(canvasTex(512, 512, (x) => {
    x.fillStyle = base;
    x.fillRect(0, 0, 512, 512);
    blot(x, 512, 46, seed, "#a39e94", "#ffffff", 0.1);
    speck(x, 512, 512, 3200, seed + 1, "#8a867d", "#ffffff", 0.1, 1);
    if (joint) {
      x.fillStyle = "rgba(110,105,96,.2)";
      x.fillRect(0, 0, 512, 1.6);
      x.fillRect(0, 0, 1.6, 512);
      x.fillRect(255, 0, 1.2, 512);
    }
  }), 3);
}

/** 골진 콘크리트: 가로 = 골 16개, 세로 = 3m. 골과 골 사이 깊은 홈의 그늘을 함께 구움 */
function ribTex() {
  const t = canvasTex(1024, 256, (x) => {
    const r = rand(5);
    for (let i = 0; i < 16; i++) {
      const c = mixHex("#eeefee", "#f7f8f7", r()), g = x.createLinearGradient(i * 64, 0, i * 64 + 64, 0);
      g.addColorStop(0, "#8b867c");
      g.addColorStop(0.09, "#b9b4aa");
      g.addColorStop(0.26, mixHex(c, "#bdb8ae", 0.35));
      g.addColorStop(0.5, c);
      g.addColorStop(0.74, mixHex(c, "#bdb8ae", 0.35));
      g.addColorStop(0.91, "#b9b4aa");
      g.addColorStop(1, "#8b867c");
      x.fillStyle = g;
      x.fillRect(i * 64, 0, 65, 256);
    }
    blot(x, 256, 16, 8, "#a09a8f", "#ffffff", 0.08, 20, 60);
    speck(x, 1024, 256, 2600, 6, "#8a867d", "#ffffff", 0.07, 1);
  });
  t.repeat.set(1, 1 / 3);
  return t;
}

/** 쪼아 낸 콘크리트 (2m): 자갈이 드러난 거친 면. 높낮이 그림도 같은 자리로 */
function chiselTex(bump: boolean, fine: boolean, onMapSoft = false) {
  return rep(canvasTex(1024, 1024, (x) => {
    const r = rand(fine ? 61 : 71);
    x.fillStyle = bump ? "#808080" : fine ? "#d3cdc0" : "#cbc3b4";
    x.fillRect(0, 0, 1024, 1024);
    if (!bump) blot(x, 1024, 60, 7, "#8c8372", "#fff8ea", 0.2, 50, 170);
    if (!bump && fine) {
      // 널 거푸집 자국 (세로)
      for (let i = 0; i < 11; i++) {
        x.fillStyle = `rgba(120,110,95,${0.05 + r() * 0.09})`;
        x.fillRect(i * 93, 0, 93 * r(), 1024);
        x.fillStyle = "rgba(105,96,82,.3)";
        x.fillRect(i * 93, 0, 2, 1024);
      }
    }
    const n = fine ? 9000 : 5200;
    for (let i = 0; i < n; i++) {
      const px = r() * 1024, py = r() * 1024, s = fine ? 2 + r() * 5 : 4 + r() * 13, up = r();
      x.globalAlpha = bump ? 0.55 : fine ? 0.16 + r() * 0.2 : 0.22 + r() * 0.3;
      const q = Array.from({ length: 5 }, (_, k) => [Math.cos(k * 1.257 + r()) * s, Math.sin(k * 1.257 + r()) * s * 0.8]);
      const blob = (dx: number, dy: number, c: string) => {
        x.fillStyle = c;
        x.beginPath();
        q.forEach(([a, b], k) => x[k ? "lineTo" : "moveTo"](px + dx + a, py + dy + b));
        x.fill();
      };
      if (bump) blob(0, 0, up < 0.45 ? "#2c2c2c" : up < 0.8 ? "#cfcfcf" : "#ffffff");
      else {
        blob(1.5, 2, onMapSoft ? "#a79d8c" : "#857b6a");
        blob(0, 0, up < 0.3 ? "#a89d8a" : up < 0.85 ? "#ddd6c8" : "#f5f0e6");
      }
    }
    x.globalAlpha = 1;
  }), 2);
}

/** 작은 사고석 바닥 (2.2m): 두 장씩 짝지은 돌을 가로세로 섞어 깖 */
function setTex() {
  return rep(canvasTex(1024, 1024, (x) => {
    const r = rand(18), s = 64, tones = ["#d2cec5", "#c8c4ba", "#dad6cd", "#beb9ae", "#d6d2c8"];
    x.fillStyle = "#918c81";
    x.fillRect(0, 0, 1024, 1024);
    const one = (a: number, b: number, w: number, h: number) => {
      x.fillStyle = tones[Math.floor(r() * tones.length)];
      x.fillRect(a + 2 + r(), b + 2 + r(), w - 4 - r(), h - 4 - r());
    };
    for (let j = 0; j < 16; j += 2)
      for (let i = 0; i < 16; i += 2) {
        const a = i * s, b = j * s, k = r();
        if (k < 0.42) [0, 1].forEach((q) => one(a, b + q * s, s * 2, s));
        else if (k < 0.84) [0, 1].forEach((q) => one(a + q * s, b, s, s * 2));
        else [0, 1, 2, 3].forEach((q) => one(a + (q % 2) * s, b + (q >> 1) * s, s, s));
      }
    speck(x, 1024, 1024, 14000, 19, "#6c675d", "#ffffff", 0.16);
  }), 2.2);
}

function gravelTex() {
  return rep(canvasTex(512, 512, (x) => {
    const r = rand(90), t = ["#b9b2a5", "#cfc9bd", "#a29a8c", "#8d867a", "#ded9cf", "#97918a"];
    x.fillStyle = "#7f786c";
    x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      x.fillStyle = t[Math.floor(r() * t.length)];
      x.beginPath();
      x.ellipse(r() * 512, r() * 512, 2.5 + r() * 5, 2 + r() * 3.5, r() * 3, 0, 6.3);
      x.fill();
    }
  }), 1.4);
}

/** 재질 한 벌. onMap = 지도·걸어보기 (빛이 더 밝음) */
export function comfortMaterials(night: boolean, onMap = false): Record<string, THREE.Material> {
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.88, ...o });
  const glow = (m: THREE.MeshStandardMaterial, c: string, k: number) => {
    if (night) {
      m.emissive.set(c);
      m.emissiveMap = m.map;
      m.emissiveIntensity = k;
    }
    return m;
  };
  const env = night ? nightSky() : skyTex("#3f7fc4", "#d3e4f0", "#8b877b");
  /** 비치는 유리: 하늘을 비추면서(금속처럼) 안이 들여다보임 */
  const pane = (color: string, opacity: number, k = 1, o: THREE.MeshStandardMaterialParameters = {}) =>
    std({ color, transparent: true, opacity, metalness: 0.92, roughness: 0.04, envMap: env, envMapIntensity: k * (night ? 0.35 : 1), side: THREE.DoubleSide, depthWrite: false, ...o });
  const conc = concTex("#e5e4e0", 3, true);
  const M: Record<string, THREE.Material> = {
    CF_conc: std({ map: conc }),
    CF_fascia: std({ color: "#a4abb0", roughness: 0.5, metalness: 0.3, envMap: env, envMapIntensity: night ? 0.3 : 0.5 }),
    CF_top: std({ map: concTex("#dcdad5", 13, false) }),
    CF_rib: std({ map: ribTex() }),
    CF_soffit: glow(std({ map: concTex("#e2e0db", 23, false) }), "#ffcf98", 0.05),
    CF_chisel: std({ map: chiselTex(false, false, onMap), bumpMap: chiselTex(true, false), bumpScale: 5, roughness: 0.97 }),
    CF_bush: std({ map: chiselTex(false, true), bumpMap: chiselTex(true, true), bumpScale: 2.4, roughness: 0.97 }),
    CF_granite: std({ map: rep(graniteTex("#d2cfc8", 31), 0.9) }),
    CF_deck: std({ map: rep(graniteTex("#d9d6cf", 33, [1, 2]), 1.2) }),
    CF_riser: std({ map: rep(graniteTex("#bdb9b1", 32), 0.9) }),
    CF_soil: std({ map: rep(graniteTex("#97997a", 71), 2.6), roughness: 1 }),
    CF_gravel: std({ map: gravelTex(), roughness: 1 }),
    CF_pave: glow(std({ map: setTex(), roughness: 0.95 }), "#ffc98a", 0.05),
    CF_glass: pane("#8ba9b4", night ? 0.2 : 0.42),
    CF_glassUp: pane("#60808f", night ? 0.26 : 0.6, 1),
    CF_frost: glow(std({ color: night ? "#c9c3b4" : "#a9bfbf", roughness: 0.16, metalness: 0.25, envMap: env, envMapIntensity: night ? 0.3 : 0.75 }), "#ffdcae", 0.44),
    CF_rail: pane("#9ec9cc", night ? 0.14 : 0.24, 0.85),
    CF_mull: std({ color: "#aeb4b5", roughness: 0.45, metalness: 0.5 }),
    CF_gasket: std({ color: "#2c2f31", roughness: 0.7 }),
    CF_steel: std({ color: "#a3a7a8", roughness: 0.42, metalness: 0.55, envMap: env, envMapIntensity: night ? 0.3 : 0.7 }),
    CF_black: std({ color: "#1f2021", roughness: 0.6 }),
    CF_white: std({ color: "#eeece6", roughness: 0.9 }),
    CF_inw: glow(std({ color: night ? "#e2ddd2" : "#8f8b83", roughness: 0.95 }), "#ffd6a2", 0.62),
    CF_floor: glow(std({ map: rep(graniteTex(night ? "#b9b5ac" : "#8a867e", 41), 2), roughness: 0.55 }), "#ffd3a0", 0.42),
    CF_ceil: glow(std({ color: night ? "#cfccc4" : "#8d8a83", roughness: 0.95 }), "#ffd3a0", 0.55),
    CF_core: glow(std({ color: night ? "#8f8a80" : "#57534c", roughness: 0.8 }), "#ffc98a", 0.6),
    CF_shelf: glow(std({ color: "#7b5a3c", roughness: 0.7 }), "#ffc98a", 0.3),
    CF_cloth: glow(std({ color: "#5b6a72", roughness: 1 }), "#ffd3a0", 0.25),
    CF_led: night ? new THREE.MeshBasicMaterial({ color: "#ffd9a0" }) : std({ color: "#857f74" }),
    CF_lamp: new THREE.MeshBasicMaterial({ color: night ? "#fff0d6" : "#fbf7ee" }),
    CF_glow: new THREE.MeshBasicMaterial({
      map: canvasTex(8, 128, (x) => {
        const g = x.createLinearGradient(0, 0, 0, 128);
        g.addColorStop(0, "#c98a45");
        g.addColorStop(0.3, "#6d4419");
        g.addColorStop(1, "#000000");
        x.fillStyle = g;
        x.fillRect(0, 0, 8, 128);
      }),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.75,
    }),
    CF_block: glow(std({ map: rep(canvasTex(256, 256, (x) => {
      const r = rand(4);
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 8; i++) {
          x.fillStyle = mixHex("#c6d6d5", "#e6eeec", r());
          x.fillRect(i * 32, j * 32, 32, 32);
          x.fillStyle = "rgba(255,255,255,.55)";
          x.fillRect(i * 32 + 6, j * 32 + 5, 9, 9);
          x.strokeStyle = "rgba(90,110,112,.7)";
          x.lineWidth = 2;
          x.strokeRect(i * 32 + 1, j * 32 + 1, 30, 30);
        }
    }), 1.6), roughness: 0.25, transparent: true, opacity: 0.8 }), "#ffe6c4", 0.5),
    CF_num: glow(std({ map: canvasTex(128, 160, (x) => {
      x.fillStyle = "#33383b";
      x.fillRect(0, 0, 128, 160);
      x.fillStyle = "#f2f0ea";
      x.textAlign = "center";
      x.font = `500 66px ${SANS}`;
      x.fillText("45", 64, 92);
      x.font = `500 15px ${SANS}`;
      x.fillText("두텁바위로60길", 64, 126, 108);
    }), roughness: 0.5 }), "#ffffff", 0.3),
    CF_wood: std({ map: grainTex("#b98d5e", "#8b6238", "#d9b688", { seed: 9, lines: 50 }) }),
    // 둘레 (창에서만)
    CF_asphalt: std({ map: rep(canvasTex(512, 512, (x) => {
      x.fillStyle = "#5a5b5d";
      x.fillRect(0, 0, 512, 512);
      blot(x, 512, 22, 3, "#2f3032", "#8a8a8a", 0.16, 40, 130);
      speck(x, 512, 512, 12000, 33, "#2c2d2f", "#a8a8a6", 0.22);
    }), 3), roughness: 0.97 }),
    CF_line: std({ color: "#dfa92f", roughness: 0.9 }),
    CF_curb: std({ map: rep(graniteTex("#b5b1a8", 51), 1.2) }),
    CF_rubble: std({ map: chiselTex(false, false), bumpMap: chiselTex(true, false), bumpScale: 6, color: "#d9d2c4", roughness: 1 }),
    CF_brick: std({ map: rep(canvasTex(1024, 512, (x) => {
      brickCourse(x, 0, 0, 1024, 512, 8, 10, rand(41), ["#8a4236", "#93493b", "#7d3a30", "#9b5243", "#844034", "#743529"], "#6d5e55", 5);
      speck(x, 1024, 512, 5000, 43, "#3b1d16", "#e9c8b4", 0.14);
    }), 1.8, 0.72), roughness: 0.94 }),
    CF_brickB: std({ map: rep(canvasTex(1024, 512, (x) => {
      brickCourse(x, 0, 0, 1024, 512, 8, 10, rand(42), ["#8d7a6b", "#7c6c60", "#9a8878", "#6f6157", "#a0907f"], "#5b5048", 5);
      speck(x, 1024, 512, 5000, 44, "#2e2620", "#e0d2c2", 0.14);
    }), 1.8, 0.72), roughness: 0.94 }),
    CF_wallN: std({ color: "#dfddd6", roughness: 0.92 }),
    CF_panel: std({ color: "#c4c6c3", roughness: 0.5, metalness: 0.35 }),
    CF_cwall: glow(std({ map: rep(canvasTex(512, 512, (x) => {
      const r = rand(12);
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++) {
          x.fillStyle = mixHex(night ? "#22303a" : "#6b8a8e", night ? "#3d4a52" : "#a3bbba", r());
          x.fillRect(i * 128, j * 128, 128, 128);
          if (night && r() < 0.35) {
            x.fillStyle = "#e8c48c";
            x.fillRect(i * 128, j * 128, 128, 128);
          }
          x.fillStyle = "#59615f";
          x.fillRect(i * 128, j * 128, 4, 128);
          x.fillRect(i * 128, j * 128, 128, 4);
        }
    }), 6), roughness: 0.14, metalness: 0.3, envMap: env, envMapIntensity: night ? 0.2 : 0.6 }), "#ffffff", 0.35),
    CF_shutter: std({ map: rep(canvasTex(16, 128, (x) => {
      for (let i = 0; i < 16; i++) {
        x.fillStyle = i % 2 ? "#a9aba8" : "#8b8e8b";
        x.fillRect(0, i * 8, 16, 8);
      }
    }), 1), roughness: 0.6, metalness: 0.3 }),
    CF_roofG: std({ map: rep(graniteTex("#7f9d86", 64), 3), roughness: 0.95 }),
    CF_roofN: std({ map: rep(graniteTex("#a6a49c", 61), 3), roughness: 1 }),
    CF_stone: std({ map: rep(graniteTex("#b3aea3", 62), 0.8), roughness: 0.96 }),
    CF_pole: std({ map: rep(graniteTex("#8f8b84", 63), 1), roughness: 0.95 }),
    CF_stripe: std({ map: rep(canvasTex(128, 128, (x) => {
      x.fillStyle = "#e2b429";
      x.fillRect(0, 0, 128, 128);
      x.fillStyle = "#26262a";
      for (const d of [-128, 0, 128]) {
        x.beginPath();
        x.moveTo(d, 0);
        x.lineTo(d + 64, 0);
        x.lineTo(d + 192, 128);
        x.lineTo(d + 128, 128);
        x.fill();
      }
    }), 0.62, 0.62), roughness: 0.8 }),
  };
  // 지도는 빛이 더 밝아 옅은 콘크리트가 날아감
  if (onMap && !night) for (const k of ["CF_conc", "CF_top", "CF_rib", "CF_soffit", "CF_chisel", "CF_bush", "CF_granite", "CF_pave", "CF_gravel"]) (M[k] as THREE.MeshStandardMaterial).color.multiplyScalar(0.86);
  return M;
}
