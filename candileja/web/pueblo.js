// Escenarios de "El Guando": San Roque (plaza, iglesia, calle empedrada, tienda) y el puente del río con su cementerio
import * as THREE from 'three';
import { canvasTex, lam, mesh, group, sph, cyl, box, tor, rng, grain, sprite, motes, dotTex, puffTex } from './util.js';
import { makeDoll, cloth } from './doll.js';
import { makeSky, makeRidge, makeWater, makeFlora, groundTex } from './nature.js';
import { PRE, mistLayer, bake, makeCandle, makeDog, makeBone, makeFeltHat, withHat, villagerDolls } from './llano.js';
import * as P from './props.js';
import { makeRealHorse } from './horse.js';

const glow = (c) => new THREE.MeshBasicMaterial({ color: c });
const cone = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s);
const V = (a) => new THREE.Vector3(...a);

// ============ luz de montaña ============
function rig(scene) {
  scene.fog = new THREE.Fog(0x88aacc, 40, 260);
  const sky = makeSky(); scene.add(sky.mesh);
  const ridges = [makeRidge(440, 62, 42, 3), makeRidge(366, 34, 28, 14), makeRidge(300, 12, 18, 25)];
  ridges.forEach((m) => scene.add(m));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0007; sun.shadow.normalBias = 0.035;
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 160 });
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1.6), rim = new THREE.DirectionalLight(0xffffff, 0.8);
  const lamp = new THREE.PointLight(0xffa850, 0, 14, 1.5);
  scene.add(sun, sun.target, hemi, rim, lamp);
  let cur = PRE.day;
  return {
    lamp, get cur() { return cur; },
    apply(name, water) {
      cur = PRE[name];
      const u = sky.u;
      [u.top, u.mid, u.hor, u.sunCol, u.cloudCol].forEach((q, i) => q.value.set(cur.sky[i]));
      u.sunDir.value.set(cur.dir[0], cur.dir[1] * 0.8, cur.dir[2]).normalize(); u.disc.value = cur.disc; u.stars.value = cur.stars;
      sun.color.set(cur.sunC); sun.intensity = cur.sunI;
      hemi.color.set(cur.hemi[0]); hemi.groundColor.set(cur.hemi[1]); hemi.intensity = cur.hemi[2];
      rim.color.set(cur.rim[0]); rim.intensity = cur.rim[1]; rim.position.set(cur.dir[0] * 10, 6, cur.dir[2] * 10);
      scene.fog.color.set(cur.fog[0]); scene.fog.near = cur.fog[1]; scene.fog.far = cur.fog[2];
      if (water) {
        const w = water.u;
        w.deep.value.set(cur.deep); w.hor.value.set(cur.water[0]); w.top.value.set(cur.water[1]); w.sunCol.value.set(cur.water[2]);
        w.sunDir.value.copy(u.sunDir.value); w.fogColor.value.set(cur.fog[0]); w.fogNear.value = cur.fog[1]; w.fogFar.value = cur.fog[2];
      }
      ridges.forEach((m, i) => m.material.color.set(cur.ridge[i]));
    },
    aim(f) { sun.target.position.set(f[0], 0, f[2]); sun.position.set(f[0] + cur.dir[0] * 40, cur.dir[1] * 60 + 14, f[2] + Math.abs(cur.dir[2]) * 34); },
  };
}

function makeRain(scene, n) {
  const r = rng(303), base = Array.from({ length: n }, () => [(r() - 0.5) * 34, r() * 16, (r() - 0.5) * 34, 0.8 + r() * 0.4]);
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 6);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const l = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xc4dcff, transparent: true, opacity: 0.55, depthWrite: false }));
  l.frustumCulled = false; scene.add(l);
  l.tick = (t, f) => {
    base.forEach(([x, y, z, v], i) => {
      const yy = (((y - t * 19 * v) % 16) + 16) % 16;
      pos.set([f[0] + x, yy, f[2] + z, f[0] + x + 0.07, yy + 0.5 * v, f[2] + z], i * 6);
    });
    geo.attributes.position.needsUpdate = true;
  };
  return l;
}

// ============ texturas ============
const cobbleTex = (rx, ry, seed = 5) => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#655c50'; g.fillRect(0, 0, w, h);
  const r = rng(seed), cols = ['#948a7e', '#9e9484', '#857b70', '#a69c8c', '#8c7e6e'];
  for (let j = 0; j < 16; j++) for (let i = 0; i < 14; i++) {
    const x = i * 36.6 + (j % 2) * 18 + (r() - 0.5) * 17, y = j * 32 + 16 + (r() - 0.5) * 12, a = 13 + r() * 8, b = 11 + r() * 6;
    for (const dx of [-w, 0, w]) {
      g.fillStyle = cols[((Math.sin(i * 12.9898 + j * 78.233 + seed) * 43758.5453 % 5) + 5) % 5 | 0]; g.beginPath(); g.ellipse(x + dx, y, a, b, (r() - 0.5) * 0.6, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,245,220,.35)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x + dx - 2, y - 2, a * 0.6, b * 0.5, 0, 3.4, 5.4); g.stroke();
    }
  }
  grain(g, w, h, 3000, ['rgba(30,20,10,.25)', 'rgba(255,240,210,.14)'], 3, r);
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, q = 30 + r() * 80, gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, r() < 0.5 ? 'rgba(50,40,25,.2)' : 'rgba(215,200,170,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); }
}, rx, ry);
const tileTex = () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#8a321c'; g.fillRect(0, 0, w, h);
  const r = rng(19);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) {
    const x = i * 28.5, y = j * 52, gr = g.createLinearGradient(x, 0, x + 28, 0), c = ['#c4532c', '#b44424', '#d0663a', '#a83c22'][(r() * 4) | 0];
    gr.addColorStop(0, '#6a2412'); gr.addColorStop(0.5, c); gr.addColorStop(1, '#6a2412');
    g.fillStyle = gr; g.fillRect(x + 2, y, 25, 50);
    g.fillStyle = 'rgba(30,8,2,.55)'; g.fillRect(x + 2, y + 46, 25, 6);
  }
}, 3, 2);
const stoneTex = (rx = 2, ry = 1) => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#5c584e'; g.fillRect(0, 0, w, h);
  const r = rng(27);
  for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) { g.fillStyle = ['#9c968a', '#8a8478', '#aaa494', '#7c766a'][(r() * 4) | 0]; g.fillRect(i * 52 + (j % 2) * 26 - 20, j * 43 + 3, 48, 38); }
  grain(g, w, h, 2500, ['rgba(20,30,10,.25)', 'rgba(255,250,230,.14)', 'rgba(60,90,30,.2)'], 4, r);
}, rx, ry);
const signTex = (text) => canvasTex(512, 128, (c, w, h) => {
  c.fillStyle = '#1f5a48'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f2d890'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16);
  c.fillStyle = '#fff0c8'; c.font = '700 70px Figtree'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 4);
});

// barra entre dos puntos
function stick(parent, a, b, r, mat) {
  const A = V(a), d = V(b).sub(A), m = mesh(new THREE.CylinderGeometry(r, r, d.length(), 7), mat, null, parent);
  m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}

// ============ casas coloniales e iglesia ============
function builder() {
  const memo = new Map(), once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
  const wm = (c) => once('w' + c, () => lam(0xffffff, { map: canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = c; g.fillRect(0, 0, w, h); const r = rng(14); grain(g, w, h, 1800, ['rgba(80,50,20,.09)', 'rgba(255,255,255,.10)'], 4, r);
    const gr = g.createLinearGradient(0, h, 0, h * 0.6); gr.addColorStop(0, 'rgba(80,55,30,.4)'); gr.addColorStop(1, 'rgba(80,55,30,0)'); g.fillStyle = gr; g.fillRect(0, h * 0.6, w, h * 0.4);
  }) }));
  return {
    once, wm,
    wood: lam(0xffffff, { map: P.woodTex('#7a4a26', '#3a2008', 1, 1, 12) }),
    tile: lam(0xffffff, { map: tileTex(), side: THREE.DoubleSide }),
    ridge: lam(0x8a3418), lit: glow(0x241a12), dim: glow(0x1a140e),
  };
}
function house(B, still, x, z, ry, { w = 6, d = 4.2, floors = 1, wall = '#f2ecdc', zoc = 0x2a6a5a, balcony = false, win, open = false } = {}) {
  const g = group(still, [x, 0, z]); g.rotation.y = ry;
  const h = floors * 2.85 + 0.15, zm = lam(zoc), win_ = win || B.dim;
  mesh(box(w, h, d), B.wm(wall), [0, h / 2, 0], g);
  mesh(box(w + 0.05, 0.85, d + 0.05), zm, [0, 0.43, 0], g);
  const fz = d / 2;
  // puerta
  mesh(box(1.42, 2.4, 0.05), zm, [0, 1.2, fz + 0.03], g);
  if (!open) { mesh(box(1.18, 2.22, 0.06), B.wood, [0, 1.11, fz + 0.07], g); mesh(box(0.05, 2.2, 0.03), zm, [0, 1.11, fz + 0.11], g); mesh(sph(0.05, 8, 6), lam(0xd9a63c), [0.18, 1.1, fz + 0.13], g); }
  else mesh(box(1.18, 2.22, 0.02), glow(0x120a06), [0, 1.11, fz + 0.06], g, { cast: false });
  const window_ = (wx, wy, mat) => {
    mesh(box(1.02, 1.12, 0.05), zm, [wx, wy, fz + 0.03], g); mesh(box(0.84, 0.94, 0.04), mat, [wx, wy, fz + 0.07], g, { cast: false });
    for (let i = -1; i <= 1; i++) mesh(box(0.045, 0.96, 0.05), B.wood, [wx + i * 0.21, wy, fz + 0.11], g);
    mesh(box(1.16, 0.09, 0.2), B.wood, [wx, wy - 0.58, fz + 0.1], g);
  };
  for (const s of [-1, 1]) window_(s * w * 0.31, 1.55, win_);
  if (floors > 1) {
    for (const s of [-1, 0, 1]) window_(s * w * 0.31, 4.35, s ? win_ : B.dim);
    if (balcony) {
      mesh(box(w + 0.2, 0.12, 0.95), B.wood, [0, 2.98, fz + 0.45], g);
      mesh(box(w + 0.2, 0.09, 0.08), zm, [0, 3.85, fz + 0.9], g);
      for (let i = -w / 2; i <= w / 2; i += 0.3) mesh(box(0.05, 0.85, 0.05), zm, [i, 3.42, fz + 0.9], g);
      for (const s of [-1, 0, 1]) mesh(box(0.11, 2.75, 0.11), B.wood, [s * w * 0.48, 4.4, fz + 0.9], g);
    }
  }
  const rise = 1.25, run = d / 2 + (balcony ? 1.15 : 0.7), len = Math.hypot(rise, run), a = Math.atan2(rise, run);
  for (const s of [-1, 1]) mesh(box(w + 0.6, 0.13, len), B.tile, [0, h + rise / 2 - 0.1, s * run / 2], g, { r: [s * a, 0, 0] });
  mesh(cyl(0.11, 0.11, w + 0.65, 8), B.ridge, [0, h + rise - 0.05, 0], g, { r: [0, 0, Math.PI / 2] });
  const tri = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise * 0.72)]);
  for (const s of [-1, 1]) mesh(new THREE.ShapeGeometry(tri), B.once('gable' + wall, () => lam(0xe8e0cc, { color: new THREE.Color(wall), side: THREE.DoubleSide })), [s * w / 2, h, 0], g, { r: [0, Math.PI / 2, 0] });
  return g;
}

function church(B, still, scene, x, z) {
  const g = group(still, [x, 0, z]);
  const white = B.wm('#f4efe0'), stone = lam(0xffffff, { map: stoneTex(1, 3) }), dk = lam(0x4a2a12);
  mesh(box(10.4, 5.6, 7), white, [0, 2.8, -2.6], g);
  for (const s of [-1, 1]) mesh(box(6.1, 0.16, 7.4), B.tile, [s * 2.7, 6.4, -2.6], g, { r: [0, 0, -s * 0.33] });
  mesh(box(10.8, 7, 0.7), white, [0, 3.5, 1.2], g);
  mesh(box(7, 1.2, 0.7), white, [0, 7.6, 1.2], g); mesh(box(3.2, 1.0, 0.7), white, [0, 8.7, 1.2], g);
  mesh(box(0.18, 1.5, 0.18), dk, [0, 9.9, 1.2], g); mesh(box(0.85, 0.18, 0.18), dk, [0, 10.15, 1.2], g);
  for (const [w_, y] of [[11.1, 7.05], [7.3, 8.25], [3.5, 9.25]]) mesh(box(w_, 0.16, 0.95), stone, [0, y, 1.2], g);
  for (const px of [-5.1, -2.2, 2.2, 5.1]) { mesh(box(0.55, 6.9, 0.28), stone, [px, 3.45, 1.62], g); mesh(box(0.75, 0.25, 0.45), stone, [px, 6.9, 1.65], g); }
  mesh(box(2.55, 3.3, 0.1), stone, [0, 1.65, 1.58], g); mesh(new THREE.CircleGeometry(1.3, 24, 0, Math.PI), stone, [0, 3.3, 1.64], g);
  mesh(box(2.1, 3.1, 0.1), B.wood, [0, 1.55, 1.65], g); mesh(new THREE.CircleGeometry(1.05, 24, 0, Math.PI), B.wood, [0, 3.1, 1.69], g);
  mesh(box(0.07, 3.9, 0.04), dk, [0, 2.0, 1.73], g);
  mesh(new THREE.CircleGeometry(0.62, 26), B.lit, [0, 5.55, 1.57], g, { cast: false }); mesh(tor(0.66, 0.11), stone, [0, 5.55, 1.6], g);
  for (let i = 0; i < 4; i++) mesh(box(1.25, 0.05, 0.04), dk, [0, 5.55, 1.62], g, { r: [0, 0, (i * Math.PI) / 4] });
  for (let i = 0; i < 3; i++) mesh(box(12.6 - i * 0.7, 0.14, 0.62), stone, [0, 0.07 + i * 0.13, 3.1 - i * 0.55], g);
  // torre con campana
  mesh(box(3.2, 9.4, 3.2), white, [-6.9, 4.7, 0.1], g); mesh(box(3.5, 0.28, 3.5), stone, [-6.9, 9.5, 0.1], g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(box(0.42, 2.6, 0.42), white, [-6.9 + sx * 1.32, 10.9, 0.1 + sz * 1.32], g);
  mesh(box(3.5, 0.3, 3.5), stone, [-6.9, 12.3, 0.1], g);
  mesh(cone(2.45, 2.3, 4), lam(0xb0442a), [-6.9, 13.6, 0.1], g, { r: [0, Math.PI / 4, 0] });
  mesh(box(0.13, 1.1, 0.13), dk, [-6.9, 15.2, 0.1], g); mesh(box(0.6, 0.13, 0.13), dk, [-6.9, 15.4, 0.1], g);
  for (const s of [-1, 1]) { mesh(box(0.7, 1.0, 0.06), B.dim, [-6.9 + s * 0.65, 6.4, 1.73], g); mesh(box(0.85, 0.1, 0.14), stone, [-6.9 + s * 0.65, 5.85, 1.75], g); }
  const bronze = lam(0xc8922c, { color: 0xc8922c, emissive: 0x2a1a04, side: THREE.DoubleSide });
  const bell = group(scene, [x - 6.9, 12.05, z + 0.55]);
  const prof = [[0.05, 0], [0.3, -0.05], [0.4, -0.3], [0.45, -0.75], [0.62, -1.02], [0.66, -1.1]].map(([a, b]) => new THREE.Vector2(a, b));
  mesh(new THREE.LatheGeometry(prof, 26), bronze, [0, 0, 0], bell);
  mesh(sph(0.12, 10, 8), lam(0x4a3414), [0, -1.05, 0], bell);
  mesh(box(2.6, 0.16, 0.16), dk, [x - 6.9, 12.08, z + 0.55], scene);
  return { bell };
}

// ============ muñecos ============
const plain = (a, b) => cloth(a, b, 'plain');
function ruana(d, base, line, r = 0.45) {
  const m = cloth(base, line, 'stripes'); m.side = THREE.DoubleSide;
  mesh(new THREE.CylinderGeometry(0.15, r, 0.62, 28, 1, true), m, [0, 0.32, 0], d.torso);
  mesh(new THREE.TorusGeometry(0.15, 0.035, 8, 22), m, [0, 0.63, 0], d.torso, { r: [Math.PI / 2, 0, 0] });
  return d;
}
function julianDoll() {
  const d = makeDoll({ skin: '#c0815a', shirt: cloth('#2e8a52', '#d8f0c8', 'plaid'), pants: plain('#3c3c58', '#1c1c2c'), hair: '#0e0906', scale: 1.03, seed: 9, shoe: '#3a2414' });
  mesh(tor(0.115, 0.035), lam(0xc8302a), [0, 0.6, 0.015], d.torso, { r: [Math.PI / 2 + 0.25, 0, 0] });
  mesh(cone(0.075, 0.2, 8), lam(0xc8302a), [0.03, 0.5, 0.25], d.torso, { r: [Math.PI, 0, 0.2] });
  for (let i = 0; i < 9; i++) mesh(sph(0.085, 8, 6), lam(0x0e0906), [-0.2 + i * 0.05, 0.36 + Math.sin(i * 1.3) * 0.03, 0.16 - Math.abs(i - 4) * 0.02], d.head);
  return d;
}
function evaristoDoll() {
  const d = makeDoll({ skin: '#cc9470', shirt: plain('#e8e0d0', '#b8a880'), pants: plain('#1c1a1c', '#0a0a0c'), hairStyle: 'none', hair: '#f2eee6', browColor: '#f2eee6', mustache: true, wrinkles: true, scale: 0.98, seed: 43, shoe: '#1a1008', buttons: false });
  const w = lam(0xf2eee6, { color: 0xf2eee6, emissive: 0x2a2826 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) { const a = s * (1.45 + i * 0.2); mesh(sph(0.075, 8, 6), w, [Math.sin(a) * 0.375, 0.04 - (i % 2) * 0.07, Math.cos(a) * 0.375], d.head); }
    mesh(sph(0.085, 10, 8), w, [s * 0.1, -0.15, 0.37], d.head, { s: [1.35, 0.42, 0.55], r: [0, s * 0.25, -s * 0.45] });
  }
  return ruana(d, '#7a4a26', '#e8c890', 0.47);
}
function prosperoDoll(dead) {
  const d = makeDoll({ skin: dead ? '#97aba2' : '#d49c78', shirt: cloth('#201c2a', '#45405a', 'stripes'), pants: plain('#1c1a24', '#0c0a10'), hair: '#14100c', browColor: '#14100c', mustache: true, wrinkles: true, gold: true, glow: dead, scale: 1.02, seed: 55, shoe: '#0e0a08', girth: 1.24 });
  mesh(cyl(0.265, 0.245, 0.34, 22), lam(0x7a1c24), [0, 0.2, 0], d.torso);
  mesh(tor(0.13, 0.012, Math.PI), lam(0xe8b830), [0.08, 0.24, 0.255], d.torso, { r: [0, 0, Math.PI] });
  for (let i = 0; i < 3; i++) mesh(sph(0.025, 8, 6), lam(0xe8b830), [0, 0.1 + i * 0.11, 0.268], d.torso);
  const felt = lam(0x14101a), hat = group(d.head, [0, 0.31, -0.02]); hat.rotation.x = -0.12;
  mesh(cyl(0.43, 0.43, 0.03, 28), felt, [0, 0, 0], hat); mesh(sph(0.29, 20, 14), felt, [0, 0.05, 0], hat, { s: [1, 0.95, 1] }); mesh(cyl(0.292, 0.3, 0.07, 24, true), lam(0x6a1c22), [0, 0.06, 0], hat);
  d.hat = hat;
  return d;
}
function peonDoll(i) {
  const d = makeDoll({ skin: ['#b07048', '#c08860', '#a86840', '#b87c54'][i], shirt: plain(['#e8e0d0', '#c8d8e8', '#e8d8b0', '#d8e8d0'][i], '#8a8470'), pants: plain('#4a3a28', '#2a1c10'), hair: '#140c08', bare: true, shoe: '#8a5a38', seed: 90 + i * 7, scale: 1.02, mustache: i % 2 === 0 });
  withHat(d, makeFeltHat([0xc8b078, 0x5a3a20, 0xd8c8a0, 0x3a2a1c][i], 0x7a2a1a, 0.5));
  return ruana(d, ['#8a3a2a', '#2a5a7a', '#5a6a2a', '#7a5a2a'][i], '#e8d0a0', 0.43);
}
function ghostDoll(i) {
  const d = makeDoll({ skin: '#91a29a', shirt: plain('#3c444e', '#22262c'), pants: plain('#2c2e34', '#16181a'), hairStyle: 'none', browColor: '#1c221e', bare: true, shoe: '#7c8a84', glow: true, buttons: false, seed: 120 + i * 5, scale: 1.04 });
  ruana(d, ['#2c3448', '#3c322c', '#2a3a32', '#362a3a'][i], '#8a90a0', 0.45);
  const hat = makeFeltHat(0x1c1814, 0x3a2c20, 0.55); hat.position.set(0, 0.2, 0.0); hat.rotation.x = 0.14; d.head.add(hat); d.hat = hat;
  const socket = group(d.head), black = glow(0x030304);
  for (const s of [-1, 1]) mesh(sph(0.118, 16, 12), black, [s * 0.145, 0.045, 0.366], socket, { s: [1, 1.05, 0.8], cast: false });
  socket.visible = false; d.socket = socket;
  return d;
}
function cast() {
  const c = {
    jul: julianDoll(), eva: evaristoDoll(), pro: prosperoDoll(false), dead: prosperoDoll(true),
    peon: [0, 1, 2, 3].map(peonDoll), ghost: [0, 1, 2, 3].map(ghostDoll), vill: villagerDolls(),
  };
  c.all = [c.jul, c.eva, c.pro, c.dead, ...c.peon, ...c.ghost, ...c.vill];
  return c;
}

// ============ utilería ============
function makeMummy() {
  const body = new THREE.Group(), rope = lam(0x8a6a3a);
  const sheet = cloth('#e4e0d6', '#b8b0a0', 'plain'); sheet.emissive.set(0x1c1c1c); sheet.side = THREE.DoubleSide;
  mesh(cyl(0.21, 0.24, 1.35, 20), sheet, [0, 0, 0.05], body, { r: [Math.PI / 2, 0, 0], s: [1.1, 1, 0.82] });
  mesh(sph(0.23, 20, 14), sheet, [0, 0.03, 0.88], body, { s: [1, 0.95, 1.05] });
  mesh(sph(0.26, 20, 14), sheet, [0, 0.01, 0.45], body, { s: [1.3, 0.85, 1.1] });
  mesh(sph(0.21, 18, 12), sheet, [0, -0.02, -0.66], body, { s: [1.05, 0.8, 1.4] });
  mesh(cone(0.11, 0.28, 10), sheet, [0, 0.1, -0.98], body, { r: [-0.5, 0, 0] });
  for (const [z, r] of [[0.66, 0.2], [0.02, 0.24], [-0.5, 0.21]]) mesh(tor(r, 0.022, Math.PI * 2, 24), rope, [0, 0, z], body, { s: [1.14, 0.86, 1] });
  for (const s of [-1, 1]) mesh(box(0.02, 0.34, 1.5), sheet, [s * 0.27, -0.14, -0.05], body, { r: [0, 0, s * 0.22] });
  body.userData.sheet = sheet;
  return body;
}
function makeGuando() {
  const g = new THREE.Group(), cane = lam(0xa8983c, { color: 0xa8983c, emissive: 0x161204 }), knot = lam(0x5a4a1c), rope = lam(0x8a6a3a);
  for (const s of [-1, 1]) {
    mesh(cyl(0.055, 0.06, 4.0, 9), cane, [s * 0.42, 0, 0], g, { r: [Math.PI / 2, 0, 0] });
    for (let z = -1.8; z <= 1.81; z += 0.45) mesh(tor(0.06, 0.012, Math.PI * 2, 12), knot, [s * 0.42, 0, z], g);
  }
  for (let i = 0; i < 6; i++) { mesh(box(1.0, 0.045, 0.16), cane, [0, 0.05, -0.9 + i * 0.36], g); for (const s of [-1, 1]) mesh(tor(0.068, 0.014, Math.PI * 2, 10), rope, [s * 0.42, 0.01, -0.9 + i * 0.36], g); }
  const body = makeMummy(); body.position.set(0, 0.25, 0); g.add(body);
  const sheet = body.userData.sheet;
  const drape = group(g, [0, 0.16, -0.5]);
  mesh(sph(0.42, 22, 14), sheet, [0, 0, 0], drape, { s: [1.05, 0.42, 1.9] });
  for (const s of [-1, 1]) mesh(box(0.02, 0.42, 1.3), sheet, [s * 0.4, -0.18, 0], drape, { r: [0, 0, s * 0.18] });
  drape.visible = false;
  g.body = body; g.drape = drape;
  return g;
}
function propKit(scene) {
  const pr = {}, add = (k, o) => { pr[k] = o; scene.add(o); return o; };
  add('guando', makeGuando());
  add('dog', makeDog(0x8a6a4a));
  add('horse', makeRealHorse({ coat: 0x7a3a18, mane: 0x1c0e08, seed: 3 }));
  add('horse2', makeRealHorse({ coat: 0xd8d0c4, mane: 0x8a8278, blaze: false, socks: 0, blanket: 0x6a1c22, seed: 8 }));
  add('candle', makeCandle());
  const gold = lam(0xffc83a, { color: 0xffc83a, emissive: 0x8a5a00 });
  const coin = new THREE.Group(); mesh(cyl(0.062, 0.062, 0.022, 20), gold, [0, 0, 0], coin, { r: [Math.PI / 2, 0, 0] }); sprite(dotTex(), 0xffd860, 0.3, 0.32, coin, true); add('coin', coin);
  add('bone', makeBone(0.24));
  for (let i = 1; i <= 4; i++) { const k = new THREE.Group(); mesh(cyl(0.085, 0.085, 0.025, 20), gold, [0, 0, 0], k, { r: [Math.PI / 2, 0, 0] }); sprite(dotTex(), 0xffd860, 0.22, 0.26, k, true); add('coin' + i, k); }
  add('mummy', makeMummy());
  const rp = new THREE.Group(); mesh(cyl(0.028, 0.028, 1, 8), lam(0xb89860), [0, 0.5, 0], rp); add('rope', rp);
  const puffs = new THREE.Group(); { const q = rng(61); for (let i = 0; i < 16; i++) { const sp = sprite(puffTex(), 0xb8c8e0, 0.4, 1.6 + q() * 1.8, puffs); sp.scale.y *= 0.45; sp.position.set((q() - 0.5) * 6, q() * 0.5, (q() - 0.5) * 6); sp.userData.p = sp.position.clone(); } }
  puffs.tick = (t, color = 0xb8c8e0, o = 0.4) => puffs.children.forEach((sp, i) => { sp.material.color.set(color); sp.material.opacity = o; sp.position.copy(sp.userData.p); sp.position.x += Math.sin(t * 0.5 + i) * 0.5; });
  add('puffs', puffs);
  const cup = new THREE.Group(); mesh(cyl(0.11, 0.075, 0.17, 16, true), lam(0x9a5a2a, { color: 0x9a5a2a, side: THREE.DoubleSide }), [0, 0, 0], cup); mesh(cyl(0.075, 0.075, 0.02, 16), lam(0x6a3a1a), [0, -0.08, 0], cup); add('cup', cup);
  const bottle = new THREE.Group(); const green = lam(0x2a7a4a, { color: 0x2a7a4a, emissive: 0x06200e }); mesh(cyl(0.07, 0.07, 0.24, 14), green, [0, 0, 0], bottle); mesh(cyl(0.025, 0.05, 0.14, 10), green, [0, 0.18, 0], bottle); add('bottle', bottle);
  pr.kick = motes({ n: 110, box: [-1.5, 0, -0.8, 1.5, 1.0, 0.8], size: 0.16, color: 0x9a9aa8, opacity: 0.5, additive: false, seed: 75 }); scene.add(pr.kick);
  pr.tears = motes({ n: 16, box: [-0.16, -0.36, 0, 0.16, 0.04, 0.08], size: 0.075, color: 0xbfe4ff, opacity: 1, additive: false, seed: 74 }); scene.add(pr.tears);
  pr.splash = motes({ n: 240, box: [-1.6, 0, -1.6, 1.6, 2.2, 1.6], size: 0.16, color: 0xe4f4ff, opacity: 0.9, additive: false, seed: 77 }); scene.add(pr.splash);
  pr.drip = motes({ n: 60, box: [-0.45, -0.9, -0.3, 0.45, 0.6, 0.3], size: 0.05, color: 0xbfe4ff, opacity: 0.95, additive: false, seed: 78 }); scene.add(pr.drip);
  return pr;
}
function reset(c, pr) {
  c.all.forEach((d) => { d.root.visible = false; d.body.rotation.set(0, 0, 0); if (d.hat) d.hat.visible = true; });
  c.ghost.forEach((d) => { d.socket.visible = false; d.hat.position.set(0, 0.2, 0); d.hat.rotation.x = 0.14; });
  for (const k in pr) pr[k].visible = false;
  pr.puffs.scale.setScalar(1); pr.mummy.rotation.set(0, 0, 0);
  const gd = pr.guando; gd.body.visible = true; gd.drape.visible = false; gd.rotation.set(0, 0, 0);
}

// ============ EL PUEBLO ============
export function puebloScene() {
  const scene = new THREE.Scene();
  const L = rig(scene), B = builder(), still = new THREE.Group(), r = rng(71);
  const grassT = groundTex('#6c7c42', ['#52642c', '#8a9a54', '#7a6a3a', '#40521f'], 70, 70, 31);
  mesh(new THREE.PlaneGeometry(700, 700), lam(0xffffff, { map: grassT }), [0, -0.02, 0], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  const floor = (w, d, x, z, y, rx, ry, seed) => mesh(new THREE.PlaneGeometry(w, d), lam(0xffffff, { map: cobbleTex(rx, ry, seed) }), [x, y, z], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  floor(29, 27, 0, -1.6, 0.012, 7, 6.5, 5);
  floor(7.4, 52, 0, 37.8, 0.014, 1.8, 13, 8);
  floor(64, 4.2, 0, 25.6, 0.016, 16, 1, 11);
  const curb = lam(0xffffff, { map: stoneTex(1, 8) });
  for (const s of [-1, 1]) for (const [z, len] of [[17.6, 11.4], [46, 36]]) mesh(box(0.55, 0.14, len), curb, [s * 3.95, 0.07, z], still);

  // casas de la calle real
  const walls = ['#f4efe0', '#f2e0b8', '#f4efe0', '#e8c8b0', '#d8e4e8', '#f4efe0'], zocs = [0x1f6a52, 0x2a4a8a, 0xa83a26, 0x6a3a7a, 0xc8862a, 0x1f7a86];
  let n = 0;
  for (const z of [14.6, 21, 31.4, 37.8, 44.2, 50.6, 57]) for (const s of [-1, 1]) {
    const k = n++ % 6, two = (n * 5) % 3 === 0;
    house(B, still, s * 6.4, z, -s * Math.PI / 2, { wall: walls[k], zoc: zocs[(k + (s > 0 ? 2 : 0)) % 6], floors: two ? 2 : 1, balcony: two, win: n % 3 ? B.lit : B.dim, open: n === 2 });
  }
  // marco de la plaza: la casona de don Próspero al occidente y la tienda al oriente
  house(B, still, -17, -1.2, Math.PI / 2, { w: 7.4, d: 4.6, floors: 2, balcony: true, wall: '#f2e0b8', zoc: 0x6a1c22, win: B.lit });
  house(B, still, -17, -9.2, Math.PI / 2, { wall: '#d8e4e8', zoc: 0x2a4a8a }); house(B, still, -17, 7, Math.PI / 2, { wall: '#f4efe0', zoc: 0x1f6a52, win: B.lit });
  house(B, still, 17, 5.4, -Math.PI / 2, { w: 6.4, wall: '#e8c8b0', zoc: 0x1f7a86, win: B.lit, open: true });
  house(B, still, 17, -1.6, -Math.PI / 2, { floors: 2, balcony: true, wall: '#f4efe0', zoc: 0xa83a26 }); house(B, still, 17, -9, -Math.PI / 2, { wall: '#f2e0b8', zoc: 0x2a4a8a, win: B.lit });
  const sign = mesh(box(0.08, 0.66, 2.6), [lam(0xffffff, { map: signTex('TIENDA'), emissive: 0x141008 }), lam(0xffffff, { map: signTex('TIENDA'), emissive: 0x141008 }), lam(0x3a2410), lam(0x3a2410), lam(0x3a2410), lam(0x3a2410)], [14.72, 2.78, 5.4], scene);
  // mesa de la tienda y mesa de don Próspero con sus monedas
  const table = (x, z, w, dp) => { mesh(box(w, 0.08, dp), B.wood, [x, 0.92, z], still); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(cyl(0.04, 0.05, 0.9, 7), B.wood, [x + sx * (w / 2 - 0.1), 0.45, z + sz * (dp / 2 - 0.1)], still); };
  table(13.2, 8.2, 0.9, 0.9); table(-11.6, -1.2, 0.85, 1.7);
  const gold = lam(0xffc83a, { color: 0xffc83a, emissive: 0x7a5000 });
  for (let i = 0; i < 11; i++) { const hh = 2 + ((i * 7) % 6); for (let k = 0; k < hh; k++) mesh(cyl(0.065, 0.065, 0.022, 14), gold, [-11.42 - (i % 3) * 0.17, 0.975 + k * 0.024, -1.85 + i * 0.12], still); }
  mesh(box(0.42, 0.26, 0.55), B.wood, [-11.7, 1.09, -0.6], still); mesh(box(0.45, 0.05, 0.58), lam(0x3a3a42), [-11.7, 1.24, -0.6], still);
  for (const [x, z] of [[13.0, 8.0], [13.45, 8.45]]) mesh(cyl(0.05, 0.05, 0.22, 10), lam(0x2a7a4a), [x, 1.07, z], still);
  const ch = church(B, still, scene, 0, -17.5);
  // pila, bancas y faroles
  const stone = lam(0xffffff, { map: stoneTex(5, 1) });
  mesh(cyl(1.7, 1.85, 0.55, 28, true), Object.assign(stone, { side: THREE.DoubleSide }), [-6.4, 0.28, -5], still); mesh(tor(1.72, 0.1), stone, [-6.4, 0.56, -5], still, { r: [Math.PI / 2, 0, 0] });
  mesh(new THREE.CircleGeometry(1.65, 28), lam(0x3a78a8, { color: 0x3a78a8, emissive: 0x0c2440 }), [-6.4, 0.46, -5], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  mesh(cyl(0.2, 0.3, 1.5, 12), stone, [-6.4, 0.9, -5], still); mesh(cyl(0.62, 0.28, 0.24, 20), stone, [-6.4, 1.7, -5], still); mesh(sph(0.17, 12, 10), stone, [-6.4, 2.0, -5], still);
  for (const [x, z, a] of [[6.6, -8.5, 0], [-6.6, 6.4, 0], [8.8, 1.6, -Math.PI / 2]]) { const b = group(still, [x, 0, z]); b.rotation.y = a; mesh(box(2.2, 0.1, 0.5), B.wood, [0, 0.55, 0], b); mesh(box(2.2, 0.45, 0.08), B.wood, [0, 0.95, -0.24], b); for (const s of [-1, 1]) mesh(box(0.1, 0.55, 0.45), lam(0x2a2a30), [s * 0.95, 0.28, 0], b); }
  const iron = lam(0x2a2c34), bulb = glow(0xffd080), halos = [];
  for (const [x, z] of [[-12.4, 9], [12.4, 9.4], [-12.4, -12], [12.4, -12], [-3.8, 12], [3.8, 18.6], [-3.8, 29], [3.8, 35], [-3.8, 41.6], [3.8, 48]]) {
    mesh(cyl(0.05, 0.08, 3.1, 8), iron, [x, 1.55, z], still); mesh(box(0.34, 0.06, 0.34), iron, [x, 3.45, z], still); mesh(cone(0.28, 0.2, 4), iron, [x, 3.62, z], still, { r: [0, Math.PI / 4, 0] });
    mesh(box(0.22, 0.3, 0.22), bulb, [x, 3.25, z], scene, { cast: false });
    const h = sprite(dotTex(), 0xffa840, 0.6, 2.1, scene, true); h.position.set(x, 3.25, z); halos.push(h);
  }
  // puerta que se cierra (casa de la niña)
  const hinge = group(scene, [-4.22, 0, 14.6 + 0.6]); hinge.rotation.y = Math.PI / 2;
  mesh(box(1.2, 2.22, 0.08), B.wood, [0.6, 1.11, 0], hinge); mesh(sph(0.05, 8, 6), lam(0xd9a63c), [1.0, 1.1, 0.07], hinge);
  // cerros, casas lejanas y vegetación
  const fl = makeFlora(scene), green = lam(0xffffff, { map: groundTex('#4c6a38', ['#3a5428', '#66843e', '#2e4420'], 14, 8, 33) });
  const hills = [[-78, -40, 38, 0.5], [70, -58, 44, 0.55], [-66, 46, 32, 0.42], [72, 34, 34, 0.42], [2, -96, 58, 0.45], [-36, -82, 34, 0.6], [44, 92, 40, 0.35], [-42, 94, 38, 0.38]];
  for (const [x, z, R, sy] of hills) {
    mesh(new THREE.SphereGeometry(R, 40, 24), green, [x, -R * sy * 0.18, z], scene, { s: [1, sy, 1], cast: false });
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.86 * R, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; fl.tree(px, pz, 0.8 + r() * 0.9, undefined, R * sy * (Math.sqrt(1 - (q / R) ** 2) - 0.18) - 0.6); }
  }
  for (const [x, z, a, k] of [[-27, -20, 0.6, 1], [28, -22, -0.7, 3], [-29, 4, 1.4, 0], [30, 12, -1.4, 4], [-27, 17, 0.2, 2], [26, 33, -0.2, 5], [-22, 37, 0.4, 1], [-20, 52, 1.1, 3], [22, 50, -1.0, 0], [-31, 34, 0, 4], [33, 46, 0.3, 2], [-15, -31, 0.3, 5], [16, -33, -0.3, 0], [31, -8, -1.2, 1], [-32, -9, 1.2, 3], [17, 38, -1.6, 2], [-17, 45, 1.6, 0]]) house(B, still, x, z, a, { w: 4.6, d: 3.6, wall: walls[k], zoc: zocs[k], win: k % 2 ? B.lit : B.dim });
  for (let i = 0; i < 70; i++) { const x = (r() - 0.5) * 110, z = -44 + r() * 120; if (Math.abs(x) < 21 && z > -26) continue; fl.tree(x, z, 0.7 + r() * 0.8); }
  for (let i = 0; i < 120; i++) { const x = (r() - 0.5) * 90, z = -34 + r() * 100; if (Math.abs(x) < 20 && z > -24) continue; fl.bush(x, z, 0.4 + r() * 0.6); }
  for (const s of [-1, 1]) { fl.tree(s * 11.5, -16.5, 0.9, 0x3d7a33); for (let i = 0; i < 12; i++) fl.bush(s * (10.8 + r() * 1.5), -13 + r() * 2, 0.4 + r() * 0.3); }
  fl.grass(-40, -40, -21, 60, 900); fl.grass(21, -40, 40, 60, 900); fl.grass(-20, -34, 20, -22, 400);
  fl.build();
  for (let i = 0; i < 40; i++) { const s = P.makeRock(700 + i, 0.05 + r() * 0.09, 0.03 + r() * 0.05, 0.05 + r() * 0.09); s.position.set((i % 2 ? 1 : -1) * (3.0 + r() * 0.5), 0.02, 12 + r() * 44); scene.add(s); }
  bake(scene, still);

  const c = cast(); c.all.forEach((d) => scene.add(d.root));
  const pr = propKit(scene);
  const fire = motes({ n: 140, box: [-24, 0.4, -20, 24, 5, 40], size: 0.11, color: 0xfff07a, opacity: 0.85, seed: 5 }); scene.add(fire);
  const air = motes({ n: 360, box: [-20, 0.15, -14, 20, 5, 44], size: 0.07, color: 0xdce8ff, opacity: 0.6, additive: false, seed: 7 }); scene.add(air);
  const mist = mistLayer(scene, 90, [60, -16, 56], 0.25, 3, 1.5), far = mistLayer(scene, 26, [150, -80, -34], 1.5, 9);
  const rain = makeRain(scene, 1500);
  let storm = false;
  return {
    scene, c, pr, ch, hinge, lamp: L.lamp,
    preset(k) {
      L.apply(k); storm = k === 'storm';
      const lit = L.cur.night || k === 'dusk';
      B.lit.color.set(lit ? 0xffb050 : 0x241a12); B.dim.color.set(L.cur.night ? 0x2c3c64 : 0x1a140e);
      mist.set(L.cur.mist[0], L.cur.mist[1] * (k === 'day' ? 2.2 : 1.5)); far.set(L.cur.mist[0], L.cur.mist[1] * 1.2);
      fire.visible = L.cur.night && !storm; halos.forEach((h) => (h.visible = lit)); bulb.color.set(lit ? 0xffd080 : 0x8a8478);
    },
    reset(t, focus) {
      reset(c, pr); L.lamp.intensity = 0; L.aim(focus); hinge.rotation.y = Math.PI / 2; ch.bell.rotation.x = Math.sin(t * 1.4) * 0.03;
      fire.tick(t, { drift: 0.7 }); air.tick(t, { rise: 0.04, drift: 2.2 }); mist.tick(t); far.tick(t);
      rain.visible = storm; if (storm) rain.tick(t, focus);
    },
  };
}

// ============ EL PUENTE ============
export const deckY = (z) => (Math.abs(z) < 7 ? 0.1 + Math.cos((z / 7) * (Math.PI / 2)) * 0.62 : 0.1);
export function puenteScene() {
  const scene = new THREE.Scene();
  const L = rig(scene), B = builder(), still = new THREE.Group(), r = rng(83);
  const water = makeWater(500, 11.6); water.mesh.position.set(0, -0.62, 0); scene.add(water.mesh);
  const grassT = () => groundTex('#667642', ['#4c5e28', '#849450', '#6a5a32', '#3c4c1c'], 70, 45, 41);
  const g1 = lam(0xffffff, { map: grassT() });
  for (const s of [-1, 1]) mesh(new THREE.PlaneGeometry(500, 300), g1, [0, 0, s * 156], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  const bank = lam(0x6a5438);
  for (const s of [-1, 1]) mesh(box(500, 0.1, 1.6), bank, [0, -0.45, s * 5.55], scene, { r: [s * 0.62, 0, 0], cast: false });
  const floor = (w, d, z, seed) => mesh(new THREE.PlaneGeometry(w, d), lam(0xffffff, { map: cobbleTex(w / 4, d / 4, seed) }), [0, 0.02, z], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  floor(3.8, 44, 28.6, 8); floor(3.8, 9, -11.2, 9);
  const stone = lam(0xffffff, { map: stoneTex(1, 1) }), dk = lam(0x4a2a12);
  for (let i = 0; i < 28; i++) {
    const z = -6.75 + i * 0.5, y = deckY(z), a = -Math.atan2(deckY(z + 0.25) - deckY(z - 0.25), 0.5);
    mesh(box(3.7, 0.26, 0.54), stone, [0, y - 0.13, z], still, { r: [a, 0, 0] });
    for (const s of [-1, 1]) { mesh(box(0.34, 0.6, 0.54), stone, [s * 1.98, y + 0.24, z], still, { r: [a, 0, 0] }); mesh(box(0.46, 0.1, 0.54), stone, [s * 1.98, y + 0.58, z], still, { r: [a, 0, 0] }); }
  }
  for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(5.2, 0.42, 8, 40, Math.PI), stone, [s * 1.8, -0.75, 0], still, { r: [0, Math.PI / 2, 0], s: [1, 0.21, 1] });
  const bulb = glow(0xffd080), halos = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    mesh(box(0.55, 1.3, 0.55), stone, [sx * 1.98, 0.65, sz * 7.2], still); mesh(box(0.2, 0.28, 0.2), bulb, [sx * 1.98, 1.5, sz * 7.2], scene, { cast: false });
    mesh(cone(0.24, 0.18, 4), dk, [sx * 1.98, 1.74, sz * 7.2], still, { r: [0, Math.PI / 4, 0] });
    const h = sprite(dotTex(), 0xffa840, 0.6, 1.9, scene, true); h.position.set(sx * 1.98, 1.5, sz * 7.2); halos.push(h);
  }
  // cementerio al otro lado
  const white = B.wm('#f0ece0');
  for (const s of [-1, 1]) { mesh(box(9, 1.5, 0.35), white, [s * 6.4, 0.75, -15.6], still); mesh(box(9.2, 0.16, 0.5), B.tile, [s * 6.4, 1.58, -15.6], still); mesh(box(0.35, 1.5, 13), white, [s * 10.9, 0.75, -22], still); mesh(box(0.8, 3.0, 0.6), white, [s * 1.9, 1.5, -15.6], still); }
  mesh(new THREE.TorusGeometry(1.9, 0.24, 8, 30, Math.PI), white, [0, 3.0, -15.6], still);
  mesh(box(0.16, 1.15, 0.16), dk, [0, 5.7, -15.6], still); mesh(box(0.66, 0.16, 0.16), dk, [0, 5.95, -15.6], still);
  const grey = lam(0xb8b4a8), wcross = lam(0xe8e4d8);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) {
    const x = -8.4 + i * 2.8 + (r() - 0.5) * 0.6, z = -18 - j * 2.7 + (r() - 0.5) * 0.5, lean = (r() - 0.5) * 0.2;
    if (Math.abs(x) < 1.5) continue;
    if (r() < 0.6) { mesh(box(0.11, 1.05, 0.11), wcross, [x, 0.5, z], still, { r: [0, 0, lean] }); mesh(box(0.55, 0.11, 0.11), wcross, [x - lean * 0.25, 0.75, z], still, { r: [0, 0, lean] }); }
    else { mesh(box(0.62, 0.7, 0.16), grey, [x, 0.35, z], still, { r: [0, 0, lean] }); mesh(cyl(0.31, 0.31, 0.16, 18), grey, [x - lean * 0.35, 0.7, z], still, { r: [Math.PI / 2, 0, 0] }); }
    mesh(box(0.8, 0.14, 1.5), lam(0x5a4a32), [x, 0.07, z + 0.85], still);
  }
  const cyp = lam(0x1f4a30), trunk = lam(0x4a3420);
  for (const [x, z, s] of [[-3.4, -17, 1], [3.4, -17, 1], [-12.6, -16, 1.2], [12.6, -16.5, 1.1], [-11.8, -29, 1.3], [11.8, -28, 1.25], [0, -31, 1.5]]) {
    mesh(cyl(0.12, 0.16, 1.0, 8), trunk, [x, 0.5, z], still);
    for (let i = 0; i < 4; i++) mesh(cone((0.8 - i * 0.14) * s, 1.8 * s, 10), cyp, [x, (1.4 + i * 0.95) * s, z], still);
  }
  for (let i = 0; i < 46; i++) {
    const s = i % 2 ? 1 : -1, x = -34 + i * 1.5 + (r() - 0.5) * 2;
    if (Math.abs(x) < 4) continue;
    mesh(sph(1, 20, 12), g1, [x, -0.72, s * (5.7 + r() * 0.5)], still, { s: [1.0 + r() * 2.2, 0.55 + r() * 0.35, 0.7 + r() * 1.5], cast: false });
  }
  const fl = makeFlora(scene), hillM = lam(0xffffff, { map: groundTex('#48663a', ['#36502a', '#628040', '#2a401e'], 14, 8, 33) });
  for (const [x, z, R, sy] of [[-70, -50, 36, 0.5], [66, -44, 40, 0.5], [0, -100, 56, 0.45], [-72, 40, 30, 0.45], [70, 46, 34, 0.45], [30, 100, 40, 0.35]]) {
    mesh(new THREE.SphereGeometry(R, 40, 24), hillM, [x, -R * sy * 0.18, z], scene, { s: [1, sy, 1], cast: false });
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.86 * R; fl.tree(x + Math.cos(a) * q, z + Math.sin(a) * q, 0.8 + r() * 0.9, undefined, R * sy * (Math.sqrt(1 - (q / R) ** 2) - 0.18) - 0.6); }
  }
  for (let i = 0; i < 60; i++) { const x = (i % 2 ? 1 : -1) * (7 + r() * 40), z = (i % 4 < 2 ? 1 : -1) * (7.5 + r() * 5); fl.tree(x, z, 0.8 + r() * 0.9); }
  for (let i = 0; i < 40; i++) fl.tree((r() - 0.5) * 120, -36 - r() * 34, 1 + r());
  for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1; fl.tree(s * (7 + r() * 26), 14 + r() * 36, 0.8 + r()); }
  for (let i = 0; i < 160; i++) { const x = (r() - 0.5) * 80, s = i % 2 ? 1 : -1; if (Math.abs(x) < 3.2) continue; fl.bush(x, s * (6.1 + r() * 1.6), 0.3 + r() * 0.55); }
  for (let i = 0; i < 150; i++) { const x = (r() - 0.5) * 60; if (Math.abs(x) < 2.8) continue; fl.reed(x, (i % 2 ? 1 : -1) * (5.0 + r() * 0.5), 0.55 + r() * 0.5); }
  fl.grass(-30, 6.4, -2.4, 30, 1100); fl.grass(2.4, 6.4, 30, 30, 1100); fl.grass(-30, -15, -2.4, -6.4, 600); fl.grass(2.4, -15, 30, -6.4, 600);
  fl.build();
  for (let i = 0; i < 40; i++) { const s = P.makeRock(800 + i, 0.2 + r() * 0.45, 0.14 + r() * 0.3, 0.2 + r() * 0.45); const x = (r() - 0.5) * 56; if (Math.abs(x) < 2.6) continue; s.position.set(x, -0.73, (r() - 0.5) * 9); scene.add(s); }
  bake(scene, still);

  const c = cast(); c.all.forEach((d) => scene.add(d.root));
  const pr = propKit(scene);
  const fire = motes({ n: 180, box: [-18, 0.2, -18, 18, 4.5, 16], size: 0.11, color: 0xbfffb0, opacity: 0.85, seed: 25 }); scene.add(fire);
  const air = motes({ n: 300, box: [-14, 0.1, -14, 14, 4.5, 16], size: 0.07, color: 0xdce8ff, opacity: 0.6, additive: false, seed: 27 }); scene.add(air);
  const mist = mistLayer(scene, 70, [60, -5, 5], 0.05, 13, 1.1), land = mistLayer(scene, 40, [70, -36, -9], 0.3, 19, 1.5);
  const rain = makeRain(scene, 1500);
  let storm = false;
  return {
    scene, c, pr, lamp: L.lamp,
    preset(k) {
      L.apply(k, water); storm = k === 'storm';
      mist.set(L.cur.mist[0], L.cur.mist[1] * 1.7); land.set(L.cur.mist[0], L.cur.mist[1] * 1.3);
      fire.visible = L.cur.night && !storm; halos.forEach((h) => (h.visible = L.cur.night)); bulb.color.set(L.cur.night ? 0xffd080 : 0x8a8478);
    },
    reset(t, focus) {
      reset(c, pr); L.lamp.intensity = 0; L.aim(focus);
      fire.tick(t, { drift: 0.9 }); air.tick(t, { rise: 0.04, drift: 1.8 }); mist.tick(t); land.tick(t);
      rain.visible = storm; if (storm) rain.tick(t, focus);
    },
  };
}
