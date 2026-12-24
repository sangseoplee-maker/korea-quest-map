/**
 * 17차 (2): 롯데월드 어드벤처 부산 — 관광공사 사진과 대조해 실제 자리(OSM 건물·연못 윤곽)에 실물 크기로.
 * 뻐꾸기시계 정문·모자이크 분수 광장·돌성·주황 고리 코스터·청록 물보라 코스터·큰 그네·초록 지붕 농장 탑·큰 나무.
 * 놀이기구 궤도는 사진 모양을 본뜬 어림이고, 마스코트·나무 얼굴·로고는 그리지 않음.
 */
import * as THREE from "three";
import { both, canvas, type P2, type Put } from "./dioramaBuildings";
import { Batch, rng, strut } from "./dioramaKit";
import { lit, V } from "./dioramaProps";

type M = THREE.Material;

/** 제 자리·방향을 가진 조각 묶음 (+z 가 앞) */
function site(p: Put, x: number, z: number, ry: number, make: (b: Batch, g: THREE.Group) => void, y = p.H(x, z)) {
  const g = new THREE.Group(), b = new Batch();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  make(b, g);
  b.build(g);
  p.g.add(g);
  return g;
}

/** 여러 장면이 같이 쓰는 재질 */
function palette(p: Put) {
  const { kit, night } = p, R = rng(17);
  const speck = (bg: string, cs: string[], w: number, h: number, stagger: number, line: string, S = 256) => {
    const t = canvas(S, S, (x) => {
      x.fillStyle = line;
      x.fillRect(0, 0, S, S);
      for (let j = 0; j * h < S; j++)
        for (let i = -1; i * w < S; i++) {
          x.fillStyle = R() < 0.35 ? bg : cs[Math.floor(R() * cs.length)];
          x.fillRect(i * w + (j % 2) * stagger + 1.2, j * h + 1.2, w - 2.4, h - 2.4);
        }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  const stone = speck("#d9c9a4", ["#cdbb92", "#e3d6b6", "#c4b086", "#d4c49c"], 42.67, 25.6, 21, "#a8956d");
  const tile = speck("#de6a34", ["#c9502a", "#e8843f", "#d35a2c", "#b84426"], 21.33, 25.6, 10.6, "#7e2f1b");
  const shingle = speck("#a5603c", ["#93512f", "#b97149", "#874829", "#a9653f"], 21.33, 25.6, 10.6, "#4f2a19");
  const green = speck("#5d9a3a", ["#4c8530", "#74ae47", "#437a2b", "#659f3f"], 25.6, 32, 12.8, "#2c5420");
  const mosaic = speck("#2fa9b7", ["#1c8ba0", "#58c4cb", "#0f7089", "#8fdcdc", "#d7f1ef"], 12.8, 12.8, 0, "#d9eeee");
  const wood = canvas(256, 256, (x) => {
    x.fillStyle = "#7a4a2a";
    x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++) {
      x.fillStyle = ["#83522f", "#6f4224", "#8c5a35", "#774828"][i % 4];
      x.fillRect(i * 32 + 1, 0, 30, 256);
      x.fillStyle = "rgba(40,20,8,.25)";
      for (let k = 0; k < 7; k++) x.fillRect(i * 32 + 3 + R() * 24, R() * 200, 1.4, 30 + R() * 90);
    }
  });
  const rep = (t: THREE.Texture, u: number, v: number) => {
    const c = t.clone();
    c.wrapS = c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(u, v);
    c.needsUpdate = true;
    return c;
  };
  return {
    stone: kit.M("#ffffff", rep(stone, 1 / 5, 1 / 5), { roughness: 0.9 }),
    stoneR: (r: number, h: number) => kit.M("#fffefd", rep(stone, (2 * Math.PI * r) / 5, h / 5), { roughness: 0.9 }),
    tileR: (r: number, h: number) => kit.M("#fffdfe", rep(tile, Math.max(2, Math.round((2 * Math.PI * r) / 3.4)), Math.max(1, h / 3)), { roughness: 0.7 }),
    tile: kit.M("#fefefe", rep(tile, 1 / 3, 1 / 3), { roughness: 0.7, side: THREE.DoubleSide }),
    shingle: kit.M("#fdfdfd", rep(shingle, 1 / 3, 1 / 3), { roughness: 0.85, side: THREE.DoubleSide }),
    shingleR: (r: number, h: number) => kit.M("#fdfcfd", rep(shingle, Math.round((2 * Math.PI * r) / 3.2), h / 3), { roughness: 0.85 }),
    green: kit.M("#fcfcfc", rep(green, 1 / 3.4, 1 / 3.4), { roughness: 0.95, side: THREE.DoubleSide }),
    mosaic: kit.M("#fbfbfb", rep(mosaic, 1 / 1.6, 1 / 1.6), { roughness: 0.25, metalness: 0.1 }),
    wood: kit.M("#fafafa", rep(wood, 1 / 3, 1 / 3), { roughness: 0.85 }),
    ochre: kit.M("#e3b04c", undefined, { roughness: 0.85 }), cream: kit.M("#efe3c6", undefined, { roughness: 0.85 }), white: kit.M("#f3efe5", undefined, { roughness: 0.8 }),
    gold: kit.M("#d3a23a", undefined, { roughness: 0.32, metalness: 0.7 }), dark: kit.M("#4a2f1f", undefined, { roughness: 0.8 }), navy: kit.M("#243b66", undefined, { roughness: 0.45, metalness: 0.25 }),
    win: lit(kit, night, night ? "#ffd995" : "#3b4650", 1.1, { roughness: 0.2 }), glow: lit(kit, night, "#ffe0a0", 1.6),
  };
}
type Pal = ReturnType<typeof palette>;

const uvs = (g: THREE.BufferGeometry, u: number, v: number) => {
  const a = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v);
  return g;
};
/** 박공지붕 두 비탈 + 세모 벽 (용마루 = z 방향, 앞 박공이 +z). 처마 네모 w × d */
function gable(b: Batch, w: number, d: number, y: number, h: number, roof: M, tri: M | null, x = 0, z = 0, out = 0.7) {
  const L = Math.hypot(w / 2 + out, h * (1 + (2 * out) / w)), a = Math.atan2(h, w / 2);
  for (const s of [-1, 1]) {
    const g = uvs(new THREE.BoxGeometry(L, 0.28, d + 2 * out), L, d).translate((s * L) / 2, 0, 0).rotateZ(-s * a);
    b.add(g.translate(x, y + h + 0.1, z), roof);
  }
  if (tri)
    for (const s of [-1, 1]) {
      const g = new THREE.BufferGeometry(), q = z + (s * d) / 2;
      const P = s > 0 ? [x - w / 2, y, q, x + w / 2, y, q, x, y + h, q] : [x + w / 2, y, q, x - w / 2, y, q, x, y + h, q];
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, w, 0, w / 2, h], 2));
      g.computeVertexNormals();
      b.add(g, tri);
    }
}
/** 아치 창: 짙은 유리 + 돌 테 */
function arch(b: Batch, P: Pal, x: number, y: number, z: number, w: number, h: number, ry = 0, rim: M = P.gold) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h - w / 2);
  s.absarc(0, h - w / 2, w / 2, 0, Math.PI);
  s.lineTo(-w / 2, 0);
  const o = new THREE.Shape(s.getPoints(10).map((q) => q.clone().multiply(new THREE.Vector2(1 + 0.5 / w, 1 + 0.32 / h))));
  b.add(new THREE.ExtrudeGeometry(o, { depth: 0.22, bevelEnabled: false, curveSegments: 10 }).translate(0, -0.05, -0.1).rotateY(ry).translate(x, y, z), rim);
  b.add(new THREE.ShapeGeometry(s, 10).translate(0, 0, 0.15).rotateY(ry).translate(x, y, z), P.win);
}

/** 원뿔 지붕 둥근 탑 */
function turret(b: Batch, P: Pal, x: number, z: number, r: number, y0: number, h: number, cone: number, o: { wall?: M; roof?: M; flag?: string; windows?: number; flare?: number } = {}) {
  const f = o.flare ?? 1.22;
  b.add(new THREE.CylinderGeometry(r, r * 1.05, h, 20, 1).translate(x, y0 + h / 2, z), o.wall ?? P.stoneR(r, h));
  // 위가 넓어지는 윗단 + 금빛 띠
  b.add(new THREE.CylinderGeometry(r * f, r, r * 0.6, 20, 1).translate(x, y0 + h - r * 0.9, z), P.cream);
  b.add(new THREE.CylinderGeometry(r * f, r * f, r * 0.62, 20, 1).translate(x, y0 + h - r * 0.3, z), o.wall ?? P.stoneR(r, h));
  b.add(new THREE.CylinderGeometry(r * f * 1.04, r * f * 1.04, r * 0.12, 20, 1).translate(x, y0 + h - r * 0.6, z), P.gold);
  // 살짝 오목한 원뿔 (밑이 벌어짐)
  const prof = Array.from({ length: 9 }, (_, i) => new THREE.Vector2(Math.max(0.04, r * f * 1.18 * (1 - i / 8) ** 1.25), (i / 8) * cone));
  b.add(new THREE.LatheGeometry(prof, 20).translate(x, y0 + h, z), o.roof ?? P.tileR(r * f, cone));
  b.add(new THREE.SphereGeometry(r * 0.13 + 0.08, 8, 6).translate(x, y0 + h + cone, z), P.gold);
  b.add(new THREE.CylinderGeometry(0.05, 0.07, cone * 0.22 + 0.6, 5).translate(x, y0 + h + cone * 1.1, z), P.gold);
  for (let i = 0; i < (o.windows ?? 0); i++) {
    const a = -0.9 + (1.8 * i) / Math.max(1, (o.windows ?? 1) - 1), w = Math.min(1, r * 0.36);
    for (const yy of h > r * 7 ? [h * 0.35, h * 0.62, h - r * 1.5 - 1.6] : [h - r * 1.5 - 1.6]) if (yy > 1.5) arch(b, P, x + Math.sin(a) * r * 1.01, y0 + yy, z + Math.cos(a) * r * 1.01, w, w * 2.1, a, P.cream);
  }
}

/** 마법의 성: 언덕 단 위 크림색 돌성, 주황 원뿔 지붕, 금빛 장식 */
function castle(p: Put, P: Pal) {
  site(p, 194, -77, -Math.PI / 2, (b) => {
    const { kit } = p, rock = kit.M("#9a8f7c", undefined, { roughness: 1 }), grass = kit.M("#6d9148", undefined, { roughness: 1 });
    // 두 단 돌 축대와 가운데 계단
    for (const [w, d, y, h, z] of [[62, 34, 0, 3, -6], [48, 26, 3, 2.6, -8]] as const) {
      b.box(w, h, d, P.stone, 0, y, z, 0, [w / 2.4, h / 1.4]);
      b.box(w - 0.8, 0.12, d - 0.8, y ? P.cream : grass, 0, y + h, z);
    }
    for (let k = 0; k < 12; k++) b.box(12, 0.48, 0.62 * (12 - k), P.cream, 0, k * 0.46, 11 + 0.31 * (12 - k) - 0.2);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.add(new THREE.DodecahedronGeometry(1.1 + (i % 3) * 0.4).scale(1.2, 0.8, 1).translate(s * (10 + i * 4), 0.7, 12.4 + (i % 2)), rock);
    const Y = 5.6;
    // 본채: 돌 벽 + 가파른 주황 지붕 + 도머
    b.box(24, 11, 13, P.stone, 0, Y, -10, 0, [1, 1]);
    b.box(25, 0.5, 14, P.gold, 0, Y + 11, -10);
    gable(b, 24, 13, Y + 11.4, 0.1, P.tile, null, 0, -10);
    const hip = new THREE.CylinderGeometry(0.36, 1, 9.5, 4, 1).rotateY(Math.PI / 4).scale(17.6, 1, 9.8);
    b.add(uvs(hip, 60, 9.5).translate(0, Y + 16.2, -10), P.tile);
    for (const x of [-7.6, 0, 7.6]) {
      b.box(3, 3.4, 4, P.ochre, x, Y + 12.4, -5.4);
      gable(b, 3, 4, Y + 15.8, 2.6, P.tile, P.ochre, x, -5.4, 0.35);
      arch(b, P, x, Y + 13, -3.3, 1.2, 2.3);
    }
    // 가운데 앞채: 큰 아치 두 단과 금빛 발코니, 황토 벽, 뾰족 박공
    b.box(11, 13, 6, P.ochre, 0, Y, -1.5);
    for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.55, 0.7, 13.4, 10).translate(s * 5.5, Y + 6.7, 1.6), P.cream);
    gable(b, 11, 6, Y + 13, 7.6, P.tile, P.ochre, 0, -1.5, 0.6);
    arch(b, P, 0, Y, 1.7, 5, 6.4, 0, P.cream);
    arch(b, P, 0, Y + 7.6, 1.7, 3.6, 5, 0, P.gold);
    for (const s of [-1, 1]) arch(b, P, s * 3.7, Y + 7.8, 1.7, 1.3, 3.2, 0, P.gold);
    b.add(new THREE.CylinderGeometry(3.6, 2, 1.3, 20, 1, false, -Math.PI / 2, Math.PI).translate(0, Y + 6.7, 1.6), P.gold);
    for (let i = 0; i <= 12; i++) {
      const a = -Math.PI / 2 + (i / 12) * Math.PI;
      b.add(new THREE.CylinderGeometry(0.09, 0.09, 1, 5).translate(Math.sin(a) * 3.4, Y + 7.8, 1.6 + Math.cos(a) * 3.4), P.gold);
    }
    b.add(new THREE.TorusGeometry(3.4, 0.11, 5, 20, Math.PI).rotateX(Math.PI / 2).translate(0, Y + 8.3, 1.6), P.gold);
    b.add(new THREE.CylinderGeometry(0.9, 0.9, 0.3, 16).rotateX(Math.PI / 2).translate(0, Y + 16, 1.7), P.gold);
    // 탑: 사진처럼 왼쪽 뒤 높은 쌍탑, 앞쪽 낮은 탑들
    const T: [number, number, number, number, number, number][] = [
      [3.4, -13, 2.7, 0, 34, 11], [-4.6, -14, 2.1, 0, 27, 9], [6.6, -11, 1.5, 12, 14, 6.5], [-13, -4.4, 2.5, 0, 14, 8], [13, -4.4, 2.5, 0, 14, 8],
      [-12.6, -16, 2.2, 0, 20, 8], [12.6, -16, 2.2, 0, 17, 7], [-7.4, 2.4, 1.6, 0, 11, 6], [7.4, 2.4, 1.6, 0, 11, 6], [0.4, -9, 1.2, 15, 11, 5.5],
    ];
    for (const [x, z, r, y, h, c] of T) turret(b, P, x, z, r, Y + y, h, c, { windows: r > 1.4 ? 3 : 1 });
    // 옆 성벽과 모서리 탑
    for (const s of [-1, 1]) {
      b.box(12, 7, 1.6, P.stone, s * 19, Y - 2.6, -7, 0, [2, 1.2]);
      for (let i = 0; i < 7; i++) b.box(0.9, 0.9, 1.6, P.stone, s * (13.8 + i * 1.72), Y + 4.4, -7);
      turret(b, P, s * 25, -7, 2, Y - 2.6, 10.5, 6.5, { windows: 2 });
    }
    if (p.c) for (const [x, z] of [[-27, 6], [27, 5], [-22, 9], [22, 9], [-28, -16], [28, -17]]) b.tree(x, 3, z, 4.6, "bush");
  });
}

/** 모자이크 분수 광장: 청록 타일 물결 둘레 + 뿜는 물 */
function fountain(p: Put, P: Pal) {
  const { kit, night } = p, cx = 160, cz = -77, y = p.H(cx, cz), wave = (a: number, r: number) => r * (1 + 0.13 * Math.cos(a * 6));
  const water = kit.M(night ? "#2b8fb0" : "#7fd0e2", undefined, { roughness: 0.08, metalness: 0.15, ...(night ? { emissive: new THREE.Color("#1b86ab"), emissiveIntensity: 0.6 } : {}) });
  const { b } = p, N = 96, ringAt = (R: number, w: number, h: number, yy: number) => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], sec: P2[] = [[-w, 0], [-w, h * 0.7], [-w * 0.6, h], [w * 0.6, h], [w, h * 0.7], [w, 0]];
    for (let i = 0; i <= N; i++) sec.forEach(([o, e], j) => {
      const a = (i / N) * Math.PI * 2, r = wave(a, R) + o;
      pos.push(cx + Math.cos(a) * r * 0.82, yy + e, cz + Math.sin(a) * r);
      uv.push((i / N) * R * 6.2, j * 0.6);
    });
    for (let i = 0; i < N; i++) for (let j = 0; j < 5; j++) {
      const q = i * 6 + j;
      idx.push(q, q + 1, q + 7, q, q + 7, q + 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const disc = (R: number, yy: number) => {
    const s = new THREE.Shape(Array.from({ length: N }, (_, i) => {
      const a = (i / N) * Math.PI * 2;
      return new THREE.Vector2(Math.cos(a) * wave(a, R) * 0.82, Math.sin(a) * wave(a, R));
    }));
    return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(cx, yy, cz);
  };
  b.add(ringAt(12, 0.75, 0.75, y), P.mosaic);
  b.add(disc(11.6, y + 0.48), water);
  b.add(ringAt(5, 0.5, 1.7, y), P.mosaic);
  b.add(disc(4.8, y + 1.45), water);
  // 가운데 구리빛 받침 (인물상 대신 겹 접시)
  const cop = kit.M("#b8704a", undefined, { roughness: 0.35, metalness: 0.6 });
  b.add(new THREE.LatheGeometry([[0.9, 0], [0.5, 0.6], [0.45, 1.3], [1.9, 1.9], [2, 2.15], [0.5, 2.1], [0.32, 3], [1, 3.5], [1.05, 3.7], [0.3, 3.65], [0.22, 4.4], [0.4, 4.8], [0.02, 5.4]].map(([r, h]) => new THREE.Vector2(r, h)), 20).translate(cx, y + 1.3, cz), cop);
  // 물줄기: 시간에 따라 높이가 바뀌는 점
  const n = 1500, pos = new Float32Array(n * 3), sd = new Float32Array(n * 2), R = rng(5);
  for (let i = 0; i < n; i++) {
    const k = i % 30, a = (k / 18) * Math.PI * 2, o = k < 18 ? 9.2 : k < 26 ? 6.4 : 0;
    pos.set([cx + Math.cos(k < 18 ? a : (k * Math.PI) / 4) * o * 0.82, y + (o ? 0.5 : 6.2), cz + Math.sin(k < 18 ? a : (k * Math.PI) / 4) * o], i * 3);
    sd.set([R(), k + R() * 0.9], i * 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("sd", new THREE.BufferAttribute(sd, 2));
  g.boundingSphere = new THREE.Sphere(V(cx, y + 5, cz), 20);
  const u = { uT: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `attribute vec2 sd;uniform float uT;varying float vA;
      void main(){float k=floor(sd.y),q=fract(sd.y),l=fract(sd.x+uT*.55);bool mid=k>=26.;
        float h=mid?1.6:(k<18.?3.2+1.6*sin(uT*.8+k*.7):8.2+2.*sin(uT*.6));
        vec3 p=position;p.y+=h*4.*l*(1.-l)-(mid?l*l*3.:0.);vec2 d=vec2(cos(q*7.+k),sin(q*7.+k));
        p.xz+=d*(.1+l*(mid?1.7:.55));if(k<18.)p.xz+=normalize(vec2(${cx.toFixed(1)},${cz.toFixed(1)})-position.xz)*l*2.4;
        vA=(1.-l*.6);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(210./-v.z,1.2,9.);}`,
    fragmentShader: `varying float vA;void main(){vec2 c=gl_PointCoord-.5;float d=dot(c,c);if(d>.25)discard;gl_FragColor=vec4(vec3(${night ? ".72,.9,1." : ".97,.99,1."}),vA*(.5-d*2.)*1.1);}`,
  });
  const pts = new THREE.Points(g, m);
  p.g.add(pts);
  p.tick.push((t) => (u.uT.value = t));
}

/** 남색 아치 지붕 유리 정자 */
function pavilion(p: Put, P: Pal, x: number, z: number, ry: number) {
  site(p, x, z, ry, (b) => {
    const w = 20, d = 8, glass = p.kit.M(p.night ? "#ffd9a0" : "#5d7383", undefined, { roughness: 0.12, metalness: 0.4, ...(p.night ? { emissive: new THREE.Color("#ffbf70"), emissiveIntensity: 0.8 } : {}) });
    b.box(w, 0.9, d, p.kit.M("#a9684a", undefined, { roughness: 0.9 }), 0, 0, 0);
    b.box(w - 0.5, 3, d - 0.5, glass, 0, 0.9, 0);
    for (let i = 0; i <= 14; i++) for (const s of [-1, 1]) b.box(0.16, 3, 0.16, P.navy, -w / 2 + 0.2 + (i * (w - 0.4)) / 14, 0.9, s * (d / 2 - 0.2));
    b.box(w + 0.6, 0.4, d + 0.6, P.navy, 0, 3.8, 0);
    const roof = new THREE.CylinderGeometry(1, 1, w + 0.4, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
    b.add(roof.scale(1, 2.6, d / 2 + 0.2).translate(0, 4.1, 0), P.navy);
    for (let i = 0; i <= 10; i++) b.add(new THREE.TorusGeometry(1, 0.02, 4, 16, Math.PI).rotateY(Math.PI / 2).scale(1, 2.66, d / 2 + 0.26).translate(-w / 2 + (i * w) / 10, 4.1, 0), p.kit.M("#3a5686"));
    b.add(new THREE.SphereGeometry(3, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1).translate(0, 5.6, 0), p.kit.M("#2f6f9b", undefined, { roughness: 0.3, metalness: 0.4 }));
    b.add(new THREE.TorusGeometry(3, 0.16, 5, 24).rotateX(Math.PI / 2).translate(0, 5.7, 0), P.gold);
    b.add(new THREE.SphereGeometry(0.4, 8, 6).translate(0, 8, 0), P.gold);
  });
}

/** 뻐꾸기시계 정문: 나무 골조 박공집 + 원뿔 지붕 탑 + 갈색 차양 줄 */
function gate(p: Put, P: Pal) {
  site(p, 18.6, 2, -Math.PI / 2, (b) => {
    const { kit } = p, cob = P.stone;
    // 긴 매표 줄: 짙은 나무 차양과 돌 기둥
    b.box(58, 0.5, 6, P.wood, 0, 4.4, 1.6);
    b.box(58.6, 0.9, 0.4, P.dark, 0, 4.1, 4.7);
    b.box(56, 4.4, 1, P.dark, 0, 0, -1.2);
    for (let i = 0; i < 15; i++) {
      const x = -27 + i * 3.857;
      b.add(new THREE.CylinderGeometry(0.26, 0.34, 4.4, 8).translate(x, 2.2, 4.2), P.wood);
      if (i < 14) b.box(2.9, 2.5, 0.2, P.win, x + 1.93, 1, -0.6);
    }
    // 시계 집
    b.box(20, 6, 9, P.wood, 0, 4.9, -3.4);
    b.box(19, 4.6, 0.3, P.white, 0, 5.6, 1.2);
    gable(b, 20, 9, 10.9, 11.2, P.shingle, P.ochre, 0, -3.4, 1.5);
    // 처마 끝 물결 장식 + 골조
    for (const s of [-1, 1]) {
      strut(b, P.dark, s * 11.3, 9.6, 2.7, 0, 22.4, 2.7, 0.4, 0.9);
      for (let i = 0; i < 12; i++) b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 10).rotateX(Math.PI / 2).translate(s * (10.7 - i * 0.92), 9.55 + i * 1.03, 2.75), P.cream);
      strut(b, P.dark, s * 9.4, 5, 1.4, s * 9.4, 10.9, 1.4, 0.5);
      strut(b, P.dark, s * 5, 5, 1.4, s * 5, 10.9, 1.4, 0.4);
      strut(b, P.dark, s * 9, 11, 1.2, s * 4.6, 15.8, 1.2, 0.35);
      // 초록 덧문 창
      arch(b, P, s * 7.2, 6.4, 1.4, 1.7, 3.2, 0, P.dark);
      for (const q of [-1, 1]) b.box(0.8, 2.6, 0.16, kit.M("#7aa23c", undefined, { roughness: 0.8 }), s * 7.2 + q * 1.5, 6.5, 1.5);
      arch(b, P, s * 1.5, 16.1, 1.25, 1.2, 2.1, 0, P.dark);
    }
    b.box(20.4, 0.5, 0.5, P.dark, 0, 10.7, 1.4);
    // 시계
    b.box(5.4, 5.4, 1, P.wood, 0, 9.6, 1.5);
    b.box(6.2, 0.5, 1.5, P.dark, 0, 15, 1.6);
    b.add(new THREE.CylinderGeometry(2.1, 2.1, 0.3, 32).rotateX(Math.PI / 2).translate(0, 12.3, 2.1), P.dark);
    b.add(new THREE.CylinderGeometry(1.75, 1.75, 0.34, 32).rotateX(Math.PI / 2).translate(0, 12.3, 2.12), lit(kit, p.night, "#e8d6ad", 0.7));
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      b.add(new THREE.BoxGeometry(0.1, i % 3 ? 0.24 : 0.42, 0.08).translate(0, 1.45, 0).rotateZ(a).translate(0, 12.3, 2.32), P.dark);
    }
    b.add(new THREE.BoxGeometry(0.16, 1.35, 0.08).translate(0, 0.6, 0).rotateZ(-0.6).translate(0, 12.3, 2.36), P.dark);
    b.add(new THREE.BoxGeometry(0.2, 1, 0.08).translate(0, 0.44, 0).rotateZ(1.05).translate(0, 12.3, 2.36), P.dark);
    for (const s of [-1, 1]) {
      strut(b, P.gold, s * 0.8, 9.6, 1.9, s * 0.8, 6.9, 1.9, 0.06);
      b.add(new THREE.CylinderGeometry(0.24, 0.28, 0.9, 8).translate(s * 0.8, 6.6, 1.9), P.gold);
    }
    // 뒤 옥상 첨탑
    for (const [x, z, h] of [[0, -4, 6], [-3.4, -6, 4.4]]) {
      b.box(1.8, 3, 1.8, P.wood, x, 19.6, z);
      b.add(new THREE.LatheGeometry([[1.7, 0], [0.6, h * 0.3], [0.2, h * 0.7], [0.03, h]].map(([r, y]) => new THREE.Vector2(r, y)), 12).translate(x, 22.4, z), P.dark);
    }
    // 둥근 돌탑 + 넓은 원뿔
    for (const s of [-1, 1]) {
      const x = s * 24;
      b.add(new THREE.CylinderGeometry(5.2, 5.5, 5.4, 24).translate(x, 2.7, 1), cob);
      for (let i = -1; i <= 1; i++) arch(b, P, x + Math.sin(i * 0.75) * 5.4, 1, 1 + Math.cos(i * 0.75) * 5.4, 1.5, 2.9, i * 0.75, P.cream);
      b.add(new THREE.LatheGeometry([[7.2, 0], [4.6, 3.2], [2.2, 7], [0.9, 9.8], [0.7, 10.4]].map(([r, y]) => new THREE.Vector2(r, y)), 24).translate(x, 5.2, 1), P.shingleR(5, 10));
      b.add(new THREE.LatheGeometry([[1, 0], [0.5, 1], [0.16, 2.6], [0.03, 3.4]].map(([r, y]) => new THREE.Vector2(r, y)), 10).translate(x, 15.5, 1), P.dark);
      b.add(new THREE.CylinderGeometry(0.05, 0.05, 4, 5).translate(x, 20.6, 1), P.gold);
      b.box(1.8, 1.1, 0.06, P.gold, x + 0.9, 21.4, 1);
    }
  });
}

/** 코스터 궤도: 휘어지는 힘 + 중력 쪽으로 저절로 기우는 레일, 세모 트러스, 비스듬한 받침대 */
function coaster(p: Put, ctrl: [number, number, number][], o: { rail: string; brace?: string; leg: string; gap?: number; car: [string, string]; n: number; sp: number; low?: number; top?: number; tight?: number; tower?: (b: Batch) => void; on?: (s: number, L: number) => void; legR?: number }) {
  const { b, kit } = p, C = new THREE.CatmullRomCurve3(ctrl.map(([x, y, z]) => V(x, y, z)), true, "centripetal");
  C.arcLengthDivisions = 1200;
  const L = C.getLength(), N = Math.round(L / 1.5), P: THREE.Vector3[] = [], T: THREE.Vector3[] = [], U: THREE.Vector3[] = [], top = o.top ?? Math.max(...ctrl.map((c) => c[1]));
  for (let i = 0; i < N; i++) {
    P.push(C.getPointAt(i / N));
    T.push(C.getTangentAt(i / N).normalize());
  }
  for (let i = 0; i < N; i++) {
    const k = T[(i + 3) % N].clone().sub(T[(i + N - 3) % N]).multiplyScalar(1 / 9), v2 = 2 * 9.8 * Math.max(3, top + 3 - P[i].y), u = k.multiplyScalar(v2 * 0.8).add(V(0, 9.8, 0));
    U.push(u.addScaledVector(T[i], -u.dot(T[i])).normalize());
  }
  // 뒤틀림을 고르게
  for (let r = 0; r < 10; r++) {
    const c = U.map((u) => u.clone());
    for (let i = 0; i < N; i++) U[i].copy(c[(i + N - 1) % N]).add(c[i]).add(c[(i + 1) % N]).addScaledVector(T[i], 0).addScaledVector(T[i], -U[i].dot(T[i])).normalize();
  }
  const S = P.map((_, i) => new THREE.Vector3().crossVectors(T[i], U[i]).normalize()), rail = kit.M(o.rail, undefined, { roughness: 0.42, metalness: 0.25 }), brace = o.brace ? kit.M(o.brace, undefined, { roughness: 0.5, metalness: 0.2 }) : rail, leg = kit.M(o.leg, undefined, { roughness: 0.55, metalness: 0.3 });
  const tube = (r: number, side: number, up: number, m: M, q = 6) => {
    const pos: number[] = [], nor: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++)
      for (let j = 0; j <= q; j++) {
        const k = i % N, a = (j / q) * Math.PI * 2, n = S[k].clone().multiplyScalar(Math.cos(a)).addScaledVector(U[k], Math.sin(a)), v = P[k].clone().addScaledVector(S[k], side).addScaledVector(U[k], up).addScaledVector(n, r);
        pos.push(v.x, v.y, v.z);
        nor.push(n.x, n.y, n.z);
      }
    for (let i = 0; i < N; i++) for (let j = 0; j < q; j++) {
      const a = i * (q + 1) + j, e = a + q + 1;
      idx.push(a, a + 1, e + 1, a, e + 1, e);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    b.add(g, m);
  };
  tube(0.13, 0.62, 0, rail);
  tube(0.13, -0.62, 0, rail);
  tube(0.3, 0, -0.95, rail, 8);
  const at = (i: number, s: number, u: number) => P[i % N].clone().addScaledVector(S[i % N], s).addScaledVector(U[i % N], u);
  for (let i = 0; i < N; i++) {
    const a = at(i, 0.62, 0), c = at(i, -0.62, 0), e = at(i, 0, -0.95), f = at(i + 1, 0, -0.95), k = i % 2 ? a : c;
    for (const [q, r] of [[a, c], [a, e], [c, e], [k, f]] as const) strut(b, brace, q.x, q.y, q.z, r.x, r.y, r.z, 0.12);
  }
  // 받침: 궤도 아래에서 양옆으로 벌어진 다리, 다른 궤도와 너무 가까우면 뺌
  const gap = Math.round((o.gap ?? 11) / 1.5), lr = o.legR ?? 0.34;
  for (let i = 0; i < N; i += gap) {
    const e = at(i, 0, -1.2), gy = p.H(e.x, e.z), h = e.y - gy;
    if (h < 1.4 || U[i].y < -0.25) continue;
    for (const s of h > 6 ? [-1, 1] : [0]) {
      const w = Math.min(11, h * 0.34) * s, x = e.x + S[i].x * w, z = e.z + S[i].z * w;
      if (P.some((q, j) => Math.min(Math.abs(j - i), N - Math.abs(j - i)) > 4 && q.y < e.y && Math.hypot(q.x - (e.x + ((x - e.x) * (e.y - q.y)) / h), q.z - (e.z + ((z - e.z) * (e.y - q.y)) / h)) < 1.6)) continue;
      const g = p.H(x, z), len = Math.hypot(x - e.x, e.y - g, z - e.z);
      const c = new THREE.CylinderGeometry(lr, lr * 1.15, len, 8).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(e.x - x, e.y - g, e.z - z).normalize()));
      b.add(c.translate((x + e.x) / 2, (g + e.y) / 2, (z + e.z) / 2), leg);
      b.box(1.4, 0.4, 1.4, kit.M("#b9b6ad"), x, g, z);
    }
  }
  o.tower?.(b);
  // 열차
  const cars = Array.from({ length: o.n }, (_, i) => {
    const g = new THREE.Group(), q = new Batch(), body = kit.M(o.car[0], undefined, { roughness: 0.35, metalness: 0.2 }), seat = kit.M(o.car[1], undefined, { roughness: 0.6 });
    q.box(1.7, 0.55, 2.2, body, 0, 0.2, 0);
    if (!i) q.add(new THREE.SphereGeometry(0.85, 12, 8).scale(1, 0.55, 1.2).translate(0, 0.55, 1.1), body);
    for (const x of [-0.42, 0.42]) {
      q.box(0.62, 1.1, 0.25, seat, x, 0.6, -0.5);
      // 탄 사람
      q.add(new THREE.CapsuleGeometry(0.2, 0.45, 3, 8).translate(x, 1.05, -0.2), kit.M(["#c9483c", "#3e6db0", "#e0b23d", "#efeae0", "#2f3440"][(i * 2 + (x > 0 ? 1 : 0)) % 5]));
      q.add(new THREE.SphereGeometry(0.16, 8, 6).translate(x, 1.55, -0.2), kit.M("#2a211c"));
    }
    q.build(g);
    p.g.add(g);
    return g;
  });
  const m4 = new THREE.Matrix4(), v = V(0, 0, 0);
  // 높은 곳은 느리게, 낮은 곳은 빠르게: 시간표를 미리 셈
  const tm = [0];
  for (let i = 0; i < N; i++) tm.push(tm[i] + 1.5 / (o.sp * Math.sqrt(Math.max(0.09, (top + 3 - P[i].y) / (top + 3)))));
  const TT = tm[N];
  let cur = 0;
  const seek = (t: number) => {
    if (tm[cur] > t) cur = 0;
    while (cur < N - 1 && tm[cur + 1] <= t) cur++;
    return (cur + (t - tm[cur]) / (tm[cur + 1] - tm[cur])) * 1.5;
  };
  p.tick.push((t) => {
    const s = seek(t % TT);
    cars.forEach((g, i) => {
      const q = (((s - i * 2.6) / 1.5) % N + N) % N, k = Math.floor(q), f = q - k, e = (k + 1) % N;
      v.lerpVectors(P[k], P[e], f);
      const u = U[k].clone().lerp(U[e], f).normalize(), d = T[k].clone().lerp(T[e], f).normalize(), r = new THREE.Vector3().crossVectors(u, d).normalize();
      g.setRotationFromMatrix(m4.makeBasis(r, new THREE.Vector3().crossVectors(d, r), d));
      g.position.copy(v).addScaledVector(u, 0.1);
    });
    o.on?.(s, L);
  });
  return { P, L };
}

const loop = (x: number, z: number, dir: 1 | -1, R: number, y0: number, shift: number): [number, number, number][] =>
  Array.from({ length: 9 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2, r = R * (1 - 0.18 * (1 - Math.cos(a)) * 0.5);
    return [x + dir * Math.sin(a) * r * 0.86, y0 + R * (1 - Math.cos(a)) * 1.06, z + (shift * i) / 8];
  });

/** 큰 그네: 갈색 격자 A자 다리 사이 긴 팔 끝의 둥근 의자 고리 */
function swing(p: Put, P: Pal) {
  const x = 296, z = -52, y = p.H(x, z), { b, kit } = p, brown = kit.M("#7d4427", undefined, { roughness: 0.6, metalness: 0.2 }), ax = y + 25, steel = kit.M("#8d9195", undefined, { roughness: 0.4, metalness: 0.5 });
  for (const s of [-1, 1])
    for (const q of [-1, 1]) {
      const A = V(x + q * 15, y, z + s * 9), E = V(x, ax, z + s * 4.4), d = E.clone().sub(A), l = d.length();
      b.add(new THREE.CylinderGeometry(0.62, 0.85, l, 10).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())).translate((A.x + E.x) / 2, (A.y + E.y) / 2, (A.z + E.z) / 2), brown);
      // 정비 계단 살
      const up = V(0, 1.2, 0);
      for (let i = 0; i < 18; i++) {
        const a = A.clone().addScaledVector(d, i / 18).add(up), e = A.clone().addScaledVector(d, (i + 1) / 18).add(up);
        strut(b, steel, a.x, a.y, a.z, e.x, e.y, e.z, 0.08);
        strut(b, steel, a.x, a.y - 0.7, a.z, a.x, a.y, a.z, 0.07);
      }
      b.box(3, 0.8, 3, kit.M("#a59b8a"), A.x, y, A.z);
    }
  b.add(new THREE.CylinderGeometry(1, 1, 11, 14).rotateX(Math.PI / 2).translate(x, ax, z), brown);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.add(new THREE.ConeGeometry(0.35, 2.6, 6).translate(0, 2, 0).rotateZ((i * Math.PI) / 3).translate(x, ax, z + s * 5.4), P.gold);
  b.add(new THREE.CylinderGeometry(13, 13, 0.5, 32).translate(x, y + 0.1, z), kit.M("#a88a63", undefined, { roughness: 1 }));
  const arm = new THREE.Group(), wheel = new THREE.Group(), q = new Batch(), w = new Batch(), Ln = 18;
  q.add(new THREE.CylinderGeometry(0.6, 0.72, Ln, 10).translate(0, -Ln / 2, 0), brown);
  q.build(arm);
  w.add(new THREE.CylinderGeometry(1.5, 1.7, 1.2, 18), steel);
  w.add(new THREE.TorusGeometry(6.4, 0.42, 8, 48).rotateX(Math.PI / 2), steel);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    strut(w, steel, Math.cos(a), 0, Math.sin(a), Math.cos(a) * 6.3, 0, Math.sin(a) * 6.3, 0.9, 0.2);
  }
  const shirts = ["#2d4f8f", "#c9483c", "#e6dfd2", "#3b3f48", "#d9a634"];
  for (let i = 0; i < 40; i++) {
    const a = (i * Math.PI) / 20, c = Math.cos(a), s = Math.sin(a);
    w.add(new THREE.BoxGeometry(0.75, 1.3, 0.3).rotateY(-a + Math.PI / 2).translate(c * 7, 0.1, s * 7), P.navy);
    w.add(new THREE.CapsuleGeometry(0.2, 0.5, 3, 7).translate(c * 7.35, 0, s * 7.35), kit.M(shirts[i % 5]));
    w.add(new THREE.SphereGeometry(0.16, 7, 5).translate(c * 7.35, 0.58, s * 7.35), kit.M("#2a211c"));
    strut(w, kit.M("#39414e"), c * 7.4, -0.3, s * 7.4, c * 8, -0.9, s * 8, 0.2);
  }
  w.build(wheel);
  wheel.position.y = -Ln;
  arm.add(wheel);
  arm.position.set(x, ax, z);
  p.g.add(arm);
  p.tick.push((t) => {
    arm.rotation.z = Math.sin(t * 0.85) * 1.55 + 0.35 * Math.cos(t * 0.85) * 0.2;
    wheel.rotation.y = t * 0.8;
  });
}

/** 농장 어귀: 흙벽 네모 탑 둘, 초록 지붕널, 나무 문, 둥근 이름판 */
function farm(p: Put, P: Pal) {
  site(p, 141, 14, Math.PI * 0.92, (b) => {
    const { kit } = p, mud = kit.M("#e2bf76", undefined, { roughness: 0.95 });
    for (const s of [-1, 1]) {
      const x = s * 8.2;
      b.add(new THREE.CylinderGeometry(3.7, 4.7, 9, 4, 1).rotateY(Math.PI / 4).translate(x, 4.5, 0), mud);
      b.box(5.2, 1.4, 5.2, P.dark, x, 9, 0);
      for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) strut(b, P.wood, x + u * 2.5, 8.6, v * 2.5, x + u * 2.7, 11.4, v * 2.7, 0.4);
      b.add(uvs(new THREE.LatheGeometry([[5.4, 0], [3.9, 1], [2.2, 2.6], [1.5, 4], [1.2, 4.6], [0.1, 4.8]].map(([r, y]) => new THREE.Vector2(r, y)), 4), 24, 6).rotateY(Math.PI / 4).translate(x, 10.6, 0), P.green);
      arch(b, P, x, 0, 3.35, 3.2, 4.6, 0, P.stone);
      b.box(2.9, 3.4, 0.24, P.wood, x, 0, 3.45);
      strut(b, P.dark, x - 1.3, 0.3, 3.66, x + 1.3, 3, 3.66, 0.24);
      b.add(new THREE.TorusGeometry(0.95, 0.3, 6, 14).translate(x, 6.6, 2.75), P.stone);
      b.add(new THREE.CircleGeometry(0.85, 16).translate(x, 6.6, 2.85), P.win);
    }
    b.add(new THREE.TorusGeometry(9, 0.5, 6, 24, Math.PI * 0.44).rotateZ(Math.PI * 0.28).translate(0, -2.6, 0), kit.M("#5d5148"));
    b.box(6.4, 1.5, 0.5, P.wood, 0, 6, 0.4);
    // 안쪽 헛간
    b.box(14, 4.4, 8, kit.M("#b8492f", undefined, { roughness: 0.85 }), 2, 0, -17);
    gable(b, 14, 8, 4.4, 4, P.green, kit.M("#b8492f"), 2, -17, 0.6);
  });
}

/** 이야기 나무: 굵은 줄기와 뿌리, 둥근 잎 뭉치 (얼굴은 그리지 않음) */
function giantTree(p: Put, x: number, z: number) {
  const { b, kit } = p, y = p.H(x, z), bark = kit.M("#8a5f3c", undefined, { roughness: 0.95 }), R = rng(8);
  const limb = (pts: THREE.Vector3[], r0: number, r1: number) => {
    const c = new THREE.CatmullRomCurve3(pts), n = 14, g = new THREE.TubeGeometry(c, n, 1, 10, false), a = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i <= n; i++) {
      const o = c.getPointAt(i / n), r = r0 + (r1 - r0) * (i / n);
      for (let j = 0; j <= 10; j++) {
        const k = i * 11 + j, w = r * (1 + 0.09 * Math.sin(j * 2.5 + i * 0.7));
        a.setXYZ(k, o.x + (a.getX(k) - o.x) * w, o.y + (a.getY(k) - o.y) * w, o.z + (a.getZ(k) - o.z) * w);
      }
    }
    g.computeVertexNormals();
    b.add(g, bark);
  };
  limb([V(x, y - 0.2, z), V(x + 0.3, y + 3, z), V(x - 0.2, y + 6, z + 0.2), V(x, y + 9, z)], 3, 1.9);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    limb([V(x + Math.cos(a) * 1.6, y + 1.8, z + Math.sin(a) * 1.6), V(x + Math.cos(a) * 3.6, y + 0.8, z + Math.sin(a) * 3.6), V(x + Math.cos(a + 0.2) * 5.6, y - 0.2, z + Math.sin(a + 0.2) * 5.6)], 1.1, 0.25);
    const e = V(x + Math.cos(a) * 8, y + 11 + R() * 3, z + Math.sin(a) * 8);
    limb([V(x + Math.cos(a) * 0.8, y + 6.5, z + Math.sin(a) * 0.8), V(x + Math.cos(a) * 4, y + 9, z + Math.sin(a) * 4), e], 1.15, 0.3);
  }
  // 잎: 인스턴스로 겹친 큰 잎사귀
  const n = 2600, leaf = new THREE.PlaneGeometry(1.5, 1.05, 2, 1), lp = leaf.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < lp.count; i++) {
    const u = lp.getX(i) / 0.75;
    lp.setXYZ(i, lp.getX(i), lp.getY(i) * (1 - 0.72 * Math.abs(u)), -0.22 * Math.abs(u));
  }
  leaf.computeVertexNormals();
  const im = new THREE.InstancedMesh(leaf, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85, side: THREE.DoubleSide }), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 0, 1), col = new THREE.Color();
  const lumps = Array.from({ length: 13 }, (_, i) => [i < 12 ? Math.cos(i * 2.4) * (3 + (i % 4) * 2) : 0, 13 + (i % 3) * 1.6 + (i === 12 ? 3 : 0), i < 12 ? Math.sin(i * 2.4) * (3 + (i % 4) * 2) : 0, 3.6 + (i % 3) * 0.6]);
  for (const [lx, ly, lz, r] of lumps) b.add(new THREE.IcosahedronGeometry(r * 0.88, 2).scale(1, 0.74, 1).translate(x + lx, y + ly, z + lz), kit.M("#1f5a2c", undefined, { roughness: 1 }));
  for (let i = 0; i < n; i++) {
    const [lx, ly, lz, r] = lumps[i % 13], a = R() * 6.283, c = R() * 1.7 - 0.7, s = Math.sqrt(Math.max(0, 1 - c * c)), d = V(Math.cos(a) * s, c, Math.sin(a) * s);
    q.setFromUnitVectors(up, d.clone().add(V((R() - 0.5) * 0.9, 0.35, (R() - 0.5) * 0.9)).normalize());
    m.compose(V(x + lx + d.x * r, y + ly + d.y * r * 0.76, z + lz + d.z * r), q, V(1, 1, 1).multiplyScalar(0.8 + R() * 0.6));
    im.setMatrixAt(i, m);
    im.setColorAt(i, col.setHSL(0.27 + R() * 0.07, 0.55, 0.13 + R() * 0.13));
  }
  im.castShadow = im.receiveShadow = true;
  p.g.add(im);
}

/** 물보라: 열차가 못을 가를 때 양옆으로 솟는 흰 물 */
function splash(p: Put, x: number, z: number, y: number) {
  const n = 900, pos = new Float32Array(n * 3), sd = new Float32Array(n * 4), R = rng(3);
  for (let i = 0; i < n; i++) {
    pos.set([x + (R() - 0.5) * 26, y, z + (R() - 0.5) * 3], i * 3);
    sd.set([R(), R(), R(), i % 2 ? 1 : -1], i * 4);
  }
  const g = new THREE.BufferGeometry(), u = { uP: { value: 9 } };
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("sd", new THREE.BufferAttribute(sd, 4));
  g.boundingSphere = new THREE.Sphere(V(x, y + 5, z), 30);
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 sd;uniform float uP;varying float vA;
      void main(){float l=uP-sd.x*.5;vec3 p=position;float v=7.+sd.y*7.;p.y+=max(0.,v*l-4.9*l*l);p.z+=sd.w*l*(2.+sd.z*5.);p.x+=l*(3.+sd.y*4.);
        vA=l<0.||p.y<=position.y?0.:1.-smoothstep(1.,2.4,l);vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp((420.+500.*sd.z)*(.5+l)/-q.z,1.5,26.);}`,
    fragmentShader: `varying float vA;void main(){vec2 c=gl_PointCoord-.5;float d=dot(c,c);if(d>.25||vA<.01)discard;gl_FragColor=vec4(vec3(${p.night ? ".55,.68,.78" : ".97,.99,1."}),vA*(.55-d*2.1));}`,
  });
  p.g.add(new THREE.Points(g, m));
  return (t: number) => (u.uP.value = t);
}

function park(p: Put) {
  const P = palette(p), { kit } = p;
  gate(p, P);
  fountain(p, P);
  pavilion(p, P, 166, -99, Math.PI);
  pavilion(p, P, 166, -55, 0);
  castle(p, P);
  swing(p, P);
  farm(p, P);
  giantTree(p, 107, -42);
  // 주황 고리 코스터 (북동쪽)
  const L1 = loop(286, -186, -1, 13, 4, 8);
  coaster(p, [
    [236, 3, -122], [262, 3, -119], [290, 3.4, -118], [316, 8, -119], [334, 22, -126], [340, 33, -142], [336, 34, -160], [326, 20, -176], [308, 5.5, -186],
    ...L1, [262, 5, -178], [244, 13, -176], [229, 23, -166], [226, 24, -152], [236, 13, -142], [254, 5, -140], [272, 11, -143], [286, 17, -148], [300, 11, -154], [313, 6, -150], [317, 9, -139], [306, 13, -132], [288, 9, -131], [268, 5, -133], [246, 5, -135], [230, 4, -131], [228, 3, -125],
  ], { rail: "#e2491d", leg: "#9aa0a3", car: ["#2b2d33", "#c9b037"], n: 7, sp: 23, gap: 10 });
  b0(p, 262, -119, 26, "#6b4a33", P);
  // 청록 물 코스터 (남쪽 못)
  const wy = p.c ? p.c.sea - 0 : 0.45, water = p.c ? p.H(230, 50) : wy, hit = splash(p, 214, 52, water + 0.1);
  let last = 0, start = -9;
  const tower = (b: Batch) => {
    // 노란 격자 기둥
    const y = p.H(160, 46), yel = kit.M("#e8d48a", undefined, { roughness: 0.6 });
    for (const dx of [0, 5]) for (const dz of [0, 8]) strut(b, yel, 151 + dx, y, 42 + dz, 151 + dx, 47, 42 + dz, 0.42);
    for (let k = 0; k < 11; k++) {
      const a = y + k * 4.2, e = Math.min(47, a + 4.2);
      for (const [x0, z0, x1, z1] of [[151, 42, 156, 42], [156, 42, 156, 50], [156, 50, 151, 50], [151, 50, 151, 42]]) {
        strut(b, yel, x0, a, z0, x1, e, z1, 0.2);
        strut(b, yel, x0, e, z0, x1, e, z1, 0.22);
        strut(b, yel, x1, a, z1, x0, e, z0, 0.2);
      }
    }
  };
  const base = p.H(150, 30);
  coaster(p, [
    [286, base + 5, 14], [262, base + 4, 11], [236, base + 4, 10], [208, base + 4, 9], [182, base + 5, 10], [166, base + 12, 16], [159, base + 25, 26], [157.4, base + 37, 36], [160, base + 44, 44], [165, base + 43, 49], [168.5, base + 34, 51], [170.5, base + 20, 51.6], [176, base + 7, 52], [188, water + 1.2, 52], [206, water + 0.9, 52], [226, water + 1, 51], [246, water + 2.4, 49], [262, water + 8, 46], [274, base + 13, 38], [283, base + 14, 28], [290, base + 9, 20],
  ], {
    rail: "#1f8f9e", brace: "#27a3b0", leg: "#e8d48a", car: ["#1c5f86", "#e9b43a"], n: 5, sp: 21, gap: 13, legR: 0.3, tower,
    on: (s) => {
      const now = performance.now() / 1000, S = 214;
      if (last < S && s >= S && s < S + 40) start = now;
      last = s;
      hit(now - start);
    },
  });
}
/** 놀이기구 승강장: 낮은 나무 지붕 */
function b0(p: Put, x: number, z: number, w: number, c: string, P: Pal) {
  const { b, kit } = p, y = p.H(x, z);
  b.box(w, 1.6, 3, kit.M("#8f8778"), x, y, z - 3.4);
  b.box(w, 1.6, 3, kit.M("#8f8778"), x, y, z + 3.4);
  for (let i = 0; i <= 5; i++) for (const s of [-1, 1]) strut(b, P.dark, x - w / 2 + (i * w) / 5, y, z + s * 4.6, x - w / 2 + (i * w) / 5, y + 6.6, z + s * 4.6, 0.35);
  site(p, x, z, Math.PI / 2, (q) => gable(q, 11, w, 6.6, 3, kit.M(c, undefined, { roughness: 0.85 }), null, 0, 0, 0.6), y);
}

const PIN: P2 = [35.196028, 129.21297];
export const lotteBusan = both(PIN, park, {
  area: "osiria", at: [35.19633, 129.21488], r: 182, top: 52, bare: "#c9b594", people: 1.2, cars: 0.6, water: { deep: "#1c5a72", shallow: "#4d9db0", wave: 0.2 },
  cam: { yaw: -1.15, lift: 0.5, dist: 0.62, at: [-6, 0] },
  clear: [[35.19672, 129.21525, 16], [35.1975, 129.21596, 14], [35.19705, 129.216, 14], [35.1968, 129.2158, 12]],
  tall: (h, _x, _z, area) => (area > 1500 ? 8.5 : area > 300 ? 7.5 : Math.min(h, 6)),
  // 정문 뒤 긴 상가는 크림 벽·갈색 기와빛, 나머지는 차분한 벽돌·흙빛
  paint: (x, z, area, _h, i) => (x < -60 && area > 900 ? ["#d9c49c", "#8a5a41"] : ([["#d8c49a", "#96684c"], ["#c4a383", "#7d5c48"], ["#d3cfb8", "#6f7f63"], ["#e0d3b8", "#a2745a"], ["#c9c6bb", "#66727c"]] as [string, string][])[Math.abs(Math.round(x * 0.03 + z * 0.05 + i)) % 5]),
  extra: (c) => {
    // 놀이동산 안 잔디 화단과 나무, 구경하는 사람
    const { b, kit } = c, [px, pz] = c.at(...PIN), R = rng(44), lawn = kit.M("#79a152", undefined, { roughness: 1 }), curb = kit.M("#d9cdb6", undefined, { roughness: 0.9 });
    const beds: [number, number, number, number][] = [[80, 14, 11, 7], [118, 22, 13, 8], [70, -76, 9, 6], [140, -30, 8, 9], [210, -14, 15, 7], [236, -100, 12, 7], [262, -88, 13, 8], [330, -78, 13, 10], [330, -12, 14, 9], [120, 62, 15, 10], [142, 44, 8, 8], [140, 92, 16, 9], [205, 100, 20, 7], [262, 98, 16, 6], [180, -24, 9, 7], [330, 40, 12, 14], [212, -190, 14, 9], [150, -190, 14, 9], [120, -178, 9, 7], [205, -128, 9, 5], [246, 0, 10, 5]];
    for (const [x, z, rx, rz] of beds) {
      const s = R() * 6, pt = (k: number, i: number) => {
        const a = (i / 30) * Math.PI * 2, w = 1 + 0.14 * Math.sin(a * 3 + s) + 0.08 * Math.sin(a * 5 + s * 2);
        return new THREE.Vector2(Math.cos(a) * rx * w * k, Math.sin(a) * rz * w * k);
      };
      const X = x + px, Z = z + pz;
      if (Math.abs(X) > c.r - rx || Math.abs(Z) > c.r - rz || c.d(X, Z) < 6) continue;
      const y = c.H(X, Z), sh = (k: number) => new THREE.Shape(Array.from({ length: 30 }, (_, i) => pt(k, i)));
      b.add(new THREE.ExtrudeGeometry(sh(1), { depth: 0.28, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(X, y, Z), curb);
      b.add(new THREE.ShapeGeometry(sh(0.95)).rotateX(-Math.PI / 2).translate(X, y + 0.34, Z), lawn);
      for (let i = 0; i < (rx * rz) / 9; i++) {
        const a = R() * 6.28, k = Math.sqrt(R()) * 0.8, tx = X + Math.cos(a) * rx * k, tz = Z + Math.sin(a) * rz * k;
        b.tree(tx, y + 0.3, tz, R() < 0.45 ? 1.2 + R() * 1.2 : 4.5 + R() * 4, R() < 0.45 ? "bush" : (["leaf", "pine", "blossom", "leaf"] as const)[Math.floor(R() * 4)]);
      }
    }
    // 놀이동산 둘레 나무 띠
    for (let i = 0; i < 260; i++) {
      const e = R(), q = R(), [x, z] = e < 0.45 ? [60 + q * 292, -212 + R() * 12] : e < 0.75 ? [344 + R() * 12, -205 + q * 330] : [120 + q * 230, 112 + R() * 14], X = x + px, Z = z + pz;
      if (Math.abs(X) < c.r - 2 && Math.abs(Z) < c.r - 2 && !c.what(X, Z) && c.d(X, Z) > 3) b.tree(X, c.H(X, Z), Z, 5 + R() * 5, (["leaf", "pine", "leaf", "bush"] as const)[i % 4]);
    }
    const walk = (x0: number, z0: number, x1: number, z1: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const x = px + x0 + R() * (x1 - x0), z = pz + z0 + R() * (z1 - z0);
        if (c.what(x, z) === 1 || c.d(x, z) < 1.2) continue;
        b.folk(x, c.H(x, z), z, R() * 6.28);
      }
    };
    walk(2, -26, 12, 30, 34);
    walk(144, -98, 174, -88, 12);
    walk(144, -64, 176, -60, 14);
    walk(173, -88, 178, -64, 10);
    walk(128, 2, 156, 12, 14);
    walk(190, -44, 290, -26, 24);
    walk(230, -112, 320, -102, 22);
    walk(170, 2, 280, 7, 18);
  },
}, {
  keep: [345, 200],
  feet: [[11, -28, 27, 32], [176, -110, 232, -44], [148, -93, 172, -61], [156, -104, 176, -94], [156, -60, 176, -50], [279, -64, 313, -40], [222, -196, 342, -113], [148, 6, 182, 56], [128, 4, 154, 36], [101, -48, 113, -36]],
  clears: [[205, -77, 26], [186, -76, 14], [228, -90, 14], [272, -165, 18], [277, -130, 16], [274, -115, 12]],
});
