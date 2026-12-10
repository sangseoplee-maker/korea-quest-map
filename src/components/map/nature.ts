import * as THREE from "three";

/**
 * 나무 모델: Kenney Nature Kit (CC0, www.kenney.nl) 에서 고른 나무를
 * `public/models/nature.json`(바닥 중심, 높이 1로 맞춤, 잎·줄기 나눔)으로 바꿔 둔 것.
 * 한 번만 불러와 여러 지역에서 같이 씀.
 */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";

export interface TreeModel {
  name: string;
  kind: "leaf" | "pine" | "bush";
  crown: THREE.BufferGeometry;
  trunk: THREE.BufferGeometry | null;
}

interface Raw {
  models: Record<string, { kind: TreeModel["kind"]; crown: { p: number[]; i: number[] }; trunk: { p: number[]; i: number[] } }>;
}

let pending: Promise<TreeModel[] | null> | null = null;

function geo(part: { p: number[]; i: number[] }) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(part.p, 3));
  g.setIndex(part.i);
  const flat = g.toNonIndexed(); // 각진 면 그대로 (로우폴리 느낌)
  flat.computeVertexNormals();
  g.dispose();
  return flat;
}

export function loadNature(): Promise<TreeModel[] | null> {
  pending ??= fetch(`${BASE}/models/nature.json?v=${VER}`)
    .then((r) => (r.ok ? (r.json() as Promise<Raw>) : null))
    .then((d) =>
      d
        ? Object.entries(d.models).map(([name, m]) => ({
            name,
            kind: m.kind,
            crown: geo(m.crown),
            trunk: m.trunk.i.length ? geo(m.trunk) : null,
          }))
        : null,
    )
    .catch(() => null);
  return pending;
}

/** 화풍마다 어울리는 나무 고르기 */
export function treeSet(models: TreeModel[], style: string) {
  const want: Record<string, { leaf: string[]; pine: string[] }> = {
    anime: { leaf: ["tree_default", "tree_oak", "tree_detailed", "tree_fat"], pine: ["tree_pineRoundA", "tree_pineRoundC"] },
    toon: { leaf: ["tree_default", "tree_oak", "tree_detailed", "tree_fat", "tree_plateau"], pine: ["tree_pineRoundA", "tree_pineRoundC", "tree_pineDefaultA"] },
    game: { leaf: ["tree_blocks", "tree_plateau", "tree_fat", "tree_default", "tree_oak"], pine: ["tree_pineRoundA", "tree_pineDefaultA", "tree_pineTallA"] },
    real: { leaf: ["tree_detailed", "tree_oak", "tree_default", "tree_plateau"], pine: ["tree_pineDefaultA", "tree_pineTallA", "tree_pineRoundC"] },
  };
  const w = want[style] ?? want.anime;
  const by = (names: string[]) => names.map((n) => models.find((m) => m.name === n)).filter((m): m is TreeModel => !!m);
  return { leaf: by(w.leaf), pine: by(w.pine) };
}
