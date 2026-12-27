// 모형 그림: node models2.js <일감.json>  — [{id, out, yaw:[…], w, h, k, lift, up, night, fov}]
const { chromium } = require('playwright'), fs = require('fs'), { execFileSync } = require('child_process'), root = process.env.APP || require('path').resolve(__dirname, '../..');
(async () => {
  if (!fs.existsSync('mbundle.js')) execFileSync('npx', ['esbuild', root + '/scripts/looks/model.ts', '--bundle', `--tsconfig=${root}/tsconfig.json`, '--outfile=' + process.cwd() + '/mbundle.js', '--format=iife', '--log-level=error', '--banner:js=var process={env:{}};'], { cwd: root, stdio: 'inherit' });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const a of JSON.parse(fs.readFileSync(process.argv[2]))) {
    const t = Date.now(), p = await b.newPage(), dir = a.out; fs.mkdirSync(dir, { recursive: true });
    if (fs.existsSync(`${dir}/${String(a.yaw.length - 1).padStart(4, '0')}.webp`)) { await p.close(); continue; }
    p.on('pageerror', (e) => console.log('오류', e.message.slice(0, 200)));
    await p.route('**/__h.html', (r) => r.fulfill({ contentType: 'text/html', body: '<body style="margin:0"><script src="/__m.js"></script>' }));
    await p.route('**/__m.js', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync('mbundle.js') }));
    await p.goto('http://localhost:8765/__h.html'); await p.waitForFunction(() => window.ready);
    const r = await p.evaluate(([i, o]) => window.model(i, o), [a.id, { yaw: a.yaw, size: [a.w, a.h], k: a.k ?? 1, fov: a.fov ?? 18, lift: a.lift ?? 0.4, up: a.up ?? 0, q: 0.92, night: !!a.night }]);
    r.out.forEach((u, i) => fs.writeFileSync(`${dir}/${String(i).padStart(4, '0')}.webp`, Buffer.from(u.split(',')[1], 'base64')));
    console.log(dir, a.yaw.length, Math.round((Date.now() - t) / 1000) + 's'); await p.close();
  }
  await b.close();
})();
