// node comp.js <v|h> <ko|en> [시작 끝 간격 목록] → mp4 또는 그림. 두 번째 광고는 앞에 AD=ad2
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const [,, fmt, lang, a, z, step, list] = process.argv; const still = !!step, W = fmt === 'v' ? 1080 : 1920, H = fmt === 'v' ? 1920 : 1080;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(`http://localhost:8766/${process.env.AD || 'ad'}.html?f=${fmt}&l=${lang}`); await p.evaluate(() => window.go);
  const A = +(a ?? 0), Z = +(z ?? (process.env.AD === 'ad2' ? 1530 : 1332)); let ff; fs.mkdirSync('c', { recursive: true });
  if (!still) ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuv420p', `c/${fmt}-${lang}-${A}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (const i of list ? list.split(',').map(Number) : Array.from({ length: Math.ceil((Z - A) / +(step || 1)) }, (_, k) => A + k * +(step || 1))) {
    await p.evaluate((i) => window.render(i), i); const j = await p.screenshot({ type: 'jpeg', quality: still ? 80 : 97 });
    if (still) fs.writeFileSync(`c/s-${fmt}-${lang}-${String(i).padStart(4, '0')}.jpg`, j); else if (!ff.stdin.write(j)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  if (ff) { ff.stdin.end(); await new Promise((r) => ff.on('close', r)); }
  const m = await p.evaluate(() => [...(window.miss || [])]); console.log(fmt, lang, A, Z, 'done', m.length ? 'MISSING ' + m.length + ' ' + m.slice(0, 3) : ''); await b.close();
})();
