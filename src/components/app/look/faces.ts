import { FACES } from "@/lib/avatar";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "", V = process.env.NEXT_PUBLIC_BUILD_ID ?? "1";
/** 내 아바타 그림: p = 얼굴, b = 온몸 */
export const faceImg = (id: string, k: "p" | "b" = "p") => `${BASE}/street/me/${k}-${id}.webp?v=${V}`;
/** 글쓴이마다 늘 같은 아바타 (이름으로 정함. 진짜 얼굴이 아님) */
export const faceFor = (name: string) => FACES[[...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 11) % FACES.length].id;
