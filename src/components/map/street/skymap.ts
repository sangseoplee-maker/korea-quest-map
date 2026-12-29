/**
 * 하늘에서 내려다본 높이 지도: 둘레 320m를 바로 위에서 한 번 그려 자리마다 가장 높은 겉(건물·한옥 지붕·명소 모형·다리·땅·물)의 높이를 읽어 옴.
 * 빠르게 나는 동안 부딪힘·지붕 타고 넘기·카메라가 이것만 보고 셈하므로, 모형이 아무리 복잡해도 값이 같고 화면에 보이는 모양과 어긋나지 않음.
 *
 * 읽어 오는 일은 그래픽 장치가 끝낼 때까지 기다리지 않고(비동기) 다음 프레임들에 받음. 그동안은 먼저 것을 씀.
 */
import * as THREE from "three";

const N = 512, SPAN = 320, LO = -60, HI = 2340;
/** 이 겹에 든 것만 높이 지도에 그림 (화면 그리기에는 영향 없음) */
const LAYER = 5;

export class SkyMap {
  private rt = new THREE.WebGLRenderTarget(N, N, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  private cam = new THREE.OrthographicCamera(-SPAN / 2, SPAN / 2, SPAN / 2, -SPAN / 2, 1, HI - LO + 2);
  private mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: `varying float vY;
void main(){ vec4 p = vec4(position, 1.0);
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
#endif
  p = modelMatrix * p; vY = p.y; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying float vY;
void main(){ float h = clamp((vY - (${LO}.0)) / ${HI - LO}.0, 0.0, 0.9999) * 255.0; float a = floor(h), b = floor((h - a) * 256.0); gl_FragColor = vec4((a + 1.0) / 255.0, b / 255.0, fract((h - a) * 256.0), 1.0); }`,
  });
  private buf = new Uint8Array(N * N * 4);
  private h = new Float32Array(N * N);
  private x = 1e9;
  private z = 0;
  private busy = false;
  private dead = false;
  /** 한 번이라도 받았는가 */
  ready = false;
  /** 그린 횟수와, 읽어 오기까지 끝난 마지막 그림의 번호 */
  n = 0;
  got = 0;

  constructor(
    private r: THREE.WebGLRenderer,
    private scene: THREE.Scene,
    /** 높이 지도에 넣을 조각들을 알려 줌 (아직 안 알려 준 것만 불러도 됨) */
    private tag: (mark: (o: THREE.Object3D) => void) => void,
  ) {
    this.cam.layers.set(LAYER);
    this.cam.up.set(0, 0, -1);
  }
  /** (x, z) 둘레를 다시 그려야 하면 그림. stale = 새로 지은 건물이 있어 그 자리에서도 다시. lead = 나아가는 쪽으로 미리 밀어 둔 자리 */
  keep(x: number, z: number, vx: number, vz: number, stale: boolean) {
    if (this.busy || this.dead) return;
    const v = Math.hypot(vx, vz), k = v > 1 ? Math.min(70, v * 1.6) / v : 0, X = x + vx * k, Z = z + vz * k;
    if (!stale && Math.hypot(X - this.x, Z - this.z) < 50 && Math.max(Math.abs(x - this.x), Math.abs(z - this.z)) < SPAN / 2 - 60) return;
    this.draw(X, Z);
  }
  /** 이 자리에서 바로 다시 그림 (순간이동). 앞 그림을 아직 읽는 중이면 false */
  redraw(x: number, z: number) {
    if (this.busy || this.dead) return false;
    this.draw(x, z);
    return true;
  }
  private draw(x: number, z: number) {
    this.tag((o) => o.layers.enable(LAYER));
    const r = this.r, c = this.cam, s = this.scene;
    c.position.set(x, HI, z);
    c.lookAt(x, 0, z);
    c.updateMatrixWorld();
    const rt = r.getRenderTarget(), sh = r.shadowMap.autoUpdate, m = s.overrideMaterial, bg = s.background, col = r.getClearColor(new THREE.Color()), a = r.getClearAlpha(), ac = r.autoClear;
    r.shadowMap.autoUpdate = false;
    s.overrideMaterial = this.mat;
    s.background = null;
    r.setClearColor(0x000000, 0);
    r.autoClear = true;
    r.setRenderTarget(this.rt);
    r.render(s, c);
    s.overrideMaterial = m;
    s.background = bg;
    r.shadowMap.autoUpdate = sh;
    r.setClearColor(col, a);
    r.autoClear = ac;
    r.setRenderTarget(rt);
    this.busy = true;
    const n = ++this.n;
    r.readRenderTargetPixelsAsync(this.rt, 0, 0, N, N, this.buf)
      .then(() => {
        if (this.dead) return;
        const B = this.buf, H = this.h;
        for (let i = 0, j = 0; i < H.length; i++, j += 4) H[i] = B[j] ? LO + ((HI - LO) * (B[j] - 1 + (B[j + 1] + B[j + 2] / 255) / 256)) / 255 : -Infinity;
        this.x = x;
        this.z = z;
        this.ready = true;
      })
      .catch(() => {}) // 못 읽어 오는 기기: 지도 자료의 건물 높이만으로 셈 (StreetWorld.top)
      .finally(() => {
        this.busy = false;
        this.got = n;
      });
  }
  /** 그 자리에서 가장 높은 겉의 높이. 아직 모르는 자리면 -Infinity */
  at(x: number, z: number) {
    const i = Math.floor(((x - this.x) / SPAN + 0.5) * N), j = Math.floor((0.5 - (z - this.z) / SPAN) * N);
    return i < 0 || j < 0 || i >= N || j >= N ? -Infinity : this.h[j * N + i];
  }
  dispose() {
    this.dead = true;
    this.rt.dispose();
    this.mat.dispose();
  }
}
