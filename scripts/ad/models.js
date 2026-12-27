// 모형 회전 그림: node models.js <id:장수:시작각:끝각:크기W:크기H:k> ...
const { chromium } = require('playwright'), fs = require('fs'), { execFileSync } = require('child_process'); const root = process.env.APP || require('path').resolve(__dirname, '../..');
(async () => {
  if (!fs.existsSync('mbundle.js')) execFileSync('npx', ['esbuild', root + '/scripts/looks/model.ts', '--bundle', `--tsconfig=${root}/tsconfig.json`, '--outfile=' + process.cwd() + '/mbundle.js', '--format=iife', '--log-level=error', '--banner:js=var process={env:{}};'], { cwd: root, stdio: 'inherit' });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const a of process.argv.slice(2)) {
    const [id, n, y0, y1, w, h, k, lift, up] = a.split(':'), t = Date.now(), p = await b.newPage(); fs.mkdirSync((process.env.DIR||'m') + '/' + id, { recursive: true });
    p.on('pageerror', (e) => console.log('오류', e.message.slice(0, 200)));
    await p.route('**/__h.html', (r) => r.fulfill({ contentType: 'text/html', body: '<body style="margin:0"><script src="/__m.js"></script>' }));
    await p.route('**/__m.js', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync('mbundle.js') }));
    await p.goto('http://localhost:8765/__h.html'); await p.waitForFunction(() => window.ready);
    const N = +n, yaw = Array.from({ length: N }, (_, i) => +y0 + ((+y1 - +y0) * i) / Math.max(1, N - 1));
    const r = await p.evaluate(([i, o]) => window.model(i, o), [id, { yaw, size: [+w, +h], k: +(k || 1), fov: 18, lift: +(lift || 0.4), up: +(up || 0), q: 0.92 }]);
    r.out.forEach((u, i) => fs.writeFileSync(`${process.env.DIR||'m'}/${id}/${String(i).padStart(4, '0')}.webp`, Buffer.from(u.split(',')[1], 'base64')));
    console.log(id, N, Math.round((Date.now() - t) / 1000) + 's', r.R?.toFixed(0), r.h?.toFixed(0)); await p.close();
  }
  await b.close();
})();
