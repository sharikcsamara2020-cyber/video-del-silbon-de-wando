// Escenarios de "El Silbón": hato llanero, sabana y casa por dentro, con sus animales y utilería
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, lam, mesh, group, sph, cyl, box, tor, rng, grain, sprite, motes, dotTex, puffTex } from './util.js';
import { makeDoll, cloth } from './doll.js';
import { makeSky, makeRidge, makeWater, makeFlora, groundTex } from './nature.js';
import * as P from './props.js';

const glowMat = (c) => new THREE.MeshBasicMaterial({ color: c });
const cone = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s);

// ================= ambientes de luz del llano =================
export const PRE = {
  dusk: { sky: [0x3a2a6e, 0xd8604a, 0xffa23c, 0xffc868, 0x9a4060], dir: [-0.28, 0.2, -0.92], sunC: 0xffac58, sunI: 2.5, hemi: [0xe0b0c8, 0x8a5a34, 1.85], rim: [0xff8a40, 1.2], fog: [0xd88458, 55, 330], deep: 0x3a3428, ridge: [0x7a4666, 0x5c3650, 0x3e2a34], mist: [0xffb888, 0.1], glow: 0xffb050, stars: 0, disc: 0.085, night: false, water: [0xe8985c, 0x8a4a70, 0xa86838] },
  day: { sky: [0x3c74bc, 0x8cbce0, 0xe8e0c4, 0xfff2d0, 0xfaf4e8], dir: [-0.45, 0.72, 0.35], sunC: 0xfff0d0, sunI: 1.8, hemi: [0xd4e0ff, 0x7a6a3a, 1.45], rim: [0xbfd8ff, 0.4], fog: [0xd4caa8, 70, 390], deep: 0x2a5848, ridge: [0x8aa4a4, 0x6c8a6a, 0x4a6c3a], mist: [0xfff0d0, 0.05], glow: 0x2a1c12, stars: 0, disc: 0.03, night: false, water: [0x9abcc0, 0x5088b0, 0x6a6448] },
  night: { sky: [0x14286a, 0x2e5aac, 0x72a2dc, 0xe4eeff, 0x3a5290], dir: [-0.26, 0.5, -0.82], sunC: 0xc4dcff, sunI: 2.15, hemi: [0x90b4fa, 0x444068, 2.15], rim: [0x9ac0ff, 1.3], fog: [0x426eae, 40, 290], deep: 0x0e2c56, ridge: [0x35589c, 0x27467a, 0x1a325c], mist: [0xa8c6ff, 0.13], glow: 0xffb048, stars: 0.95, disc: 0.065, night: true, water: [0x4c78b8, 0x2a4a90, 0x56688c] },
  moonless: { sky: [0x10205a, 0x274a96, 0x5684c0, 0xa8c4ee, 0x2c4078], dir: [-0.26, 0.5, -0.82], sunC: 0xb4ccff, sunI: 1.85, hemi: [0x84a8ee, 0x3c3860, 2.0], rim: [0x8ab0ff, 1.2], fog: [0x34589a, 34, 260], deep: 0x0a2248, ridge: [0x2a4880, 0x1f3864, 0x14284c], mist: [0x98b8f8, 0.17], glow: 0xffb048, stars: 1.0, disc: 0.0, night: true, water: [0x3c64a0, 0x223c78, 0x44547c] },
  storm: { sky: [0x1a2448, 0x34487a, 0x5c70a0, 0x8a9cc0, 0x2c3a60], dir: [-0.3, 0.55, 0.6], sunC: 0xbccaf0, sunI: 1.75, hemi: [0x96aad8, 0x403c48, 2.1], rim: [0x9ab8ff, 1.1], fog: [0x506088, 18, 150], deep: 0x1a2c3c, ridge: [0x3c4c74, 0x2c3a5c, 0x1e2842], mist: [0xa8b8d8, 0.2], glow: 0xffb048, stars: 0, disc: 0.0, night: true, water: [0x5a7098, 0x384a70, 0x585c68] },
  dawn: { sky: [0x50649c, 0xc498ac, 0xfbc89c, 0xffdcac, 0xeab0b0], dir: [0.55, 0.24, -0.8], sunC: 0xffd0a0, sunI: 2.15, hemi: [0xe0d4f0, 0x6a5a38, 1.75], rim: [0xffc0a0, 0.8], fog: [0xd0b4a8, 35, 300], deep: 0x2c4a52, ridge: [0xa08ca8, 0x82728a, 0x5a5c50], mist: [0xf8e4e0, 0.22], glow: 0x4a2c14, stars: 0, disc: 0.06, night: false, water: [0xd0a09c, 0x7a7aa4, 0x98785c] },
};

function outdoorRig(scene) {
  scene.fog = new THREE.Fog(0x88aacc, 40, 260);
  const sky = makeSky(); scene.add(sky.mesh);
  // horizonte llano: apenas la línea de monte a lo lejos
  const ridges = [makeRidge(440, 7, 4, 3), makeRidge(372, 4, 3, 4), makeRidge(315, 2.2, 2.6, 5)];
  ridges.forEach((m) => scene.add(m));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0007; sun.shadow.normalBias = 0.035;
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 160 });
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1.6), rim = new THREE.DirectionalLight(0xffffff, 0.8);
  const lamp = new THREE.PointLight(0xffa850, 0, 14, 1.5);
  scene.add(sun, sun.target, hemi, rim, lamp);
  let cur = PRE.day;
  return {
    lamp,
    get cur() { return cur; },
    apply(name, water) {
      cur = PRE[name];
      const u = sky.u;
      [u.top, u.mid, u.hor, u.sunCol, u.cloudCol].forEach((q, i) => q.value.set(cur.sky[i]));
      u.sunDir.value.set(cur.dir[0], cur.dir[1] * 0.55, cur.dir[2]).normalize(); u.disc.value = cur.disc; u.stars.value = cur.stars;
      // la luz principal entra más de frente que el disco, para que las caras no queden a contraluz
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

export function mistLayer(scene, n, area, y0, seed, flat) {
  const r = rng(seed), list = [];
  for (let i = 0; i < n; i++) { const s = sprite(puffTex(), 0xffffff, 0.3, 5 + r() * 8, scene); if (flat) s.scale.y = flat * (0.7 + r() * 0.6); list.push({ s, x: (r() - 0.5) * area[0], z: area[1] + r() * (area[2] - area[1]), y: y0 + r() * 0.5 }); }
  return {
    set(c, o) { list.forEach((m) => { m.s.material.color.set(c); m.s.material.opacity = o; }); },
    tick(t) { list.forEach((m) => m.s.position.set(((((m.x + t * 1.3 + area[0] / 2) % area[0]) + area[0]) % area[0]) - area[0] / 2, m.y, m.z)); },
  };
}

// junta las mallas quietas por material para que el render sea rápido
export function bake(scene, root) {
  root.updateMatrixWorld(true);
  const bins = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(o.matrixWorld);
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const key = mats[0].uuid + (g.attributes.color ? 'c' : '') + (o.castShadow ? 's' : '');
    if (!bins.has(key)) bins.set(key, { mat: mats[0], cast: o.castShadow, list: [] });
    bins.get(key).list.push(g);
  });
  for (const { mat, cast: cs, list: gs } of bins.values()) {
    const m = new THREE.Mesh(mergeGeometries(gs), mat);
    m.castShadow = cs; m.receiveShadow = true; scene.add(m);
  }
}

// ================= vegetación del llano: palmas de moriche (hojas en abanico) =================
function fanGeo() {
  const pos = [], col = [], idx = [];
  const push = (x, y, z, c) => { pos.push(x, y, z); col.push(c, c, c); return pos.length / 3 - 1; };
  const N = 22;
  for (let i = 0; i < N; i++) {
    const a = -2.2 + (i / (N - 1)) * 4.4, L = 1.5 - Math.abs(a) * 0.16;
    const mid = [1.1 + Math.cos(a) * L * 0.6, Math.sin(Math.abs(a)) * 0.08, Math.sin(a) * L * 0.6];
    const tip = [1.1 + Math.cos(a) * L, -0.34 - Math.abs(a) * 0.08, Math.sin(a) * L];
    const nx = -Math.sin(a) * 0.075, nz = Math.cos(a) * 0.075;
    const o = push(1.1, 0, 0, 0.7), p = push(mid[0] + nx, mid[1], mid[2] + nz, 0.95), q = push(mid[0] - nx, mid[1], mid[2] - nz, 0.95), r = push(...tip, 1.15);
    idx.push(o, p, q, p, r, q);
  }
  const s0 = push(0, 0.03, 0, 1.1), s1 = push(1.15, 0.03, 0, 1.1), s2 = push(0, -0.04, 0, 1.0);
  idx.push(s0, s1, s2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function makeMoriches(scene) {
  const fans = [], r = rng(44), trunk = lam(0x8a7a62), ring = lam(0x6e604c);
  return {
    add(x, z, s = 1) {
      const h = (4.2 + r() * 2.2) * s;
      mesh(cyl(0.16, 0.24, 1, 9), trunk, [x, h / 2 - 0.1, z], scene, { s: [s, h, s] });
      for (let i = 1; i < 6; i++) mesh(tor(0.2, 0.025, Math.PI * 2, 12), ring, [x, (h * i) / 6, z], scene, { r: [Math.PI / 2, 0, 0], s: [s, s, s] });
      for (let i = 0; i < 12; i++) fans.push({ p: [x, h - 0.1, z], a: (i / 12) * 6.283 + r() * 0.4, tilt: i % 3 === 0 ? 0.75 : i % 3 === 1 ? 0.3 : -0.25, s: s * (0.8 + r() * 0.3), c: i % 3 === 2 ? 0x9a8a48 : (i % 2 ? 0x4f8a34 : 0x68a03c) });
    },
    build() {
      const im = new THREE.InstancedMesh(fanGeo(), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true }), fans.length);
      const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
      fans.forEach((f, i) => { p.set(...f.p); e.set(0, f.a, f.tilt, 'YXZ'); q.setFromEuler(e); s.setScalar(f.s); M.compose(p, q, s); im.setMatrixAt(i, M); im.setColorAt(i, c.set(f.c)); });
      im.castShadow = true; im.frustumCulled = false; scene.add(im);
    },
  };
}

// tierra seca con grietas
const dryTex = (base, specks, cracks, rx, ry, seed) => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let i = 0; i < 150; i++) {
    const x = r() * w, y = r() * h, s = 14 + r() * 50, gr = g.createRadialGradient(x, y, 0, x, y, s);
    gr.addColorStop(0, r() < 0.5 ? 'rgba(70,40,10,.2)' : 'rgba(255,230,160,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2);
  }
  grain(g, w, h, 8000, specks, 2.6, r);
  g.strokeStyle = 'rgba(60,34,12,.5)'; g.lineWidth = 2;
  for (let i = 0; i < cracks; i++) {
    let x = r() * w, y = r() * h, a = r() * 6.28; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 6; k++) { a += (r() - 0.5) * 1.6; x += Math.cos(a) * 16; y += Math.sin(a) * 16; g.lineTo(x, y); }
    g.stroke();
  }
}, rx, ry);

// ================= animales =================
export function makeHorse(coat = 0x8a4a22, mane = 0x24140a, saddled = true) {
  const g = new THREE.Group(), m = lam(coat), d = lam(mane), hoof = lam(0x1c120a), black = lam(0x100a06);
  const all = group(g);
  const body = group(all, [0, 1.18, 0]);
  mesh(sph(0.42, 24, 16), m, [0, 0, 0], body, { s: [0.82, 0.86, 1.62] });
  mesh(sph(0.36, 20, 14), m, [0, 0.04, 0.46], body, { s: [0.88, 1, 0.95] });
  mesh(sph(0.39, 20, 14), m, [0, 0.07, -0.46], body, { s: [0.9, 0.95, 0.9] });
  const neck = group(body, [0, 0.16, 0.66]); neck.rotation.x = 0.7;
  mesh(cyl(0.13, 0.25, 0.72, 14), m, [0, 0.31, 0], neck);
  for (let i = 0; i < 9; i++) mesh(cone(0.07, 0.26, 6), d, [0, 0.04 + i * 0.08, -0.2 + i * 0.011], neck, { r: [-2.0, 0, 0] });
  const head = group(neck, [0, 0.7, 0.02]); head.rotation.x = 0.95;
  mesh(sph(0.17, 18, 14), m, [0, 0, 0], head, { s: [0.85, 0.95, 1.1] });
  mesh(cyl(0.09, 0.14, 0.4, 14), m, [0, -0.02, 0.23], head, { r: [Math.PI / 2, 0, 0] });
  mesh(sph(0.1, 14, 10), lam(0x3a2418), [0, -0.02, 0.43], head, { s: [1, 0.9, 0.9] });
  for (const s of [-1, 1]) {
    mesh(sph(0.04, 10, 8), black, [s * 0.135, 0.055, 0.07], head);
    mesh(sph(0.012, 6, 5), glowMat(0xffffff), [s * 0.165, 0.072, 0.09], head, { cast: false });
    mesh(cone(0.055, 0.17, 8), m, [s * 0.085, 0.2, -0.05], head, { r: [-0.15, 0, -s * 0.25] });
    mesh(sph(0.022, 6, 5), black, [s * 0.055, -0.01, 0.52], head);
  }
  mesh(cone(0.06, 0.2, 6), d, [0, 0.14, 0.06], head, { r: [2.3, 0, 0] });
  const tail = group(body, [0, 0.2, -0.82]);
  for (let i = 0; i < 7; i++) mesh(cone(0.075, 0.75, 7), d, [(i - 3) * 0.028, -0.34, -0.1 - (i % 2) * 0.05], tail, { r: [Math.PI + 0.3, 0, (i - 3) * 0.05] });
  if (saddled) {
    mesh(cyl(0.37, 0.37, 0.56, 18, true), lam(0xb8261c, { color: 0xb8261c, side: THREE.DoubleSide }), [0, 0.02, -0.04], body, { r: [Math.PI / 2, 0, 0], s: [1.04, 1, 0.94] });
    mesh(sph(0.26, 16, 10), lam(0x5a3014), [0, 0.34, -0.04], body, { s: [1, 0.35, 1.25] });
    for (const z of [0.2, -0.28]) mesh(sph(0.07, 10, 8), lam(0x3a1e0c), [0, 0.43, z], body);
    for (const s of [-1, 1]) { mesh(box(0.03, 0.5, 0.06), lam(0x3a1e0c), [s * 0.37, 0.02, 0.02], body); mesh(tor(0.075, 0.016, Math.PI * 2, 12), lam(0xc0c0c8), [s * 0.39, -0.27, 0.02], body, { r: [0, Math.PI / 2, 0] }); }
  }
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
    const up = group(body, [sx * 0.2, -0.12, sz * 0.52]);
    mesh(cyl(0.11, 0.065, 0.52, 10), m, [0, -0.24, 0], up);
    const kn = group(up, [0, -0.5, 0]);
    mesh(sph(0.07, 10, 8), m, [0, 0, 0], kn);
    mesh(cyl(0.06, 0.047, 0.48, 10), m, [0, -0.25, 0], kn);
    mesh(cyl(0.07, 0.09, 0.11, 10), hoof, [0, -0.52, 0.01], kn);
    return { up, kn };
  });
  g.tick = (t, { phase = 0, moving = false, gallop = false, rear = 0 } = {}) => {
    const off = gallop ? [0, 0.5, 3.1, 3.6] : [0, 3.14, 4.7, 1.57];
    legs.forEach((l, i) => {
      const a = moving ? Math.sin(phase + off[i]) : 0;
      l.up.rotation.x = a * (gallop ? 0.75 : 0.42);
      l.kn.rotation.x = moving ? Math.max(0, Math.cos(phase + off[i])) * (i < 2 ? 1.0 : 0.7) * (i < 2 ? 1 : -1) * 0.9 : 0;
      if (rear && i < 2) { l.up.rotation.x = -0.9 * rear + Math.sin(t * 14 + i * 2) * 0.35 * rear; l.kn.rotation.x = 1.5 * rear; }
      if (rear && i >= 2) l.up.rotation.x = 0.55 * rear;
    });
    all.position.set(0, moving && gallop ? Math.abs(Math.sin(phase)) * 0.14 : moving ? Math.abs(Math.sin(phase)) * 0.04 : 0, 0);
    all.rotation.x = -0.62 * rear; all.position.y += 0.42 * rear; all.position.z = -0.25 * rear;
    head.rotation.x = 0.95 + Math.sin(t * 2.3) * 0.07 + (moving ? Math.sin(phase * 2) * 0.05 : 0) - rear * 0.3;
    tail.rotation.x = 0.15 + (moving ? 0.5 : 0) + Math.sin(t * 2.7) * 0.12; tail.rotation.z = Math.sin(t * 1.9) * 0.18;
  };
  g.tick(0);
  return g;
}

export function makeDog(coat = 0xb8742e) {
  const g = new THREE.Group(), m = lam(coat), d = lam(0x6a3a16), w = lam(0xf0e2c8), black = lam(0x140c06);
  const all = group(g);
  mesh(sph(0.22, 18, 14), m, [0, 0.42, -0.02], all, { s: [0.85, 0.85, 1.55] });
  mesh(sph(0.19, 16, 12), w, [0, 0.4, 0.2], all, { s: [0.85, 0.95, 0.8] });
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
    const up = group(all, [sx * 0.11, 0.36, sz * 0.22]);
    mesh(cyl(0.05, 0.04, 0.36, 8), m, [0, -0.17, 0], up); mesh(sph(0.055, 8, 6), w, [0, -0.34, 0.02], up, { s: [1, 0.7, 1.3] });
    return up;
  });
  const neck = group(all, [0, 0.52, 0.26]);
  mesh(cyl(0.09, 0.12, 0.2, 12), m, [0, 0.07, 0.02], neck, { r: [0.5, 0, 0] });
  const head = group(neck, [0, 0.2, 0.1]);
  mesh(sph(0.15, 18, 14), m, [0, 0, 0], head);
  mesh(cyl(0.055, 0.09, 0.18, 12), w, [0, -0.02, 0.17], head, { r: [Math.PI / 2, 0, 0] });
  mesh(sph(0.035, 10, 8), black, [0, 0.015, 0.27], head);
  const jaw = group(head, [0, -0.07, 0.08]);
  mesh(box(0.08, 0.03, 0.17), w, [0, -0.015, 0.08], jaw); mesh(box(0.05, 0.012, 0.11), lam(0xc8404a), [0, 0.004, 0.08], jaw);
  for (const s of [-1, 1]) {
    mesh(sph(0.03, 8, 6), black, [s * 0.065, 0.04, 0.125], head); mesh(sph(0.009, 6, 4), glowMat(0xffffff), [s * 0.058, 0.052, 0.153], head, { cast: false });
    mesh(sph(0.075, 10, 8), d, [s * 0.13, 0.05, -0.03], head, { s: [0.45, 1.3, 0.85], r: [0, 0, s * 0.45] });
  }
  const tail = group(all, [0, 0.52, -0.33]);
  mesh(cyl(0.016, 0.045, 0.3, 8), m, [0, 0.13, -0.06], tail, { r: [-0.45, 0, 0] });
  g.tick = (t, { bark = false, phase } = {}) => {
    const b = bark ? Math.max(0, Math.sin(t * 17)) : 0;
    head.rotation.x = -0.45 * b - (bark ? 0.15 : 0) + Math.sin(t * 1.7) * 0.05; jaw.rotation.x = 0.1 + b * 0.65;
    all.position.y = b * 0.09; all.rotation.x = -b * 0.12;
    tail.rotation.z = Math.sin(t * (bark ? 16 : 6)) * 0.45;
    legs.forEach((l, i) => (l.rotation.x = phase === undefined ? 0 : Math.sin(phase + (i % 3 ? 3.14 : 0)) * 0.6));
  };
  return g;
}

function makeCow(coat, spot, seed) {
  const g = new THREE.Group(), m = lam(coat), d = lam(spot), horn = lam(0xf0e4c4), black = lam(0x140c06), r = rng(seed);
  mesh(sph(0.5, 20, 14), m, [0, 0.95, 0], g, { s: [0.8, 0.82, 1.5] });
  mesh(sph(0.26, 14, 10), m, [0, 1.38, 0.34], g, { s: [0.8, 0.9, 1] });
  for (let i = 0; i < 3; i++) mesh(sph(0.19, 12, 8), d, [(r() < 0.5 ? -1 : 1) * 0.3, 0.9 + r() * 0.3, (r() - 0.5) * 0.9], g, { s: [0.55, 1, 1.2] });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { mesh(cyl(0.1, 0.07, 0.62, 8), m, [sx * 0.25, 0.4, sz * 0.48], g); mesh(cyl(0.075, 0.09, 0.12, 8), black, [sx * 0.25, 0.07, sz * 0.48], g); }
  const head = group(g, [0, 1.12, 0.74]);
  mesh(sph(0.21, 16, 12), m, [0, 0, 0.08], head, { s: [0.85, 0.95, 1.05] });
  mesh(sph(0.15, 14, 10), lam(0xd8a890), [0, -0.11, 0.25], head, { s: [1, 0.75, 0.8] });
  for (const s of [-1, 1]) {
    mesh(sph(0.035, 8, 6), black, [s * 0.14, 0.04, 0.22], head);
    mesh(cone(0.05, 0.3, 8), horn, [s * 0.2, 0.2, 0.04], head, { r: [0, 0, -s * 0.9] });
    mesh(sph(0.1, 10, 8), m, [s * 0.25, 0.04, 0.0], head, { s: [1.4, 0.55, 0.5] });
  }
  mesh(cyl(0.025, 0.02, 0.7, 6), m, [0, 0.82, -0.78], g, { r: [0.25, 0, 0] }); mesh(sph(0.06, 8, 6), black, [0, 0.46, -0.86], g);
  g.head = head;
  return g;
}

// ================= utilería =================
export function makeFeltHat(color = 0x241a14, band = 0xd9a63c, brim = 0.52) {
  const g = new THREE.Group(), felt = lam(color);
  mesh(cyl(brim, brim + 0.02, 0.035, 34), felt, [0, 0, 0], g);
  mesh(tor(brim, 0.018), felt, [0, 0.012, 0], g, { r: [Math.PI / 2, 0, 0] });
  mesh(cyl(0.25, 0.31, 0.2, 28), felt, [0, 0.11, 0], g);
  mesh(sph(0.25, 22, 12), felt, [0, 0.2, 0], g, { s: [1, 0.55, 1] });
  mesh(cyl(0.305, 0.315, 0.06, 28, true), lam(band), [0, 0.06, 0], g);
  return g;
}
function silbonHat() {
  const g = new THREE.Group();
  const straw = lam(0xffffff, { map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#4a3820'; c.fillRect(0, 0, w, h); const r = rng(8); for (let i = 0; i < 700; i++) { c.strokeStyle = ['#2a1e10', '#6a5230', '#3a2c18'][(r() * 3) | 0]; c.lineWidth = 2; const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 26, y + (r() - 0.5) * 8); c.stroke(); } }) });
  mesh(cyl(0.86, 0.92, 0.045, 36), straw, [0, 0, 0], g);
  mesh(cyl(0.2, 0.36, 0.42, 24), straw, [0, 0.21, 0], g);
  mesh(sph(0.2, 16, 10), straw, [0, 0.42, 0], g, { s: [1, 0.6, 1] });
  mesh(cyl(0.34, 0.365, 0.08, 24, true), lam(0x1a0e08), [0, 0.07, 0], g);
  const r = rng(13);
  for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.283; mesh(cone(0.02, 0.14 + r() * 0.18, 5), straw, [Math.cos(a) * 0.93, -0.05, Math.sin(a) * 0.93], g, { r: [Math.PI + Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6] }); }
  return g;
}
export function makeBone(len = 0.42) {
  const g = new THREE.Group(), m = lam(0xf2e8cc, { color: 0xf2e8cc, emissive: 0x2a2618 });
  mesh(cyl(0.032, 0.032, len, 10), m, [0, 0, 0], g, { r: [0, 0, Math.PI / 2] });
  for (const s of [-1, 1]) for (const q of [-1, 1]) mesh(sph(0.052, 10, 8), m, [s * len / 2, 0, q * 0.035], g);
  return g;
}
export function makeSack() {
  const g = new THREE.Group();
  const burlap = lam(0xffffff, { map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#9a7a48'; c.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 6) { c.fillStyle = 'rgba(60,40,14,.35)'; c.fillRect(i, 0, 2, h); c.fillRect(0, i, w, 2); } grain(c, w, h, 900, ['rgba(40,20,0,.3)', 'rgba(255,230,180,.18)'], 5); }) });
  mesh(sph(0.34, 22, 16), burlap, [0, 0, 0], g, { s: [1, 1.15, 0.92] });
  mesh(sph(0.24, 16, 12), burlap, [0.12, -0.2, 0.08], g); mesh(sph(0.22, 16, 12), burlap, [-0.14, -0.17, -0.05], g); mesh(sph(0.18, 14, 10), burlap, [0.08, 0.12, 0.16], g);
  mesh(cyl(0.07, 0.17, 0.2, 14), burlap, [0, 0.42, 0], g);
  mesh(tor(0.08, 0.022), lam(0x4a2a10), [0, 0.47, 0], g, { r: [Math.PI / 2, 0, 0] });
  mesh(cone(0.13, 0.17, 12), burlap, [0, 0.58, 0], g, { r: [Math.PI, 0, 0] });
  [[0.08, 0.6, 0.0, 1.0], [-0.09, 0.57, 0.04, 2.2], [0.31, 0.12, 0.08, 0.5]].forEach(([x, y, z, a]) => { const b = makeBone(0.3); b.position.set(x, y, z); b.rotation.z = a; g.add(b); });
  return g;
}
function makeHarp() {
  const g = new THREE.Group(), wood = lam(0xffffff, { map: P.woodTex('#b8722c', '#6a3a10', 1, 1, 31) }), dk = lam(0x5a2e0c), str = glowMat(0xf4ecd0);
  const a = new THREE.Vector3(0, 0.12, 0.34), b = new THREE.Vector3(0, 1.42, -0.2), top = new THREE.Vector3(0, 1.55, 0.42), foot = new THREE.Vector3(0, 0.05, 0.42);
  const bar = (p, q, r0, r1, mat) => { const d = q.clone().sub(p), m = mesh(new THREE.CylinderGeometry(r1, r0, d.length(), 8), mat, null, g); m.position.copy(p).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
  bar(a, b, 0.14, 0.055, wood);
  bar(foot, top, 0.04, 0.035, dk);
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([b, new THREE.Vector3(0, 1.36, 0.02), new THREE.Vector3(0, 1.44, 0.24), top]), 20, 0.038, 8), wood, null, g);
  for (let i = 1; i < 14; i++) { const u = i / 14, p = a.clone().lerp(b, u), q = new THREE.Vector3(0, 1.4 + 0.08 * u * u, -0.2 + 0.62 * (1 - u)); bar(p, new THREE.Vector3(0, q.y, p.z + (q.z - p.z) * 0.06), 0.004, 0.004, str); }
  return g;
}
function makeCuatro() {
  const g = new THREE.Group(), wood = lam(0xffffff, { map: P.woodTex('#d8983c', '#8a5416', 1, 1, 33) }), dk = lam(0x4a2408);
  mesh(sph(0.19, 20, 14), wood, [0, -0.05, 0], g, { s: [1, 1.05, 0.36] }); mesh(sph(0.14, 18, 12), wood, [0, 0.16, 0], g, { s: [1, 1, 0.45] });
  mesh(cyl(0.05, 0.05, 0.02, 14), dk, [0, 0.02, 0.07], g, { r: [Math.PI / 2, 0, 0] });
  mesh(box(0.06, 0.4, 0.035), dk, [0, 0.45, 0.02], g); mesh(box(0.1, 0.1, 0.03), dk, [0, 0.68, 0.02], g);
  for (let i = -1.5; i <= 1.5; i++) mesh(box(0.003, 0.66, 0.003), glowMat(0xf0e8d0), [i * 0.014, 0.26, 0.085], g, { cast: false });
  return g;
}
function makeMaraca(c) {
  const g = new THREE.Group();
  mesh(sph(0.1, 14, 10), lam(c), [0, 0.14, 0], g, { s: [1, 1.15, 1] }); mesh(tor(0.098, 0.012), lam(0xf4e8c0), [0, 0.14, 0], g, { r: [Math.PI / 2, 0, 0] });
  mesh(cyl(0.022, 0.022, 0.18, 8), lam(0x5a3010), [0, -0.01, 0], g);
  return g;
}
export function makeCandle() {
  const g = new THREE.Group();
  mesh(cyl(0.05, 0.055, 0.26, 12), lam(0xf4ecd8), [0, 0.13, 0], g);
  mesh(cyl(0.11, 0.12, 0.04, 14), lam(0x8a6a2a), [0, 0, 0], g);
  const flame = group(g, [0, 0.32, 0]);
  mesh(sph(0.035, 10, 8), glowMat(0xffd870), [0, 0, 0], flame, { s: [1, 2, 1], cast: false });
  sprite(dotTex(), 0xffa030, 0.75, 0.75, flame, true);
  g.flame = flame;
  return g;
}

// molino de viento del hato
function makeWindmill(still, scene, x, z) {
  const iron = lam(0x7a7e88), rust = lam(0x9a5a30);
  const H = 7.4;
  const bar = (p, q, r, mat = iron) => { const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q), d = B.clone().sub(A), m = mesh(new THREE.CylinderGeometry(r, r, d.length(), 6), mat, null, still); m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
  const corner = (k, y) => { const s = 1.3 - (y / H) * 1.05; return [x + (k & 1 ? s : -s), y, z + (k & 2 ? s : -s)]; };
  for (let k = 0; k < 4; k++) bar(corner(k, 0), corner(k, H), 0.075);
  for (let y = 0; y < H - 0.1; y += 1.85) for (const [a, b] of [[0, 1], [1, 3], [3, 2], [2, 0]]) { bar(corner(a, y), corner(b, y + 1.85), 0.028); bar(corner(a, y + 1.85), corner(b, y + 1.85), 0.028); }
  mesh(cyl(0.9, 1.05, 0.8, 18), lam(0x8a9098), [x + 2.4, 0.4, z + 0.6], still);
  const hub = group(scene, [x, H + 0.3, z + 0.45]);
  mesh(cyl(0.16, 0.16, 0.3, 12), rust, [0, 0, 0], hub, { r: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283, blade = group(hub); blade.rotation.z = a; mesh(box(0.3, 1.15, 0.03), iron, [0, 0.9, 0], blade, { r: [0, 0.45, 0] }); }
  mesh(tor(1.42, 0.02), rust, [0, 0, 0], hub);
  bar([x, H + 0.3, z + 0.4], [x, H + 0.3, z - 1.7], 0.035);
  mesh(box(0.04, 0.85, 1.0), rust, [x, H + 0.3, z - 2.0], still);
  return hub;
}

// casa grande del hato: paredes encaladas, zócalo, corredor y techo de palma a cuatro aguas
function casaGrande(still, scene, z0) {
  const wall = lam(0xf2ead6), zoc = lam(0x2a7a86), wood = lam(0xffffff, { map: P.woodTex('#7a4a26', '#3a2008', 1, 1, 12) }), floor = lam(0xb88a5a, { color: 0xb88a5a, map: groundTex('#c89a6a', ['#a87a4a', '#dcb488'], 6, 3, 23) });
  const thatch = lam(0xffffff, { map: P.thatchTex(), side: THREE.DoubleSide });
  const g = group(still, [0, 0, z0]);
  mesh(box(15.2, 0.24, 9.4), floor, [0, 0.12, 0.2], g);
  const W = 11, D = 4.2, H = 3.1;
  const glow = glowMat(0x241a12);
  mesh(box(W, H, 0.2), wall, [0, H / 2 + 0.24, -D / 2], g);
  for (const s of [-1, 1]) {
    mesh(box(0.2, H, D), wall, [s * W / 2, H / 2 + 0.24, 0], g);
    mesh(box(W / 2 - 0.75, H, 0.2), wall, [s * (W / 4 + 0.375), H / 2 + 0.24, D / 2], g);
    mesh(box(W / 2 - 0.73, 0.9, 0.23), zoc, [s * (W / 4 + 0.375), 0.69, D / 2], g);
    mesh(box(0.23, 0.9, D + 0.04), zoc, [s * W / 2, 0.69, 0], g);
    for (const wx of [2.2, 4.3]) {
      mesh(box(0.95, 0.95, 0.05), glow, [s * wx, 1.95, D / 2 + 0.11], g, { cast: false });
      for (let i = -2; i <= 2; i++) mesh(box(0.045, 1.0, 0.05), wood, [s * wx + i * 0.19, 1.95, D / 2 + 0.17], g);
      mesh(box(1.15, 0.09, 0.14), wood, [s * wx, 2.48, D / 2 + 0.15], g); mesh(box(1.15, 0.09, 0.14), wood, [s * wx, 1.42, D / 2 + 0.15], g);
    }
  }
  mesh(box(1.5, H - 2.4, 0.2), wall, [0, 2.4 + (H - 2.4) / 2 + 0.24, D / 2], g);
  mesh(box(1.7, 0.14, 0.3), wood, [0, 2.66, D / 2], g);
  const inside = glowMat(0x1a0f08);
  mesh(new THREE.PlaneGeometry(1.8, 2.4), inside, [0, 1.44, D / 2 - 0.4], g, { cast: false, receive: false });
  // puerta (queda fuera del horneado para poder abrirla)
  const hinge = group(scene, [-0.73, 0.24, z0 + D / 2 + 0.06]);
  mesh(box(1.46, 2.34, 0.09), wood, [0.73, 1.17, 0], hinge); mesh(sph(0.055, 10, 8), lam(0xd9a63c), [1.28, 1.1, 0.08], hinge);
  for (const x of [-7.2, -4.4, -1.55, 1.55, 4.4, 7.2]) for (const pz of [4.6, -4.2]) mesh(cyl(0.11, 0.13, 2.95, 10), wood, [x, 1.7, pz], g);
  for (const s of [-1, 1]) { mesh(box(4.8, 0.09, 0.09), wood, [s * 4.8, 1.12, 4.6], g); for (let x = 2.8; x < 7.2; x += 0.45) mesh(box(0.06, 0.85, 0.06), wood, [s * x, 0.68, 4.6], g); }
  const rise = 2.0, run = 5.2, len = Math.hypot(rise, run), a = Math.atan2(rise, run), y0 = 3.08;
  for (const s of [-1, 1]) mesh(box(16.2, 0.16, len), thatch, [0, y0 + rise / 2, 0.2 + s * run / 2], g, { r: [s * a, 0, 0] });
  mesh(cyl(0.16, 0.16, 16.3, 10), lam(0x6f5122), [0, y0 + rise + 0.05, 0.2], g, { r: [0, 0, Math.PI / 2] });
  const tri = new THREE.Shape([new THREE.Vector2(-run + 0.7, 0), new THREE.Vector2(run - 0.7, 0), new THREE.Vector2(0, rise * 0.86)]);
  for (const s of [-1, 1]) mesh(new THREE.ShapeGeometry(tri), lam(0x9a7a4a, { color: 0x9a7a4a, side: THREE.DoubleSide }), [s * 7.9, y0 + 0.02, 0.2], g, { r: [0, Math.PI / 2, 0] });
  return { glow, hinge, inside };
}

// caney abierto de la parranda
function caney(still, scene, x, z) {
  const wood = lam(0x6a4020), thatch = lam(0xffffff, { map: P.thatchTex(), side: THREE.DoubleSide });
  const g = group(still, [x, 0, z]);
  mesh(box(11.4, 0.16, 7.4), lam(0xc89a68), [0, 0.08, 0], g);
  for (const px of [-5.3, -3.7, 3.7, 5.3]) for (const pz of [-3.3, 3.3]) mesh(cyl(0.14, 0.17, 3.5, 9), wood, [px, 1.85, pz], g);
  const rise = 2.1, run = 4.2, len = Math.hypot(rise, run), a = Math.atan2(rise, run);
  for (const s of [-1, 1]) mesh(box(12.4, 0.16, len), thatch, [0, 3.55 + rise / 2, s * run / 2], g, { r: [s * a, 0, 0] });
  mesh(cyl(0.16, 0.16, 12.5, 10), lam(0x6f5122), [0, 3.6 + rise, 0], g, { r: [0, 0, Math.PI / 2] });
  for (const s of [-1, 1]) mesh(box(3.4, 0.14, 0.5), wood, [s * 3.3, 0.55, -2.7], g);
  const bulbs = [], halos = [], cols = [0xffd060, 0xff7a40, 0x8ae070, 0xff6a9a, 0x70c8ff];
  for (let i = 0; i < 24; i++) {
    const u = i / 23, px = x - 5.3 + u * 10.6, py = 3.3 - Math.sin((u * 3 % 1) * Math.PI) * 0.35;
    const m = glowMat(cols[i % 5]); bulbs.push([m, cols[i % 5]]);
    mesh(sph(0.085, 8, 6), m, [px, py, z + 3.38], scene, { cast: false });
    if (i % 3 === 1) { const h = sprite(dotTex(), 0xffb050, 0.55, 1.5, scene, true); h.position.set(px, py, z + 3.4); halos.push(h); }
  }
  return { bulbs, halos };
}

function corral(still, x, z, w, d) {
  const wood = lam(0x7a5430);
  const side = (x0, z0, x1, z1) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 1.6), ry = Math.atan2(-(z1 - z0), x1 - x0);
    for (let i = 0; i <= n; i++) mesh(cyl(0.09, 0.11, 1.45, 8), wood, [x0 + ((x1 - x0) * i) / n, 0.7, z0 + ((z1 - z0) * i) / n], still);
    for (const y of [0.55, 0.95, 1.3]) mesh(box(L, 0.09, 0.07), wood, [(x0 + x1) / 2, y, (z0 + z1) / 2], still, { r: [0, ry, 0] });
  };
  side(x - w / 2, z - d / 2, x + w / 2, z - d / 2); side(x - w / 2, z + d / 2, x + w / 2 - 3, z + d / 2); side(x - w / 2, z - d / 2, x - w / 2, z + d / 2); side(x + w / 2, z - d / 2, x + w / 2, z + d / 2);
}

// ================= muñecos =================
const skins = ['#b9784a', '#a86a40', '#c48656', '#9a5e38'];
const plain = (a, b) => cloth(a, b, 'plain');
export function withHat(d, hat) { hat.position.set(0, 0.29, -0.06); hat.rotation.x = -0.22; d.head.add(hat); d.hat = hat; return d; }

export function ramiroDoll() {
  return withHat(makeDoll({ skin: skins[0], shirt: cloth('#c8302a', '#ffe0c0', 'plaid'), pants: plain('#2a4a7a', '#1a2a4a'), hair: '#180e08', scale: 1.04, seed: 4, bare: true, shoe: skins[0] }), makeFeltHat(0x241a14, 0xd9a63c));
}
export function papaDoll() {
  return withHat(makeDoll({ skin: skins[1], shirt: cloth('#2a6a9a', '#cfe8ff', 'stripes'), pants: plain('#b8a070', '#7a6840'), hair: '#77706a', mustache: true, wrinkles: true, browColor: '#6a645c', scale: 1.08, seed: 21, shoe: '#4a2a14' }), makeFeltHat(0xd8c8a0, 0x5a2a14, 0.5));
}
export function abuelaDoll() {
  return makeDoll({ skin: skins[2], shirt: cloth('#6a2a7a', '#f0d0ff', 'dots'), skirt: cloth('#4a2060', '#c8a0e0', 'plain'), shawl: cloth('#2a2a3a', '#8a8aa0', 'plaid'), hair: '#d8d4cc', hairStyle: 'bun', wrinkles: true, browColor: '#cfc8c0', buttons: false, scale: 0.9, seed: 31, shoe: '#2a1a10' });
}
export function silbonDoll() {
  const d = makeDoll({ skin: '#8b8c76', shirt: cloth('#2c241e', '#4c3c2c', 'plaid'), pants: cloth('#1c1814', '#3a2e22', 'stripes'), hair: '#0e0a08', hairStyle: 'none', glow: true, bare: true, shoe: '#5a5848', buttons: false, browColor: '#14100c', seed: 41, scale: 1 });
  const hat = silbonHat(); hat.position.set(0, 0.262, 0.02); hat.rotation.x = 0.13; d.head.add(hat); d.hat = hat;
  const sack = makeSack(); sack.position.set(0.3, 0.5, -0.3); d.torso.add(sack); d.sack = sack;
  d.tall = (w = 1.42, h = 2.55) => { d.root.scale.set(w, h, w); d.head.scale.set(1, Math.min(1, (w / h) * 1.08), 1); sack.scale.set(1.08, (w / h) * 1.15, 1.08); };
  d.tall();
  return d;
}
export function otroDoll() { return makeDoll({ skin: skins[3], shirt: plain('#d8d0bc', '#a89c80'), pants: plain('#5a3a22', '#2a1a0c'), hair: '#100a06', bare: true, shoe: skins[3], seed: 51, scale: 1.02 }); }
export function abueloDoll() { return makeDoll({ skin: skins[3], shirt: plain('#22222a', '#444'), pants: plain('#8a7a5a', '#5a4a32'), hair: '#e8e4da', mustache: true, wrinkles: true, browColor: '#e8e4da', bare: true, shoe: skins[3], seed: 61, scale: 1.12 }); }
export function villagerDolls() {
  const list = [
    { skin: skins[1], shirt: cloth('#1f8a78', '#d8fff0', 'stripes'), pants: plain('#3a3a4a', '#222'), hat: 0x6a4a2a },
    { skin: skins[2], shirt: cloth('#e8588a', '#ffe0f0', 'dots'), skirt: cloth('#f2b21c', '#fff0b0', 'plaid'), hairStyle: 'braids' },
    { skin: skins[0], shirt: cloth('#e8e2d0', '#b8a880', 'plain'), pants: plain('#2a3a2a', '#111'), hat: 0xd8c8a0 },
    { skin: skins[3], shirt: cloth('#3a9a4a', '#e0ffd0', 'dots'), skirt: cloth('#c8362a', '#ffd8a0', 'stripes'), hairStyle: 'braids' },
    { skin: skins[1], shirt: cloth('#8a5ac8', '#eee0ff', 'plaid'), pants: plain('#4a3a22', '#2a1c0c'), hat: 0x241a14 },
    { skin: skins[2], shirt: cloth('#f07a28', '#ffe6b0', 'plaid'), pants: plain('#22304a', '#101828'), hat: 0xd8c8a0, scale: 0.98 },
    { skin: skins[0], shirt: cloth('#2a8ad8', '#e8f6ff', 'dots'), skirt: cloth('#2a8ad8', '#e8f6ff', 'dots'), hairStyle: 'puffs', scale: 0.72 },
    { skin: skins[3], shirt: cloth('#d8d040', '#5a5a10', 'stripes'), pants: plain('#3a2a5a', '#1a1030'), scale: 0.74 },
  ];
  return list.map((o, i) => { const d = makeDoll({ hair: '#160e08', bare: !o.skirt, shoe: '#4a2a14', scale: 1.0, seed: 70 + i * 3, ...o, hat: null }); if (o.hat) withHat(d, makeFeltHat(o.hat, 0x8a2a1a, 0.5)); return d; });
}
function cast(names) {
  const make = { ram: ramiroDoll, papa: papaDoll, abu: abuelaDoll, sil: silbonDoll, otro: otroDoll, abuelo: abueloDoll };
  const c = {}; for (const k of names) c[k] = make[k]();
  return c;
}

const hideAll = (all, pr) => {
  all.forEach((d) => { d.root.visible = false; d.body.rotation.set(0, 0, 0); if (d.hat) d.hat.visible = true; if (d.sack) d.sack.visible = true; });
  for (const k in pr) { const o = pr[k]; if (Array.isArray(o)) o.forEach((x) => (x.visible = false)); else o.visible = false; }
};

function propKit(scene) {
  const pr = {}, add = (k, o) => { pr[k] = o; scene.add(o); return o; };
  add('horse', makeHorse(0x8a4a22)); add('horse2', makeHorse(0xd8c8a8, 0x6a5a40)); add('horse3', makeHorse(0x2a1c14, 0x100a06));
  add('dog', makeDog());
  add('oldhat', makeFeltHat(0xd8c8a0, 0x5a2a14, 0.5));
  add('sack', makeSack()); add('candle', makeCandle()); add('harp', makeHarp()); add('cuatro', makeCuatro());
  pr.maraca = [add('m0', makeMaraca(0xc8402a)), add('m1', makeMaraca(0x2a8a5a))];
  pr.bones = Array.from({ length: 10 }, (_, i) => add('b' + i, makeBone(0.5)));
  pr.torch = Array.from({ length: 4 }, (_, i) => add('to' + i, P.makeTorch()));
  const whip = group(); const wm = lam(0x3a1e0a);
  mesh(cyl(0.028, 0.034, 0.36, 8), wm, [0, 0.14, 0], whip);
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.32, 0), new THREE.Vector3(0.12, 0.62, 0.05), new THREE.Vector3(0.5, 0.45, 0.12), new THREE.Vector3(0.62, -0.1, 0.1), new THREE.Vector3(0.95, -0.35, 0.05)]), 30, 0.017, 6), wm, null, whip);
  add('whip', whip);
  pr.notes = motes({ n: 34, box: [-0.9, 0, -0.6, 0.9, 2.2, 0.6], size: 0.17, color: 0xfff0a0, opacity: 0.95, seed: 71 }); scene.add(pr.notes);
  pr.tears = motes({ n: 16, box: [-0.2, -0.45, 0, 0.2, 0.05, 0.1], size: 0.055, color: 0xbfe4ff, opacity: 1, additive: false, seed: 74 }); scene.add(pr.tears);
  pr.kick = motes({ n: 110, box: [-1.5, 0, -0.8, 1.5, 1.0, 0.8], size: 0.19, color: 0xd8b078, opacity: 0.55, additive: false, seed: 75 }); scene.add(pr.kick);
  return pr;
}

// matas secas que ruedan con el viento (una maraña de ramitas)
function twigBall(seed) {
  const r = rng(seed), list = [], up = new THREE.Vector3(0, 1, 0);
  const rand = () => new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
  for (let i = 0; i < 90; i++) {
    const a = rand().multiplyScalar(0.35 + r() * 0.65), b = a.clone().addScaledVector(rand(), 0.35 + r() * 0.5).clampLength(0, 1);
    const d = b.clone().sub(a), g = new THREE.CylinderGeometry(0.008, 0.022, d.length(), 3);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize())).translate(...a.addScaledVector(d, 0.5).toArray());
    list.push(g);
  }
  return mergeGeometries(list);
}
function tumbleweeds(scene, n, area, seed) {
  const r = rng(seed), list = [], m = lam(0x8a6a34), geo = [twigBall(seed + 1), twigBall(seed + 2)];
  for (let i = 0; i < n; i++) { const s = 0.2 + r() * 0.26, o = mesh(geo[i % 2], m, null, scene, { cast: false }); o.scale.setScalar(s); list.push({ o, s, x: r() * area[0], z: area[1] + r() * (area[2] - area[1]), v: 2.2 + r() * 2.4 }); }
  return (t) => list.forEach((w) => { const x = ((w.x + t * w.v) % area[0]) - area[0] / 2; w.o.position.set(x, w.s * 0.8 + Math.abs(Math.sin(t * w.v * 1.1 + w.x)) * 0.3, w.z + Math.sin(t * 0.8 + w.x) * 0.6); w.o.rotation.set(t * 0.7, 0, -x / w.s * 0.35); });
}
function herons(scene, n, center, seed) {
  const r = rng(seed), w = lam(0xf8f8f0, { color: 0xf8f8f0, emissive: 0x30302c, side: THREE.DoubleSide }), list = [];
  for (let i = 0; i < n; i++) {
    const g = group(scene);
    mesh(sph(0.16, 10, 8), w, [0, 0, 0], g, { s: [0.7, 0.7, 1.9], cast: false }); mesh(cyl(0.025, 0.035, 0.34, 6), w, [0, 0.06, 0.38], g, { r: [1.3, 0, 0], cast: false }); mesh(cone(0.03, 0.2, 6), lam(0xe8a020), [0, 0.09, 0.62], g, { r: [Math.PI / 2, 0, 0], cast: false });
    const wings = [-1, 1].map((s) => { const k = group(g); mesh(new THREE.PlaneGeometry(0.75, 0.28), w, [s * 0.42, 0, 0], k, { r: [-Math.PI / 2, 0, 0], cast: false }); return [k, s]; });
    list.push({ g, wings, a: r() * 6.28, R: 6 + r() * 14, h: r() * 4, ph: r() * 6, v: 0.11 + r() * 0.08 });
  }
  return (t, on) => list.forEach((b) => { b.g.visible = on; const a = b.a + t * b.v; b.g.position.set(center[0] + Math.cos(a) * b.R * 1.6, center[1] + b.h + Math.sin(t * 0.7 + b.ph) * 0.4, center[2] + Math.sin(a) * b.R * 0.6); b.g.rotation.y = -a; b.wings.forEach(([k, s]) => (k.rotation.z = s * Math.sin(t * 6 + b.ph) * 0.55)); });
}

// ================= EL HATO =================
export function hatoScene() {
  const scene = new THREE.Scene();
  const rig = outdoorRig(scene);
  const still = new THREE.Group(), r = rng(61);
  const water = makeWater(700, 9.6); water.mesh.position.set(0, -0.28, -27); scene.add(water.mesh);
  // suelo de sabana (con la zanja del caño), patio y calles de tierra
  const sabT = dryTex('#a89252', ['#8a7a3a', '#c4b06a', '#6a6a2a', '#b8884a'], 40, 34, 17, 9);
  const sabT2 = dryTex('#a89252', ['#8a7a3a', '#c4b06a', '#6a6a2a', '#b8884a'], 40, 34, 17, 9);
  mesh(new THREE.PlaneGeometry(700, 172), lam(0xffffff, { map: sabT }), [0, 0, 63.8], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  mesh(new THREE.PlaneGeometry(700, 320), lam(0xffffff, { map: sabT2 }), [0, 0, -191.8], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  const bank = lam(0x7a5a38);
  for (const [z, a] of [[-22.7, 0.5], [-31.3, -0.5]]) mesh(box(700, 0.08, 1.4), bank, [0, -0.3, z], scene, { r: [a, 0, 0], cast: false });
  const patio = lam(0xffffff, { map: dryTex('#c49c6c', ['#a88050', '#dcbc8c', '#8a6a40'], 70, 5, 4, 5) });
  mesh(new THREE.CircleGeometry(13, 48), patio, [0, 0.012, 1], scene, { r: [-Math.PI / 2, 0, 0], s: [1.15, 0.78, 1], cast: false });
  const road = lam(0xffffff, { map: dryTex('#bc9462', ['#9a7446', '#d8b884'], 30, 2, 14, 17) });
  mesh(new THREE.PlaneGeometry(4.6, 62), road, [0, 0.016, 40], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  mesh(new THREE.PlaneGeometry(76, 3.4), road, [0, 0.02, 13.6], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  mesh(new THREE.PlaneGeometry(2.6, 19), road, [9.4, 0.018, -12.8], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  mesh(new THREE.PlaneGeometry(2.6, 5), road, [9.4, 0.018, -34], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  // puente sobre el caño
  const plank = lam(0xffffff, { map: P.woodTex('#97683c', '#3a2410', 1, 1, 12) }), pole = lam(0x4a3018);
  for (let i = 0; i < 26; i++) { const u = i / 25, z = -21.9 - u * 10.2; mesh(box(2.6, 0.1, 0.37), plank, [9.4, 0.06 + Math.sin(u * Math.PI) * 0.34, z], still); }
  for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) { const u = i / 6; mesh(cyl(0.07, 0.08, 1.5, 7), pole, [9.4 + s * 1.35, 0.3 + Math.sin(u * Math.PI) * 0.34, -21.9 - u * 10.2], still); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const u0 = i / 6, u1 = (i + 1) / 6, y0 = Math.sin(u0 * Math.PI) * 0.34, y1 = Math.sin(u1 * Math.PI) * 0.34; mesh(box(0.08, 0.08, 1.74), pole, [9.4 + s * 1.35, 1.02 + (y0 + y1) / 2, -21.9 - (u0 + u1) * 5.1], still, { r: [Math.atan2(y1 - y0, 1.7), 0, 0] }); }

  const casa = casaGrande(still, scene, -7.4);
  // caserío a lo largo de la calle
  const walls = ['#e8b04a', '#d86a5a', '#4fb0b8', '#7ab060', '#e8d0a0', '#78a8d0', '#c88ac0', '#f0e8d8'];
  const trims = [0x2a5a8a, 0xf2e2b0, 0x9a3a2a, 0xf2e2b0, 0x2a6a5a, 0xf2e2b0, 0x3a4a8a, 0x2a7a86];
  const houses = []; let hn = 0;
  const house = (x, z, ry) => { const k = hn++ % walls.length; houses.push(P.makeHouse(still, x, z, ry, { wall: walls[k], trim: trims[k] })); };
  for (const [z, i] of [[20.5, 0], [28, 1], [35.5, 2], [43, 3]]) { house(-7.6 - (i % 2) * 0.6, z, Math.PI / 2); house(7.6 + (i % 2) * 0.6, z + 0.5, -Math.PI / 2); }
  for (const [x, z, a] of [[-17, 8, 0.5], [17.5, 8.4, -0.5], [-27, 9, 0.2], [27.5, 9.5, -0.2], [-17, 21, 1.3], [17, 22, -1.3], [-19, -15, 0.3], [-28, -6, 0.9], [27, -4, -0.9]]) house(x, z, a);
  // capilla
  const chapel = group(still, [19, 0, -15]); chapel.rotation.y = -0.35;
  const white = lam(0xf4efe2), red = lam(0xb03a2a), wood = lam(0x5a3a1c);
  mesh(box(4.6, 3.2, 5.0), white, [0, 1.6, 0], chapel);
  for (const s of [-1, 1]) mesh(box(3.0, 0.18, 5.6), red, [s * 1.2, 3.85, 0], chapel, { r: [0, 0, -s * 0.6] });
  mesh(box(1.5, 5.6, 1.5), white, [0, 2.8, 2.4], chapel);
  mesh(new THREE.ConeGeometry(1.28, 1.4, 4), red, [0, 6.3, 2.4], chapel, { r: [0, Math.PI / 4, 0] });
  mesh(box(0.13, 1.0, 0.13), wood, [0, 7.5, 2.4], chapel); mesh(box(0.55, 0.13, 0.13), wood, [0, 7.65, 2.4], chapel);
  mesh(box(1.0, 1.9, 0.12), wood, [0, 0.95, 3.18], chapel); mesh(box(0.6, 0.8, 0.1), wood, [0, 4.3, 3.18], chapel);
  const party = caney(still, scene, 9.4, -40);
  corral(still, -15.5, -2, 12, 11);
  const hub = makeWindmill(still, scene, -10.5, -18.5);
  // botalón y atadero de caballos
  mesh(cyl(0.16, 0.2, 2.0, 10), pole, [-5.2, 1.0, 5.6], still);
  mesh(box(4.4, 0.13, 0.13), pole, [12.2, 1.05, -1.0], still); for (const x of [10.1, 12.2, 14.3]) mesh(cyl(0.08, 0.09, 1.1, 8), pole, [x, 0.55, -1.0], still);
  // faroles, ropa tendida, tinajas y leña
  const halos = [], bulb = glowMat(0xffd080);
  for (const [x, z] of [[-6.6, 2.6], [6.6, 2.6], [2.9, 16.4], [-2.9, 24], [2.9, 32], [-2.9, 40], [-14, 15.6], [14, 15.6], [7.6, -20.6], [11.2, -33], [-23, 15.6], [23, 15.6]]) {
    mesh(cyl(0.06, 0.08, 2.9, 7), pole, [x, 1.45, z], still);
    mesh(sph(0.16, 10, 8), bulb, [x, 3.0, z], scene, { cast: false });
    const h = sprite(dotTex(), 0xffa840, 0.65, 2.2, scene, true); h.position.set(x, 3.0, z); halos.push(h);
  }
  const clothes = [];
  [['#e8582a', -24.2], ['#2a8ad8', -23.3], ['#f6bc1c', -22.4], ['#f0ece0', -21.5]].forEach(([col, x]) => clothes.push(mesh(box(0.66, 0.85, 0.05), lam(col), [x, 1.45, 3.4], scene)));
  mesh(box(4.6, 0.03, 0.03), pole, [-22.8, 1.9, 3.4], still); for (const x of [-25.1, -20.5]) mesh(cyl(0.05, 0.06, 1.95, 7), pole, [x, 0.95, 3.4], still);
  for (const [x, z] of [[-6.2, -3.2], [6.4, -3.2], [-7.6, -2.6]]) { mesh(sph(0.42, 18, 14), lam(0xa85a2a), [x, 0.42, z], still); mesh(cyl(0.17, 0.22, 0.2, 14), lam(0x8a4620), [x, 0.86, z], still); }
  for (let i = 0; i < 14; i++) mesh(cyl(0.11, 0.11, 1.2, 8), lam(i % 2 ? 0x8a6238 : 0x6a4826), [-12.4 + (i % 5) * 0.24, 0.12 + ((i / 5) | 0) * 0.2, 6.2], still, { r: [Math.PI / 2, 0, 0] });
  // vegetación: monte de galería, morichales, matas y pasto seco
  const fl = makeFlora(scene), mo = makeMoriches(scene);
  for (let i = 0; i < 64; i++) { const x = (r() - 0.5) * 130, z = i % 2 ? -20.5 - r() * 2 : -33.5 - r() * 3; if (x > 1 && x < 19) continue; mo.add(x, z, 0.8 + r() * 0.4); }
  for (const [x, z, s] of [[-31, 15, 1], [32, 20, 1.1], [-13, 30, 0.9], [14, 36, 1], [-24, -16, 1.1], [25, -18, 0.95], [1.5, -34.5, 1], [18, -36, 1.05], [-4, -36, 1.2]]) mo.add(x, z, s);
  for (let i = 0; i < 40; i++) mo.add((r() - 0.5) * 240, -55 - r() * 90, 1 + r() * 0.6);
  mo.build();
  for (let i = 0; i < 90; i++) { const x = (r() - 0.5) * 260, z = -90 - r() * 80; fl.tree(x, z, 1.2 + r() * 1.3); }
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, x = s * (34 + r() * 60), z = -16 + r() * 80; fl.tree(x, z, 0.9 + r() * 0.9); fl.bush(x - s * 2, z + 1, 0.9 + r()); }
  for (let i = 0; i < 110; i++) { const x = (r() - 0.5) * 130, z = i % 3 ? -21.5 - r() * 1.4 : -32.4 - r() * 1.6; if (x > 6.8 && x < 12) continue; fl.bush(x, z, 0.35 + r() * 0.55); }
  for (let i = 0; i < 70; i++) { const x = (r() - 0.5) * 110, z = -48 + r() * 100; if (Math.abs(x) < 33 && z > -36 && z < 52) continue; fl.bush(x, z, 0.4 + r() * 0.6, 0x8a8a34); }
  fl.grass(-60, -20, -22, 56, 1500, 0, 0xc2a654); fl.grass(22, -20, 60, 56, 1500, 0, 0xc2a654);
  fl.grass(-22, -20, -2, -13, 320, 0, 0xc2a654); fl.grass(-60, -62, 60, -45, 800, 0, 0xc2a654);
  for (let i = 0; i < 110; i++) { const x = (r() - 0.5) * 100; if (x > 6.5 && x < 12.3) continue; fl.reed(x, i % 2 ? -22.9 - r() * 0.7 : -31.1 + r() * 0.7, 0.6 + r() * 0.5); }
  fl.build();
  for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 70, z = -2 + r() * 40; if (Math.abs(x) < 14) continue; const s = P.makeRock(300 + i, 0.14 + r() * 0.2, 0.08 + r() * 0.1, 0.14 + r() * 0.2); s.position.set(x, 0, z); scene.add(s); }
  bake(scene, still);

  // ganado, caballos atados y aves
  const cows = [[-19, -4, 0.6, 0xe8e2d4, 0x8a7a66], [-13, -5, 2.4, 0xc8b8a0, 0x5a4432], [-16.5, 0, -1.2, 0x9a5a2a, 0x5a3018], [-12.6, 1.6, 1.9, 0xf0ece0, 0x2a2420], [-18, 1.8, 3.6, 0x6a4a34, 0xe8e0d0], [-38, -48, 1, 0xe8e2d4, 0x8a7a66], [-22, -52, -2, 0x9a5a2a, 0x5a3018], [34, -50, 0.4, 0xf0ece0, 0x2a2420], [-55, 30, 2, 0xc8b8a0, 0x5a4432], [52, -8, -1, 0x6a4a34, 0xe8e0d0]].map(([x, z, ry, a, b], i) => { const c = makeCow(a, b, 9 + i); c.position.set(x, 0, z); c.rotation.y = ry; scene.add(c); return c; });
  const tied = makeHorse(0x6a4a30, 0x1a0e08, false); tied.position.set(13.4, 0, -2.0); tied.rotation.y = 0.15; scene.add(tied);
  const birds = herons(scene, 9, [-6, 8, -34], 5), weeds = tumbleweeds(scene, 9, [90, -16, 30], 8);

  const c = cast(['ram', 'papa', 'abu', 'sil']); c.vill = villagerDolls();
  const all = [c.ram, c.papa, c.abu, c.sil, ...c.vill]; all.forEach((d) => scene.add(d.root));
  const pr = propKit(scene);
  const fire = motes({ n: 260, box: [-30, 0.3, -36, 30, 5, 22], size: 0.17, color: 0xfff07a, opacity: 0.9, seed: 5 }); scene.add(fire);
  const dust = motes({ n: 380, box: [-28, 0.15, -20, 28, 4.5, 30], size: 0.09, color: 0xe8c890, opacity: 0.65, additive: false, seed: 7 }); scene.add(dust);
  const mist = mistLayer(scene, 34, [110, -52, -18], 0, 3);
  return {
    scene, c, all, pr, casa, lamp: rig.lamp,
    preset(n) {
      rig.apply(n, water);
      const lit = rig.cur.night || n === 'dusk';
      houses.forEach((h) => { h.glow.color.set(rig.cur.glow); h.inside.color.set(rig.cur.night ? 0xffa24a : 0x1c1008); });
      casa.glow.color.set(rig.cur.glow); casa.inside.color.set(lit ? 0xffa24a : 0x1c1008);
      mist.set(rig.cur.mist[0], rig.cur.mist[1]); fire.visible = rig.cur.night;
      halos.forEach((h) => (h.visible = lit)); bulb.color.set(lit ? 0xffd080 : 0xd8d0b0);
      party.halos.forEach((h) => (h.visible = lit)); party.bulbs.forEach(([m, col]) => m.color.set(lit ? col : 0x8a8478));
    },
    reset(t, focus) {
      hideAll(all, pr); rig.lamp.intensity = 0; rig.aim(focus); casa.hinge.rotation.y = 0;
      fire.tick(t, { drift: 0.8 }); dust.tick(t, { rise: 0.04, drift: 3.4 }); mist.tick(t); weeds(t); birds(t, !rig.cur.night);
      hub.rotation.z = -t * 3.4;
      clothes.forEach((q, i) => (q.rotation.x = -0.35 + Math.sin(t * 5 + i) * 0.3));
      cows.forEach((q, i) => { q.head.rotation.x = 0.25 + Math.sin(t * 0.7 + i * 2) * 0.4; q.head.rotation.y = Math.sin(t * 0.5 + i) * 0.3; });
      tied.tick(t + 3);
      pr.torch.forEach((x) => x.flame.tick(t));
    },
  };
}

// ================= LA SABANA =================
export function sabanaScene() {
  const scene = new THREE.Scene();
  const rig = outdoorRig(scene);
  const r = rng(97);
  const water = makeWater(34, 16); water.mesh.position.set(-24, 0.03, -34); scene.add(water.mesh);
  const sabT = dryTex('#9c8a4c', ['#7a6c34', '#bca866', '#5e5c28', '#a87c44'], 50, 36, 36, 29);
  mesh(new THREE.PlaneGeometry(700, 700), lam(0xffffff, { map: sabT }), [0, 0, 0], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  const road = lam(0xffffff, { map: dryTex('#b48c5a', ['#8a6a40', '#d0ae7a'], 30, 16, 1, 37) });
  mesh(new THREE.PlaneGeometry(220, 3.6), road, [0, 0.015, 0.6], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  const fl = makeFlora(scene), mo = makeMoriches(scene), still = new THREE.Group(), pole = lam(0x5a3e24);
  for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 150, z = -13 - r() * 60; if (x > -42 && x < -6 && z < -24 && z > -44) continue; mo.add(x, z, 0.75 + r() * 0.5); }
  for (const [x, z, s] of [[-13, -7, 1.05], [12.5, -9, 1.2], [-34, -27, 0.9], [-12, -43, 1], [23, -5, 0.9]]) mo.add(x, z, s);
  for (let i = 0; i < 24; i++) mo.add((r() - 0.5) * 80 + (i % 2 ? 14 : -14), -46 - r() * 30, 0.9 + r() * 0.5);
  mo.build();
  for (let i = 0; i < 110; i++) fl.tree((r() - 0.5) * 300, -92 - r() * 90, 1.2 + r() * 1.3);
  for (let i = 0; i < 24; i++) { const s = i % 2 ? 1 : -1; fl.tree(s * (30 + r() * 50), -20 + r() * 40, 0.8 + r()); }
  for (let i = 0; i < 90; i++) { const x = (r() - 0.5) * 100, z = -44 + r() * 70; if (Math.abs(z - 0.6) < 4 || (Math.abs(x) < 8 && z > 0)) continue; fl.bush(x, z, 0.3 + r() * 0.55, r() < 0.5 ? 0x8a8a34 : undefined); }
  fl.grass(-40, -30, 40, -1.6, 3600, 0, 0xc4a652); fl.grass(-30, 2.8, 30, 20, 1800, 0, 0xc4a652);
  for (let i = 0; i < 240; i++) { const x = (r() - 0.5) * 70, z = -26 + r() * 40; if (z > -3.4 && z < 4.6) continue; if (z > 4 && Math.abs(x) < 5) continue; fl.reed(x, z, 0.45 + r() * 0.5, 0, r() < 0.5 ? 0xd0ac4c : 0xa89438); }
  fl.build();
  // cerca de palos, árbol seco y piedras
  for (let x = -40; x <= 40; x += 2.6) { if (Math.abs(x) < 4) continue; mesh(cyl(0.07, 0.09, 1.2, 7), pole, [x, 0.55, -2.4], still, { r: [0, 0, (r() - 0.5) * 0.16] }); }
  for (const y of [0.55, 0.95]) for (const s of [-1, 1]) mesh(box(36, 0.025, 0.025), pole, [s * 22, y, -2.4], still);
  const dead = (x, z, s) => {
    const bar = (a, b, r0, r1) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), m = mesh(new THREE.CylinderGeometry(r1, r0, d.length(), 7), pole, null, still); m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
    const top = [x + 0.3 * s, 3.2 * s, z]; bar([x, -0.1, z], top, 0.26 * s, 0.13 * s);
    for (let i = 0; i < 6; i++) { const a = i * 1.1, e = [top[0] + Math.cos(a) * (0.9 + r()) * s, top[1] + (0.3 + r() * 1.4) * s, z + Math.sin(a) * (0.6 + r() * 0.6) * s]; bar(i % 2 ? top : [x + 0.15 * s, 2.2 * s, z], e, 0.09 * s, 0.025 * s); bar(e, [e[0] + (r() - 0.5) * s, e[1] + r() * 0.8 * s, e[2] + (r() - 0.5) * s], 0.025 * s, 0.008 * s); }
  };
  dead(-8.5, -5.5, 1.2); dead(17, -14, 1.5); dead(-27, -12, 1.3);
  for (let i = 0; i < 22; i++) { const x = (r() - 0.5) * 40, z = i % 2 ? -2 - r() * 1.6 : 2.8 + r() * 2; const s = P.makeRock(500 + i, 0.1 + r() * 0.2, 0.07 + r() * 0.1, 0.1 + r() * 0.2); s.position.set(x, 0, z); scene.add(s); }
  mesh(cyl(0.17, 0.21, 2.1, 10), pole, [0.0, 1.05, -1.9], still);
  bake(scene, still);
  const c = cast(['ram', 'sil', 'otro', 'abuelo']);
  const all = [c.ram, c.sil, c.otro, c.abuelo]; all.forEach((d) => scene.add(d.root));
  const pr = propKit(scene);
  const fire = motes({ n: 150, box: [-20, 0.3, -18, 20, 4, 6], size: 0.14, color: 0xfff07a, opacity: 0.9, seed: 15 }); scene.add(fire);
  const dust = motes({ n: 320, box: [-18, 0.1, -12, 18, 3.6, 12], size: 0.085, color: 0xe0c090, opacity: 0.6, additive: false, seed: 17 }); scene.add(dust);
  const mist = mistLayer(scene, 44, [80, -40, -3], -0.1, 23);
  const weeds = tumbleweeds(scene, 7, [60, -12, 6], 18), birds = herons(scene, 7, [4, 9, -30], 15);
  return {
    scene, c, all, pr, lamp: rig.lamp,
    preset(n) { rig.apply(n, water); mist.set(rig.cur.mist[0], rig.cur.mist[1]); fire.visible = rig.cur.night; },
    reset(t, focus) {
      hideAll(all, pr); rig.lamp.intensity = 0; rig.aim(focus);
      fire.tick(t, { drift: 0.7 }); dust.tick(t, { rise: 0.05, drift: 3.0 }); mist.tick(t); weeds(t); birds(t, !rig.cur.night);
    },
  };
}

// ================= LA CASA POR DENTRO =================
export function casaScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x120c08);
  const r = rng(91);
  const hemi = new THREE.HemisphereLight(0xaec4ff, 0x5a3c24, 1.75);
  const key = new THREE.DirectionalLight(0xc4d8ff, 1.6); key.position.set(5, 8, 8); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 });
  const lamp = new THREE.PointLight(0xffa850, 6, 13, 1.5); lamp.position.set(-2.6, 3.2, 0.6);
  const flameL = new THREE.PointLight(0xff9a30, 0, 9, 1.4);
  const moon = new THREE.PointLight(0x7aa8ff, 10, 11, 1.4); moon.position.set(3.8, 2.6, -2.2);
  scene.add(hemi, key, lamp, flameL, moon);
  mesh(new THREE.PlaneGeometry(26, 26), lam(0xffffff, { map: dryTex('#8c6440', ['#6a4a2c', '#a88058', '#5a3c22'], 40, 4, 4, 3) }), [0, 0, 4], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  const wallT = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#e2d4b4'; g.fillRect(0, 0, w, h);
    const q = rng(14); grain(g, w, h, 5000, ['rgba(90,60,30,.12)', 'rgba(255,255,255,.12)'], 4, q);
    for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(80,50,28,.3)'; g.beginPath(); let x = q() * w, y = q() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += (q() - 0.5) * 34, y += q() * 22); g.stroke(); }
    g.fillStyle = '#2a7a86'; g.fillRect(0, h * 0.82, w, h * 0.18); g.fillStyle = '#c8502a'; g.fillRect(0, h * 0.805, w, 8);
  });
  const wm = lam(0xffffff, { map: wallT }), wood = lam(0xffffff, { map: P.woodTex('#7a4a26', '#3a2008', 1, 1, 12) }), dk = lam(0x4a2a12);
  // pared del fondo: puerta al centro, ventana a la derecha
  mesh(box(5.2, 7.6, 0.16), wm, [-3.5, 3.8, -3.1], scene);
  mesh(box(1.8, 4.4, 0.16), wm, [0, 5.4, -3.1], scene);
  mesh(box(1.9, 7.6, 0.16), wm, [1.85, 3.8, -3.1], scene);
  mesh(box(1.6, 1.3, 0.16), wm, [3.6, 0.65, -3.1], scene); mesh(box(1.6, 4.6, 0.16), wm, [3.6, 5.3, -3.1], scene);
  mesh(box(1.7, 7.6, 0.16), wm, [5.25, 3.8, -3.1], scene);
  for (const s of [-1, 1]) mesh(box(0.16, 7.6, 11), wm, [s * 6.1, 3.8, 2.3], scene);
  // ventana al llano de noche
  const winT = canvasTex(256, 320, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1c3a80'); gr.addColorStop(0.75, '#78a8e0'); gr.addColorStop(1, '#5a7ab0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4f8ff'; g.beginPath(); g.arc(178, 66, 30, 0, 7); g.fill();
    const q = rng(4); g.fillStyle = '#fff'; for (let i = 0; i < 30; i++) g.fillRect(q() * w, q() * 190, 2, 2);
    g.fillStyle = '#16324e'; g.fillRect(0, 252, w, 68);
    for (const px of [46, 205]) { g.fillRect(px, 168, 7, 90); for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.28; g.strokeStyle = '#16324e'; g.lineWidth = 5; g.beginPath(); g.moveTo(px + 3, 170); g.quadraticCurveTo(px + Math.cos(a) * 26, 152 + Math.sin(a) * 16, px + Math.cos(a) * 46, 180 + Math.sin(a) * 26); g.stroke(); } }
  });
  mesh(new THREE.PlaneGeometry(1.6, 1.75), new THREE.MeshBasicMaterial({ map: winT }), [3.6, 2.15, -3.2], scene, { cast: false, receive: false });
  for (const x of [2.78, 4.42]) mesh(box(0.14, 1.9, 0.24), dk, [x, 2.15, -3.02], scene);
  for (const y of [1.3, 3.02]) mesh(box(1.8, 0.14, 0.3), dk, [3.6, y, -3.02], scene);
  mesh(box(0.06, 1.75, 0.08), dk, [3.6, 2.15, -3.05], scene);
  // puerta y tranca
  mesh(new THREE.PlaneGeometry(1.8, 3.2), glowMat(0x2a4a80), [0, 1.6, -3.3], scene, { cast: false, receive: false });
  const hinge = group(scene, [-0.9, 0, -3.02]);
  mesh(box(1.8, 3.2, 0.12), wood, [0.9, 1.6, 0], hinge);
  for (const y of [0.5, 2.7]) mesh(box(1.7, 0.16, 0.08), dk, [0.9, y, 0.09], hinge);
  for (const x of [-0.98, 0.98]) mesh(box(0.16, 3.3, 0.26), dk, [x, 1.65, -3.0], scene);
  mesh(box(2.12, 0.18, 0.26), dk, [0, 3.3, -3.0], scene);
  for (const s of [-1, 1]) mesh(box(0.14, 0.3, 0.26), lam(0x2a2a30), [s * 0.86, 1.55, -2.86], scene);
  const bar = mesh(box(2.25, 0.18, 0.14), lam(0x5a3414), [0, 1.62, -2.72], scene);
  // techo de palma y vigas
  mesh(box(14, 0.24, 0.24), dk, [0, 5.0, -2.8], scene);
  for (let x = -5.5; x <= 5.6; x += 2.2) mesh(cyl(0.1, 0.1, 6, 8), dk, [x, 5.6, -0.4], scene, { r: [1.05, 0, 0] });
  mesh(box(14, 0.12, 5), lam(0xffffff, { map: P.thatchTex(), side: THREE.DoubleSide }), [0, 6.2, -1.2], scene, { r: [0.55, 0, 0] });
  // chinchorros (hamacas) a lado y lado
  const hammock = (x, z, color, line) => {
    const g = group(scene, [x, 0, z]);
    const W = 3.0, geo = new THREE.PlaneGeometry(W, 1.3, 24, 10), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (W / 2), v = p.getY(i) / 0.65; p.setXYZ(i, p.getX(i), 0.62 + u * u * 0.75 + v * v * 0.3 * (1 - u * u), v * 0.65 * (1 - Math.pow(Math.abs(u), 4) * 0.85)); }
    geo.computeVertexNormals();
    const m = mesh(geo, Object.assign(cloth(color, line, 'stripes'), { side: THREE.DoubleSide }), [0, 0, 0], g);
    for (const s of [-1, 1]) { mesh(cyl(0.018, 0.018, 0.9, 6), lam(0xd8c8a0), [s * 1.72, 1.66, 0], g, { r: [0, 0, -s * 0.72] }); mesh(cyl(0.1, 0.12, 2.4, 10), dk, [s * 2.02, 1.2, 0], g); }
    return { g, m };
  };
  const ham = [hammock(-3.7, -1.7, '#e8582a', '#ffe0a0'), hammock(3.6, -1.5, '#2a8a6a', '#e0fff0')];
  // silla de montar en su burro, sombreros colgados, altar y mesa
  const rack = group(scene, [-5.2, 0, 1.3]); rack.rotation.y = 0.9;
  mesh(cyl(0.12, 0.12, 1.3, 10), dk, [0, 0.9, 0], rack, { r: [0, 0, Math.PI / 2] }); for (const x of [-0.55, 0.55]) mesh(box(0.1, 0.95, 0.4), dk, [x, 0.45, 0], rack);
  mesh(sph(0.36, 18, 12), lam(0x6a3414), [0, 1.08, 0], rack, { s: [1.5, 0.55, 1] }); for (const x of [-0.4, 0.4]) mesh(sph(0.1, 10, 8), lam(0x4a2208), [x, 1.32, 0], rack);
  for (const [x, c] of [[-4.6, 0x241a14], [-3.3, 0xd8c8a0]]) { const h = makeFeltHat(c, 0x8a2a1a, 0.42); h.position.set(x, 3.2, -2.95); h.rotation.x = Math.PI / 2; scene.add(h); }
  mesh(box(1.5, 0.1, 0.5), wood, [-1.9, 1.5, -2.78], scene);
  mesh(cone(0.26, 0.7, 14), lam(0x2a5ab8), [-1.9, 1.9, -2.8], scene); mesh(sph(0.13, 14, 10), lam(0xc89068), [-1.9, 2.34, -2.8], scene);
  mesh(tor(0.2, 0.02), glowMat(0xffd860), [-1.9, 2.38, -2.9], scene, { cast: false });
  mesh(box(1.3, 0.1, 0.8), wood, [5.0, 0.95, 0.6], scene); for (const sx of [-0.55, 0.55]) for (const sz of [-0.3, 0.3]) mesh(cyl(0.05, 0.06, 0.92, 7), dk, [5.0 + sx, 0.47, 0.6 + sz], scene);
  mesh(sph(0.24, 16, 12), lam(0xa85a2a), [5.0, 1.22, 0.6], scene);
  mesh(cyl(0.012, 0.012, 1.8, 5), dk, [-2.6, 4.4, 0.0], scene);
  const lantern = group(scene, [-2.6, 3.4, 0.0]);
  const glowM = glowMat(0xffc860);
  mesh(cyl(0.16, 0.16, 0.32, 14), glowM, [0, 0, 0], lantern, { cast: false });
  for (const y of [-0.2, 0.2]) mesh(cyl(0.2, 0.2, 0.07, 14), dk, [0, y, 0], lantern, { cast: false });
  const halo = sprite(dotTex(), 0xffa040, 0.45, 1.8, lantern, true);
  const rugT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7a5630'; g.fillRect(0, 0, w, h); for (let i = 0; i < 14; i++) { g.strokeStyle = ['#a8824a', '#5a3a1c', '#8a3a2a', '#b89458'][i % 4]; g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 126 - i * 9, 0, 7); g.stroke(); } grain(g, w, h, 1500, ['rgba(40,20,0,.3)', 'rgba(255,230,180,.15)'], 4); });
  mesh(new THREE.CircleGeometry(1.3, 40), lam(0xffffff, { map: rugT }), [0.2, 0.012, 1.6], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  const c = cast(['ram', 'papa', 'abu']);
  c.kid = villagerDolls()[6]; c.mama = villagerDolls()[1];
  const all = [c.ram, c.papa, c.abu, c.kid, c.mama]; all.forEach((d) => scene.add(d.root));
  const pr = propKit(scene);
  // sombra de alguien muy alto pasando por la ventana
  const sh = group(scene, [3.6, 1.4, -3.16]), black = glowMat(0x05060c), eyeM = glowMat(0xff7a1a);
  mesh(new THREE.CircleGeometry(0.62, 24), black, [0, 0.95, 0.004], sh, { s: [1, 0.2, 1], cast: false, receive: false });
  mesh(new THREE.CircleGeometry(0.3, 20), black, [0, 1.08, 0], sh, { s: [1, 0.9, 1], cast: false, receive: false });
  mesh(new THREE.CircleGeometry(0.26, 20), black, [0, 0.66, 0], sh, { cast: false, receive: false });
  mesh(new THREE.PlaneGeometry(0.34, 0.9), black, [0, 0.14, 0], sh, { cast: false, receive: false });
  for (const s of [-1, 1]) mesh(new THREE.CircleGeometry(0.035, 10), eyeM, [s * 0.1, 0.72, 0.008], sh, { cast: false, receive: false });
  pr.shadow = sh;
  const dust = motes({ n: 110, box: [-5, 0.5, -2.8, 5, 5, 4], size: 0.045, color: 0xd8c8a0, opacity: 0.75, seed: 19 }); scene.add(dust);
  return {
    scene, c, all, pr, ham, hinge, bar, flameL, lamp: flameL,
    preset() {},
    reset(t) {
      hideAll(all, pr); flameL.intensity = 0; hinge.rotation.y = 0; bar.visible = true; bar.position.set(0, 1.62, -2.72); bar.rotation.z = 0;
      lantern.rotation.z = Math.sin(t * 2.1) * 0.09; dust.tick(t, { rise: 0.05, drift: 0.5 });
      ham.forEach((h, i) => (h.g.rotation.x = Math.sin(t * 1.3 + i * 2) * 0.035));
    },
  };
}
