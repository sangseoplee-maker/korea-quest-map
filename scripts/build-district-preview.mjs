// 구역 디오라마 미리보기 묶기: node scripts/build-district-preview.mjs [outDir]
// esbuild 로 preview/district/main.ts 를 한 파일로 묶고, 데이터·나무 모델을 옆에 복사함.
import { build } from "esbuild";
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const out = process.argv[2] || "out-district";
mkdirSync(out, { recursive: true });
await build({
  entryPoints: ["preview/district/main.ts"],
  bundle: true,
  format: "esm",
  target: "es2020",
  minify: true,
  outfile: join(out, "main.js"),
  define: {
    __DATA_URL__: JSON.stringify("./gyeongbok.json"),
    __TREES_URL__: JSON.stringify("./nature.json"),
    "process.env.NEXT_PUBLIC_BASE_PATH": '""',
    "process.env.NEXT_PUBLIC_BUILD_ID": '""',
  },
  nodePaths: process.env.NODE_PATH ? process.env.NODE_PATH.split(":") : [],
  logLevel: "info",
});
copyFileSync("preview/district/index.html", join(out, "index.html"));
copyFileSync("public/districts/gyeongbok.json", join(out, "gyeongbok.json"));
copyFileSync("public/models/nature.json", join(out, "nature.json"));
