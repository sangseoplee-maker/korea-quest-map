import * as THREE from "three";
import type { FaceStyle } from "@/lib/charas";

/**
 * 애니메이션풍 얼굴 그림 (눈·눈썹·코·입·볼 홍조)을 코드로 직접 그려 텍스처로 만듦.
 * 캐릭터마다 눈매·눈썹·입·주근깨가 달라서 같은 얼굴이 하나도 없음.
 * 캔버스가 없는 곳(미리보기 그림 만들기)에서도 똑같이 그려지도록 픽셀을 직접 칠함.
 * 좌표: u,v 0~1, v는 위쪽이 1. 얼굴 가운데 = (0.5, 0.5).
 */
export type FaceMode = "open" | "blink" | "curious" | "happy";
export interface FaceOpts {
  eye: string; // 눈동자 색
  brow: string; // 눈썹 색 (머리색)
  skin: string; // 그림자 색 계산용
  girl: boolean; // 속눈썹을 조금 더 길게
  style: FaceStyle;
}

type RGBA = [number, number, number, number];
const hex = (h: string, a = 1): RGBA => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, a];
};
const mix = (a: RGBA, b: RGBA, k: number): RGBA => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
const alpha = (c: RGBA, a: number): RGBA => [c[0], c[1], c[2], a];
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

// 거리 함수 (음수 = 안쪽)
const ellipse = (x: number, y: number, cx: number, cy: number, a: number, b: number) => {
  const dx = (x - cx) / a, dy = (y - cy) / b;
  return (Math.sqrt(dx * dx + dy * dy) - 1) * Math.min(a, b);
};
/** 타원 둘레의 일부를 굵기 th로 그은 선. 각도는 라디안, 0 = 오른쪽, 위가 +. */
const arc = (x: number, y: number, cx: number, cy: number, a: number, b: number, th: number, from: number, to: number) => {
  const ang = Math.atan2((y - cy) / b, (x - cx) / a);
  if (ang < from || ang > to) {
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
/** 굵기가 a쪽 ta에서 b쪽 tb로 변하는 선 (눈썹처럼 한쪽이 가늘어지는 획) */
const taper = (x: number, y: number, ax: number, ay: number, bx: number, by: number, ta: number, tb: number) => {
  const px = x - ax, py = y - ay, vx = bx - ax, vy = by - ay;
  const h = Math.max(0, Math.min(1, (px * vx + py * vy) / (vx * vx + vy * vy)));
  return Math.hypot(px - vx * h, py - vy * h) - (ta + (tb - ta) * h);
};

/** 눈매별 모양: 가로·세로 반지름, 기울기(바깥 끝이 올라가면 +), 눈동자 크기 */
const EYE_SHAPES = {
  round: { A: 0.094, B: 0.122, tilt: 0, ia: 0.072, ib: 0.104 },
  almond: { A: 0.104, B: 0.092, tilt: 0.12, ia: 0.066, ib: 0.088 },
  droopy: { A: 0.1, B: 0.106, tilt: -0.17, ia: 0.072, ib: 0.096 },
  cat: { A: 0.1, B: 0.094, tilt: 0.26, ia: 0.06, ib: 0.088 },
  narrow: { A: 0.104, B: 0.07, tilt: 0.05, ia: 0.058, ib: 0.074 },
  smiley: { A: 0.098, B: 0.112, tilt: 0.04, ia: 0.07, ib: 0.1 },
} as const;

type Layer = (sdf: (x: number, y: number) => number, col: RGBA | ((x: number, y: number) => RGBA), soft?: number) => void;

function makeCanvas(size: number) {
  const buf = new Float32Array(size * size * 4);
  const px = 1 / size;
  const layer: Layer = (sdf, col, soft = 1) => {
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
  const done = () => {
    const out = new Uint8Array(size * size * 4);
    for (let k = 0; k < size * size; k++) {
      for (let ch = 0; ch < 3; ch++) out[k * 4 + ch] = Math.round(Math.max(0, Math.min(255, buf[k * 4 + ch])));
      out[k * 4 + 3] = Math.round(Math.max(0, Math.min(1, buf[k * 4 + 3])) * 255);
    }
    return out;
  };
  return { layer, done };
}

export function paintFace(size: number, mode: FaceMode, o: FaceOpts): Uint8Array {
  const { layer, done } = makeCanvas(size);
  const st = o.style;
  const eye = hex(o.eye), brow = hex(o.brow), skin = hex(o.skin);
  const lash = hex("#2a1a16");
  const shade = mix(skin, [120, 60, 50, 1], 0.4);
  const white: RGBA = [255, 255, 255, 1];
  const shape = EYE_SHAPES[st.eye];
  const sz = (st.eyeSize ?? 1) * 1.2; // 큼직한 눈 (애니풍)
  const ey = 0.44; // 눈 높이 (얼굴 가운데보다 살짝 아래 = 애니풍 비율)
  const EX = 0.228 * (st.eyeGap ?? 1); // 눈 사이 반 거리
  const A = shape.A * sz, B = shape.B * sz * (mode === "curious" ? 1.06 : 1);

  // 볼 홍조 (+ 원하면 빗금) · 주근깨 · 점
  const blush = st.blush ?? 0.32;
  for (const sx of [-1, 1]) {
    const cx = 0.5 + sx * 0.29, cy = 0.265;
    layer((x, y) => ellipse(x, y, cx, cy, 0.078, 0.042), [255, 135, 135, mode === "happy" ? blush * 1.35 : blush], 16);
    if (st.hatch) {
      for (let n = 0; n < 3; n++) {
        const bx = cx - 0.03 + n * 0.028;
        layer((x, y) => segment(x, y, bx, cy - 0.016, bx + 0.014, cy + 0.014, 0.0032), [235, 110, 110, 0.5]);
      }
    }
    if (st.freckles) {
      const dots = [[-0.035, 0.028], [-0.01, 0.04], [0.016, 0.03], [0.04, 0.042], [0.0, 0.012], [0.028, 0.012]];
      for (const [dx, dy] of dots) layer((x, y) => ellipse(x, y, cx - sx * 0.02 + dx, cy + dy, 0.0065, 0.0065), alpha(mix(skin, [140, 80, 50, 1], 0.55), 0.75), 1.5);
    }
  }
  if (st.mole) {
    const mx = 0.5 + st.mole * (EX + A * 0.55);
    layer((x, y) => ellipse(x, y, mx, ey - B - 0.03, 0.0075, 0.0075), alpha(mix(skin, lash, 0.7), 0.9), 1.5);
  }

  // 눈썹 (모양별, 궁금하면 위로)
  const browC = mix(brow, lash, 0.45);
  const lift = mode === "curious" ? 0.03 : mode === "happy" ? 0.012 : 0;
  for (const sx of [-1, 1]) {
    const cx = 0.5 + sx * EX;
    const by = ey + B * 0.55 + 0.095 + lift;
    const inX = cx - sx * 0.07, outX = cx + sx * 0.075;
    switch (st.brow) {
      case "soft":
        layer((x, y) => arc(x, y, cx + sx * 0.01, by - 0.065, 0.085, 0.07, 0.0105, Math.PI * 0.28, Math.PI * 0.72), browC);
        break;
      case "arched":
        layer((x, y) => arc(x, y, cx + sx * 0.012, by - 0.075, 0.08, 0.085, 0.01, Math.PI * 0.22, Math.PI * 0.78), browC);
        break;
      case "straight":
        layer((x, y) => taper(x, y, inX, by - 0.004, outX, by + 0.004, 0.015, 0.008), browC);
        break;
      case "thick":
        layer((x, y) => taper(x, y, inX, by - 0.012, outX, by + 0.01, 0.02, 0.011), browC);
        break;
      case "worried":
        layer((x, y) => taper(x, y, inX, by + 0.016, outX, by - 0.012, 0.014, 0.008), browC);
        break;
    }
  }

  for (const sx of [-1, 1]) {
    const cx = 0.5 + sx * EX;
    const th = shape.tilt * sx;
    const cs = Math.cos(th), sn = Math.sin(th);
    // 눈 안쪽 좌표 (기울기를 풀어 바깥쪽 = sx 방향)
    const L = (x: number, y: number) => {
      const dx = x - cx, dy = y - ey;
      return [dx * cs + dy * sn, -dx * sn + dy * cs] as const;
    };
    const G = (lx: number, ly: number) => [cx + lx * cs - ly * sn, ey + lx * sn + ly * cs] as const;

    if (mode === "blink" || mode === "happy") {
      if (mode === "blink") {
        // 감은 눈: 아래로 둥근 선
        layer((x, y) => { const [lx, ly] = L(x, y); return arc(lx, ly, 0, 0.02, A * 1.02, 0.05, 0.011, -Math.PI * 0.88, -Math.PI * 0.12); }, lash);
      } else {
        // 웃는 눈: 위로 둥근 반달
        layer((x, y) => { const [lx, ly] = L(x, y); return arc(lx, ly, 0, -0.03, A * 0.95, 0.065, 0.012, Math.PI * 0.12, Math.PI * 0.88); }, lash);
      }
      const [ox, oy] = G(sx * A * 0.95, mode === "blink" ? 0.012 : 0.0);
      layer((x, y) => segment(x, y, ox, oy, ox + sx * 0.03, oy + 0.022, 0.0075), lash);
      continue;
    }

    // 눈 모양 (웃는 눈매는 아래 눈꺼풀이 볼에 밀려 올라감)
    const eyeSdf = (x: number, y: number) => {
      const [lx, ly] = L(x, y);
      let d = ellipse(lx, ly, 0, 0, A, B);
      if (st.eye === "smiley") d = Math.max(d, B * 1.12 - Math.hypot(lx, ly + B * 1.55));
      return d;
    };
    // 흰자 (위쪽은 눈꺼풀 그림자)
    layer(eyeSdf, (x, y) => {
      const [, ly] = L(x, y);
      return mix(white, mix(skin, [150, 120, 120, 1], 0.4), clamp01((ly - B * 0.25) / (B * 0.75)) * 0.45);
    });
    // 눈동자: 위는 진하고 아래로 갈수록 밝게
    const ia = shape.ia * sz, ib = shape.ib * sz;
    const top = mix(eye, [10, 6, 6, 1], 0.55), bot = mix(eye, [255, 240, 220, 1], 0.28);
    const icx = cx + sx * 0.003, icy = ey - B * 0.08 + (mode === "curious" ? 0.012 : 0);
    const inEye = (x: number, y: number, d: number) => Math.max(d, eyeSdf(x, y));
    layer(
      (x, y) => inEye(x, y, ellipse(x, y, icx, icy, ia, ib)),
      (x, y) => mix(top, bot, clamp01((icy + ib * 0.75 - y) / (ib * 1.5))),
    );
    layer((x, y) => inEye(x, y, Math.abs(ellipse(x, y, icx, icy, ia, ib)) - 0.0055), mix(eye, lash, 0.7));
    layer((x, y) => inEye(x, y, ellipse(x, y, icx, icy + 0.004, ia * 0.48, ib * 0.54)), mix(eye, lash, 0.82));
    // 아래쪽 반사광 (밝은 반달)
    layer((x, y) => inEye(x, y, Math.max(ellipse(x, y, icx, icy - ib * 0.45, ia * 0.58, ib * 0.22), ellipse(x, y, icx, icy, ia * 0.92, ib * 0.95))), alpha(mix(eye, white, 0.5), 0.6), 3);
    // 반짝임: 크게 하나, 작게 하나 (빛은 늘 같은 쪽에서)
    layer((x, y) => inEye(x, y, ellipse(x, y, icx - ia * 0.32, icy + ib * 0.34, ia * 0.32, ib * 0.28)), white);
    layer((x, y) => inEye(x, y, ellipse(x, y, icx + ia * 0.36, icy - ib * 0.3, ia * 0.15, ia * 0.15)), white);

    // 윗속눈썹: 눈 윗선을 따라, 바깥으로 갈수록 굵게
    layer((x, y) => {
      const [lx, ly] = L(x, y);
      const t = 0.009 + 0.008 * clamp01((lx * sx) / A + 0.3);
      return Math.max(Math.abs(eyeSdf(x, y)) - t, -(ly - B * 0.08));
    }, lash);
    // 바깥 끝 속눈썹
    const wing = st.eye === "cat" ? 0.05 : o.girl ? 0.04 : 0.018;
    const [ox, oy] = G(sx * A * 0.97, B * 0.32);
    const [wx, wy] = G(sx * (A * 0.97 + wing), B * 0.32 + wing * 0.6);
    layer((x, y) => taper(x, y, ox, oy, wx, wy, o.girl ? 0.01 : 0.008, 0.003), lash);
    if (o.girl) {
      const [w2x, w2y] = G(sx * (A * 0.85 + wing * 0.55), B * 0.62 + wing * 0.7);
      const [s2x, s2y] = G(sx * A * 0.78, B * 0.6);
      layer((x, y) => taper(x, y, s2x, s2y, w2x, w2y, 0.007, 0.0025), lash);
    }
    // 쌍꺼풀 선
    if (st.fold) {
      layer((x, y) => {
        const [lx, ly] = L(x, y);
        return Math.max(arc(lx, ly, sx * 0.005, B * 0.1, A * 1.02, B * 1.12, 0.0032, Math.PI * 0.2, Math.PI * 0.82), -(ly - B * 0.6));
      }, alpha(shade, 0.65));
    }
    // 아래 속눈썹 (바깥쪽만 짧고 가늘게) / 웃는 눈매는 아랫눈꺼풀 선
    if (st.eye === "smiley") {
      layer((x, y) => { const [lx, ly] = L(x, y); return Math.max(Math.abs(B * 1.12 - Math.hypot(lx, ly + B * 1.55)) - 0.0045, ellipse(lx, ly, 0, 0, A * 1.02, B * 1.05)); }, alpha(mix(lash, skin, 0.3), 0.85));
    } else {
      layer((x, y) => {
        const [lx, ly] = L(x, y);
        return Math.max(Math.abs(eyeSdf(x, y)) - 0.0042, ly + B * 0.25, -(lx * sx + A * 0.35));
      }, alpha(mix(lash, skin, 0.35), 0.85));
    }
  }

  // 코: 옆 그림자 + 콧등 빛
  layer((x, y) => segment(x, y, 0.508, 0.335, 0.498, 0.31, 0.0085), alpha(shade, 0.6), 2.5);
  layer((x, y) => ellipse(x, y, 0.492, 0.338, 0.007, 0.006), [255, 250, 245, 0.55], 2);

  // 입
  const mouthC = o.girl ? hex("#a8424f") : hex("#8f3f3a");
  const tongue = hex("#e98a8f");
  const my = 0.232;
  const openMouth = (w: number, h: number, teeth: boolean) => {
    const inside = (x: number, y: number) => Math.max(ellipse(x, y, 0.5, my + 0.004, w, h), y - (my + 0.004));
    layer(inside, mix(mouthC, [60, 20, 20, 1], 0.35));
    layer((x, y) => Math.max(inside(x, y), ellipse(x, y, 0.5, my - h * 0.95, w * 0.7, h * 0.55)), tongue);
    if (teeth) layer((x, y) => Math.max(inside(x, y), -(y - (my - h * 0.28))), [252, 250, 246, 1]);
    layer((x, y) => Math.max(Math.abs(inside(x, y)) - 0.004, y - (my + 0.009)), mouthC);
  };
  const m = mode === "curious" ? "o" : mode === "happy" ? (st.mouth === "grin" || st.mouth === "tooth" ? st.mouth : "open") : st.mouth;
  switch (m) {
    case "o":
      layer((x, y) => ellipse(x, y, 0.5, 0.2, 0.022, 0.027), mouthC);
      layer((x, y) => ellipse(x, y, 0.5, 0.19, 0.013, 0.012), tongue);
      break;
    case "smile":
      layer((x, y) => arc(x, y, 0.5, my, 0.05, 0.034, 0.0075, -Math.PI * 0.86, -Math.PI * 0.14), mouthC);
      break;
    case "small":
      layer((x, y) => arc(x, y, 0.5, my - 0.006, 0.03, 0.022, 0.007, -Math.PI * 0.85, -Math.PI * 0.15), mouthC);
      break;
    case "cat":
      for (const sx of [-1, 1]) layer((x, y) => arc(x, y, 0.5 + sx * 0.024, my - 0.002, 0.024, 0.021, 0.0068, -Math.PI * 0.95, -Math.PI * 0.05), mouthC);
      break;
    case "smirk":
      layer((x, y) => arc(x, y, 0.508, my + 0.002, 0.046, 0.028, 0.0072, -Math.PI * 0.8, -Math.PI * 0.08), mouthC);
      layer((x, y) => taper(x, y, 0.552, my - 0.003, 0.564, my + 0.013, 0.007, 0.004), mouthC);
      break;
    case "grin":
      openMouth(0.05, 0.048, false);
      break;
    case "tooth":
      openMouth(0.046, 0.044, true);
      break;
    case "open":
      openMouth(0.034, 0.036, false);
      break;
  }

  return done();
}

const cache = new Map<string, THREE.DataTexture>();
function toTexture(key: string, size: number, paint: () => Uint8Array) {
  let t = cache.get(key);
  if (!t) {
    t = new THREE.DataTexture(paint(), size, size, THREE.RGBAFormat);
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

/** 같은 얼굴은 한 번만 그림 (주변 여행자가 같은 캐릭터여도 공유) */
export function faceTexture(mode: FaceMode, o: FaceOpts, size = 256): THREE.DataTexture {
  const key = `${mode}|${o.eye}|${o.brow}|${o.skin}|${o.girl}|${JSON.stringify(o.style)}|${size}`;
  return toTexture(key, size, () => paintFace(size, mode, o));
}

/** 동물 눈: 큰 동그란 눈동자, 커다란 동공, 반짝임 (원판에 붙이는 그림) */
export function animalEyeTexture(iris: string, size = 128): THREE.DataTexture {
  return toTexture(`animal|${iris}|${size}`, size, () => {
    const { layer, done } = makeCanvas(size);
    const ir = hex(iris);
    const dark = hex("#1a1414");
    layer((x, y) => ellipse(x, y, 0.5, 0.5, 0.48, 0.48), dark);
    layer(
      (x, y) => ellipse(x, y, 0.5, 0.49, 0.41, 0.41),
      (x, y) => mix(mix(ir, dark, 0.35), mix(ir, [255, 245, 220, 1], 0.35), clamp01((0.75 - y) / 0.5)),
    );
    layer((x, y) => ellipse(x, y, 0.5, 0.5, 0.28, 0.3), dark);
    layer((x, y) => Math.max(ellipse(x, y, 0.5, 0.25, 0.25, 0.1), ellipse(x, y, 0.5, 0.49, 0.38, 0.38)), alpha(mix(ir, [255, 255, 255, 1], 0.45), 0.55), 3);
    layer((x, y) => ellipse(x, y, 0.36, 0.66, 0.13, 0.12), [255, 255, 255, 1]);
    layer((x, y) => ellipse(x, y, 0.64, 0.36, 0.06, 0.06), [255, 255, 255, 1]);
    layer((x, y) => ellipse(x, y, 0.62, 0.66, 0.035, 0.035), [255, 255, 255, 0.9]);
    return done();
  });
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
