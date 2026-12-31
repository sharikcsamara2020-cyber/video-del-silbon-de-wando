// Portada: un fotograma sin subtítulos con el título grande.   node cover.js <parte> <segundo> <salida.jpg>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const [part, sec, outFile] = process.argv.slice(2);
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const f = path.join(__dirname, /^\/(data|node_modules)\//.test(u) ? u : path.join('web', u === '/' ? 'index.html' : u));
  fs.readFile(f, (err, b) => {
    if (err) { r.writeHead(404); return r.end(); }
    if (/\/data\/p\d\.json$/.test(u)) { const d = JSON.parse(b); d.chunks = []; b = JSON.stringify(d); }
    r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(b);
  });
});
(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/?rs=1&part=${part}`);
  await page.waitForFunction('window.ready', null, { timeout: 120000 });
  const data = await page.evaluate(([sec, part]) => {
    renderFrame(Math.round(sec * info.fps));
    const c = document.getElementById('out'), x = c.getContext('2d');
    x.save(); x.textAlign = 'center'; x.lineJoin = 'round'; x.shadowColor = 'rgba(0,0,0,.65)'; x.shadowBlur = 26;
    const line = (s, y, px, fill, stroke = 16) => { x.font = `700 ${px}px Figtree, sans-serif`; x.strokeStyle = '#1a0a02'; x.lineWidth = stroke; x.strokeText(s, c.width / 2, y); x.fillStyle = fill; x.fill; x.fillText(s, c.width / 2, y); };
    line('LA CANDILEJA', 330, 128, '#ffb445', 20);
    line(`PARTE ${part}`, 445, 76, '#ffffff', 14);
    x.restore();
    return c.toDataURL('image/jpeg', 0.92).split(',')[1];
  }, [+sec, +part]);
  fs.writeFileSync(outFile, Buffer.from(data, 'base64'));
  await browser.close(); server.close();
})();
