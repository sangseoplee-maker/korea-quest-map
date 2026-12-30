/**
 * 건축물대장 표제부(건물마다 지상층수·높이·건축면적) 읽기 — 활용 신청·키 없이 받는 공개 파일, 이용허락범위 제한 없음
 *  - 전국: 국토교통부 건축HUB 대용량 제공(매월 20일쯤 새 파일, 공공데이터포털 15044720). 서버가 연결을 자주 끊어 여러 번 다시 함
 *  - 서울: 서울 열린데이터광장 OA-22424(매일). 전국 파일을 못 받은 날 서울만이라도 쓰려고 둠
 * 한 줄 = { key: 필지, area: 바닥 넓이 m², fl: 지상층수, h: 높이 m(없으면 0) }. 필지 열쇠는 법정동코드(전국)나 이름(서울)
 */
import { spawn } from "node:child_process";
import { createReadStream, createWriteStream } from "node:fs";
import { rename, stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { csvRows } from "./openFile.mjs";

const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";
const HUB = "https://www.hub.go.kr", LIST = `${HUB}/portal/opn/lps/idx-lgcpt-pvsn-srvc-list.do`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 쿠키를 들고 다니는 요청. 연결이 끊기면 쉬었다 다시 (거절 응답이면 멈춤) */
function visitor(times) {
  const jar = new Map();
  return async (url, form, ms = 40000, head = {}) => {
    for (let i = 0; ; i++) {
      try {
        const r = await fetch(url, {
          method: form ? "POST" : "GET",
          headers: { "User-Agent": UA, Referer: LIST, Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "), ...head },
          body: form ? new URLSearchParams(form) : undefined,
          signal: AbortSignal.timeout(ms),
        });
        for (const c of r.headers.getSetCookie()) {
          const [k, ...v] = c.split(";")[0].split("=");
          jar.set(k.trim(), v.join("="));
        }
        if (!r.ok) throw Object.assign(new Error(`응답 ${r.status}`), { stop: r.status < 500 });
        return r;
      } catch (e) {
        if (e.stop || i >= times) throw new Error(`${url.slice(-34)}: ${e.message} ${e.cause?.code ?? ""}`);
        await sleep(10000 + 2000 * i);
      }
    }
  };
}

/** 전국 표제부 가장 새 파일 (680MB 안팎). 받은 자리와 "2026년 11월" 같은 이름을 돌려줌 */
export async function fetchLedger(dir, times = 25) {
  const go = visitor(times);
  const page = await (await go(LIST)).text();
  const token = page.match(/name="_csrf" value="([^"]+)/)?.[1];
  const day = (d) => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
  const list = await (await go(LIST, { _csrf: token, pageIndex: 1, opnLgcptTaskSeCd: "03", pageCountPerPage: 40, srvcNm: "표제부", startDay: day(75), endDay: day(0) })).text();
  const id = list.match(/fnDownloadPop\('03','0303','(OPN\d+)'\)/)?.[1]; // 0302 총괄표제부, 0303 표제부
  if (!id) throw new Error(`표제부 파일을 목록에서 못 찾음 (쪽 크기 ${list.length})`);
  // 무엇에 쓰는지 묻는 칸: 2 = 앱개발
  await go(`${HUB}/portal/opn/lps/idx-srvc-hstry-insert.do`, { _csrf: token, opnLgcptTaskSeCd: "03", opnTaskCd: "0303", opnPrcusePrpsCd: "2" }, 40000, { "X-Requested-With": "XMLHttpRequest" });
  const path = join(dir, "ledger.zip");
  for (let i = 0; ; i++) {
    try {
      const r = await go(`${HUB}/cmm/fms/fileOpnDown.do`, { srvrFileNm: id, _csrf: token }, 40 * 60000);
      console.log(`표제부 ${id}: ${r.headers.get("content-type")} ${r.headers.get("content-length") ?? "길이 모름"} ${decodeURIComponent(r.headers.get("content-disposition") ?? "")}`);
      await pipeline(Readable.fromWeb(r.body), createWriteStream(path + ".part"));
      break;
    } catch (e) {
      if (i >= 3) throw e;
      console.warn(`받다가 끊김, 다시 (${e.message})`);
      await sleep(20000);
    }
  }
  const { size } = await stat(path + ".part");
  if (size < 5e7) throw new Error(`받은 파일이 너무 작음 (${size})`);
  await rename(path + ".part", path);
  return { path, id, mb: Math.round(size / 1e6) };
}

/** 서울 표제부 (약 270MB) */
export async function fetchSeoul(dir) {
  const path = join(dir, "seoul.csv");
  const r = await visitor(6)("https://datafile.seoul.go.kr/bigfile/iot/sheet/csv/download.do", { srvType: "S", infId: "OA-22424", serviceKind: 1, pageNo: 1, gridTotalCnt: 1, ssUserId: "SAMPLE_VIEW", strWhere: "", strOrderby: "", txtFilter: "" }, 30 * 60000);
  await pipeline(Readable.fromWeb(r.body), createWriteStream(path + ".part"));
  await rename(path + ".part", path);
  return { path, mb: Math.round((await stat(path)).size / 1e6) };
}

const num = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
/** 바닥 넓이(건축면적)가 비어 있으면 연면적 ÷ 층수로 어림 */
const foot = (area, total, fl, under) => area || (total && fl ? total / (fl + (under || 0)) : 0);
export const nameLot = (gu, dong, san, bon, bu) => `${String(gu).replace(/^(..)\S*\s+/, "$1 ").trim()} ${dong} ${/산/.test(san) ? 1 : 0} ${+bon || 0}-${+bu || 0}`;
/** 강원은 2023년에 42 → 51, 전북은 45 → 52로 바뀜: 어느 쪽으로 적혀 있어도 같게 */
export const codeLot = (dong, san, bon, bu) => `${String(dong).replace(/^42/, "51").replace(/^45/, "52")} ${+san} ${+bon || 0}-${+bu || 0}`;

/** 도로명코드도 앞 두 자리가 시도 */
export const roadCode = (r) => String(r).trim().replace(/^42/, "51").replace(/^45/, "52");

export async function* seoulRows(path) {
  let at = null;
  for await (const c of csvRows(createReadStream(path))) {
    if (!at) {
      at = Object.fromEntries(c.map((h, i) => [h.trim(), i]));
      for (const k of ["시군구코드명", "법정동코드명", "대지구분코드명", "주지번", "부지번", "주부속구분코드명", "건축면적", "연면적", "지상층수", "지하층수", "높이"]) if (!(k in at)) throw new Error(`서울 표제부 칸 이름이 바뀜 (${k})`);
      continue;
    }
    const v = (k) => c[at[k]], fl = num(v("지상층수"));
    if (v("주부속구분코드명") !== "주건축물" || !fl) continue;
    const dong = nameLot(v("시군구코드명"), v("법정동코드명"), "", 0, 0).replace(/ 0 0-0$/, "");
    yield { key: nameLot(v("시군구코드명"), v("법정동코드명"), v("대지구분코드명"), v("주지번"), v("부지번")), dong, area: foot(num(v("건축면적")), num(v("연면적")), fl, num(v("지하층수"))), fl, h: num(v("높이")) };
  }
}

// 전국 파일(mart_djy_03.txt, 3.8GB)은 제목 줄 없이 | 로 나뉨. 자리는 '대용량 제공'의 설명 표 차례
const COL = { road: 17, down: 19, no: 20, sub2: 21, gu: 8, dong: 9, san: 10, bon: 11, bu: 12, sub: 23, area: 26, total: 28, h: 42, fl: 43, under: 44 };
export async function* ledgerRows(path, keep) {
  const un = spawn("unzip", ["-p", path], { stdio: ["ignore", "pipe", "inherit"] });
  let was = "", first = true;
  for await (const buf of un.stdout) {
    const lines = (was + buf.toString("latin1")).split("\n"); // 쓰는 칸은 모두 숫자라 한글은 풀지 않음
    was = lines.pop();
    for (const l of lines) {
      const c = l.split("|");
      if (first) {
        first = false;
        if (!/^\d{5}$/.test(c[COL.gu]) || !/^\d{5}$/.test(c[COL.dong]) || !/^[01]$/.test(c[COL.sub])) throw new Error(`표제부 칸 차례가 바뀜: ${c.map((x, i) => `${i}=${x}`).join(" ")}`);
      }
      const fl = num(c[COL.fl]);
      if (c.length < 60 || c[COL.sub] !== "0" || !fl || !keep(c[COL.gu])) continue;
      const dong = c[COL.gu] + c[COL.dong];
      yield { key: codeLot(dong, c[COL.san], c[COL.bon], c[COL.bu]), dong: codeLot(dong, 0, 0, 0).slice(0, 10), area: foot(num(c[COL.area]), num(c[COL.total]), fl, num(c[COL.under])), fl, h: num(c[COL.h]), ...(+c[COL.no] && c[COL.down] === "0" ? { road: roadCode(c[COL.road]), no: +c[COL.no], no2: +c[COL.sub2] || 0 } : {}) };
    }
  }
}
