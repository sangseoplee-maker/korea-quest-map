import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "supabase/**",
    "public/sw.js",
    "scripts/ad/**", // 광고 동영상 도구 (브라우저 안에서 도는 한 줄 도구)
    // 앱 포장(Capacitor)이 만든 네이티브 프로젝트와 그 안에 복사된 웹 빌드
    "android/**",
    "ios/**",
  ]),
]);

export default eslintConfig;
