import type { NextConfig } from "next";

// 정적 사이트로 내보냄 → GitHub Pages / Cloudflare Pages 등 무료 호스팅에 그대로 배포
// NEXT_PUBLIC_BASE_PATH: GitHub Pages처럼 하위 경로(/korea-quest-map)에 올릴 때만 설정
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
};

export default nextConfig;
