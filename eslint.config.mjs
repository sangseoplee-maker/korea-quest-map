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
    // 앱 포장(Capacitor)이 만든 네이티브 프로젝트와 그 안에 복사된 웹 빌드
    "android/**",
    "ios/**",
    // 따로 도는 수능 문제은행 앱(번들 없는 ES 모듈 + 파이썬)
    "suneung/**",
  ]),
]);

export default eslintConfig;
