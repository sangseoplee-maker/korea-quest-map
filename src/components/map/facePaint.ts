import * as THREE from "three";

/**
 * 애니메이션풍 얼굴 그림 (눈·눈썹·코·입·볼 홍조)을 코드로 직접 그려 텍스처로 만듦.
 * 캔버스가 없는 곳(미리보기 그림 만들기)에서도 똑같이 그려지도록 픽셀을 직접 칠함.
 * 좌표: u,v 0~1, v는 위쪽이 1. 얼굴 가운데 = (0.5, 0.5).
 */
export type FaceMode = "open" | "blink" | "curious";
export interface FaceOpts {
  eye: string; // 눈동자 색
  brow: string; // 눈썹 색 (머리색)
  skin: string; // 코 그림자 색 계산용
  girl: boolean; // 속눈썹을 조금 더 길게
}

type RGBA = [number, number, number, number];
const hex = (h: string, a = 1): RGBA => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, a];
};
const mix = (a: RGBA, b: RGBA, k: number): RGBA => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];

// 거리 함수 (음수 = 안쪽)
const ellipse = (x: number, y: number, cx: number, cy: number, a: number, b: number) => {
  const dx = (x - cx) / a, dy = (y - cy) / b;
  return (Math.sqrt(dx * dx + dy * dy) - 1) * Math.min(a, b);
};
/** 타원 둘레의 일부를 굵기 th로 그은 선. 각도는 라디안, 0 = 오른쪽, 위가 +. */
const arc = (x: number, y: number, cx: number, cy: number, a: number, b: number, th: number, from: number, to: number) => {
  const ang = Math.atan2((y - cy) / b, (x - cx) / a);
  if (ang < from || ang > to) {
    // 끝은 둥글게
    const p1 = [cx + Math.cos(from) * a, cy + Math.sin(from) * b], p2 = [cx + Math.cos(to) * a, cy + Math.sin(to) * b];
    return Math.min(Math.hypot(x - p1[0], y - p1[1]), Math.hypot(x - p2[0], y - p2[1])) - th;
  }
  return Math.abs(ellipse(x, y, cx, cy, a, b)) - th;
};
const segment = (x: number, y: number, ax: number, ay: number, bx: number, by: number, th: number) => {
  const px = x - ax, py = y - ay, vx = bx - ax, vy = by - ay;
  const h = Math.max(0, Math.min(1, (px * vx + py * vy) / (vx * vx + vy * vy)));
  return Math.hypot(px - vx * h, py - vy * h) - th;
};

export function paintFace(size: number, mode: FaceMode, o: FaceOpts): Uint8Array {
  const buf = new Float32Array(size * size * 4); // 미리곱하지 않은 rgba, 0~1 alpha
  const px = 1 / size;
  const layer = (sdf: (x: number, y: number) => number, col: RGBA | ((x: number, y: number) => RGBA), soft = 1) => {
    for (let j = 0; j < size; j++) {
      const y = (j + 0.5) * px;
      for (let i = 0; i < size; i++) {
        const x = (i + 0.5) * px;
        const d = sdf(x, y);
        const cov = Math.max(0, Math.min(1, 0.5 - d / (px * soft)));
        if (cov <= 0) continue;
        const c = typeof col === "function" ? col(x, y) : col;
        const a = c[3] * cov;
        const k = (j * size + i) * 4;
        const da = buf[k + 3];
        const na = a + da * (1 - a);
        for (let ch = 0; ch < 3; ch++) buf[k + ch] = na > 0 ? (c[ch] * a + buf[k + ch] * da * (1 - a)) / na : 0;
        buf[k + 3] = na;
      }
    }
  };

  const eye = hex(o.eye), brow = hex(o.brow), skin = hex(o.skin);
  const lash = hex("#2a1a16");
  const white: RGBA = [255, 255, 255, 1];
  const ey = 0.44; // 눈 높이 (얼굴 가운데보다 살짝 아래 = 애니풍 비율)
  const EX = 0.215; // 눈 사이 반 거리
  const A = 0.094, B = 0.122; // 눈 흰자 반지름

  // 볼 홍조 + 빗금
  for (const sx of [-1, 1]) {
    const cx = 0.5 + sx * 0.27, cy = 0.31;
    layer((x, y) => ellipse(x, y, cx, cy, 0.075, 0.04), [255, 140, 140, 0.32], 14);
    for (let n = 0; n < 3; n++) {
      const bx = cx - 0.03 + n * 0.028;
      layer((x, y) => segment(x, y, bx, cy - 0.018, bx + 0.016, cy + 0.016, 0.0035), [235, 110, 110, 0.55]);
    }
  }

  for (const sx of [-1, 1]) {
    const cx = 0.5 + sx * EX;
    // 눈썹: 가는 곡선 (궁금할 땐 위로)
    const by = ey + (mode === "curious" ? 0.2 : 0.17);
    layer((x, y) => arc(x, y, cx + sx * 0.01, by - 0.06, 0.085, 0.07, 0.0075, Math.PI * 0.28, Math.PI * 0.72), mix(brow, lash, 0.3));

    if (mode === "blink") {
      // 감은 눈: 아래로 둥근 선 + 속눈썹 끝
      layer((x, y) => arc(x, y, cx, ey + 0.02, A * 1.02, 0.05, 0.011, -Math.PI * 0.88, -Math.PI * 0.12), lash);
      layer((x, y) => segment(x, y, cx + sx * A * 0.95, ey + 0.012, cx + sx * (A + 0.03), ey + 0.035, 0.008), lash);
      continue;
    }
    const lookX = sx * 0.004, lookY = mode === "curious" ? 0.012 : 0;
    // 흰자
    layer((x, y) => ellipse(x, y, cx, ey, A, B), white);
    // 눈동자: 위는 진하고 아래로 갈수록 밝게
    const top = mix(eye, [10, 6, 6, 1], 0.55), bot = mix(eye, [255, 240, 220, 1], 0.25);
    const ic = cx + lookX, iy = ey - 0.012 + lookY;
    layer(
      (x, y) => Math.max(ellipse(x, y, ic, iy, 0.071, 0.105), ellipse(x, y, cx, ey, A, B)),
      (x, y) => mix(top, bot, Math.max(0, Math.min(1, (iy + 0.08 - y) / 0.16))),
    );
    // 눈동자 테두리·동공
    layer((x, y) => Math.max(Math.abs(ellipse(x, y, ic, iy, 0.071, 0.105)) - 0.006, ellipse(x, y, cx, ey, A, B)), mix(eye, lash, 0.7));
    layer((x, y) => ellipse(x, y, ic, iy + 0.005, 0.034, 0.056), mix(eye, lash, 0.8));
    // 아래쪽 반사광 (애니풍 눈의 밝은 반달)
    layer((x, y) => Math.max(ellipse(x, y, ic, iy - 0.045, 0.04, 0.022), ellipse(x, y, ic, iy, 0.066, 0.1)), mix(eye, [255, 255, 255, 1], 0.45).slice(0, 3).concat(0.65) as RGBA, 3);
    // 반짝임 두 개
    layer((x, y) => ellipse(x, y, ic - 0.022, iy + 0.035, 0.022, 0.028), white);
    layer((x, y) => ellipse(x, y, ic + 0.024, iy - 0.03, 0.011, 0.011), white);
    // 윗속눈썹: 굵은 곡선 + 바깥쪽 끝 올림
    layer((x, y) => arc(x, y, cx, ey - 0.004, A * 1.06, B * 1.02, 0.014, Math.PI * 0.12, Math.PI * 0.9), lash);
    const tipLen = o.girl ? 0.045 : 0.022;
    const ox = cx + sx * A * 0.98, oy = ey + B * 0.45;
    layer((x, y) => segment(x, y, ox, oy, ox + sx * tipLen, oy + tipLen * 0.55, o.girl ? 0.009 : 0.007), lash);
    if (o.girl) layer((x, y) => segment(x, y, ox - sx * 0.01, oy + 0.025, ox + sx * 0.018, oy + 0.055, 0.006), lash);
    // 아래 속눈썹 (짧고 가늘게)
    layer((x, y) => arc(x, y, cx, ey + 0.005, A * 0.95, B * 1.0, 0.004, -Math.PI * 0.7, -Math.PI * 0.3), mix(lash, skin, 0.35));
  }

  // 코: 작은 그림자 점
  layer((x, y) => segment(x, y, 0.505, 0.33, 0.495, 0.312, 0.008), mix(skin, [120, 60, 50, 1], 0.35).slice(0, 3).concat(0.7) as RGBA, 2);
  // 입
  const mouthC = hex("#8f3f3a");
  if (mode === "curious") {
    layer((x, y) => ellipse(x, y, 0.5, 0.2, 0.022, 0.027), mouthC);
    layer((x, y) => ellipse(x, y, 0.5, 0.19, 0.013, 0.012), hex("#e88a8a"));
  } else {
    layer((x, y) => arc(x, y, 0.5, 0.235, 0.04, 0.03, 0.0065, -Math.PI * 0.85, -Math.PI * 0.15), mouthC);
  }

  const out = new Uint8Array(size * size * 4);
  for (let k = 0; k < size * size; k++) {
    for (let ch = 0; ch < 3; ch++) out[k * 4 + ch] = Math.round(Math.max(0, Math.min(255, buf[k * 4 + ch])));
    out[k * 4 + 3] = Math.round(Math.max(0, Math.min(1, buf[k * 4 + 3])) * 255);
  }
  return out;
}

const cache = new Map<string, THREE.DataTexture>();
/** 같은 얼굴은 한 번만 그림 (주변 여행자가 같은 캐릭터여도 공유) */
export function faceTexture(mode: FaceMode, o: FaceOpts, size = 256): THREE.DataTexture {
  const key = `${mode}|${o.eye}|${o.brow}|${o.skin}|${o.girl}|${size}`;
  let t = cache.get(key);
  if (!t) {
    t = new THREE.DataTexture(paintFace(size, mode, o), size, size, THREE.RGBAFormat);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.needsUpdate = true;
    cache.set(key, t);
  }
  return t;
}

/**
 * 얼굴 앞쪽을 덮는 얇은 껍질 (반지름 r 공 앞면). 텍스처는 정면에서 비추듯 x,y로 붙임.
 * half: 텍스처가 덮는 반 폭 (월드 단위)
 */
export function faceShell(r: number, half: number): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(r, 40, 30, Math.PI / 2 - 1.05, 2.1, Math.PI / 2 - 1.0, 2.0);
  const pos = g.getAttribute("position");
  const uv = g.getAttribute("uv");
  for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / (2 * half), 0.5 + pos.getY(i) / (2 * half));
  uv.needsUpdate = true;
  return g;
}
