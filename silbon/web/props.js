// Casas, canoas, piedra del Mohán y utilería
import * as THREE from 'three';
import { canvasTex, lam, mesh, group, sph, cyl, box, rng, grain, sprite, dotTex, puffTex } from './util.js';

export const woodTex = (base = '#7a4a26', line = '#4a2a12', rx = 1, ry = 1, seed = 6) => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let i = 0; i < 240; i++) { g.strokeStyle = r() < 0.6 ? 'rgba(40,18,4,.35)' : 'rgba(255,215,160,.16)'; g.lineWidth = 1 + r() * 2; const y = r() * h, x = r() * w; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 50, y + (r() - 0.5) * 10, x + 100, y + (r() - 0.5) * 10, x + 60 + r() * 180, y); g.stroke(); }
  g.fillStyle = line; for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 4);
  for (let y = 0; y < h; y += 64) g.fillRect((r() * w) | 0, y, 4, 64);
}, rx, ry);

const wallTex = (base) => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const r = rng(14);
  grain(g, w, h, 5000, ['rgba(80,50,20,.10)', 'rgba(255,255,255,.10)'], 4, r);
  for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(70,45,25,.25)'; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += (r() - 0.5) * 34, y += r() * 22); g.stroke(); }
  const gr = g.createLinearGradient(0, h, 0, h * 0.7); gr.addColorStop(0, 'rgba(90,55,25,.55)'); gr.addColorStop(1, 'rgba(90,55,25,0)'); g.fillStyle = gr; g.fillRect(0, h * 0.7, w, h * 0.3);
});

export const thatchTex = () => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#8c6b32'; g.fillRect(0, 0, w, h);
  const r = rng(17);
  for (let row = 0; row < 9; row++) {
    const y = row * 58;
    g.fillStyle = 'rgba(40,24,6,.55)'; g.fillRect(0, y + 50, w, 10);
    for (let i = 0; i < 520; i++) { g.strokeStyle = ['#b58f46', '#6f5122', '#c7a65c', '#947034'][(r() * 4) | 0]; g.lineWidth = 2; const x = r() * w; g.beginPath(); g.moveTo(x, y + r() * 14); g.lineTo(x + (r() - 0.5) * 10, y + 40 + r() * 20); g.stroke(); }
  }
}, 2, 1);

const memo = new Map();
const once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };

export function makeHouse(parent, x, z, ry, { w = 4.4, d = 3.4, h = 2.7, wall = '#e6d3ae', trim = 0x2f6a78, open = false } = {}) {
  const g = group(parent, [x, 0, z]); g.rotation.y = ry;
  const wm = once('w' + wall, () => lam(0xffffff, { map: wallTex(wall) })), tm = lam(trim), wood = once('wood', () => lam(0xffffff, { map: woodTex() }));
  const t = 0.16, dw = 1.3, dh = 2.25;
  mesh(box(w, h, t), wm, [0, h / 2, -d / 2], g);
  for (const s of [-1, 1]) {
    mesh(box(t, h, d), wm, [s * w / 2, h / 2, 0], g);
    mesh(box((w - dw) / 2, h, t), wm, [s * (dw / 2 + (w - dw) / 4), h / 2, d / 2], g);
    mesh(box((w - dw) / 2 + 0.02, 0.55, t + 0.03), tm, [s * (dw / 2 + (w - dw) / 4), 0.28, d / 2], g);
    mesh(box(0.16, h, 0.2), wood, [s * w / 2, h / 2, d / 2], g);
    mesh(box(0.1, dh, 0.22), tm, [s * (dw / 2 + 0.03), dh / 2, d / 2], g);
  }
  mesh(box(dw, h - dh, t), wm, [0, dh + (h - dh) / 2, d / 2], g);
  mesh(box(dw + 0.2, 0.12, 0.24), tm, [0, dh, d / 2], g);
  const glow = new THREE.MeshBasicMaterial({ color: 0x241a12 });
  const wx = dw / 2 + (w - dw) / 4;
  const win = mesh(box(0.62, 0.7, 0.04), glow, [-wx, 1.55, d / 2 + 0.085], g, { cast: false });
  for (const s of [-1, 1]) mesh(box(0.3, 0.76, 0.06), tm, [-wx + s * 0.47, 1.55, d / 2 + 0.11], g);
  mesh(box(0.04, 0.7, 0.05), tm, [-wx, 1.55, d / 2 + 0.11], g); mesh(box(0.62, 0.04, 0.05), tm, [-wx, 1.55, d / 2 + 0.11], g);
  // interior detrás de la puerta
  const inside = new THREE.MeshBasicMaterial({ color: 0x1a0f08 });
  mesh(new THREE.PlaneGeometry(dw + 0.3, dh), inside, [0, dh / 2, d / 2 - 0.5], g, { cast: false, receive: false });
  const hinge = group(g, [-dw / 2, 0, d / 2 + 0.02]);
  mesh(box(dw, dh - 0.04, 0.08), wood, [dw / 2, dh / 2, 0], hinge);
  mesh(sph(0.05, 10, 8), lam(0xd9a63c), [dw - 0.16, 1.05, 0.07], hinge);
  if (open) hinge.rotation.y = -1.9;
  // techo de palma
  const th = once('thatch', () => lam(0xffffff, { map: thatchTex(), side: THREE.DoubleSide }));
  const rise = 1.35, run = d / 2 + 0.75, len = Math.hypot(rise, run), a = Math.atan2(rise, run);
  for (const s of [-1, 1]) mesh(box(w + 1.0, 0.14, len), th, [0, h + rise / 2 - 0.05, s * run / 2], g, { r: [s * a, 0, 0] });
  mesh(cyl(0.14, 0.14, w + 1.1, 10), lam(0x6f5122), [0, h + rise - 0.02, 0], g, { r: [0, 0, Math.PI / 2] });
  const tri = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise * 0.82)]);
  for (const s of [-1, 1]) mesh(new THREE.ShapeGeometry(tri), once('gable', () => lam(0x9a7a4a, { color: 0x9a7a4a, side: THREE.DoubleSide })), [s * w / 2, h, 0], g, { r: [0, Math.PI / 2, 0] });
  mesh(box(w + 0.4, 0.16, 0.9), wood, [0, 0.02, d / 2 + 0.45], g);
  return { g, hinge, glow, inside, win };
}

export function makeCanoe(color = 0xffffff, stripe = 0xb23a22) {
  const g = new THREE.Group();
  const L = 5.2, N = 26, M = 14;
  const hull = (scale, depth) => {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, x = (u - 0.5) * L, e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 2.6)), 0.6);
      const lift = Math.pow(Math.abs(2 * u - 1), 3) * 0.34;
      for (let j = 0; j <= M; j++) {
        const a = Math.PI + (j / M) * Math.PI;
        pos.push(x * (scale > 0.95 ? 1 : 0.97), 0.42 + lift + Math.sin(a) * depth * (0.25 + 0.75 * e), Math.cos(a) * 0.68 * e * scale);
        uv.push(u * 2, j / M);
        if (i < N && j < M) { const k = i * (M + 1) + j; idx.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2); }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    return geo;
  };
  const tex = woodTex('#8a5326', '#5a3214', 1, 1, 9);
  mesh(hull(1, 0.46), lam(color, { color, map: tex, side: THREE.DoubleSide }), null, g);
  mesh(hull(0.86, 0.36), lam(0xb08050, { color: 0xb08050, map: tex, side: THREE.DoubleSide }), [0, 0.02, 0], g, { cast: false });
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 40; i++) { const u = i / 40, e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 2.6)), 0.6); pts.push(new THREE.Vector3((u - 0.5) * L, 0.43 + Math.pow(Math.abs(2 * u - 1), 3) * 0.34, s * 0.68 * e)); }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.05, 6), lam(stripe), null, g);
  }
  for (const x of [-1.1, 0.9]) mesh(box(0.2, 0.06, 1.2), lam(0x6a4020), [x, 0.3, 0], g);
  return g;
}

export function makePaddle() {
  const g = new THREE.Group();
  mesh(cyl(0.035, 0.035, 1.5, 8), lam(0x8a5a30), [0, 0, 0], g);
  mesh(sph(0.19, 14, 10), lam(0x9a6a3a), [0, -0.9, 0], g, { s: [0.85, 1.7, 0.18] });
  mesh(box(0.2, 0.06, 0.06), lam(0x8a5a30), [0, 0.76, 0], g);
  return g;
}

export function makeFish() {
  const g = new THREE.Group();
  const silver = lam(0xc8d6dc, { color: 0xc8d6dc, emissive: 0x26343a });
  mesh(sph(0.2, 16, 12), silver, [0, 0, 0], g, { s: [1.7, 0.75, 0.45] });
  mesh(sph(0.2, 16, 12), lam(0x5a7884), [0, 0.035, 0], g, { s: [1.6, 0.6, 0.4] });
  mesh(new THREE.ConeGeometry(0.14, 0.2, 4), silver, [-0.42, 0, 0], g, { r: [0, 0, -Math.PI / 2], s: [1, 1, 0.2] });
  for (const s of [-1, 1]) mesh(sph(0.028, 8, 6), lam(0x101010), [0.22, 0.03, s * 0.08], g);
  return g;
}

export function netMat() {
  const t = canvasTex(256, 256, (g, w, h) => {
    g.strokeStyle = '#d8c9a0'; g.lineWidth = 2.4;
    for (let i = -w; i < w * 2; i += 26) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.moveTo(i, 0); g.lineTo(i - h, h); g.stroke(); }
  }, 2, 2);
  return new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.35, side: THREE.DoubleSide });
}

export function makeNet(w = 1.6, h = 1.4) {
  const geo = new THREE.PlaneGeometry(w, h, 12, 12), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w, y = p.getY(i) / h; p.setZ(i, Math.sin(x * 9) * 0.08 + Math.sin(y * 7) * 0.08); p.setY(i, p.getY(i) - (0.25 - x * x) * 0.9 * (0.5 - y)); }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, netMat());
}

export function makeRock(seed, rx, ry, rz) {
  const geo = new THREE.IcosahedronGeometry(1, 5), p = geo.attributes.position, col = [], r = rng(seed);
  const k = [r() * 6, r() * 6, r() * 6];
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = 1 + 0.16 * Math.sin(v.x * 3.1 + k[0]) * Math.sin(v.y * 4.2 + k[1]) * Math.sin(v.z * 3.7 + k[2]) + 0.07 * Math.sin(v.x * 9 + v.z * 7) * Math.sin(v.y * 11) + 0.03 * Math.sin(v.x * 23 + v.y * 19 + v.z * 29);
    v.multiplyScalar(n);
    if (v.y > 0.55) v.y = 0.55 + (v.y - 0.55) * 0.3;
    p.setXYZ(i, v.x * rx, v.y * ry, v.z * rz);
    const moss = Math.max(0, v.y - 0.15) * 1.8 * (0.6 + 0.4 * Math.sin(v.x * 8) * Math.sin(v.z * 9)), sh = 0.8 + 0.35 * Math.sin(v.x * 17 + v.y * 13) * Math.sin(v.z * 15);
    const c = new THREE.Color(0x8b8a84).lerp(new THREE.Color(0x4f7a2e), Math.min(1, moss)).multiplyScalar(sh);
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function makeFlame(parent, pos, s = 1) {
  const g = group(parent, pos);
  const cones = [[0xff6a14, 0.14, 0.46], [0xffb52a, 0.095, 0.34], [0xfff0a0, 0.05, 0.2]].map(([c, r, h], i) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r * s, h * s, 10), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.92 }));
    m.position.y = (h * s) / 2 + i * 0.001; g.add(m); return m;
  });
  const halo = sprite(dotTex(), 0xff8a30, 0.55, 1.5 * s, g, true); halo.position.y = 0.2 * s;
  g.tick = (t) => {
    cones.forEach((c, i) => { const f = 1 + Math.sin(t * (13 + i * 4) + i + pos[0]) * 0.13 + Math.sin(t * 23 + i * 2) * 0.07; c.scale.set(1, f, 1); c.position.y = c.geometry.parameters.height * f / 2; c.position.x = Math.sin(t * 9 + i) * 0.015 * s; });
    halo.scale.setScalar(1.5 * s * (1 + Math.sin(t * 17 + pos[2]) * 0.07));
  };
  return g;
}

// columna de humo o vapor
export function makeSmoke(parent, pos, { n = 14, rise = 2.2, size = 0.7, color = 0xd8d8d8, opacity = 0.55, speed = 0.28, drift = 0.5 } = {}) {
  const g = group(parent, pos), list = [], r = rng(n * 13 + 1);
  for (let i = 0; i < n; i++) list.push({ s: sprite(puffTex(), color, 0, 0.3, g), ph: i / n, a: r() * 6 });
  g.tick = (t) => list.forEach(({ s, ph, a }) => {
    const u = (ph + t * speed) % 1;
    s.position.set(Math.sin(t * 1.4 + a + u * 4) * 0.22 * u + drift * u * u, rise * u, Math.cos(t + a) * 0.15 * u);
    s.scale.setScalar(size * (0.25 + u * 1.1));
    s.material.opacity = opacity * Math.sin(u * Math.PI);
  });
  return g;
}

export function makeTotuma(n = 34) {
  const g = new THREE.Group();
  mesh(new THREE.SphereGeometry(0.26, 28, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lam(0x7a4a1c, { color: 0x7a4a1c, side: THREE.DoubleSide }), [0, 0, 0], g);
  mesh(new THREE.TorusGeometry(0.26, 0.018, 8, 32), lam(0x9a6a2c), [0, 0, 0], g, { r: [Math.PI / 2, 0, 0] });
  const gold = lam(0xffc83a, { color: 0xffc83a, emissive: 0x8a5200 }), r = rng(8);
  const nuggets = [];
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, rad = Math.sqrt(r()) * 0.2;
    nuggets.push(mesh(new THREE.IcosahedronGeometry(0.045 + r() * 0.035, 0), gold, [Math.cos(a) * rad, -0.05 + (0.2 - rad) * 0.55 + r() * 0.03, Math.sin(a) * rad], g));
  }
  const halo = sprite(dotTex(), 0xffc040, 0.5, 1.1, g, true); halo.position.y = 0.05;
  g.nuggets = nuggets; g.halo = halo;
  return g;
}

export const nugget = (parent, s = 0.06) => mesh(new THREE.IcosahedronGeometry(s, 0), lam(0xffc83a, { color: 0xffc83a, emissive: 0x9a5e00 }), [0, 0, 0], parent);

export function makeFrog() {
  const g = new THREE.Group();
  mesh(new THREE.CircleGeometry(0.5, 20, 0.3, 5.9), lam(0x3f7a30), [0, 0, 0], g, { r: [-Math.PI / 2, 0, 0] });
  const green = lam(0x6db33a, { color: 0x6db33a, emissive: 0x0e1c06 });
  mesh(sph(0.17, 16, 12), green, [0, 0.11, 0], g, { s: [1, 0.75, 1.15] });
  for (const s of [-1, 1]) {
    mesh(sph(0.07, 12, 10), green, [s * 0.09, 0.24, 0.1], g);
    mesh(sph(0.045, 10, 8), lam(0xfff8d0, { color: 0xfff8d0, emissive: 0x403a20 }), [s * 0.095, 0.255, 0.145], g);
    mesh(sph(0.022, 8, 6), lam(0x101010), [s * 0.096, 0.258, 0.185], g);
    mesh(sph(0.08, 10, 8), green, [s * 0.18, 0.05, 0.02], g, { s: [1, 0.55, 1.4] });
  }
  return g;
}

export function makeSign(text) {
  const g = new THREE.Group();
  const tex = canvasTex(512, 160, (c, w, h) => {
    c.fillStyle = '#8a5a2e'; c.fillRect(0, 0, w, h); grain(c, w, h, 900, ['rgba(40,20,5,.3)', 'rgba(255,220,170,.2)'], 5);
    c.strokeStyle = '#3a2008'; c.lineWidth = 12; c.strokeRect(6, 6, w - 12, h - 12);
    c.fillStyle = '#fff0d0'; c.font = '700 82px Figtree'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 4);
  });
  const face = lam(0xffffff, { map: tex, emissive: 0x181008 }), side = lam(0x5a3818);
  mesh(box(2.6, 0.82, 0.12), [side, side, side, side, face, face], [0, 1.9, 0], g);
  for (const s of [-1, 1]) mesh(cyl(0.07, 0.09, 1.9, 8), side, [s * 1.0, 0.9, -0.02], g);
  return g;
}

export function makeTorch() {
  const g = new THREE.Group();
  mesh(cyl(0.04, 0.035, 0.75, 8), lam(0x5a3a1c), [0, 0.2, 0], g);
  mesh(cyl(0.075, 0.06, 0.14, 10), lam(0x2a1a10), [0, 0.6, 0], g);
  g.flame = makeFlame(g, [0, 0.64, 0], 0.85);
  return g;
}

export function makePot(parent, pos) {
  const g = group(parent, pos);
  for (let i = 0; i < 3; i++) { const a = i * 2.1; const s = makeRock(40 + i, 0.24, 0.22, 0.24); s.position.set(Math.cos(a) * 0.4, 0.1, Math.sin(a) * 0.4); g.add(s); }
  for (let i = 0; i < 5; i++) mesh(cyl(0.05, 0.06, 0.8, 7), lam(0x4a2c14), [0, 0.07, 0], g, { r: [Math.PI / 2, i * 1.26, 0] });
  const pts = [[0.02, 0], [0.26, 0.02], [0.4, 0.2], [0.38, 0.4], [0.27, 0.5], [0.31, 0.56]].map(([x, y]) => new THREE.Vector2(x, y));
  mesh(new THREE.LatheGeometry(pts, 26), lam(0xa8532a, { color: 0xa8532a, side: THREE.DoubleSide }), [0, 0.28, 0], g);
  mesh(new THREE.CircleGeometry(0.28, 22), lam(0x7fa8b0, { color: 0x7fa8b0, emissive: 0x1a2a30 }), [0, 0.8, 0], g, { r: [-Math.PI / 2, 0, 0] });
  const flames = [0, 1, 2].map((i) => makeFlame(g, [Math.cos(i * 2.1 + 1) * 0.2, 0.04, Math.sin(i * 2.1 + 1) * 0.2], 0.62));
  const steam = makeSmoke(g, [0, 0.85, 0], { n: 12, rise: 1.5, size: 0.6, opacity: 0.6, drift: 0.3, speed: 0.33 });
  g.tick = (t) => { flames.forEach((f) => f.tick(t)); steam.tick(t); };
  return g;
}
