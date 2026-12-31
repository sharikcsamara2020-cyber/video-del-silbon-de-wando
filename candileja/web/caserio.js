// "La Candileja": caserío de palma a orillas del Magdalena (Tolima), ceiba, cerro, playón y nevado al fondo
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, lam, mesh, group, sph, cyl, box, tor, rng, grain, sprite, motes, dotTex, puffTex, smooth, clamp, lerp } from './util.js';
import { makeDoll, cloth, makePalmHat } from './doll.js';
import { makeSky, makeRidge, makeWater, makeFlora, groundTex, uTime } from './nature.js';
import { PRE, mistLayer, bake, makeCandle, makeDog, makeFeltHat, withHat } from './llano.js';
import * as P from './props.js';
import { makeCandileja, flameQuad, groundGlow } from './flames.js';

const glow = (c) => new THREE.MeshBasicMaterial({ color: c });
const cone = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s);
const V = (a) => new THREE.Vector3(...a);
const plain = (a, b) => cloth(a, b, 'plain');

// ================= terreno: el río serpentea, el cerro queda atrás a la izquierda =================
export const WATER_Y = -0.42;
export const riverX = (z) => 22 + 3.5 * Math.sin(z * 0.07) + 1.2 * Math.sin(z * 0.19) - 0.04 * z;
export const riverHW = (z) => 7.4 + 1.1 * Math.sin(z * 0.11 + 1.7);
export const shoreX = (z) => riverX(z) - riverHW(z) - 0.42;
export const HILL = [-36, -54];
const riverDist = (x, z) => Math.abs(x - riverX(z)) - riverHW(z);
export function hAt(x, z) {
  const d = riverDist(x, z);
  let h = d < 1.6 ? -1.35 * smooth((1.6 - d) / 3.2) : 0;
  h += 15 * Math.exp(-((Math.hypot(x - HILL[0], (z - HILL[1]) * 1.15) / 17) ** 2));
  if (d > 1.6) h += smooth((d - 1.6) / 6) * smooth((Math.hypot(x, z + 10) - 36) / 40) * (1.5 + 1.6 * Math.sin(x * 0.07) * Math.cos(z * 0.05));
  return h;
}

const nz = (() => {
  const r = rng(77), N = 64, v = Array.from({ length: N * N }, () => r());
  const at = (i, j) => v[(((j % N) + N) % N) * N + (((i % N) + N) % N)];
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = smooth(x - i), fy = smooth(y - j); return lerp(lerp(at(i, j), at(i + 1, j), fx), lerp(at(i, j + 1), at(i + 1, j + 1), fx), fy); };
})();

const segDist = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - ax - dx * u, z - az - dz * u); };
const PATHS = [[[2, 46], [0, 18], [-1, 4], [-2, -9]], [[-1, 4], [-7, 4]], [[-1, 4], [5, -5]], [[-2, -9], [-13, -21], [-24, -36], [-34, -50]], [[5, -5], [9.5, -2], [12, -1]], [[-2, -9], [3, -30], [2, -62]], [[-7, 4], [-17, 10]]];
function pathDist(x, z) {
  let best = 99;
  for (const p of PATHS) for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1], [bx, bz] = p[i], dx = bx - ax, dz = bz - az, u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u));
  }
  return best;
}

function makeTerrain(scene) {
  const axis = (parts) => { const out = [parts[0][0]]; for (const [a, b, s] of parts) { const n = Math.round((b - a) / s); for (let i = 1; i <= n; i++) out.push(a + ((b - a) * i) / n); } return out; };
  const xs = axis([[-100, -30, 1.7], [-30, 40, 0.6], [40, 90, 1.8]]), zs = axis([[-170, -70, 2.4], [-70, 30, 0.8], [30, 76, 1.8]]);
  const pos = [], col = [], uv = [], idx = [];
  const C = (c) => new THREE.Color(c), bed = C(0x574630), wet = C(0x93714a), sand = C(0xe0bd82), g1 = C(0x7e9e3c), g2 = C(0xb9a24c), g3 = C(0x55782e), dirt = C(0xbd9262), tmp = new THREE.Color();
  for (const z of zs) for (const x of xs) {
    const h = hAt(x, z), d = riverDist(x, z), n = nz(x * 0.14, z * 0.14), n2 = nz(x * 0.6 + 9, z * 0.6);
    tmp.copy(g1).lerp(g2, smooth((n - 0.35) * 2.6));
    tmp.lerp(g3, clamp((h - 2) / 6));
    const pd = pathDist(x, z), plaza = Math.hypot(x + 0.5, (z + 4) * 1.15) - 6.5;
    tmp.lerp(dirt, 1 - smooth((Math.min(pd - 0.7, plaza) + (n2 - 0.5) * 1.4) / 1.0));
    tmp.lerp(sand, 1 - smooth((d - 2.7 - (n - 0.5) * 2.2) / 1.1));
    tmp.lerp(wet, 1 - smooth((h + 0.34) / 0.2));
    tmp.lerp(bed, smooth((-h - 0.55) / 0.5));
    tmp.multiplyScalar(0.9 + 0.2 * n2);
    pos.push(x, h, z); col.push(tmp.r, tmp.g, tmp.b); uv.push(x / 5, z / 5);
  }
  const W = xs.length;
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < W - 1; i++) { const k = j * W + i; idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const tex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d6d6d6'; g.fillRect(0, 0, w, h); const r = rng(8);
    grain(g, w, h, 5200, ['#ffffff', '#b8b8b8', '#a4a4a4', '#ececec'], 3.2, r);
    for (let i = 0; i < 700; i++) { g.strokeStyle = r() < 0.5 ? 'rgba(90,90,90,.45)' : 'rgba(255,255,255,.5)'; g.lineWidth = 1.5; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 7, y - 3 - r() * 8); g.stroke(); }
  });
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, map: tex }));
  m.receiveShadow = true; scene.add(m);
  const far = mesh(new THREE.CircleGeometry(440, 48), lam(0x6f8a3c), [0, -1.5, -60], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  return { mesh: m, far };
}

// espuma en las dos orillas, para que el río no se vea como una placa
function makeFoam(scene) {
  const tex = canvasTex(128, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h); const r = rng(5);
    for (let i = 0; i < 420; i++) { const x = w * (0.5 + (r() - 0.5) * r() * 0.95), y = r() * h; g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.6})`; g.beginPath(); g.ellipse(x, y, 1 + r() * 3.5, 2 + r() * 9, 0, 0, 7); g.fill(); }
  });
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.6 });
  for (const s of [-1, 1]) {
    const pos = [], uv = [], idx = [];
    let n = 0;
    for (let z = -150; z <= 60; z += 0.8, n++) {
      const e = riverX(z) + s * (riverHW(z) + 0.36 + Math.sin(z * 0.9 + s) * 0.08);
      pos.push(e - 0.42, WATER_Y + 0.015, z, e + 0.42, WATER_Y + 0.015, z); uv.push(0, z / 7, 1, z / 7);
      if (n) { const k = n * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.renderOrder = 2; scene.add(m);
  }
  // hojas y destellos que arrastra la corriente
  const r = rng(92), leaf = lam(0x8a9a3a, { color: 0x8a9a3a, side: THREE.DoubleSide }), leaf2 = lam(0xd0a030, { color: 0xd0a030, side: THREE.DoubleSide });
  const drift = Array.from({ length: 34 }, (_, i) => ({ m: mesh(new THREE.CircleGeometry(0.09 + r() * 0.07, 6), i % 3 ? leaf : leaf2, [0, WATER_Y + 0.03, 0], scene, { cast: false, receive: false }), z: r() * 100 - 70, off: (r() - 0.5) * 1.6, sp: 0.8 + r() * 0.8, a: r() * 6 }));
  return {
    tex,
    set(o, c) { mat.opacity = o; mat.color.set(c); },
    tick(t) {
      tex.offset.y = -t * 0.09 + Math.sin(t * 1.3) * 0.012;
      mat.map.offset.x = Math.sin(t * 1.7) * 0.05;
      drift.forEach((q) => {
        const z = ((((q.z + t * q.sp + 70) % 100) + 100) % 100) - 70;
        q.m.position.set(riverX(z) + q.off * riverHW(z) * 0.55, WATER_Y + 0.03, z); q.m.rotation.set(-Math.PI / 2, 0, q.a + t * 0.3);
      });
    },
  };
}

// nevado del Tolima a lo lejos
function makeNevado(scene) {
  const R = 132, H = 74, N = 140, M = 30, r = rng(61), k = [r() * 6, r() * 6, r() * 6], pos = [], col = [], idx = [];
  const rock = new THREE.Color(0x66809c), rock2 = new THREE.Color(0x748ca6), snow = new THREE.Color(0xf4f8ff), shade = new THREE.Color(0xc4d6f0), c = new THREE.Color();
  for (let j = 0; j <= M; j++) {
    const v = j / M;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      const ridge = 1 + 0.14 * Math.sin(a * 6 + k[0]) + 0.09 * Math.sin(a * 13 + k[1] + v * 3) + 0.05 * Math.sin(a * 29 + k[2] + v * 9);
      const rad = (R * Math.pow(1 - v, 1.3) * ridge + 9 * (1 - v * v * v)) * (1 + 0.24 * Math.max(0, Math.sin(a + 0.7)) * (1 - v));
      pos.push(Math.cos(a) * rad, H * v + Math.sin(a * 5 + k[1]) * 2.4 * v, Math.sin(a) * rad);
      const line = 0.46 + 0.08 * Math.sin(a * 11 + k[1]) + 0.06 * Math.sin(a * 23 + k[2]) + 0.03 * Math.sin(a * 47);
      const lit = 0.5 + 0.5 * Math.sin(a * 13 + k[1] + v * 3);
      if (v > line) c.copy(shade).lerp(snow, smooth(lit * 1.3)); else c.copy(rock).lerp(rock2, lit).lerp(snow, v > line - 0.07 && lit > 0.75 ? 0.45 : 0);
      col.push(c.r, c.g, c.b);
      if (i < N && j < M) { const q = j * (N + 1) + i; idx.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); }
    }
  }
  const top = pos.length / 3; pos.push(0, H + 4, 0); col.push(snow.r, snow.g, snow.b);
  for (let i = 0; i < N; i++) { const q = M * (N + 1) + i; idx.push(q, top, q + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
  m.position.set(-70, -12, -272); m.frustumCulled = false; scene.add(m);
  return m;
}

const NEV = { day: 0xffffff, dusk: 0xffb8a0, night: 0x6680cc, moonless: 0x4c62a8, storm: 0x52618c, dawn: 0xffd2cc };

function rig(scene) {
  scene.fog = new THREE.Fog(0x88aacc, 40, 260);
  const sky = makeSky(); scene.add(sky.mesh);
  const ridges = [makeRidge(440, 34, 24, 8), makeRidge(372, 20, 17, 19), makeRidge(300, 6, 10, 31)];
  ridges.forEach((m) => scene.add(m));
  const nev = makeNevado(scene);
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0007; sun.shadow.normalBias = 0.035;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 170 });
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1.6), rim = new THREE.DirectionalLight(0xffffff, 0.8);
  const lamp = new THREE.PointLight(0xffa850, 0, 14, 1.5), fire = new THREE.PointLight(0xff6a18, 0, 34, 1.3);
  scene.add(sun, sun.target, hemi, rim, lamp, fire);
  let cur = PRE.day;
  return {
    lamp, fire, get cur() { return cur; },
    apply(name, water) {
      cur = PRE[name];
      const u = sky.u;
      [u.top, u.mid, u.hor, u.sunCol, u.cloudCol].forEach((q, i) => q.value.set(cur.sky[i]));
      u.sunDir.value.set(cur.dir[0], cur.dir[1] * 0.7, cur.dir[2]).normalize(); u.disc.value = cur.disc * 0.7; u.stars.value = cur.stars;
      sun.color.set(cur.sunC); sun.intensity = cur.sunI;
      hemi.color.set(cur.hemi[0]); hemi.groundColor.set(cur.hemi[1]); hemi.intensity = cur.hemi[2];
      rim.color.set(cur.rim[0]); rim.intensity = cur.rim[1]; rim.position.set(cur.dir[0] * 10, 6, cur.dir[2] * 10);
      scene.fog.color.set(cur.fog[0]); scene.fog.near = cur.fog[1]; scene.fog.far = cur.fog[2];
      // noche bien azul, para que se distinga del día y resalte la candela
      if (name === 'night' || name === 'moonless') { sun.color.set(0x8fb0ff); sun.intensity = cur.sunI * 0.9; hemi.color.set(0x5c86f4); hemi.groundColor.set(0x2c3272); hemi.intensity = cur.hemi[2] * 0.95; }
      const w = water.u;
      w.deep.value.set(cur.deep); w.hor.value.set(cur.water[0]); w.top.value.set(cur.water[1]); w.sunCol.value.set(cur.water[2]);
      w.sunDir.value.copy(u.sunDir.value); w.fogColor.value.set(cur.fog[0]); w.fogNear.value = cur.fog[1]; w.fogFar.value = cur.fog[2];
      ridges.forEach((m, i) => m.material.color.set(cur.ridge[i]));
      nev.material.color.set(NEV[name]);
    },
    aim(f) { sun.target.position.set(f[0], 0, f[2]); sun.position.set(f[0] + cur.dir[0] * 40, cur.dir[1] * 60 + 14, f[2] + Math.abs(cur.dir[2]) * 34); },
  };
}

function makeRain(scene, n) {
  const r = rng(303), base = Array.from({ length: n }, () => [(r() - 0.5) * 36, r() * 16, (r() - 0.5) * 36, 0.8 + r() * 0.4]);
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

// ================= muñecos =================
function rebozo(d) {
  const m = cloth('#1f55c0', '#9cc8ff', 'stripes'); m.side = THREE.DoubleSide;
  const g = group(d.torso);
  mesh(new THREE.CylinderGeometry(0.16, 0.41, 0.36, 30, 1, true), m, [0, 0.46, 0], g, { s: [1, 1, 0.86] });
  for (const s of [-1, 1]) {
    mesh(box(0.13, 0.6, 0.03), m, [s * 0.13, 0.19, 0.245], g, { r: [-0.07, 0, s * 0.06] });
    for (let i = -2; i <= 2; i++) mesh(cyl(0.008, 0.008, 0.11, 5), m, [s * 0.15 + i * 0.024, -0.16, 0.262], g);
  }
  mesh(box(0.44, 0.62, 0.03), m, [0, 0.2, -0.235], g);
  g.visible = false; d.rebozo = g;
  return d;
}
const palmHat = (d, s = 1) => { const h = makePalmHat(); h.position.set(0, 0.3, -0.05); h.rotation.x = -0.2; h.scale.setScalar(s); d.head.add(h); d.hat = h; return d; };
function clay(d) { const m = lam(0x8a5a3a); d.arms.forEach((a) => { mesh(sph(0.05, 8, 6), m, [0, -0.09, 0.012], a.hand, { s: [0.8, 0.9, 1.1] }); }); return d; }
const skinA = '#b4744a', skinB = '#a5683f';

function dolls() {
  const c = {};
  c.tran = clay(rebozo(makeDoll({ skin: skinA, shirt: plain('#efe8da', '#c4b8a0'), skirt: cloth('#6b2c70', '#dcaae6', 'stripes'), hairStyle: 'braids', hair: '#f2eee8', browColor: '#e6e2da', wrinkles: true, ribbon: 0x1f55c0, noFlower: true, bare: true, shoe: skinA, seed: 21, girth: 1.06 })));
  c.ros = rebozo(makeDoll({ skin: '#bd7e54', shirt: plain('#f6f2e8', '#d4c4a4'), skirt: cloth('#d8342c', '#ffd24a', 'plaid'), hairStyle: 'braids', hair: '#150d08', ribbon: 0xffc83a, seed: 33, scale: 1.02 }));
  c.jn = makeDoll({ skin: '#bd7e54', shirt: cloth('#eaa21e', '#fff2b4', 'stripes'), pants: plain('#3c3c54', '#20202e'), hair: '#130b06', bare: true, shoe: '#bd7e54', seed: 41, scale: 0.66 });
  c.en = makeDoll({ skin: skinB, shirt: cloth('#24a268', '#d8ffe8', 'plaid'), pants: plain('#5c3c22', '#38220e'), hair: '#0e0805', bare: true, shoe: skinB, seed: 43, scale: 0.62 });
  c.jac = palmHat(makeDoll({ skin: '#bd7e54', shirt: cloth('#bc3a20', '#ffc890', 'plaid'), pants: plain('#28283c', '#14141e'), hair: '#130b06', shoe: '#3a2414', seed: 41, scale: 1.1, girth: 1.07 }));
  c.elo = makeDoll({ skin: skinB, shirt: cloth('#127450', '#c4ffe0', 'stripes'), pants: plain('#4c301a', '#2a1808'), hair: '#0e0805', mustache: true, shoe: '#24160c', seed: 43, scale: 1.13, girth: 1.12 });
  c.isi = makeDoll({ skin: '#9a6036', shirt: plain('#b4d0da', '#7a98a4'), pants: plain('#76643f', '#52442a'), hair: '#dedacd', browColor: '#dedacd', mustache: true, wrinkles: true, bare: true, shoe: '#9a6036', seed: 55, scale: 1.02 });
  palmHat(c.isi, 0.95);
  c.tes = withHat(makeDoll({ skin: '#c08a62', shirt: plain('#e4dcc4', '#a89c80'), pants: plain('#344664', '#1c2a40'), hair: '#1a100a', mustache: true, shoe: '#3a2414', seed: 57, scale: 1.05 }), makeFeltHat(0x6a4a2a, 0x8a2a1a, 0.5));
  c.vec = makeDoll({ skin: '#c89068', shirt: cloth('#e8c22a', '#7a5a10', 'plaid'), pants: plain('#55555e', '#33333a'), hair: '#3a2a1a', mustache: true, beard: '#3a2a1a', shoe: '#3a2414', seed: 63, scale: 1.08, girth: 1.18 });
  c.chi = makeDoll({ skin: '#c48860', shirt: cloth('#3a8ad8', '#e0f0ff', 'dots'), pants: plain('#444', '#222'), hair: '#24160c', bare: true, shoe: '#c48860', seed: 67, scale: 0.55 });
  const V8 = [
    { skin: '#c08a62', shirt: cloth('#2a9ac0', '#e0f8ff', 'stripes'), skirt: cloth('#f0ece0', '#c04040', 'stripes'), hairStyle: 'braids' },
    { skin: '#a5683f', shirt: plain('#f4f0e4', '#bbb'), pants: plain('#2c3c2c', '#141c14'), hat: 'p' },
    { skin: '#cc9a74', shirt: cloth('#e05a2a', '#ffe0b0', 'dots'), skirt: cloth('#2a6a4a', '#b8f0c8', 'plaid'), hairStyle: 'bun' },
    { skin: '#b4744a', shirt: cloth('#8a3aa0', '#f0d0ff', 'plaid'), pants: plain('#3a2a1a', '#1a1208'), hat: 0x3a2a1a },
    { skin: '#c08a62', shirt: cloth('#d8d040', '#605a10', 'stripes'), skirt: cloth('#c8266a', '#ffc8e0', 'dots'), hairStyle: 'braids' },
    { skin: '#a5683f', shirt: cloth('#3a6ae0', '#d8e4ff', 'dots'), pants: plain('#c8b890', '#8a7a54'), hat: 'p' },
    { skin: '#cc9a74', shirt: plain('#f0e0c0', '#a89470'), skirt: cloth('#1e4a9a', '#ffd24a', 'stripes'), hairStyle: 'braids', scale: 0.74 },
    { skin: '#b4744a', shirt: cloth('#e83a4a', '#ffd0d8', 'plaid'), pants: plain('#30304a', '#181828'), scale: 0.72 },
  ];
  c.vill = V8.map((o, i) => { const d = makeDoll({ hair: '#170f09', shoe: '#4a2a14', bare: !o.skirt, seed: 80 + i * 3, ...o, hat: null }); if (o.hat === 'p') palmHat(d, 0.92); else if (o.hat) withHat(d, makeFeltHat(o.hat, 0xd8a030, 0.5)); return d; });
  return c;
}

// ================= utilería =================
function makeHen(color) {
  const g = new THREE.Group(), all = group(g), m = lam(color), red = lam(0xd82a20), y = lam(0xf0b020);
  mesh(sph(0.17, 14, 12), m, [0, 0.26, -0.02], all, { s: [0.85, 0.9, 1.15] });
  mesh(cone(0.11, 0.24, 8), m, [0, 0.36, -0.22], all, { r: [-0.9, 0, 0], s: [0.5, 1, 1] });
  const neck = group(all, [0, 0.33, 0.12]);
  mesh(sph(0.085, 12, 10), m, [0, 0.11, 0.04], neck); mesh(cyl(0.05, 0.08, 0.14, 8), m, [0, 0.04, 0.02], neck, { r: [0.35, 0, 0] });
  mesh(cone(0.028, 0.08, 6), y, [0, 0.1, 0.15], neck, { r: [Math.PI / 2, 0, 0] });
  mesh(sph(0.035, 8, 6), red, [0, 0.2, 0.05], neck, { s: [0.4, 1, 1.4] }); mesh(sph(0.022, 8, 6), red, [0, 0.05, 0.11], neck, { s: [0.5, 1.3, 0.7] });
  for (const s of [-1, 1]) mesh(sph(0.014, 6, 4), lam(0x100804), [s * 0.066, 0.13, 0.09], neck);
  const legs = [-1, 1].map((s) => { const l = group(all, [s * 0.06, 0.14, 0]); mesh(cyl(0.012, 0.012, 0.15, 5), y, [0, -0.07, 0], l); mesh(box(0.07, 0.012, 0.08), y, [0, -0.14, 0.02], l); return l; });
  const wings = [-1, 1].map((s) => { const w = group(all, [s * 0.13, 0.31, 0]); mesh(sph(0.12, 10, 8), m, [s * 0.02, -0.04, -0.02], w, { s: [0.3, 0.7, 1.1] }); return w; });
  g.tick = (t, { run = false, ph = 0 } = {}) => {
    const k = run ? 1 : 0;
    neck.rotation.x = run ? -0.2 : Math.max(0, Math.sin(t * 2.3 + ph)) ** 4 * 1.2;
    all.position.y = run ? Math.abs(Math.sin(t * 13 + ph)) * 0.16 : 0;
    legs.forEach((l, i) => (l.rotation.x = k * Math.sin(t * 18 + ph + i * 3.14) * 0.8));
    wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * k * (0.5 + Math.abs(Math.sin(t * 24 + ph)))));
  };
  return g;
}

const potGeo = (() => { let g; return () => (g ||= new THREE.LatheGeometry([[0.001, 0], [0.2, 0.01], [0.33, 0.14], [0.36, 0.3], [0.3, 0.45], [0.17, 0.52], [0.16, 0.58], [0.2, 0.63], [0.17, 0.635]].map(([x, y]) => new THREE.Vector2(x, y)), 24)); })();
const potMat = (() => { const memo = {}; return (c) => (memo[c] ||= new THREE.MeshPhongMaterial({ color: c, specular: c === 0x1c1512 ? 0x777788 : 0x221408, shininess: c === 0x1c1512 ? 46 : 12, side: THREE.DoubleSide })); })();
function pot(parent, x, y, z, s = 1, c = 0x1c1512) { return mesh(potGeo(), potMat(c), [x, y, z], parent, { s: [s, s, s] }); }

function estera() {
  const tex = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#c9a45c'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { g.fillStyle = ((x + y) / 16) % 2 ? '#b98f46' : '#dab975'; g.fillRect(x + 1, y + 1, 14, 14); g.fillStyle = 'rgba(70,45,10,.35)'; if (((x + y) / 16) % 2) g.fillRect(x + 5, y + 1, 2, 14); else g.fillRect(x + 1, y + 7, 14, 2); }
    g.strokeStyle = '#8a3a22'; g.lineWidth = 14; g.strokeRect(12, 12, w - 24, h - 24);
  });
  return new THREE.Mesh(box(1.25, 0.04, 2.3), lam(0xffffff, { map: tex }));
}
function sewing() {
  const g = new THREE.Group(), black = new THREE.MeshPhongMaterial({ color: 0x14141a, shininess: 60, specular: 0x666666 }), gold = lam(0xd8a830), wood = lam(0x8a5a30);
  mesh(box(0.62, 0.07, 0.28), wood, [0, 0, 0], g); mesh(box(0.1, 0.26, 0.11), black, [0.2, 0.16, 0], g);
  mesh(box(0.46, 0.1, 0.11), black, [0.0, 0.32, 0], g); mesh(box(0.09, 0.17, 0.1), black, [-0.2, 0.23, 0], g);
  mesh(cyl(0.008, 0.008, 0.1, 6), lam(0xd0d0d8), [-0.2, 0.11, 0], g); mesh(tor(0.07, 0.016), black, [0.29, 0.28, 0], g, { r: [0, Math.PI / 2, 0] });
  mesh(box(0.2, 0.03, 0.115), gold, [0.0, 0.32, 0], g);
  return g;
}
function bed() {
  const g = new THREE.Group(), wood = lam(0xffffff, { map: P.woodTex('#7a4a26', '#3a2008', 1, 1, 21) });
  for (const x of [-0.55, 0.55]) for (const z of [-1, 1]) mesh(cyl(0.05, 0.05, 0.55, 8), wood, [x, 0.27, z], g);
  mesh(box(1.2, 0.1, 2.1), wood, [0, 0.45, 0], g); mesh(box(1.2, 0.55, 0.08), wood, [0, 0.75, -1.02], g); mesh(box(1.2, 0.3, 0.08), wood, [0, 0.62, 1.02], g);
  mesh(box(1.12, 0.14, 1.96), lam(0xf0ead8), [0, 0.56, 0], g); mesh(box(1.15, 0.06, 1.3), cloth('#c8362a', '#ffd24a', 'stripes'), [0, 0.65, 0.3], g);
  mesh(sph(0.24, 14, 10), lam(0xffffff), [0, 0.68, -0.72], g, { s: [1.5, 0.45, 0.9] });
  return g;
}
function bridle() {
  const g = new THREE.Group(), l = lam(0x6a3a18), iron = new THREE.MeshPhongMaterial({ color: 0x8a8a92, shininess: 70, specular: 0xaaaaaa });
  mesh(tor(0.2, 0.028, Math.PI * 2, 28), l, [0, 0, 0], g, { s: [0.75, 1.1, 1] });
  mesh(tor(0.15, 0.026, Math.PI * 2, 24), l, [0, -0.24, 0], g, { s: [1, 0.55, 1] });
  mesh(box(0.33, 0.04, 0.03), l, [0, -0.08, 0], g);
  mesh(cyl(0.018, 0.018, 0.36, 8), iron, [0, -0.33, 0], g, { r: [0, 0, Math.PI / 2] });
  for (const s of [-1, 1]) { mesh(tor(0.06, 0.014), iron, [s * 0.19, -0.33, 0], g); mesh(tor(0.3, 0.014, Math.PI, 26), l, [s * 0.08, -0.38, 0], g, { r: [0, 0, Math.PI + s * 0.25], s: [0.55, 1.5, 1] }); }
  return g;
}
function tomb() {
  const g = new THREE.Group(), wood = lam(0xffffff, { map: P.woodTex('#8a5a32', '#4a2c14', 1, 1, 31) });
  mesh(sph(0.7, 20, 12), lam(0x8a6a44), [0, -0.1, 0.55], g, { s: [0.75, 0.5, 1.5] });
  mesh(box(0.13, 1.35, 0.11), wood, [0, 0.66, -0.55], g); mesh(box(0.72, 0.13, 0.12), wood, [0, 0.96, -0.55], g);
  const tex = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#f0e4c4'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2008'; c.font = '700 40px Figtree'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ROSALBA', w / 2, h / 2 + 2); });
  mesh(box(0.62, 0.155, 0.02), lam(0xffffff, { map: tex }), [0, 0.96, -0.485], g);
  const r = rng(15), fl = [0xffffff, 0xffd030, 0xe8405a, 0xc060e0];
  for (let i = 0; i < 40; i++) { const a = r() * 6.3, q = r() * 0.55; mesh(sph(0.04 + r() * 0.025, 7, 5), lam(fl[(r() * 4) | 0]), [Math.cos(a) * q * 0.8, 0.22 + r() * 0.07 - q * 0.12, 0.55 + Math.sin(a) * q * 1.4], g); }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; const s = P.makeRock(300 + i, 0.14, 0.1, 0.13); s.position.set(Math.cos(a) * 0.68, 0.03, 0.55 + Math.sin(a) * 1.15); g.add(s); }
  return g;
}
// horno de barro para cocer las ollas
function kiln(parent, x, z, ry) {
  const g = group(parent, [x, 0, z]); g.rotation.y = ry;
  const clayM = lam(0xb4683c), dark = lam(0x7a4226);
  mesh(cyl(1.02, 1.1, 0.42, 24), dark, [0, 0.21, 0], g);
  mesh(new THREE.SphereGeometry(0.98, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), clayM, [0, 0.4, 0], g, { s: [1, 1.08, 1] });
  mesh(cyl(0.16, 0.22, 0.5, 14), dark, [0, 1.55, -0.1], g);
  const mouth = mesh(new THREE.CircleGeometry(0.36, 24, 0, Math.PI), glow(0x2a0c04), [0, 0.42, 0.975], g, { cast: false });
  mesh(tor(0.37, 0.07, Math.PI, 24), dark, [0, 0.42, 0.96], g);
  const flames = [0, 1, 2].map((i) => P.makeFlame(g, [(i - 1) * 0.15, 0.43, 0.99], 0.55));
  const smoke = P.makeSmoke(g, [0, 1.85, -0.1], { n: 14, rise: 2.6, size: 0.8, opacity: 0.4, drift: 0.9, speed: 0.22 });
  return {
    g,
    set(t, hot) {
      mouth.material.color.set(hot > 0 ? 0xff7a1a : 0x1a0a04); if (hot > 0) mouth.material.color.multiplyScalar(0.8 + 0.2 * Math.sin(t * 11));
      flames.forEach((f) => { f.visible = hot > 0; f.scale.setScalar(Math.max(0.001, hot)); f.tick(t); }); smoke.visible = hot > 0; smoke.tick(t);
    },
  };
}

export function caserioScene() {
  const scene = new THREE.Scene();
  const L = rig(scene);
  const water = makeWater(56, 260); water.mesh.position.set(24, WATER_Y, -60); scene.add(water.mesh);
  makeTerrain(scene);
  const foam = makeFoam(scene);
  const still = new THREE.Group(), r = rng(123);
  const wood = lam(0xffffff, { map: P.woodTex('#7a4a26', '#3a2008', 1, 1, 12) }), pole = lam(0x6a4426);

  // ---------- casas de bahareque y palma ----------
  const windows = [];
  const HOUSES = [[-15, -7, 0.85, '#e8d2a8', 0x2f6a78], [-16, 9, 1.35, '#f0e2c4', 0xa8452a], [-20, -19, 0.5, '#d8a878', 0x2f7a4a], [-9.5, -28, 0.25, '#f0e2c4', 0x2a5aa8], [6, -27, -0.15, '#e8d2a8', 0xa8452a], [2, -43, 0.1, '#d8a878', 0x2f6a78], [-12, -45, 0.6, '#f0e2c4', 0x2f7a4a], [10, 19.5, -1.2, '#d8a878', 0x2a5aa8], [-11, 20, 2.1, '#e8d2a8', 0x2f7a4a], [38, -26, -1.3, '#f0e2c4', 0xa8452a], [39, 4, -1.6, '#e8d2a8', 0x2f6a78], [-27, 2, 1.2, '#d8a878', 0xa8452a]];
  HOUSES.forEach(([x, z, ry, wall, trim], i) => {
    const h = P.makeHouse(still, x, z, ry, { wall, trim, open: i % 4 === 1 });
    h.g.position.y = hAt(x, z); windows.push(h.glow);
  });
  // casa de doña Tránsito (puerta que se cierra)
  const casa = P.makeHouse(scene, -7.4, -0.6, 0.24, { w: 4.8, d: 3.6, wall: '#f4e4c0', trim: 0x6b2c70, open: true });
  windows.push(casa.glow);

  // ---------- tienda ----------
  const tienda = P.makeHouse(still, 5.4, -10.4, -0.22, { w: 5.2, d: 3.6, wall: '#dca05c', trim: 0x2a5aa8, open: true }); windows.push(tienda.glow);
  {
    const g = group(still, [5.4, 0, -10.4]); g.rotation.y = -0.22;
    mesh(box(1.7, 0.95, 0.55), wood, [1.55, 0.48, 2.75], g); mesh(box(1.85, 0.08, 0.66), wood, [1.55, 0.99, 2.75], g);
    const glass = [0x2a7a3a, 0x8a4a1a, 0xe8d8a0, 0x2a6a8a];
    for (let i = 0; i < 9; i++) { const x = 0.85 + i * 0.17, c = lam(glass[i % 4]); mesh(cyl(0.05, 0.05, 0.22, 10), c, [x, 1.14, 2.66 + (i % 2) * 0.14], g); mesh(cyl(0.018, 0.035, 0.11, 8), c, [x, 1.3, 2.66 + (i % 2) * 0.14], g); }
    mesh(box(2.0, 0.09, 0.42), wood, [-1.35, 0.5, 2.55], g); for (const s of [-0.85, 0.85]) mesh(box(0.1, 0.5, 0.36), wood, [-1.35 + s, 0.25, 2.55], g);
    const sign = P.makeSign('LA TIENDA'); sign.position.set(0, 1.62, 2.28); sign.scale.setScalar(0.82); g.add(sign);
  }

  // ---------- patio de la alfarera ----------
  const horno = kiln(scene, -10.6, 3.0, 0.75);
  const yardPots = [[-9.6, 4.9, 1, 0x1c1512], [-9.0, 5.4, 0.75, 0x1c1512], [-10.3, 4.6, 0.82, 0xa8522a], [-11.7, 4.3, 1.15, 0x1c1512], [-4.6, 1.8, 0.9, 0xa8522a], [-4.1, 2.4, 0.66, 0x1c1512], [-11.9, 1.4, 0.8, 0xa8522a]];
  yardPots.forEach(([x, z, s, c]) => pot(still, x, 0, z, s, c));
  // repisa de ollas negras
  for (const y of [0.55, 1.1]) mesh(box(2.3, 0.08, 0.6), wood, [-12.4, y, 6.1], still, { r: [0, 0.7, 0] });
  for (const s of [-1, 1]) mesh(cyl(0.06, 0.07, 1.25, 8), pole, [-12.4 + s * 0.8, 0.6, 6.1 - s * 0.66], still);
  for (let i = 0; i < 4; i++) for (const y of [0.59, 1.14]) pot(still, -12.4 + (i - 1.5) * 0.4, y, 6.1 - (i - 1.5) * 0.34, 0.5 + (i % 2) * 0.1, y > 1 && i % 2 ? 0xa8522a : 0x1c1512);
  // poste donde cuelga el freno
  mesh(cyl(0.09, 0.11, 2.1, 10), pole, [-3.3, 1.0, 6.5], still); mesh(cyl(0.05, 0.05, 0.6, 8), pole, [-3.1, 1.86, 6.5], still, { r: [0, 0, Math.PI / 2] });
  // cerca de guadua
  const fence = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 1.1); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n); mesh(cyl(0.05, 0.06, 0.95, 7), pole, [x, hAt(x, z) + 0.45, z], still); } const a = -Math.atan2(z1 - z0, x1 - x0); for (const y of [0.42, 0.75]) mesh(cyl(0.035, 0.035, len, 7), pole, [(x0 + x1) / 2, y, (z0 + z1) / 2], still, { r: [0, a, Math.PI / 2] }); };
  fence(-13.6, -1.8, -13.6, 4.2); fence(-10.4, 7.6, -6.2, 8.2);

  // ---------- vegetación ----------
  const fl = makeFlora(still);
  fl.ceiba(-2.6, -18, 1.2);
  // árbol torcido junto a la casa
  {
    const pts = [[-3.2, -0.1, -0.6], [-3.4, 1.1, -0.5], [-4.2, 1.9, -0.35], [-5.3, 2.5, -0.2], [-6.2, 3.45, -0.3]].map(V);
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.2, 9), lam(0x6a4a30), null, still);
    for (const [x, y, z, s] of [[-6.3, 3.3, -0.3, 1.15], [-5.3, 3.5, -0.8, 0.95], [-6.9, 3.6, 0.2, 0.8], [-4.4, 2.6, -0.5, 0.65]]) fl.bush(x, z, s, 0x5a8a2e, y - 0.45 * s);
  }
  const free = (x, z, m = 3.2) => riverDist(x, z) > 2.6 && pathDist(x, z) > m && !HOUSES.some((h) => Math.hypot(x - h[0], z - h[1]) < 4.4) && Math.hypot(x + 7.4, z + 0.6) > 4.6 && Math.hypot(x - 5.4, z + 10) > 5 && !(x > -15 && x < 10 && z > -2 && z < 24) && Math.hypot(x + 2.6, z + 18) > 6 && Math.hypot(x + 22, z + 34) > 6 && segDist(x, z, -38, -21, -22, -34) > 4.5;
  for (const [x, z, s] of [[-19, 1, 1.15], [-22, 14, 1.3], [-24, -10, 1.2], [13, -38, 1.1], [-4, -34, 1.0], [-28, -24, 1.1], [15, 26, 1.2], [-17, 24, 1.1], [34, -8, 1.3], [36, 18, 1.2], [33, -48, 1.2], [10, -52, 1.2], [-15.5, 1.5, 0.9]]) fl.tree(x, z, s, undefined, hAt(x, z));
  for (const [x, z, s] of [[13, -31, 1.1], [1, -31, 1.0], [9, -17, 0.85], [-19, 17, 1.0], [12.5, 17, 0.9], [11, -46, 1.1], [-7, -38, 0.9], [34, 30, 1.2], [37, -38, 1.0], [-24, -3, 1.0], [8.6, -19, 1.05]]) fl.palm(x, z, s, hAt(x, z));
  for (let i = 0; i < 260; i++) {
    const x = -85 + r() * 165, z = -150 + r() * 185;
    if (!free(x, z, 4) || Math.hypot(x, z + 10) < 30) continue;
    if (i % 4 === 0) fl.palm(x, z, 0.8 + r() * 0.5, hAt(x, z)); else fl.tree(x, z, 0.75 + r() * 0.6, undefined, hAt(x, z));
  }
  for (let i = 0; i < 520; i++) { const x = -55 + r() * 100, z = -85 + r() * 122; if (free(x, z, 1.8)) fl.bush(x, z, 0.28 + r() * 0.42, undefined, hAt(x, z) - 0.12); }
  for (let i = 0; i < 5200; i++) {
    const x = -34 + r() * 50, z = -44 + r() * 82;
    if (riverDist(x, z) > 2.9 && pathDist(x, z) > 1.1 && Math.hypot(x + 0.5, z + 4) > 6.6 && !(x > -12.5 && x < -3.8 && z > 0.5 && z < 8) && Math.hypot(x + 7.4, z + 0.6) > 3) fl.grass(x, z, x + 0.01, z + 0.01, 1, hAt(x, z), nz(x * 0.14, z * 0.14) > 0.52 ? 0xd6c25e : 0x8cbc44);
  }
  for (let i = 0; i < 620; i++) { const z = -70 + r() * 108, side = i % 4 === 0 ? 1 : -1; const x = riverX(z) + side * (riverHW(z) + 0.1 + r() * 0.9); if (nz(z * 0.3, side) > 0.42 && !(side < 0 && z > -6 && z < 7)) fl.reed(x, z, 0.55 + r() * 0.5, hAt(x, z) - 0.05); }
  fl.build();
  for (let i = 0; i < 46; i++) {
    const z = -62 + r() * 96, side = i % 3 === 0 ? 1 : -1, x = riverX(z) + side * (riverHW(z) - 0.2 + r() * 1.6), s = 0.14 + r() * r() * 0.62;
    if (side < 0 && z > -5 && z < 6 && x < 14) continue;
    const q = P.makeRock(500 + i, s, s * 0.62, s * 0.9); q.position.set(x, Math.max(hAt(x, z), WATER_Y - 0.12) + s * 0.1, z); q.rotation.y = r() * 6; still.add(q);
  }
  for (const [x, z] of [[21, 4], [24.5, -13]]) { const q = P.makeRock(600 + (x | 0), 1.0, 0.7, 0.85); q.position.set(x, WATER_Y - 0.05, z); still.add(q); }
  // tronco para sentarse en el playón
  // postes de los farolitos de San Juan
  const POSTS = [[-5.6, -8.5], [2.8, 0.8], [-4.8, 1.0], [4.0, -12.5]];
  POSTS.forEach(([x, z]) => mesh(cyl(0.07, 0.09, 3.3, 9), pole, [x, 1.6, z], still));

  still.children.filter((o) => o.isInstancedMesh).forEach((o) => scene.add(o));
  bake(scene, still);

  // ---------- canoa amarrada ----------
  const canoa = P.makeCanoe(0xffffff, 0x2a6aa8); canoa.position.set(14.9, WATER_Y - 0.12, 2.6); canoa.rotation.y = 1.25; canoa.scale.setScalar(0.82); scene.add(canoa);

  // ---------- farolitos ----------
  const lanterns = group(scene);
  const lcol = [0xffd060, 0xff6a3a, 0x6ad0ff, 0xff70b0, 0x80e070];
  [[0, 1], [0, 2], [1, 3], [3, 0], [2, 1]].forEach(([a, b], k) => {
    const A = POSTS[a], B = POSTS[b];
    for (let i = 1; i < 12; i++) {
      const u = i / 12, x = lerp(A[0], B[0], u), z = lerp(A[1], B[1], u), y = 3.2 - Math.sin(u * Math.PI) * 0.65;
      mesh(sph(0.11, 10, 8), glow(lcol[(i + k) % 5]), [x, y, z], lanterns, { s: [1, 1.25, 1], cast: false });
      const s = sprite(dotTex(), lcol[(i + k) % 5], 0.5, 0.75, lanterns, true); s.position.set(x, y, z);
    }
  });
  const bonfires = [[0.2, -5.2, 1.25], [-27, 2 + 4, 0.9], [2.5, -34, 1.0], [33, -12, 1.1]].map(([x, z, s], i) => {
    const g = group(scene, [x, hAt(x, z), z]);
    for (let k = 0; k < 6; k++) mesh(cyl(0.07, 0.09, 1.0, 7), lam(0x4a2c14), [0, 0.1, 0], g, { r: [Math.PI / 2, k * 0.55, 0] });
    const q = [flameQuad(1.3 * s, 2.2 * s, i + 0.3, 0, g), flameQuad(1.0 * s, 1.6 * s, i + 4.1, 0, g)]; q[1].position.z = 0.12; q[1].position.x = 0.16;
    const gg = groundGlow(g, 3.6 * s); gg.position.y = 0.13;
    const sp = motes({ n: 26, box: [-0.5, 0.4, -0.5, 0.5, 4.2, 0.5], size: 0.09, color: 0xffb050, seed: 40 + i }); g.add(sp);
    g.tick = (t, cam) => { sp.tick(t, { rise: 1.2, drift: 0.3 }); if (cam) q.forEach((m) => (m.rotation.y = Math.atan2(cam.position.x - x, cam.position.z - z))); };
    return g;
  });

  // ---------- partículas y bruma ----------
  const dust = motes({ n: 260, box: [-24, 0.3, -30, 18, 9, 30], size: 0.07, color: 0xffe0a0, opacity: 0.55, seed: 5 });
  const flies = motes({ n: 120, box: [-22, 0.4, -28, 16, 4.5, 24], size: 0.11, color: 0xcfff6a, seed: 9 });
  scene.add(dust, flies);
  const mist = mistLayer(scene, 30, [26, -70, 24], 0.0, 14, 0.14);
  const mistG = new THREE.Group(); scene.add(mistG); // la bruma va sobre el río
  scene.children.filter((o) => o.isSprite && o.material.map === puffTex()).forEach((s) => mistG.add(s));
  mistG.position.x = 22;

  // ---------- muñecos y utilería móvil ----------
  const c = dolls();
  Object.values(c).flat().forEach((d) => scene.add(d.root));
  const add = (o) => { scene.add(o); return o; };
  const cand = makeCandileja(scene);
  const pr = {
    pots: add(new THREE.Group()), shards: add(new THREE.Group()), stone: add(mesh(new THREE.IcosahedronGeometry(0.11, 1), lam(0x8a8a86), [0, 0, 0])),
    wip: add(new THREE.Group()), plate: add(new THREE.Group()), aretes: add(new THREE.Group()), coser: add(sewing()), cama: add(bed()), estera: add(estera()), freno: add(bridle()),
    log: add(mesh(cyl(0.2, 0.23, 1.6, 12), lam(0x8a6844), [0, 0, 0])),
    jug: add(new THREE.Group()), tears: add(new THREE.Group()),
    candle: add(makeCandle()), tomb: add(tomb()), dog: add(makeDog(0x9a6a3a)), hens: [0xf4ecd8, 0xb85a24, 0x2a2420, 0xd89a40].map((h) => add(makeHen(h))),
    reb: null, net: add(P.makeNet(1.7, 1.2)), fish: add(P.makeFish()), bowls: [0, 1].map(() => add(new THREE.Group())), bottles: [0, 1].map(() => add(new THREE.Group())),
  };
  pot(pr.jug, 0, -0.3, 0, 0.55, 0xa8522a); mesh(tor(0.09, 0.018), potMat(0xa8522a), [0, 0.07, 0], pr.jug);
  for (const sx of [-1, 1]) mesh(sph(0.022, 8, 6), lam(0xd8f0ff, { color: 0xd8f0ff, emissive: 0x4a6a88 }), [sx * 0.11, 0, 0], pr.tears, { s: [0.8, 1.5, 0.8], cast: false });
  // ollas que se rompen
  const breakPots = [[-7.6, 5.6, 0.95], [-6.6, 5.9, 0.75], [-8.5, 6.2, 0.7]].map(([x, z, s]) => ({ m: pot(pr.pots, x, 0, z, s, 0xa8522a), x, z, s }));
  {
    const rr = rng(31), m = potMat(0xa8522a);
    for (let i = 0; i < 26; i++) {
      const g = new THREE.SphereGeometry(0.27, 5, 4, rr() * 6, 0.7 + rr() * 0.6, 0.7 + rr() * 0.7, 0.5 + rr() * 0.5); g.translate(0, 0, 0);
      const q = new THREE.Mesh(g, m); q.castShadow = true; q.userData = { a: rr() * 6.28, v: 0.6 + rr() * 1.6, up: 1.2 + rr() * 2.4, sp: 3 + rr() * 6, rest: rr() * 0.1 };
      pr.shards.add(q);
    }
  }
  // tabla de amasar y olla a medio hacer
  mesh(box(0.85, 0.09, 0.62), wood, [0, 0.34, 0], pr.wip); for (const s of [-1, 1]) mesh(box(0.08, 0.34, 0.5), wood, [s * 0.34, 0.17, 0], pr.wip);
  const wipPot = mesh(potGeo(), lam(0x9a5c38, { color: 0x9a5c38, side: THREE.DoubleSide }), [0, 0.39, 0], pr.wip, { s: [0.66, 0.6, 0.66] });
  mesh(sph(0.11, 10, 8), lam(0x8a5232), [0.3, 0.45, 0.1], pr.wip, { s: [1.2, 0.7, 1] });
  // plato servido
  mesh(cyl(0.16, 0.11, 0.05, 18), lam(0x1c1512), [0, 0, 0], pr.plate); mesh(sph(0.1, 12, 8), lam(0xf4ecd0), [0, 0.03, 0], pr.plate, { s: [1, 0.55, 1] });
  mesh(sph(0.045, 8, 6), lam(0xd8782a), [0.05, 0.07, 0.02], pr.plate); mesh(sph(0.04, 8, 6), lam(0x5a8a2a), [-0.05, 0.06, -0.03], pr.plate);
  for (const s of [-1, 1]) { mesh(tor(0.05, 0.012), lam(0xffcc40, { color: 0xffcc40, emissive: 0x5a3a00 }), [s * 0.07, 0, 0], pr.aretes); }
  pr.bottles.forEach((b) => { const m = lam(0x2a7a3a); mesh(cyl(0.05, 0.05, 0.2, 10), m, [0, 0, 0], b); mesh(cyl(0.016, 0.035, 0.12, 8), m, [0, 0.15, 0], b); });
  // rebozo suelto (en las manos o flotando)
  {
    const m = cloth('#1f55c0', '#9cc8ff', 'stripes'); m.side = THREE.DoubleSide;
    const geo = new THREE.PlaneGeometry(1.25, 0.72, 16, 8); geo.rotateX(-Math.PI / 2);
    const base = geo.attributes.position.array.slice();
    const q = add(new THREE.Mesh(geo, m)); q.castShadow = true;
    q.wave = (t, amp = 0.05, bunch = 0) => {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; p.setXYZ(i, x * (1 - bunch * 0.55), Math.sin(x * 6 + t * 2.3) * amp + Math.sin(z * 9 + x * 3 + t * 1.7) * amp * 0.8 - bunch * Math.abs(x) * 0.34, z * (1 - bunch * 0.2)); }
      p.needsUpdate = true; geo.computeVertexNormals();
    };
    pr.reb = q;
  }
  // ondas y salpicadura en el agua
  pr.rings = add(new THREE.Group());
  const ringM = [0, 1, 2, 3].map(() => mesh(new THREE.RingGeometry(0.86, 1, 40), new THREE.MeshBasicMaterial({ color: 0xd8ecff, transparent: true, depthWrite: false, side: THREE.DoubleSide }), [0, 0, 0], pr.rings, { r: [-Math.PI / 2, 0, 0], cast: false, receive: false }));
  pr.rings.tick = (t) => ringM.forEach((m, i) => { const u = (t * 0.55 + i / 4) % 1; m.scale.setScalar(0.3 + u * 2.3); m.material.opacity = 0.7 * (1 - u); });
  pr.splash = add(new THREE.Group());
  const drops = Array.from({ length: 46 }, (_, i) => { const rr = rng(700 + i); return { s: sprite(dotTex(), 0xdceeff, 0.9, 0.08 + rr() * 0.12, pr.splash), a: rr() * 6.28, v: 0.4 + rr() * 1.4, up: 1.6 + rr() * 3 }; });
  pr.splash.tick = (u) => drops.forEach((d) => { const y = d.up * u - 5 * u * u; d.s.visible = u > 0 && y > 0; d.s.position.set(Math.cos(d.a) * d.v * u, y, Math.sin(d.a) * d.v * u); });
  const rain = makeRain(scene, 1500);
  pr.rain = rain;

  const hideAll = () => {
    Object.values(c).flat().forEach((d) => { d.root.visible = false; d.root.rotation.set(0, 0, 0); d.body.rotation.set(0, 0, 0); if (d.hat) d.hat.visible = true; if (d.rebozo) d.rebozo.visible = false; if (d.skirtM) { d.skirtM.scale.set(1, 1, 0.86); d.skirtM.position.set(0, -0.33, 0); } });
    for (const k in pr) { const o = pr[k]; if (Array.isArray(o)) o.forEach((x) => (x.visible = false)); else o.visible = false; }
    pr.tomb.visible = false; cand.hide();
    bonfires.forEach((b) => (b.visible = false)); lanterns.visible = false;
  };

  let preset = 'day';
  return {
    scene, c, pr, cand, casa, horno, canoa, breakPots, wipPot,
    lamp: L.lamp, fire: L.fire, bonfires, lanterns,
    preset(name) {
      preset = name;
      L.apply(name, water);
      const night = name === 'night' || name === 'moonless' || name === 'storm';
      windows.forEach((m, i) => m.color.set(night && i % 3 !== 1 ? 0xffb250 : name === 'dusk' && i % 2 === 0 ? 0xd88a3a : 0x241a12));
      foam.set(night ? 0.4 : 0.65, night ? 0x9ab8e8 : name === 'dusk' ? 0xffdcc0 : 0xffffff);
      mist.set(night ? 0x8ab0ee : name === 'dawn' ? 0xffe0d8 : 0xffffff, name === 'dawn' ? 0.34 : night ? 0.2 : name === 'dusk' ? 0.12 : 0.04);
    },
    reset(t, focus) {
      hideAll(); L.lamp.intensity = 0; L.fire.intensity = 0; L.aim(focus);
      foam.tick(t); mist.tick(t);
      const night = preset === 'night' || preset === 'moonless';
      dust.visible = preset === 'day' || preset === 'dusk' || preset === 'dawn'; if (dust.visible) dust.tick(t, { rise: 0.05, drift: 0.8 });
      flies.visible = night; if (night) flies.tick(t, { rise: 0.02, drift: 1.1 });
      horno.set(t, 0.6);
      canoa.position.y = WATER_Y - 0.12 + Math.sin(t * 1.3) * 0.025; canoa.rotation.z = Math.sin(t * 1.1) * 0.025;
      casa.hinge.rotation.y = -1.9;
    },
    // lo que mira a la cámara
    faceCam(cam, t) { cand.face(cam); bonfires.forEach((b) => b.visible && b.tick(t, cam)); },
  };
}
