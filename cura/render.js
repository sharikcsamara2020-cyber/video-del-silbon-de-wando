// node render.js stills 2,17,71   |   node render.js video <desde> <hasta> <salida.mp4>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const root = __dirname;
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const f = path.join(root, /^\/(data|node_modules)\//.test(u) ? u : path.join('web', u === '/' ? 'index.html' : u));
  fs.readFile(f, (err, b) => { if (err) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(b); });
});
(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log('[page]', m.text().slice(0, 300)); });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  const [mode, a, b, c] = process.argv.slice(2);
  await page.goto(`http://127.0.0.1:${server.address().port}/?rs=${process.env.RS || 0.75}&${process.env.QS || ''}`);
  await page.waitForFunction('window.ready', null, { timeout: 120000 });
  const grab = (f, q) => page.evaluate(([f, q]) => { renderFrame(f); return document.getElementById('out').toDataURL('image/jpeg', q).split(',')[1]; }, [f, q]);
  const fps = await page.evaluate('info.fps');
  if (mode === 'stills') {
    fs.mkdirSync(b || 'stills', { recursive: true });
    for (const s of a.split(',')) { const t0 = Date.now(); fs.writeFileSync(path.join(b || 'stills', `t${s}.jpg`), Buffer.from(await grab(Math.round(+s * fps), 0.88), 'base64')); console.log(s, Date.now() - t0, 'ms'); }
  } else {
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', c], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let f = +a; f < +b; f++) {
      if (!ff.stdin.write(Buffer.from(await grab(f, 0.93), 'base64'))) await new Promise((ok) => ff.stdin.once('drain', ok));
      if ((f - +a) % 100 === 99) console.log(c, f + 1, ((Date.now() - t0) / (f + 1 - +a)).toFixed(0), 'ms/cuadro');
    }
    ff.stdin.end();
    await new Promise((ok) => ff.on('close', ok));
    console.log('listo', c);
  }
  await browser.close(); server.close();
})();
