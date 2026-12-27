import * as THREE from "three";
import { HAIR_COLORS, OUTFIT_COLORS, SKINS, type AvatarLook } from "@/lib/avatar";

/**
 * 2등신 캐릭터 아바타 (앞쪽 = +z, 키 약 2.2).
 * update(t, moving): 가만히 있으면 숨쉬기·가끔 손 흔들기, 움직이면 걷기.
 */
export interface AvatarModel {
  group: THREE.Group;
  height: number;
  update: (t: number, moving: number) => void;
  hop: () => void;
}

const mat = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...extra });

function mesh(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  return o;
}

/** 팔·다리처럼 위쪽 끝을 축으로 흔들리는 부위 */
function limb(r: number, len: number, m: THREE.Material, x: number, y: number, z = 0) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, z);
  const g = new THREE.CapsuleGeometry(r, len, 4, 10);
  g.translate(0, -len / 2 - r * 0.4, 0);
  pivot.add(mesh(g, m));
  return pivot;
}

const BLACK = () => mat("#1d1a22", { roughness: 0.3 });

export function buildAvatar(look: AvatarLook): AvatarModel {
  const root = new THREE.Group();
  const body = new THREE.Group(); // 통통 튀는 부분
  root.add(body);

  const skin = mat(SKINS[look.skin] ?? SKINS[1]);
  const hairM = mat(HAIR_COLORS[look.hairColor] ?? HAIR_COLORS[0], { roughness: 0.45 });
  const oc = OUTFIT_COLORS[look.outfitColor] ?? OUTFIT_COLORS[0];
  const cloth = mat(oc);
  const pants = mat("#3d5a8a");
  const shoe = mat("#ffffff");

  // 발밑 그림자
  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 24),
    new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.22, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.02;
  root.add(blob);

  // ── 다리
  const legM = look.outfit === "dress" || look.outfit === "hanbok" ? skin : look.outfit === "suit" ? mat("#2f3542") : pants;
  const legL = limb(0.11, 0.2, legM, -0.13, 0.42);
  const legR = limb(0.11, 0.2, legM, 0.13, 0.42);
  for (const lg of [legL, legR]) {
    const s = mesh(new THREE.SphereGeometry(0.13, 12, 8), shoe, 0, -0.38, 0.04);
    s.scale.set(1, 0.7, 1.3);
    lg.add(s);
  }
  body.add(legL, legR);

  // ── 몸통 (옷)
  const torsoH = 0.5;
  const torso = mesh(new THREE.CylinderGeometry(0.27, 0.33, torsoH, 20), look.outfit === "suit" ? mat("#2f3542") : cloth, 0, 0.66, 0);
  body.add(torso);
  if (look.outfit === "dress" || look.outfit === "hanbok") {
    // 치마: 한복은 다른 색 치마 + 고름
    const skirtM = look.outfit === "hanbok" ? mat(oc === "#ff5a5f" ? "#4d96ff" : "#ff5a7a") : cloth;
    const skirt = mesh(new THREE.ConeGeometry(0.5, 0.62, 24, 1, true), skirtM, 0, 0.42, 0);
    (skirt.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    body.add(skirt);
    if (look.outfit === "hanbok") {
      torso.scale.y = 0.55;
      torso.position.y = 0.8;
      const ribbon = mesh(new THREE.BoxGeometry(0.06, 0.26, 0.03), mat("#d6336c"), 0.06, 0.7, 0.3);
      ribbon.rotation.z = 0.25;
      body.add(ribbon, mesh(new THREE.SphereGeometry(0.05, 8, 6), mat("#d6336c"), 0.04, 0.82, 0.29));
    }
  }
  if (look.outfit === "hoodie") {
    const hood = mesh(new THREE.TorusGeometry(0.24, 0.08, 8, 20), cloth, 0, 0.92, -0.05);
    hood.rotation.x = Math.PI / 2;
    const pocket = mesh(new THREE.BoxGeometry(0.3, 0.12, 0.04), mat(oc, { roughness: 0.7 }), 0, 0.56, 0.31);
    body.add(hood, pocket);
  }
  if (look.outfit === "suit") {
    const shirt = mesh(new THREE.ConeGeometry(0.11, 0.3, 3), mat("#ffffff"), 0, 0.78, 0.27);
    shirt.rotation.x = Math.PI;
    const tie = mesh(new THREE.BoxGeometry(0.06, 0.24, 0.03), mat(oc === "#2f3542" ? "#ff5a5f" : oc), 0, 0.72, 0.31);
    body.add(shirt, tie);
  }
  const open = look.outfit === "blazer" || look.outfit === "turtle" || look.outfit === "cardigan" || look.outfit === "overshirt"; // 앞이 벌어진 겉옷
  if (open || look.outfit === "shirt" || look.outfit === "sweater") {
    const inner = mesh(new THREE.ConeGeometry(open ? 0.13 : 0.08, open ? 0.32 : 0.16, 3), look.outfit === "shirt" ? skin : mat(look.outfit === "turtle" ? "#1d1d20" : "#ffffff"), 0, open ? 0.77 : 0.85, 0.27);
    inner.rotation.x = Math.PI;
    body.add(inner);
  }
  if (look.outfit === "knit" || look.outfit === "sweater" || look.outfit === "sweat") {
    const neck = mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 20), cloth, 0, 0.91, 0);
    neck.rotation.x = Math.PI / 2;
    body.add(neck);
  }
  if (look.outfit === "tee") {
    const star = mesh(new THREE.CircleGeometry(0.08, 5), mat("#ffffff"), 0, 0.68, 0.315);
    body.add(star);
  }

  // ── 팔
  const sleeve = look.outfit === "suit" ? mat("#2f3542") : cloth;
  const armL = limb(0.085, 0.24, sleeve, -0.36, 0.86);
  const armR = limb(0.085, 0.24, sleeve, 0.36, 0.86);
  armL.rotation.z = -0.25;
  armR.rotation.z = 0.25;
  for (const a of [armL, armR]) a.add(mesh(new THREE.SphereGeometry(0.1, 12, 8), skin, 0, -0.4, 0));
  body.add(armL, armR);

  // ── 머리
  const head = new THREE.Group();
  head.position.y = 1.42;
  body.add(head);
  const R = 0.56;
  const face = mesh(new THREE.SphereGeometry(R, 32, 24), skin);
  face.scale.set(1.05, 0.95, 1);
  head.add(face);
  // 귀
  head.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), skin, -0.57, -0.04, 0), mesh(new THREE.SphereGeometry(0.1, 10, 8), skin, 0.57, -0.04, 0));

  // 눈
  const eyeY = -0.04, eyeX = 0.2, eyeZ = R * 0.92;
  const black = BLACK();
  const white = mat("#ffffff", { emissive: "#ffffff", emissiveIntensity: 0.6 });
  const dotEye = (x: number, big: boolean) => {
    const g = new THREE.Group();
    const e = mesh(new THREE.SphereGeometry(big ? 0.1 : 0.075, 14, 10), black, 0, 0, 0);
    e.scale.set(1, big ? 1.25 : 1.15, 0.55);
    g.add(e, mesh(new THREE.SphereGeometry(big ? 0.035 : 0.025, 8, 6), white, 0.03, 0.04, 0.05));
    if (big) g.add(mesh(new THREE.SphereGeometry(0.018, 6, 5), white, -0.03, -0.04, 0.05));
    g.position.set(x, eyeY, eyeZ);
    return g;
  };
  const arcEye = (x: number) => {
    const a = mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 14, Math.PI), black, x, eyeY - 0.02, eyeZ + 0.01);
    return a;
  };
  const eyes: THREE.Object3D[] = [];
  if (look.eyes === "happy") eyes.push(arcEye(-eyeX), arcEye(eyeX));
  else if (look.eyes === "wink") eyes.push(dotEye(-eyeX, false), arcEye(eyeX));
  else eyes.push(dotEye(-eyeX, look.eyes === "sparkle"), dotEye(eyeX, look.eyes === "sparkle"));
  eyes.forEach((e) => head.add(e));
  const blinkable = eyes.filter((e) => e instanceof THREE.Group);

  // 볼터치·입
  const blushM = new THREE.MeshBasicMaterial({ color: "#ff8fa3", transparent: true, opacity: 0.55, depthWrite: false });
  for (const sx of [-1, 1]) {
    const b = mesh(new THREE.SphereGeometry(0.075, 10, 8), blushM, sx * 0.33, -0.16, R * 0.8);
    b.scale.set(1.3, 0.7, 0.3);
    b.castShadow = false;
    head.add(b);
  }
  const mouth = mesh(new THREE.TorusGeometry(0.06, 0.016, 6, 12, Math.PI), black, 0, -0.18, R * 0.93);
  mouth.rotation.z = Math.PI;
  head.add(mouth);

  // 머리카락
  const cap = mesh(new THREE.SphereGeometry(R * 1.06, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.55), hairM);
  cap.rotation.x = -0.55;
  head.add(cap);
  const fringe = mesh(new THREE.SphereGeometry(R * 1.07, 24, 8, Math.PI * 0.6, Math.PI * 0.8, Math.PI * 0.18, Math.PI * 0.16), hairM);
  if (!["buzz", "part", "fade", "swept", "side", "tail", "curtain", "parted"].includes(look.hair)) head.add(fringe);
  const sideHair = (len: number) => {
    const g = new THREE.CylinderGeometry(R * 1.02, R * 1.1, len, 28, 1, true, Math.PI * 0.3, Math.PI * 1.4);
    const m = mesh(g, hairM, 0, -len / 2 + 0.12, -0.02);
    (m.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    return m;
  };
  if (look.hair === "spiky" || look.hair === "swept") {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const c = mesh(new THREE.ConeGeometry(0.13, 0.32, 8), hairM, Math.cos(a) * 0.3, 0.5, Math.sin(a) * 0.3 - 0.05);
      c.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
      head.add(c);
    }
  } else if (look.hair === "bob" || look.hair === "lob") {
    head.add(sideHair(0.5));
  } else if (look.hair === "long" || look.hair === "wave" || look.hair === "sweep" || look.hair === "mid" || look.hair === "bangs") {
    head.add(sideHair(0.95));
  } else if (look.hair === "part" || look.hair === "side" || look.hair === "curtain" || look.hair === "parted") {
    for (const sx of [-1, 1]) {
      const c = mesh(new THREE.SphereGeometry(0.3, 16, 12), hairM, sx * 0.24, 0.36, 0.2);
      c.scale.set(1, 0.7, 0.9);
      head.add(c);
    }
  } else if (look.hair === "curl" || look.hair === "curly" || look.hair === "coils") {
    // 뽀글뽀글: 작은 공을 머리 위에 고르게
    const big = look.hair !== "curl", n = big ? 46 : 30;
    for (let i = 0; i < n; i++) {
      const y = 1 - ((i + 0.5) / n) * (big ? 1.25 : 0.8), a = i * 2.4, q = Math.sqrt(1 - y * y), z = Math.sin(a) * q;
      if (z > 0.45 && y < 0.62) continue;
      head.add(mesh(new THREE.SphereGeometry(big ? 0.17 : 0.12, 8, 6), hairM, Math.cos(a) * q * R * 1.08, y * R * 1.08, z * R * 1.08 - 0.03));
    }
  } else if (look.hair === "pony" || look.hair === "tail") {
    const tail = mesh(new THREE.CapsuleGeometry(0.13, 0.45, 4, 10), hairM, 0, 0.05, -0.68);
    tail.rotation.x = 0.5;
    head.add(tail, mesh(new THREE.SphereGeometry(0.07, 8, 6), mat("#ff5a7a"), 0, 0.3, -0.58));
  } else if (look.hair === "bun") {
    head.add(mesh(new THREE.SphereGeometry(0.22, 16, 12), hairM, 0, 0.58, -0.12));
  }

  // 모자
  const hatTop = 0.55;
  if (look.hat === "cap") {
    const c = mesh(new THREE.SphereGeometry(R * 1.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), cloth, 0, 0.08, 0);
    const brim = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 20, 1, false, -Math.PI / 2, Math.PI), cloth, 0, 0.1, 0.42);
    head.add(c, brim);
  } else if (look.hat === "beanie") {
    const c = mesh(new THREE.SphereGeometry(R * 1.12, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), cloth, 0, 0.05, 0);
    const band = mesh(new THREE.TorusGeometry(R * 1.1, 0.06, 8, 28), mat("#ffffff"), 0, 0.08, 0);
    band.rotation.x = Math.PI / 2;
    head.add(c, band, mesh(new THREE.SphereGeometry(0.12, 12, 8), mat("#ffffff"), 0, hatTop + 0.12, 0));
  } else if (look.hat === "gat") {
    const g = mat("#151515", { transparent: true, opacity: 0.9 });
    head.add(mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.03, 32), g, 0, 0.36, 0), mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.42, 20), g, 0, 0.58, 0));
    const strap = mesh(new THREE.TorusGeometry(0.5, 0.015, 4, 24, Math.PI), mat("#151515"), 0, 0, 0.05);
    strap.rotation.z = Math.PI;
    head.add(strap);
  } else if (look.hat === "flower") {
    const cols = ["#ff8fab", "#ffd43b", "#ffffff", "#ff6b6b", "#b197fc"];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      head.add(mesh(new THREE.SphereGeometry(0.09, 10, 8), mat(cols[i % cols.length]), Math.cos(a) * 0.48, 0.32, Math.sin(a) * 0.48));
    }
  } else if (look.hat === "bunny") {
    for (const sx of [-1, 1]) {
      const ear = new THREE.Group();
      ear.position.set(sx * 0.2, 0.48, -0.05);
      ear.rotation.z = -sx * 0.18;
      const e = mesh(new THREE.CapsuleGeometry(0.1, 0.45, 4, 10), mat("#ffffff"), 0, 0.3, 0);
      const inner = mesh(new THREE.CapsuleGeometry(0.05, 0.36, 4, 8), mat("#ffb3c6"), 0, 0.3, 0.06);
      ear.add(e, inner);
      head.add(ear);
    }
  } else if (look.hat === "crown") {
    const gold = mat("#ffc933", { metalness: 0.6, roughness: 0.3, emissive: "#664d00", emissiveIntensity: 0.3 });
    head.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 20, 1, true), gold, 0, hatTop, 0));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      head.add(mesh(new THREE.ConeGeometry(0.07, 0.16, 6), gold, Math.cos(a) * 0.28, hatTop + 0.15, Math.sin(a) * 0.28));
    }
  }

  // 소품
  let balloon: THREE.Group | undefined;
  if (look.acc === "glasses") {
    const fm = BLACK();
    for (const sx of [-1, 1]) head.add(mesh(new THREE.TorusGeometry(0.12, 0.018, 6, 18), fm, sx * eyeX, eyeY, eyeZ + 0.04));
    head.add(mesh(new THREE.BoxGeometry(0.14, 0.02, 0.02), fm, 0, eyeY + 0.02, eyeZ + 0.05));
  } else if (look.acc === "camera") {
    const cam = mesh(new THREE.BoxGeometry(0.28, 0.17, 0.12), mat("#2b2b2b"), 0, 0.76, 0.33);
    cam.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 14), mat("#9fc3e8", { metalness: 0.5, roughness: 0.2 }), 0, 0, 0.08));
    (cam.children[0] as THREE.Mesh).rotation.x = Math.PI / 2;
    const strap = mesh(new THREE.TorusGeometry(0.3, 0.015, 4, 24, Math.PI), mat("#2b2b2b"), 0, 0.82, 0.05);
    body.add(cam, strap);
  } else if (look.acc === "backpack") {
    const bp = mesh(new THREE.BoxGeometry(0.42, 0.44, 0.2), mat("#ffb627"), 0, 0.7, -0.34);
    bp.add(mesh(new THREE.BoxGeometry(0.3, 0.16, 0.06), mat("#ff8c42"), 0, -0.1, -0.12));
    body.add(bp);
  } else if (look.acc === "balloon") {
    balloon = new THREE.Group();
    balloon.position.set(0, -0.4, 0);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.2, 4), mat("#888888"));
    str.position.y = 0.6;
    const ball = mesh(new THREE.SphereGeometry(0.28, 20, 14), mat("#ff4d6d", { roughness: 0.25 }), 0, 1.35, 0);
    ball.scale.y = 1.15;
    balloon.add(str, ball);
    armR.add(balloon);
  } else if (look.acc === "flag") {
    const f = new THREE.Group();
    f.position.set(0, -0.4, 0.05);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.1, 5), mat("#8b5a2b"));
    stick.position.y = 0.45;
    const cloth2 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 3), mat(oc === "#ffffff" ? "#ff5a5f" : "#ffd43b", { side: THREE.DoubleSide }));
    cloth2.rotation.z = -Math.PI / 2;
    cloth2.scale.z = 0.15;
    cloth2.position.set(0.22, 0.88, 0);
    f.add(stick, cloth2);
    armR.add(f);
  }

  // 반려동물: 옆에서 졸졸
  let pet: THREE.Group | undefined;
  if (look.pet !== "none") {
    pet = new THREE.Group();
    pet.position.set(0.75, 0, 0.1);
    if (look.pet === "bird") {
      const bm = mat("#1d2433"), wm = mat("#ffffff");
      const b = mesh(new THREE.SphereGeometry(0.16, 14, 10), bm, 0, 0, 0);
      b.scale.set(1, 0.85, 1.3);
      b.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), wm, 0, -0.05, 0.03));
      const tail = mesh(new THREE.BoxGeometry(0.05, 0.03, 0.3), bm, 0, 0.04, -0.28);
      b.add(tail, mesh(new THREE.ConeGeometry(0.035, 0.1, 6), mat("#333333"), 0, 0.02, 0.22));
      (b.children[2] as THREE.Mesh).rotation.x = Math.PI / 2;
      b.add(mesh(new THREE.SphereGeometry(0.025, 6, 5), mat("#ffffff"), 0.07, 0.06, 0.15), mesh(new THREE.SphereGeometry(0.025, 6, 5), mat("#ffffff"), -0.07, 0.06, 0.15));
      b.position.y = 1.0;
      pet.add(b);
    } else {
      const c = look.pet === "cat" ? "#ffb35c" : "#f2e3c9";
      const pm = mat(c);
      const torso2 = mesh(new THREE.CapsuleGeometry(0.15, 0.25, 4, 10), pm, 0, 0.22, 0);
      torso2.rotation.x = Math.PI / 2;
      const ph = mesh(new THREE.SphereGeometry(0.17, 16, 12), pm, 0, 0.4, 0.22);
      for (const sx of [-1, 1]) {
        const ear = mesh(look.pet === "cat" ? new THREE.ConeGeometry(0.06, 0.12, 4) : new THREE.SphereGeometry(0.07, 8, 6), look.pet === "cat" ? pm : mat("#c79a64"), sx * 0.1, 0.55, 0.2);
        if (look.pet === "dog") {
          ear.scale.set(0.7, 1.3, 0.5); // 축 처진 귀
          ear.position.set(sx * 0.16, 0.46, 0.2);
        }
        pet.add(ear);
        pet.add(mesh(new THREE.SphereGeometry(0.025, 6, 5), BLACK(), sx * 0.06, 0.43, 0.37));
      }
      pet.add(mesh(new THREE.SphereGeometry(0.03, 6, 5), mat("#3a2a2a"), 0, 0.38, 0.39));
      const tailP = new THREE.Group();
      tailP.position.set(0, 0.28, -0.25);
      tailP.add(mesh(new THREE.CapsuleGeometry(0.035, 0.22, 3, 6), pm, 0, 0.12, 0));
      tailP.rotation.x = -0.6;
      pet.add(torso2, ph, tailP);
      for (const [x, z] of [[-0.08, 0.15], [0.08, 0.15], [-0.08, -0.15], [0.08, -0.15]]) pet.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 6), pm, x, 0.06, z));
      pet.userData.tail = tailP;
    }
    root.add(pet);
  }

  // ── 움직임
  let hopT = -10;
  let blinkAt = 2;
  return {
    group: root,
    height: 2.2,
    hop: () => {
      hopT = performance.now() / 1000;
    },
    update: (t, moving) => {
      const w = moving; // 0 가만히 … 1 걷기
      const step = Math.sin(t * 9);
      legL.rotation.x = step * 0.7 * w;
      legR.rotation.x = -step * 0.7 * w;
      // 팔: 걸을 땐 앞뒤로, 가만히 있을 땐 6초마다 손 흔들기
      const wavePhase = (t % 6) / 6;
      const waving = w < 0.2 && wavePhase > 0.75 ? Math.sin(((wavePhase - 0.75) / 0.25) * Math.PI) : 0;
      armL.rotation.x = -step * 0.6 * w;
      armR.rotation.x = step * 0.6 * w;
      armR.rotation.z = 0.25 + waving * 2.3;
      armR.rotation.y = waving * Math.sin(t * 14) * 0.25;
      // 몸 통통
      const hopDt = performance.now() / 1000 - hopT;
      const hopY = hopDt < 0.6 ? Math.sin((hopDt / 0.6) * Math.PI) * 0.8 : 0;
      body.position.y = Math.abs(Math.sin(t * 9)) * 0.08 * w + Math.sin(t * 2.2) * 0.02 * (1 - w) + hopY;
      body.scale.set(1 + Math.sin(t * 2.2) * 0.012, 1 - Math.sin(t * 2.2) * 0.012, 1);
      head.rotation.z = Math.sin(t * 1.3) * 0.05 * (1 - w);
      head.rotation.y = Math.sin(t * 0.7) * 0.15 * (1 - w);
      // 눈 깜빡임
      if (t > blinkAt) blinkAt = t + 2.5 + Math.random() * 3;
      const blink = blinkAt - t < 0.12 ? 0.1 : 1;
      blinkable.forEach((e) => (e.scale.y = blink));
      if (balloon) balloon.rotation.z = Math.sin(t * 1.6) * 0.15 - armR.rotation.z + 0.25;
      if (pet) {
        pet.position.y = look.pet === "bird" ? Math.sin(t * 3) * 0.12 : Math.abs(Math.sin(t * 10)) * 0.06 * w;
        const tail = pet.userData.tail as THREE.Group | undefined;
        if (tail) tail.rotation.z = Math.sin(t * (look.pet === "dog" ? 14 : 4)) * 0.5;
      }
      blob.scale.setScalar(1 - hopY * 0.4);
    },
  };
}
