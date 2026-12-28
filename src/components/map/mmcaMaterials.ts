/**
 * 국립현대미술관 서울관의 재질 — scripts/blender/mmca_seoul.py 가 붙인 이름 MS_*(미술관·종친부 단청)와 CW_*(기와 도구의 기본 이름)를 여기서 입힘.
 * 무늬는 모두 캔버스에 직접 그림(사진·상표·실제 전시 그림을 쓰지 않음). 무늬 좌표는 대부분 미터 단위.
 */
import * as THREE from "three";
import { brickCourse, graniteTex, grainTex, makTex, mixHex, rand, type Ctx } from "./cheongunMaterials";
import { grassMaterial } from "./dioramaLook";
import { canvasTex, nightSky, skyTex } from "./glbModel";

const SANS = "'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
const SERIF = "'Nanum Myeongjo', 'Noto Serif KR', 'Noto Serif CJK KR', 'Apple Myungjo', 'Batang', serif";

/** 자잘한 얼룩 */
function speck(x: Ctx, w: number, h: number, n: number, seed: number, dark: string, light: string, a = 0.16) {
  const r = rand(seed);
  for (let i = 0; i < n; i++) {
    x.globalAlpha = 0.04 + r() * a;
    x.fillStyle = r() < 0.55 ? dark : light;
    x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
  x.globalAlpha = 1;
}

/** 테라코타 벽 (멀리서·지도에서 보는 뒤판): 타일 8 × 8 장, 한 장마다 한쪽이 밝고 이음이 어두움 */
export const TERRA = ["#cfb498", "#ccb093", "#d3b99d", "#c9ad90", "#d0b699", "#d1b79a", "#cbaf92"];
function terraTex() {
  return canvasTex(512, 1024, (x) => {
    const r = rand(23);
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        const c = TERRA[Math.floor(r() * TERRA.length)], g = x.createLinearGradient(i * 64, 0, i * 64 + 64, 0);
        g.addColorStop(0, mixHex(c, "#7a5636", 0.32));
        g.addColorStop(0.35, mixHex(c, "#a07a55", 0.12));
        g.addColorStop(0.85, mixHex(c, "#fff0dc", 0.2));
        g.addColorStop(1, mixHex(c, "#6b4a2e", 0.3));
        x.fillStyle = g;
        x.fillRect(i * 64, j * 128, 64, 128);
        x.fillStyle = "rgba(60,38,20,.62)";
        x.fillRect(i * 64, j * 128 + 125, 64, 3);
        x.fillStyle = "rgba(60,38,20,.45)";
        x.fillRect(i * 64 + 62, j * 128, 2, 128);
      }
    speck(x, 512, 1024, 5000, 3, "#7a5839", "#f4dcc0", 0.1);
  });
}

/** 짙은 아연판: 3.0 × 2.4m 에 세로 거멀접기 줄 다섯, 가로 이음은 엇갈리게 */
function zincTex() {
  return canvasTex(512, 512, (x) => {
    const r = rand(7);
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 2; j++) {
        x.fillStyle = mixHex("#4a515a", "#5d656e", r());
        x.fillRect(i * 102.4, j * 256 + (i % 2 ? 128 : 0) - (j && i % 2 ? 512 : 0), 103, 257);
        if (i % 2 && j) x.fillRect(i * 102.4, 384, 103, 128);
      }
      x.fillStyle = "rgba(20,24,30,.75)";
      x.fillRect(i * 102.4, 0, 3, 512);
      x.fillStyle = "rgba(190,200,210,.28)";
      x.fillRect(i * 102.4 + 3, 0, 2, 512);
      x.fillStyle = "rgba(20,24,30,.5)";
      for (const y of i % 2 ? [128, 384] : [0, 256]) x.fillRect(i * 102.4, y, 102.4, 2);
    }
    speck(x, 512, 512, 3000, 5, "#2c3238", "#aeb6be", 0.08);
  });
}

/** 유리널 여덟 가지 (u 1/8 = 한 칸): 안의 천장등·바닥·블라인드가 어렴풋이 */
function paneTex(kind: "glass" | "milk" | "fog" | "blind", night: boolean) {
  return canvasTex(1024, 512, (x) => {
    const r = rand(kind.length * 17 + 3);
    for (let i = 0; i < 8; i++) {
      const a = i * 128, g = x.createLinearGradient(0, 0, 0, 512);
      if (kind === "glass") {
        const k = r() * 0.25;
        g.addColorStop(0, mixHex("#51646a", "#7f949a", k));
        g.addColorStop(0.3, mixHex("#33444a", "#5b6e74", k));
        g.addColorStop(0.75, mixHex("#26343a", "#46575d", k));
        g.addColorStop(1, "#3a4244");
      } else if (kind === "milk") {
        const k = r() * 0.5;
        g.addColorStop(0, mixHex("#a9bcbd", "#c6d3d2", k));
        g.addColorStop(0.45, mixHex("#8ea4a7", "#afc0c1", k));
        g.addColorStop(1, mixHex("#7c9296", "#9fb1b4", k));
      } else if (kind === "fog") {
        const k = r() * 0.55;
        g.addColorStop(0, mixHex("#8b9898", "#a5b0af", k));
        g.addColorStop(0.5, mixHex("#6d7b7c", "#8a9797", k));
        g.addColorStop(1, mixHex("#596768", "#758384", k));
      } else {
        const k = r() * 0.6;
        g.addColorStop(0, mixHex("#dfe5e3", "#f3f5f2", k));
        g.addColorStop(1, mixHex("#c9d2d2", "#e4e9e7", k));
      }
      x.fillStyle = g;
      x.fillRect(a, 0, 128, 512);
      if (kind === "glass") {
        for (let q = 0; q < 3; q++) {
          x.fillStyle = `rgba(255,240,210,${0.1 + r() * 0.16})`;
          x.fillRect(a + 14 + r() * 80, 26 + q * 26, 16 + r() * 16, 4);
        }
        for (let q = 0; q < 3; q++) {
          x.fillStyle = `rgba(${150 + r() * 60},${140 + r() * 40},${120 + r() * 40},${0.12 + r() * 0.12})`;
          const h = 60 + r() * 150;
          x.fillRect(a + r() * 100, 500 - h, 12 + r() * 30, h);
        }
        x.fillStyle = "rgba(220,235,240,.09)";
        x.beginPath();
        x.moveTo(a + 10 + r() * 40, 0);
        x.lineTo(a + 70 + r() * 40, 0);
        x.lineTo(a + 40, 512);
        x.lineTo(a, 512);
        x.fill();
      } else if (kind !== "blind") {
        x.fillStyle = "rgba(40,60,66,.1)";
        for (let q = 1; q < 4; q++) x.fillRect(a + q * 32, 0, 2, 512);
      } else {
        x.fillStyle = "rgba(120,135,135,.12)";
        for (let q = 0; q < 26; q++) x.fillRect(a, q * 20, 128, 1.5);
      }
    }
    if (night) {
      x.globalCompositeOperation = "multiply";
      x.fillStyle = kind === "glass" ? "#f2c98e" : "#ffe6bd";
      x.fillRect(0, 0, 1024, 512);
    }
  });
}

/** 벽돌 본관의 창: 폭 10m 에 하늘빛 유리, 반쯤 내린 블라인드 */
function winTex(night: boolean) {
  return canvasTex(1024, 256, (x) => {
    const r = rand(31), g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, night ? "#4a4640" : "#a9bfc4");
    g.addColorStop(0.6, night ? "#38342e" : "#7e969b");
    g.addColorStop(1, night ? "#2c2925" : "#5b6f72");
    x.fillStyle = g;
    x.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 20; i++) {
      const a = i * 51.2, on = r() < (night ? 0.55 : 0.3), h = 60 + r() * 190;
      x.fillStyle = on ? (night ? "#ffd89a" : "#e4e6dc") : night ? "#26231f" : `rgba(40,60,62,${0.1 + r() * 0.35})`;
      x.fillRect(a, 0, 51.2, on ? h : 256);
    }
    speck(x, 1024, 256, 900, 8, "#2f3f42", "#f0f6f4", 0.1);
  });
}

/** 앞마당: 화강석 판석 4.8m 한 장 (크고 작은 네모를 엇갈려) */
function paveTex(tones: string[], seam: string, seed: number, rows = 8, S = 1024) {
  return canvasTex(S, S, (x) => {
    const r = rand(seed), h = S / rows;
    x.fillStyle = seam;
    x.fillRect(0, 0, S, S);
    for (let j = 0; j < rows; j++) {
      let a = -((j * 0.37) % 1) * h * 1.4;
      const cuts: number[] = [];
      while (a < S) {
        cuts.push(a);
        a += h * [1, 1.5, 2][Math.floor(r() * 3)];
      }
      const first = tones[Math.floor(r() * tones.length)];
      cuts.forEach((c, i) => {
        const e = i + 1 < cuts.length ? cuts[i + 1] : S + 4;
        x.fillStyle = i === 0 || i === cuts.length - 1 ? first : tones[Math.floor(r() * tones.length)];
        x.fillRect(c + 1.5, j * h + 1.5, e - c - 3, h - 3);
      });
    }
    speck(x, S, S, 14000, seed + 1, "#3c3c3a", "#ffffff", 0.14);
  });
}

/** 열린 마당: 큰 돌판(1.35 × 0.9m)과 사이로 돋은 잔디 */
function madangTex() {
  return canvasTex(1024, 1024, (x) => {
    const r = rand(12), S = 1024, w = S / 4, h = S / 6;
    x.fillStyle = "#6f7d3f";
    x.fillRect(0, 0, S, S);
    speck(x, S, S, 9000, 2, "#3f4d22", "#a9b566", 0.5);
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 4; i++) {
        x.fillStyle = mixHex("#8f8b82", "#aba69b", r());
        x.fillRect(i * w + 5, j * h + 6, w - 10, h - 12);
        x.fillStyle = "rgba(255,255,255,.12)";
        x.fillRect(i * w + 5, j * h + 6, w - 10, 3);
      }
    speck(x, S, S, 16000, 4, "#46433d", "#efeade", 0.13);
  });
}

/** 장대석 기단 (3.0 × 1.1m = 세 켜): 길이가 제각각인 분홍빛 도는 화강석 */
function ashlarTex() {
  return canvasTex(1024, 384, (x) => {
    const r = rand(66), tones = ["#c9b7a0", "#d3c4af", "#bfae98", "#cdbda8", "#b9a78f", "#d8cbb8"];
    x.fillStyle = "#6e6253";
    x.fillRect(0, 0, 1024, 384);
    for (let j = 0; j < 3; j++) {
      const n = 3 + (j % 2), cuts = Array.from({ length: n }, (_, i) => ((i + (r() - 0.5) * 0.4) / n) * 1024 + j * 60);
      cuts.forEach((c, i) => {
        const e = i + 1 < n ? cuts[i + 1] : cuts[0] + 1024, t = tones[Math.floor(r() * tones.length)];
        for (const d of [-1024, 0]) {
          x.fillStyle = t;
          x.fillRect(c + d + 2.5, j * 128 + 2.5, e - c - 5, 123);
          x.fillStyle = "rgba(255,255,255,.2)";
          x.fillRect(c + d + 2.5, j * 128 + 2.5, e - c - 5, 5);
          x.fillStyle = "rgba(60,45,30,.22)";
          x.fillRect(c + d + 2.5, j * 128 + 119, e - c - 5, 6);
        }
      });
    }
    speck(x, 1024, 384, 9000, 9, "#6a5a48", "#fff6e6", 0.16);
  });
}

/** 막돌 벽 (2.4m): 뾰족한 잔돌을 켜켜이 */
function rubbleTex() {
  return canvasTex(1024, 1024, (x) => {
    const r = rand(88), S = 1024, tones = ["#9a9184", "#b1a797", "#877e72", "#c3b9a8", "#a59a8a", "#796f63", "#b9ad9b", "#8f887e"];
    x.fillStyle = "#3a352e";
    x.fillRect(0, 0, S, S);
    const rows = 22, h = S / rows;
    for (let j = 0; j < rows; j++) {
      const n = 13 + Math.floor(r() * 7);
      for (let i = 0; i < n; i++) {
        const a = ((i + (r() - 0.5) * 0.6) / n) * S, w = (S / n) * (0.8 + r() * 0.5), y = j * h + (r() - 0.5) * h * 0.5, q: [number, number][] = [];
        const m = 5 + Math.floor(r() * 3);
        for (let k = 0; k < m; k++) {
          const t = (k / m) * 6.283 + r() * 0.5;
          q.push([a + w / 2 + Math.cos(t) * w * (0.42 + r() * 0.14), y + h / 2 + Math.sin(t) * h * (0.46 + r() * 0.2)]);
        }
        const c = tones[Math.floor(r() * tones.length)];
        for (const dx of [-S, 0, S])
          for (const dy of [-S, 0, S]) {
            x.fillStyle = c;
            x.beginPath();
            q.forEach(([px, py], k) => x[k ? "lineTo" : "moveTo"](px + dx, py + dy));
            x.closePath();
            x.fill();
            x.strokeStyle = "rgba(255,250,235,.25)";
            x.lineWidth = 2;
            x.beginPath();
            q.slice(Math.floor(m / 2)).forEach(([px, py], k) => x[k ? "lineTo" : "moveTo"](px + dx, py + dy));
            x.stroke();
          }
      }
    }
    speck(x, S, S, 9000, 14, "#2e2a24", "#efe7d6", 0.16);
  });
}

/** 걸개 석 장: 지어낸 전시 그림 (물결 · 빛기둥 · 겹친 네모) */
function bannerTex() {
  return canvasTex(1024, 720, (x) => {
    const W = 1024 / 3, H = 720;
    const text = (s: string, px: number, py: number, size: number, c: string, w = 700) => {
      x.fillStyle = c;
      x.font = `${w} ${size}px ${SANS}`;
      x.fillText(s, px, py);
    };
    x.textBaseline = "top";
    // 1. 물결과 노란 띠
    x.fillStyle = "#f4f1ea";
    x.fillRect(0, 0, W, H);
    x.strokeStyle = "#9a948a";
    x.lineWidth = 2;
    for (let i = 0; i < 34; i++) {
      x.beginPath();
      for (let k = 0; k <= 40; k++) x[k ? "lineTo" : "moveTo"]((W * k) / 40, 150 + i * 13 + Math.sin(k * 0.34 + i * 0.22) * 26 * Math.sin((k / 40) * 3.14));
      x.stroke();
    }
    x.fillStyle = "#f2d43a";
    x.fillRect(0, H - 100, W, 100);
    text("오늘의 마당", 24, 28, 44, "#22201c", 800);
    text("현대미술 기획전", 24, 84, 24, "#22201c", 500);
    text("MADANG TODAY", 24, H - 64, 26, "#22201c", 800);
    // 2. 빛기둥
    x.fillStyle = "#2a2730";
    x.fillRect(W, 0, W, H);
    const g = x.createLinearGradient(W * 1.28, 0, W * 1.72, 0);
    ["rgba(120,90,170,0)", "#7d62b8", "#efd36a", "#7d62b8", "rgba(120,90,170,0)"].forEach((c, i) => g.addColorStop(i / 4, c));
    x.fillStyle = g;
    x.fillRect(W * 1.28, 60, W * 0.44, H - 190);
    text("빛의 자리", W + 24, H - 116, 44, "#f1eee6", 800);
    text("소장품 특별전", W + 24, H - 58, 24, "#cfc9bd", 500);
    // 3. 겹친 네모
    x.fillStyle = "#fbfaf6";
    x.fillRect(W * 2, 0, W, H);
    [["#2f5d8a", 40, 330, 190, 250], ["#c8553d", 110, 250, 170, 210], ["#e9b44c", 60, 440, 130, 130], ["#26343a", 190, 400, 110, 190]].forEach(([c, a, b, w, h]) => {
      x.globalAlpha = 0.86;
      x.fillStyle = c as string;
      x.fillRect(W * 2 + (a as number), b as number, w as number, h as number);
    });
    x.globalAlpha = 1;
    text("집과 길", W * 2 + 24, 30, 52, "#22201c", 800);
    text("서울, 겹쳐 보기", W * 2 + 24, 96, 26, "#22201c", 500);
    text("2층 전시실", W * 2 + 24, H - 56, 24, "#6b675f", 500);
  });
}

/** 현관 캐노피의 이름 글씨 (위 반만 씀) */
function signTex() {
  return canvasTex(2048, 256, (x) => {
    x.fillStyle = "#f4f3ef";
    x.fillRect(0, 0, 2048, 256);
    x.fillStyle = "#3d4247";
    x.textBaseline = "middle";
    x.font = `700 66px ${SANS}`;
    x.fillText("국립현대미술관 서울", 60, 66, 560);
    x.textAlign = "right";
    x.font = `600 56px ${SANS}`;
    x.fillText("National Museum of Modern and Contemporary Art, Seoul", 2020, 68, 1300);
  });
}

/** 앞마당 이름 기둥: 세로 글씨 두 줄 */
function pylonTex() {
  return canvasTex(256, 720, (x) => {
    x.fillStyle = "#57534e";
    x.fillRect(0, 0, 256, 720);
    speck(x, 256, 720, 1600, 6, "#2f2c29", "#8d8880", 0.1);
    x.fillStyle = "#f3f1ec";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.font = `600 44px ${SANS}`;
    [..."국립현대미술관"].forEach((c, i) => x.fillText(c, 178, 230 + i * 54));
    [..."서울"].forEach((c, i) => x.fillText(c, 88, 230 + i * 54));
    x.font = `500 15px ${SANS}`;
    x.fillText("National Museum of Modern", 128, 150, 226);
    x.fillText("and Contemporary Art, Seoul", 128, 172, 226);
  });
}

// ───────────────────────── 종친부 단청 ─────────────────────────
const GREEN = "#5a8d70", RED = "#94493f";

/** 창방·장여 한 부재: 양 끝 머리초(연꽃·휘) + 가운데 뇌록 바탕. 위 2/3 = 옆면, 아래 1/3 = 밑면 */
function beamTex() {
  return canvasTex(1024, 192, (x) => {
    x.fillStyle = GREEN;
    x.fillRect(0, 0, 1024, 192);
    const line = (y: number, c: string, w: number) => {
      x.fillStyle = c;
      x.fillRect(0, y, 1024, w);
    };
    line(0, "#1a2a24", 5);
    line(6, "#e9e4d3", 4);
    line(118, "#e9e4d3", 4);
    line(123, "#1a2a24", 5);
    line(128, "#b9563f", 64);
    line(150, "#2f7257", 26);
    for (const s of [1, -1]) {
      const X = (v: number) => (s > 0 ? v : 1024 - v);
      const bands: [number, number, string][] = [[0, 16, "#1a2a24"], [16, 10, "#e9e4d3"], [26, 20, "#c8553d"], [46, 6, "#e9e4d3"], [118, 12, "#d98a3d"], [130, 12, "#e9e4d3"], [142, 14, "#c8553d"], [156, 14, "#3f6fa6"], [170, 12, "#e9e4d3"], [182, 12, "#1f4d3c"]];
      for (const [a, w, c] of bands) {
        x.fillStyle = c;
        x.beginPath();
        x.moveTo(X(a), 10);
        x.quadraticCurveTo(X(a + (a > 100 ? 26 : 0)), 64, X(a), 118);
        x.lineTo(X(a + w), 118);
        x.quadraticCurveTo(X(a + w + (a > 100 ? 26 : 0)), 64, X(a + w), 10);
        x.fill();
      }
      const cx = X(86);
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * 6.283;
        x.fillStyle = i % 2 ? "#e6a08c" : "#f2e6cf";
        x.beginPath();
        x.ellipse(cx + Math.cos(t) * 21, 64 + Math.sin(t) * 28, 11, 15, t + 1.57, 0, 6.3);
        x.fill();
      }
      x.fillStyle = "#c8553d";
      x.beginPath();
      x.ellipse(cx, 64, 13, 17, 0, 0, 6.3);
      x.fill();
      x.fillStyle = "#efc75e";
      x.beginPath();
      x.arc(cx, 64, 6, 0, 6.3);
      x.fill();
    }
  });
}

/** 긋기단청 부재: 녹색 바탕에 먹줄·분줄 테두리, 밑면은 살구빛 */
function beamPlainTex() {
  return canvasTex(1024, 192, (x) => {
    x.drawImage(paint(GREEN, 19).image as HTMLCanvasElement, 0, 0, 1024, 192);
    const box = (o: number, w: number, c: string) => {
      x.strokeStyle = c;
      x.lineWidth = w;
      x.beginPath();
      x.moveTo(20 + o, 10 + o);
      x.lineTo(1004 - o, 10 + o);
      x.quadraticCurveTo(988 - o, 64, 1004 - o, 118 - o);
      x.lineTo(20 + o, 118 - o);
      x.quadraticCurveTo(36 + o, 64, 20 + o, 10 + o);
      x.stroke();
    };
    box(0, 5, "#1b2a24");
    box(5, 3, "#ece7d8");
    x.fillStyle = "#c98670";
    x.fillRect(0, 128, 1024, 64);
  });
}

/** 익공: 짙은 바탕에 흰 줄 두른 녹색 덩굴, 끝은 주황 */
function ikgongTex() {
  return canvasTex(256, 256, (x) => {
    const g = x.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, "#2a5b48");
    g.addColorStop(0.62, "#2f6e55");
    g.addColorStop(0.86, "#b9563f");
    g.addColorStop(1, "#dd8a5a");
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
    x.lineCap = "round";
    for (const [w, c] of [[17, "#16201c"], [11, "#e6e0cd"], [6, "#33795e"]] as const) {
      x.strokeStyle = c;
      x.lineWidth = w;
      for (const [cx, cy, R0, d] of [[92, 88, 40, 1], [168, 150, 34, -1], [60, 190, 30, 1], [196, 70, 26, -1]] as const) {
        x.beginPath();
        for (let k = 0; k <= 40; k++) {
          const t = (k / 40) * 9.5, q = R0 * (1 - k / 52);
          x[k ? "lineTo" : "moveTo"](cx + Math.cos(t * d) * q, cy + Math.sin(t * d) * q);
        }
        x.stroke();
      }
    }
  });
}

/** 서까래 마구리: 여덟 잎 꽃 */
function flowerEndTex() {
  return canvasTex(128, 128, (x) => {
    x.fillStyle = "#1f3b32";
    x.fillRect(0, 0, 128, 128);
    x.fillStyle = "#f3ead6";
    x.beginPath();
    x.arc(64, 64, 58, 0, 6.3);
    x.fill();
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * 6.283;
      x.fillStyle = i % 2 ? "#e58f62" : "#d9694a";
      x.beginPath();
      x.ellipse(64 + Math.cos(t) * 32, 64 + Math.sin(t) * 32, 19, 11, t, 0, 6.3);
      x.fill();
    }
    x.fillStyle = "#efc75e";
    x.beginPath();
    x.arc(64, 64, 12, 0, 6.3);
    x.fill();
  });
}

/** 칠한 나무 (결이 비치는) */
const paint = (c: string, seed: number) => grainTex(c, mixHex(c, "#000000", 0.14), mixHex(c, "#ffffff", 0.09), { seed, lines: 60, knots: 0 });

/** 현판 두 장: 아래 반 玉牒堂(흰 바탕 검은 글씨), 위 반 敬近堂(검은 바탕 금 글씨). 옛 현판이라 오른쪽부터 */
function boardTex() {
  return canvasTex(512, 512, (x) => {
    const one = (y: number, s: string, bg: string, fg: string, edge: string) => {
      x.fillStyle = edge;
      x.fillRect(0, y, 512, 256);
      const c = ["#c8553d", "#3f6fa6", "#efc75e", "#e9e4d3"];
      for (let i = 0; i < 40; i++) {
        x.fillStyle = c[i % 4];
        x.fillRect(i * 13 + 2, y + 6, 8, 12);
        x.fillRect(i * 13 + 2, y + 238, 8, 12);
      }
      x.fillStyle = bg;
      x.fillRect(22, y + 24, 468, 208);
      x.fillStyle = fg;
      x.font = `700 138px ${SERIF}`;
      x.textAlign = "center";
      x.textBaseline = "middle";
      [...s].forEach((ch, i) => x.fillText(ch, 100 + i * 156, y + 134));
    };
    one(0, "堂近敬", "#1d1c1c", "#d9b04c", "#26392f");
    one(256, "堂牒玉", "#efe9da", "#1f1c19", "#a8574c");
  });
}

/** 재질 한 벌 */
export function mmcaMaterials(night: boolean, onMap = false): Record<string, THREE.Material> {
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
  const glow = (m: THREE.MeshStandardMaterial, c: string, k: number, map: THREE.Texture | null = m.map) => {
    if (night) {
      m.emissive.set(c);
      m.emissiveMap = map;
      m.emissiveIntensity = k;
    }
    return m;
  };
  const env = night ? nightSky() : skyTex("#6f9cc4", "#e8eef0", "#7d7a6e");
  const pane = (kind: "glass" | "milk" | "fog" | "blind", o: THREE.MeshStandardMaterialParameters, k: number) => glow(std({ map: paneTex(kind, night), envMap: env, envMapIntensity: night ? 0.25 : 0.7, ...o }), "#ffd59a", k);
  const brick = (tones: string[], joint: string, seed: number) => std({ map: canvasTex(1024, 512, (x) => {
    brickCourse(x, 0, 0, 1024, 512, 8, 10, rand(seed), tones, joint, 6);
    speck(x, 1024, 512, 5000, seed + 2, "#3b1d16", "#e9c8b4", 0.14);
  }), roughness: 0.92 });
  const steel = std({ color: "#25302d", roughness: 0.55, metalness: 0.35 });
  const col = canvasTex(128, 512, (x) => {
    x.save();
    x.rotate(Math.PI / 2);
    x.drawImage(paint(RED, 4).image as HTMLCanvasElement, 0, -128, 512, 128);
    x.restore();
    // 주의초: 기둥머리의 검은 띠에 흰 꽃 점
    x.fillStyle = "#1c2320";
    x.fillRect(0, 30, 128, 18);
    x.fillStyle = "#efe9da";
    for (let i = 0; i < 6; i++) {
      x.beginPath();
      x.arc(10 + i * 21.4, 39, 5, 0, 6.3);
      x.fill();
    }
    x.fillRect(0, 28, 128, 2);
    x.fillRect(0, 48, 128, 2);
  });
  const redP = canvasTex(256, 128, (x) => {
    x.drawImage(paint("#9a5048", 6).image as HTMLCanvasElement, 0, 0, 256, 128);
    x.strokeStyle = "#1f1614";
    x.lineWidth = 3;
    x.strokeRect(9, 9, 238, 110);
    x.strokeStyle = "#e9dcc8";
    x.lineWidth = 2;
    x.strokeRect(13, 13, 230, 102);
  });
  const lat = canvasTex(256, 256, (x) => {
    x.fillStyle = "#23382f";
    x.fillRect(0, 0, 256, 256);
    x.strokeStyle = "#4c8c79";
    x.lineWidth = 9;
    for (let i = -10; i <= 10; i++) {
      x.beginPath();
      x.moveTo(i * 32, 0);
      x.lineTo(i * 32 + 256, 256);
      x.moveTo(i * 32, 256);
      x.lineTo(i * 32 + 256, 0);
      x.stroke();
    }
  });
  const grass = grassMaterial(night);
  if (!night) grass.color.set("#7c9650");
  const M: Record<string, THREE.Material> = {
    MS_brick: brick(["#b67c6b", "#c08874", "#a97060", "#c8947f", "#b07868", "#9f695b", "#c28d7b"], "#d3c8bd", 41),
    MS_brickD: brick(["#8d6153", "#986d5e", "#7d564a", "#a17566", "#865c4f", "#74544a"], "#a99d91", 43),
    MS_band: std({ map: graniteTex("#e6e4dd", 15), roughness: 0.9 }),
    MS_stone: std({ map: graniteTex("#bdb8ae", 16), roughness: 0.92 }),
    MS_jang: std({ map: graniteTex("#cdc0aa", 28), roughness: 0.94 }),
    MS_jeon: std({ map: graniteTex("#7f7d79", 29, [3, 3]), roughness: 0.94 }),
    MS_step: std({ map: graniteTex("#a9a8a4", 17, [1, 2]), roughness: 0.92 }),
    MS_slab: std({ map: graniteTex("#c6c2b9", 18), roughness: 0.92 }),
    MS_conc: std({ map: graniteTex("#b4b2ac", 19), roughness: 0.95 }),
    MS_white: glow(std({ color: "#eeece5", roughness: 0.92 }), "#ffe2bb", 0.1, null),
    MS_lime: std({ map: graniteTex("#e4e1d8", 20), roughness: 0.95 }),
    MS_steel: steel,
    MS_win: glow(std({ map: winTex(night), roughness: 0.12, envMap: env, envMapIntensity: night ? 0.2 : 0.55 }), "#ffd08a", 0.75),
    MS_sign: glow(std({ map: signTex(), roughness: 0.9 }), "#ffffff", 0.45),
    MS_terra: std({ map: terraTex(), color: onMap ? "#ffffff" : "#a98e72", roughness: 0.88 }),
    MS_tile: std({ color: "#ffffff", roughness: 0.78 }),
    MS_zinc: std({ map: zincTex(), roughness: 0.55, metalness: 0.25 }),
    MS_glass: pane("glass", { roughness: 0.06, metalness: 0.1 }, 0.55),
    MS_milk: pane("milk", { roughness: 0.3 }, 0.8),
    MS_fog: pane("fog", { roughness: 0.22, envMapIntensity: night ? 0.2 : 0.5 }, 1),
    MS_blind: pane("blind", { roughness: 0.18, envMapIntensity: night ? 0.15 : 0.35 }, 0.75),
    MS_lit: new THREE.MeshBasicMaterial({ color: night ? "#fff0d2" : "#fbf6ea" }),
    MS_dark: std({ color: "#1f1e1d", roughness: 0.9 }),
    MS_black: std({ color: "#2a211d", roughness: 0.8 }),
    MS_frame: std({ color: "#3b454c", roughness: 0.5, metalness: 0.4 }),
    MS_metal: std({ color: "#5b5e61", roughness: 0.6, metalness: 0.35 }),
    MS_rail: std({ color: "#8d9194", roughness: 0.4, metalness: 0.6 }),
    MS_rope: std({ color: "#57524b" }),
    MS_roof: std({ map: graniteTex("#9d9b94", 24), roughness: 1 }),
    MS_sky: glow(std({ color: "#dfe7e6", roughness: 0.25, envMap: env, envMapIntensity: 0.4 }), "#ffe7c0", 0.6, null),
    MS_rubble: std({ map: rubbleTex(), roughness: 1 }),
    MS_banner: glow(std({ map: bannerTex(), roughness: 0.9 }), "#ffffff", 0.3),
    MS_pylon: glow(std({ map: pylonTex(), roughness: 0.6 }), "#ffffff", 0.35),
    MS_wood: std({ map: grainTex("#c9a26a", "#93703f", "#e2c190", { seed: 33, lines: 60, knots: 1 }), roughness: 0.75 }),
    MS_pave: std({ map: paveTex(["#93949a", "#9b9ca0", "#8a8b91", "#a3a3a5", "#96979b"], "#6c6c6e", 51, 12), color: "#d4d2cc", roughness: 0.95 }),
    MS_paveD: std({ map: paveTex(["#4d4d52", "#56565b", "#46464b"], "#37373a", 52, 6, 512), roughness: 0.95 }),
    MS_paveT: std({ map: paveTex(["#c8b79c", "#d2c2a8", "#bfae92"], "#948670", 53, 6, 512), roughness: 0.95 }),
    MS_madang: std({ map: madangTex(), roughness: 1 }),
    MS_yellow: std({ color: "#dca63a", roughness: 0.85 }),
    MS_court: std({ map: graniteTex("#a8a59d", 27, [2, 2]), roughness: 0.95 }),
    MS_masato: std({ map: canvasTex(512, 512, (x) => {
      x.fillStyle = "#a58d78";
      x.fillRect(0, 0, 512, 512);
      const r = rand(71);
      for (let i = 0; i < 40; i++) {
        x.globalAlpha = 0.07;
        x.fillStyle = r() < 0.5 ? "#a98862" : "#e6d6bd";
        for (const [dx, dy] of [[0, 0], [512, 0], [0, 512], [-512, 0], [0, -512]]) {
          x.beginPath();
          x.ellipse(r() * 0 + ((i * 137) % 512) + dx, ((i * 211) % 512) + dy, 40 + ((i * 17) % 60), 24 + ((i * 29) % 40), i, 0, 6.3);
          x.fill();
        }
      }
      x.globalAlpha = 1;
      speck(x, 512, 512, 16000, 72, "#86684a", "#fff3dc", 0.22);
    }), roughness: 1 }),
    MS_lawn: grass,
    MS_ashlar: std({ map: ashlarTex(), roughness: 0.95 }),
    MS_plant: std({ color: "#7d9a3e", roughness: 0.9, side: THREE.DoubleSide }),
    MS_bark: std({ color: "#5a4633", roughness: 1 }),
    // 종친부
    MS_col: glow(std({ map: col, roughness: 0.72 }), "#ffb080", 0.1),
    MS_red: glow(std({ map: paint(RED, 5), roughness: 0.75 }), "#ffb080", 0.08),
    MS_redP: glow(std({ map: redP, roughness: 0.8 }), "#ffb080", 0.1),
    MS_green: glow(std({ map: paint(GREEN, 9), roughness: 0.75 }), "#ffcf9a", 0.12),
    MS_beam: glow(std({ map: beamTex(), roughness: 0.75 }), "#ffcf9a", 0.18),
    MS_beamP: glow(std({ map: beamPlainTex(), roughness: 0.75 }), "#ffcf9a", 0.16),
    MS_ikgong: glow(std({ map: ikgongTex(), roughness: 0.75 }), "#ffcf9a", 0.18),
    MS_fly: glow(std({ map: canvasTex(64, 128, (x) => {
      x.fillStyle = GREEN;
      x.fillRect(0, 0, 64, 128);
      for (let i = 0; i < 4; i++) {
        x.fillStyle = "#cf7355";
        x.fillRect(0, i * 32, 64, 9);
        x.fillStyle = "#efe6d2";
        x.fillRect(0, i * 32 + 9, 64, 2);
      }
    }), roughness: 0.75 }), "#ffcf9a", 0.16),
    MS_flyEnd: glow(std({ map: canvasTex(64, 64, (x) => {
      x.fillStyle = "#2c6f58";
      x.fillRect(0, 0, 64, 64);
      x.strokeStyle = "#efe9da";
      x.lineWidth = 5;
      x.strokeRect(8, 8, 48, 48);
      x.fillStyle = "#efe9da";
      for (const [a, b] of [[32, 20], [32, 44], [20, 32], [44, 32]]) {
        x.beginPath();
        x.arc(a, b, 7, 0, 6.3);
        x.fill();
      }
      x.fillStyle = "#c8553d";
      x.beginPath();
      x.arc(32, 32, 5, 0, 6.3);
      x.fill();
    }), roughness: 0.75 }), "#ffcf9a", 0.2),
    MS_salmon: glow(std({ color: "#c9674a", roughness: 0.8 }), "#ffb080", 0.1, null),
    MS_lat: glow(std({ map: lat, roughness: 0.85 }), "#ffd09a", 0.5),
    MS_door: glow(std({ map: paint("#5f998b", 14), roughness: 0.75 }), "#ffcf9a", 0.06),
    MS_paper: glow(std({ color: "#b3c3b9", roughness: 0.9 }), "#ffcf94", 0.8, null),
    MS_board: glow(std({ map: boardTex(), roughness: 0.7 }), "#ffffff", 0.3),
    MS_soffit: glow(std({ color: "#d8d0bc", roughness: 0.95 }), "#ffcf9a", 0.12, null),
    CW_wood: glow(std({ map: paint(GREEN, 9), roughness: 0.75 }), "#ffcf9a", 0.12),
    CW_woodEnd: glow(std({ map: flowerEndTex(), roughness: 0.75 }), "#ffcf9a", 0.2),
    CW_ridge: std({ map: canvasTex(256, 128, (x) => {
      const r = rand(17);
      for (let i = 0; i < 16; i++) {
        x.fillStyle = mixHex("#4b4b4b", "#77746d", r());
        x.fillRect(i * 16, 0, 16, 128);
        x.fillStyle = "#2b2b2a";
        x.fillRect(i * 16, 0, 1.2, 128);
      }
      speck(x, 256, 128, 1200, 3, "#262625", "#cfc9bb", 0.14);
    }), roughness: 0.88 }),
    CW_mortar: std({ color: "#ddd8cc", roughness: 0.96 }),
    CW_mak: std({ map: makTex(), roughness: 0.85, emissive: new THREE.Color("#2a2926") }),
    CW_tile: std({ color: "#ffffff", roughness: 0.82, side: THREE.DoubleSide }),
  };
  // 지도는 빛이 더 밝아 옅은 재질이 날아감
  if (onMap && !night) for (const k of ["MS_terra", "MS_brick", "MS_brickD", "MS_conc", "MS_white", "MS_lawn", "MS_masato", "MS_pave", "MS_roof"]) (M[k] as THREE.MeshStandardMaterial | undefined)?.color.multiplyScalar(k === "MS_terra" ? 0.72 : 0.84);
  return M;
}
