/**
 * 공공데이터포털(data.go.kr) 파일데이터를 활용 신청·키 없이 받아 한 줄씩 읽기.
 * 전국 파일은 수백 MB라 디스크에 받아 두고 흘려 읽음 (zip이면 안의 CSV를 차례로).
 */
import { spawn } from "node:child_process";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, open, readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createInflateRaw } from "node:zlib";

const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** GitHub 서버에서 첫 연결이 자주 끊겨 요청마다 여덟 번까지 (그 서버가 끝내 안 되면 다음 회차에). 어느 단계가 왜 안 됐는지 남김 */
async function get(url, ms, step) {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(ms) });
      if (!res.ok) throw Object.assign(new Error(`응답 ${res.status}`), { refused: res.status === 401 || res.status === 403 });
      return res;
    } catch (e) {
      const why = `${step}: ${e.message}${e.cause ? ` (${e.cause.code ?? ""} ${e.cause.message ?? ""})` : ""}`;
      if (i >= 7 || e.refused) throw Object.assign(new Error(why), { refused: e.refused, down: e.cause?.code === "UND_ERR_CONNECT_TIMEOUT" }); // 거절이면 더 두드리지 않음
      console.warn(`다시 — ${why}`);
      await sleep(8000 * (i + 1));
    }
  }
}

/** 자료 쪽에 걸린 파일들의 id (맨 앞이 최신, 뒤는 지난 판) */
export async function fileIds(pk) {
  const page = await (await get(`https://www.data.go.kr/data/${pk}/fileData.do`, 60000, "자료 쪽")).text();
  return { page, ids: [...new Set([...page.matchAll(/'(uddi:[^']+)'/g)].map((m) => m[1]))] };
}

async function once(pk, dir, nth) {
  const { page, ids } = await fileIds(pk), uddi = ids[nth];
  if (!uddi) {
    throw Object.assign(new Error(`파일 id를 못 찾음 (쪽 크기 ${page.length}, 파일 ${ids.length}개)`), { none: true });
  }
  const info = await (await get(`https://www.data.go.kr/tcs/dss/selectFileDataDownload.do?publicDataPk=${pk}&fileDetailSn=1&publicDataDetailPk=${uddi}`, 60000, "파일 정보")).json();
  const v = info.fileDataRegistVO ?? info.dataSetFileDetailInfo ?? info;
  const atch = v.atchFileId ?? JSON.stringify(info).match(/"atchFileId":"([^"]+)"/)?.[1];
  if (!atch) throw new Error("첨부 파일 id를 못 찾음");
  const res = await get(`https://www.data.go.kr/cmm/cmm/fileDownload.do?atchFileId=${atch}&fileDetailSn=${v.fileDetailSn ?? 1}&insertDataPrcus=N`, 15 * 60000, "파일");
  console.log(`${pk} 받는 중: ${v.orginlFileNm ?? v.dataNm ?? ""} ${res.headers.get("content-type")} ${res.headers.get("content-length") ?? "길이 모름"}`);
  const path = join(dir, `${pk}-${nth}.bin`);
  await pipeline(Readable.fromWeb(res.body), createWriteStream(path));
  return { path, name: v.orginlFileNm ?? v.dataNm ?? "", size: (await stat(path)).size };
}

/** 받기 (받다가 끊기면 세 번까지. 연결 자체가 안 되는 서버면 바로 포기). nth = 몇 번째 판(0 = 최신), from = 시험용 폴더: <번호>.csv·.zip이 있으면 그것을 씀 */
export async function openFile(pk, dir, { from, nth = 0 } = {}) {
  if (from) {
    const f = (await readdir(from)).find((x) => x.startsWith(pk));
    if (!f) throw new Error(`${pk} 시험 파일 없음`);
    return { path: join(from, f), name: f, size: (await stat(join(from, f))).size };
  }
  await mkdir(dir, { recursive: true });
  for (let i = 0; ; i++) {
    try {
      return await once(pk, dir, nth);
    } catch (e) {
      if (i >= 2 || e.none || e.refused || e.down) throw e;
      console.warn(`${pk} 다시 받기 (${e.message})`);
      await sleep(15000 * (i + 1));
    }
  }
}

/** zip 안의 파일 목록 (이름은 UTF-8 표시가 없으면 CP949) */
async function zipEntries(path) {
  const fh = await open(path);
  try {
    const { size } = await fh.stat(), n = Math.min(size, 70000), tail = Buffer.alloc(n);
    await fh.read(tail, 0, n, size - n);
    const at = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
    if (at < 0) throw new Error("zip 끝을 못 찾음");
    const len = tail.readUInt32LE(at + 12), off = tail.readUInt32LE(at + 16), dir = Buffer.alloc(len);
    await fh.read(dir, 0, len, off);
    const out = [];
    for (let p = 0; p + 46 <= len && dir.readUInt32LE(p) === 0x02014b50; ) {
      const flag = dir.readUInt16LE(p + 8), nl = dir.readUInt16LE(p + 28), raw = dir.subarray(p + 46, p + 46 + nl);
      const local = Buffer.alloc(30), lo = dir.readUInt32LE(p + 42);
      await fh.read(local, 0, 30, lo);
      out.push({
        name: new TextDecoder(flag & 0x800 ? "utf-8" : "euc-kr").decode(raw),
        method: dir.readUInt16LE(p + 10),
        packed: dir.readUInt32LE(p + 20),
        start: lo + 30 + local.readUInt16LE(26) + local.readUInt16LE(28),
      });
      p += 46 + nl + dir.readUInt16LE(p + 30) + dir.readUInt16LE(p + 32);
    }
    return out;
  } finally {
    await fh.close();
  }
}

/** 앞부분이 UTF-8로 읽히면 그대로, 아니면 CP949로 보고 iconv로 바꿈 (Node의 euc-kr은 '뷁' 같은 확장 글자를 잃음) */
async function* utf8(stream) {
  const it = stream[Symbol.asyncIterator]();
  const first = await it.next();
  if (first.done) return;
  const buf = first.value;
  let ok = true;
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(buf.subarray(0, 60000), { stream: true }); // stream: 끝에서 잘린 글자는 봐줌
  } catch {
    ok = false;
  }
  const all = (async function* () {
    yield buf;
    for (;;) {
      const n = await it.next();
      if (n.done) return;
      yield n.value;
    }
  })();
  if (ok) {
    yield* all;
    return;
  }
  const conv = spawn("iconv", ["-c", "-f", "CP949", "-t", "UTF-8"], { stdio: ["pipe", "pipe", "inherit"] });
  const fed = pipeline(Readable.from(all, { objectMode: false }), conv.stdin);
  fed.catch(() => {});
  yield* conv.stdout;
  await fed;
}

/** CSV 바이트 흐름 → 줄마다 칸 배열 (따옴표 안의 쉼표·줄바꿈까지) */
export async function* csvRows(stream) {
  const dec = new TextDecoder("utf-8");
  let row = [], cell = "", quoted = false, was = "";
  for await (const buf of utf8(stream)) {
    const s = was + dec.decode(buf, { stream: true });
    was = "";
    let from = 0, i = 0;
    for (; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (quoted) {
        if (c !== 34) continue;
        if (i + 1 >= s.length) break; // 다음 토막을 봐야 함
        cell += s.slice(from, i);
        if (s.charCodeAt(i + 1) === 34) {
          cell += '"';
          i++;
        } else quoted = false;
        from = i + 1;
      } else if (c === 34 && i === from && !cell) {
        quoted = true;
        from = i + 1;
      } else if (c === 44) {
        row.push(cell + s.slice(from, i));
        cell = "";
        from = i + 1;
      } else if (c === 10) {
        row.push((cell + s.slice(from, i)).replace(/\r$/, ""));
        yield row;
        row = [];
        cell = "";
        from = i + 1;
      }
    }
    if (i < s.length) {
      cell += s.slice(from, i);
      was = s.slice(i);
    } else cell += s.slice(from);
  }
  if (cell || row.length) {
    row.push(cell.replace(/\r$/, ""));
    yield row;
  }
}

/** 받은 파일 안의 CSV들: [{ name, rows() }] */
export async function csvFiles(file) {
  const fh = await open(file.path), head = Buffer.alloc(4);
  await fh.read(head, 0, 4, 0);
  await fh.close();
  if (head.readUInt32LE(0) !== 0x04034b50) return [{ name: file.name, rows: () => csvRows(createReadStream(file.path, { highWaterMark: 1 << 20 })) }];
  return (await zipEntries(file.path))
    .filter((e) => /\.csv$/i.test(e.name))
    .map((e) => ({
      name: e.name,
      rows: () => {
        const raw = createReadStream(file.path, { start: e.start, end: e.start + e.packed - 1, highWaterMark: 1 << 20 });
        return csvRows(e.method === 8 ? raw.pipe(createInflateRaw({ chunkSize: 1 << 20 })) : raw);
      },
    }));
}
