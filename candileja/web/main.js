// Compone cada cuadro: escena 3D + subtítulos palabra por palabra + marca + tarjeta final
import * as THREE from 'three';
import { caserioScene } from './caserio.js';
import { uTime } from './nature.js';
import { clamp, smooth } from './util.js';

const W = 1080, H = 1920;
const Q = new URLSearchParams(location.search), RS = +(Q.get('rs') || 0.75);
const PART = +(Q.get('part') || 1);
const TL = await (await fetch(`/data/p${PART}.json`)).json();
const { shots, FX } = await import(`./shots${PART}.js`);
await Promise.all(['500 60px Figtree', '700 60px Figtree'].map((f) => document.fonts.load(f)));

const glc = document.createElement('canvas');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: Q.get('aa') !== '0', preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setSize(W * RS, H * RS, false);
renderer.shadowMap.enabled = Q.get('sh') !== '0'; renderer.shadowMap.type = Q.get('sh') === 'soft' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
const ctx = document.getElementById('out').getContext('2d');
const camera = new THREE.PerspectiveCamera(45, W / H, 0.3, 1400);
const scenes = {}, make = { caserio: caserioScene };
const getScene = (n) => (scenes[n] ||= make[n]());

const vig = document.createElement('canvas'); vig.width = W; vig.height = H;
{ const g = vig.getContext('2d'), gr = g.createRadialGradient(W / 2, H * 0.52, H * 0.28, W / 2, H * 0.52, H * 0.66);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const top = g.createLinearGradient(0, 0, 0, 640); top.addColorStop(0, 'rgba(0,0,10,.38)'); top.addColorStop(1, 'rgba(0,0,10,0)'); g.fillStyle = top; g.fillRect(0, 0, W, 640); }

const KEY = FX.key;
const bare = (w) => w.replace(/[^\p{L}]/gu, '');
const layouts = new Map();
function layout(chunk) {
  if (layouts.has(chunk)) return layouts.get(chunk);
  ctx.font = '700 66px Figtree';
  const sp = ctx.measureText(' ').width, lines = [[]];
  let w = 0;
  for (const word of chunk.words) {
    const ww = ctx.measureText(word.w).width;
    if (w + ww > 880 && lines.at(-1).length) { lines.push([]); w = 0; }
    lines.at(-1).push({ ...word, ww }); w += ww + sp;
  }
  const out = [];
  lines.forEach((ln, i) => {
    let x = (W - ln.reduce((a, b) => a + b.ww, 0) - sp * (ln.length - 1)) / 2;
    for (const word of ln) { out.push({ ...word, x, y: 360 + i * 86 }); x += word.ww + sp; }
  });
  layouts.set(chunk, out);
  return out;
}
function captions(t) {
  const c = TL.chunks.find((k) => t >= k.s - 0.04 && t < k.e);
  if (!c) return;
  const words = layout(c);
  let cur = -1; words.forEach((w, i) => { if (t >= w.s - 0.04) cur = i; });
  ctx.save(); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
  words.forEach((w, i) => {
    if (i > cur) return;
    ctx.font = '700 66px Figtree';
    ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 3;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.strokeText(w.w, w.x, w.y);
    ctx.fillStyle = i === cur ? '#ffffff' : '#c4c4cc'; ctx.fillText(w.w, w.x, w.y);
    if (i === cur && KEY.test(bare(w.w))) {
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      const x0 = w.x - 12, y0 = w.y - 62, bw = w.ww + 24, bh = 82;
      ctx.strokeStyle = '#3d8bff'; ctx.lineWidth = 4; ctx.strokeRect(x0, y0, bw, bh);
      ctx.fillStyle = '#ffffff';
      for (const [px, py] of [[x0, y0], [x0 + bw, y0], [x0, y0 + bh], [x0 + bw, y0 + bh]]) { ctx.beginPath(); ctx.arc(px, py, 8, 0, 7); ctx.fill(); ctx.stroke(); }
    }
  });
  ctx.restore();
}

const cuts = shots.map((s, i) => (i && (shots[i - 1][1] !== s[1] || shots[i - 1][2] !== s[2]) ? s[0] : null)).filter((x) => x !== null);
const lastLight = new Map();
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3();

window.info = { frames: Math.round(TL.total * TL.fps), fps: TL.fps };
window.renderFrame = (f) => {
  const t = f / TL.fps;
  let i = shots.length - 1; while (i > 0 && shots[i][0] > t + 1e-6) i--;
  const [t0, name, light, camA, tgtA, camB, tgtB, fov, act] = shots[i];
  const t1 = i + 1 < shots.length ? shots[i + 1][0] : TL.total;
  const u = clamp((t - t0) / (t1 - t0)), e = u * 0.55 + smooth(u) * 0.45;
  const S = getScene(name);
  uTime.value = t;
  if (lastLight.get(name) !== light) { S.preset(light); lastLight.set(name, light); }
  camera.position.copy(A.fromArray(camA)).lerp(B.fromArray(camB), e);
  const tgt = C.fromArray(tgtA).lerp(D.fromArray(tgtB), e);
  let shake = 0;
  for (const [a, d, k] of FX.shakes) if (t > a && t < a + d) shake = (a + d - t) * k / d;
  camera.position.x += Math.sin(t * 61) * shake; camera.position.y += Math.cos(t * 47) * shake;
  camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(tgt);
  S.reset(t, tgt.toArray());
  const env = TL.env[Math.min(f, TL.env.length - 1)] || 0;
  act(S, { t, u, talk: (a, b) => (t >= a && t <= b ? env : 0) });
  S.faceCam(camera, t);
  renderer.render(S.scene, camera);

  ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(glc, 0, 0, W, H);
  for (const [a0, a1] of FX.sepia) if (t >= a0 && t < a1) { ctx.fillStyle = 'rgba(190,100,30,.12)'; ctx.fillRect(0, 0, W, H); } // recuerdo
  ctx.drawImage(vig, 0, 0);
  for (const [at, col] of FX.flashes) if (t >= at && t < at + 0.45) { ctx.fillStyle = `rgba(${col},${0.72 * (1 - (t - at) / 0.45)})`; ctx.fillRect(0, 0, W, H); }
  let dark = 0;
  for (const c of cuts) dark = Math.max(dark, 1 - Math.abs(t - c) / 0.2);
  if (t < 0.5) dark = Math.max(dark, 1 - t / 0.5);
  if (t > TL.total - 0.6) dark = Math.max(dark, (t - TL.total + 0.6) / 0.6);
  if (dark > 0) { ctx.fillStyle = `rgba(0,0,0,${clamp(dark)})`; ctx.fillRect(0, 0, W, H); }

  captions(t);

  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 10;
  if (t >= FX.endAt) {
    const a = smooth((t - FX.endAt) / 0.8);
    ctx.globalAlpha = a; ctx.fillStyle = 'rgba(4,8,28,.42)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffb24a'; ctx.font = '700 150px Figtree'; ctx.fillText('La Candileja', W / 2, 1130);
    ctx.fillStyle = '#ffffff'; ctx.font = '500 52px Figtree'; ctx.fillText(`Parte ${PART} de 3 · Leyendas de Colombia`, W / 2, 1225);
    ctx.font = '700 76px Figtree'; ctx.fillText('@lexisanchez', W / 2, 1420);
    ctx.font = '500 48px Figtree'; ctx.fillText(FX.next, W / 2, 1500);
  } else {
    ctx.globalAlpha = 0.72; ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.font = '700 40px Figtree'; ctx.fillText('@lexisanchez', W - 44, 1590);
    // rótulo de la parte en los primeros segundos
    const b = t < FX.badge ? Math.min(1, t / 0.4, (FX.badge - t) / 0.5) : 0;
    if (b > 0) {
      ctx.globalAlpha = b; ctx.textAlign = 'center'; const txt = `La Candileja · Parte ${PART}`; ctx.font = '700 46px Figtree';
      const tw = ctx.measureText(txt).width; ctx.fillStyle = 'rgba(8,12,34,.62)'; ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2 - 30, 176, tw + 60, 80, 40); ctx.fill();
      ctx.fillStyle = '#ffd08a'; ctx.fillText(txt, W / 2, 232);
    }
  }
  ctx.restore();
};
window.ready = true;
