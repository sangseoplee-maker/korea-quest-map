import * as THREE from "three";

/**
 * 지도 위에 떨어진 쿠폰 = 게임 아이템 (선물 상자).
 * 둥실둥실 떠서 돌고, 바닥엔 빛 고리와 빛기둥. 주우면 튀어 올라 반짝 터진다.
 * 모양·재질은 모두 공유 (상자 수십 개여도 가볍게). 공유 자원이라 개별로 dispose 하지 않는다.
 */

const BOX_COLORS = ["#ff4d6d", "#ffb703", "#4d96ff", "#9b5de5", "#06d6a0"];
const RIBBON = ["#ffe066", "#ff4d6d", "#ffffff", "#ffe066", "#ff4d6d"];

let shared: ReturnType<typeof makeShared> | null = null;
function makeShared() {
  const glowTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    grd.addColorStop(0, "rgba(255,240,150,1)");
    grd.addColorStop(0.45, "rgba(255,200,60,0.55)");
    grd.addColorStop(1, "rgba(255,180,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const beamTex = (() => {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 128;
    const g = c.getContext("2d")!;
    const grd = g.createLinearGradient(0, 128, 0, 0);
    grd.addColorStop(0, "rgba(255,230,120,0.9)");
    grd.addColorStop(1, "rgba(255,230,120,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 4, 128);
    return new THREE.CanvasTexture(c);
  })();
  return {
    box: new THREE.BoxGeometry(1, 0.78, 1),
    lid: new THREE.BoxGeometry(1.12, 0.24, 1.12),
    strap: new THREE.BoxGeometry(0.2, 1.06, 1.15),
    loop: new THREE.TorusGeometry(0.22, 0.07, 8, 18),
    star: new THREE.OctahedronGeometry(0.18),
    disc: new THREE.PlaneGeometry(1, 1),
    beam: new THREE.CylinderGeometry(0.32, 0.32, 1, 12, 1, true),
    boxMats: BOX_COLORS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, emissive: c, emissiveIntensity: 0.18 })),
    ribbonMats: RIBBON.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, emissive: c, emissiveIntensity: 0.15 })),
    starMat: new THREE.MeshBasicMaterial({ color: "#fff3b0" }),
    glowMat: new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    beamMat: new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
  };
}

export interface GiftModel {
  group: THREE.Group; // 바닥 기준점 (위치·크기는 바깥에서)
  body: THREE.Group; // 떠다니는 상자
  update(t: number): void;
  height: number;
}

export function buildGift(seed: number): GiftModel {
  shared ??= makeShared();
  const S = shared;
  const ci = seed % BOX_COLORS.length;
  const group = new THREE.Group();
  const body = new THREE.Group();
  const box = new THREE.Mesh(S.box, S.boxMats[ci]);
  box.position.y = 0.39;
  const lid = new THREE.Mesh(S.lid, S.boxMats[ci]);
  lid.position.y = 0.86;
  const s1 = new THREE.Mesh(S.strap, S.ribbonMats[ci]);
  s1.position.y = 0.5;
  const s2 = s1.clone();
  s2.rotation.y = Math.PI / 2;
  const b1 = new THREE.Mesh(S.loop, S.ribbonMats[ci]);
  b1.position.set(-0.18, 1.12, 0);
  b1.rotation.set(0, 0, 0.5);
  const b2 = b1.clone();
  b2.position.x = 0.18;
  b2.rotation.z = -0.5;
  body.add(box, lid, s1, s2, b1, b2);
  // 반짝이 별 두 개가 상자 주위를 돈다
  const stars = [0, 1].map(() => new THREE.Mesh(S.star, S.starMat));
  body.add(...stars);

  const glow = new THREE.Mesh(S.disc, S.glowMat);
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.05;
  glow.scale.setScalar(2.6);
  const beam = new THREE.Mesh(S.beam, S.beamMat);
  beam.scale.set(1, 7, 1);
  beam.position.y = 3.5;
  group.add(glow, beam, body);

  const ph = (seed % 97) * 0.37;
  return {
    group,
    body,
    height: 2.2,
    update(t) {
      const k = t + ph;
      body.position.y = 0.55 + Math.sin(k * 2.2) * 0.22;
      body.rotation.y = k * 1.1;
      body.rotation.z = Math.sin(k * 1.7) * 0.08;
      stars.forEach((st, i) => {
        const a = k * 2.4 + i * Math.PI;
        st.position.set(Math.cos(a) * 0.85, 0.7 + Math.sin(k * 3 + i) * 0.35, Math.sin(a) * 0.85);
        st.rotation.y = k * 4;
        st.scale.setScalar(0.7 + Math.sin(k * 6 + i * 2) * 0.35);
      });
      glow.scale.setScalar(2.4 + Math.sin(k * 3) * 0.3);
      beam.visible = true;
    },
  };
}

/** 주웠을 때: 상자가 튀어 오르며 커졌다 사라지고, 색종이·별가루가 터지고, 빛 고리가 퍼진다 */
export class PickupBurst {
  group = new THREE.Group();
  private life = 0;
  private parts: THREE.Points;
  private vel: Float32Array;
  private ring: THREE.Mesh;
  private gift?: GiftModel;
  done = false;

  constructor(pos: THREE.Vector3, scale: number, gift?: GiftModel) {
    this.group.position.copy(pos);
    const N = 70;
    const p = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    this.vel = new Float32Array(N * 3);
    const palette = ["#ff4d6d", "#ffd43b", "#4d96ff", "#51cf66", "#ffffff", "#cc5de8"].map((c) => new THREE.Color(c));
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2;
      const up = 0.6 + Math.random() * 1.2;
      const sp = 0.5 + Math.random() * 1.1;
      this.vel.set([Math.cos(a) * sp * scale, up * scale * 1.6, Math.sin(a) * sp * scale], i * 3);
      p.set([0, scale * 1.2, 0], i * 3);
      const c = palette[i % palette.length];
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    this.parts = new THREE.Points(g, new THREE.PointsMaterial({ size: 9, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false }));
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1, 48),
      new THREE.MeshBasicMaterial({ color: "#ffe066", transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
    );
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.5;
    this.group.add(this.parts, this.ring);
    if (gift) {
      this.gift = gift;
      gift.group.position.set(0, 0, 0);
      gift.group.scale.setScalar(scale);
      this.group.add(gift.group);
    }
    this.scale = scale;
  }
  private scale: number;

  update(dt: number, t: number) {
    this.life += dt;
    const L = this.life;
    const p = this.parts.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      this.vel[i * 3 + 1] -= this.scale * 3.2 * dt;
      p.setXYZ(i, p.getX(i) + this.vel[i * 3] * dt, Math.max(0, p.getY(i) + this.vel[i * 3 + 1] * dt), p.getZ(i) + this.vel[i * 3 + 2] * dt);
    }
    p.needsUpdate = true;
    (this.parts.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - L / 1.4);
    const rs = this.scale * (0.5 + L * 6);
    this.ring.scale.set(rs, rs, rs);
    (this.ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.9 - L * 1.4);
    if (this.gift) {
      // 0~0.25초 쑥 커지며 튀어오르고, 그다음 빙글빙글 작아지며 하늘로
      const g = this.gift;
      const pop = L < 0.25 ? 1 + L * 2.4 : Math.max(0, 1.6 - (L - 0.25) * 2.2);
      g.group.scale.setScalar(this.scale * pop);
      g.group.position.y = this.scale * (L * L * 9);
      g.body.rotation.y = t * 14;
      g.group.children.forEach((c, i) => i < 2 && (c.visible = false)); // 빛 고리·기둥은 숨김
      if (pop <= 0) {
        this.group.remove(g.group);
        this.gift = undefined;
      }
    }
    if (L > 1.6) this.done = true;
  }

  dispose() {
    this.parts.geometry.dispose();
    (this.parts.material as THREE.Material).dispose();
    this.ring.geometry.dispose();
    (this.ring.material as THREE.Material).dispose();
  }
}
