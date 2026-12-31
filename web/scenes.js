// Escenarios de "La Tunda": caserío sobre palos, manglar y cuarto de la casa
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, lam, mesh, group, sph, cyl, box, rng, grain, sprite, motes, dotTex, puffTex } from './util.js';
import { makeDoll, makePalmHat, cloth } from './doll.js';
import { makeSky, makeRidge, makeWater, makeFlora, groundTex } from './nature.js';
import * as P from './props.js';

const S1 = '#6b4028', S2 = '#7d4c30', S3 = '#5a3422', S4 = '#8c5a38';

export const nayeliOpts = (o = {}) => ({ skin: S2, shirt: cloth('#f2644a', '#ffe6c8', 'dots'), skirt: cloth('#f2644a', '#ffe6c8', 'dots'), hair: '#140c08', hairStyle: 'puffs', scale: 0.76, seed: 3, buttons: false, bare: true, shoe: S2, ...o });
export const rosauraOpts = (o = {}) => ({ skin: S1, shirt: cloth('#2a62b8', '#e8f2ff', 'dots'), skirt: cloth('#2a62b8', '#e8f2ff', 'dots'), hair: '#140c08', hairStyle: 'none', scarf: cloth('#f6bc1c', '#fff0b0', 'stripes'), knot: true, seed: 6, buttons: false, bare: true, shoe: S1, ...o });
const tundaTrueOpts = () => ({ skin: '#6f7a52', shirt: cloth('#33402a', '#56662e', 'plaid'), skirt: cloth('#2a3620', '#4a5a2a', 'stripes'), hair: '#14240f', hairStyle: 'wild', glow: true, molinillo: true, fangs: true, bare: true, shoe: '#5a623f', scale: 1.14, seed: 13, buttons: false, browColor: '#101a0a' });
const boniOpts = () => ({ skin: S3, shirt: cloth('#c2301f', '#ffd9a0', 'plain'), pants: cloth('#d8d0bc', '#a89c80', 'plain'), hair: '#f1eee6', hairStyle: 'curly', beard: '#f1eee6', browColor: '#e8e4da', wrinkles: true, hat: 'palma', scale: 1.08, seed: 9, bare: true, shoe: S3 });
const villagers = [
  { skin: S1, shirt: cloth('#1f8a78', '#d8fff0', 'stripes'), pants: cloth('#3a3a4a', '#222', 'plain') },
  { skin: S2, shirt: cloth('#d84a8a', '#ffe0f0', 'dots'), skirt: cloth('#3a8a3a', '#d8f8c0', 'plaid'), hairStyle: 'none', scarf: cloth('#e8582a', '#ffd870', 'dots'), knot: true },
  { skin: S3, shirt: cloth('#e8a020', '#7a4a00', 'plaid'), pants: cloth('#5a4a38', '#222', 'plain'), hat: 'palma' },
  { skin: S4, shirt: cloth('#7a3ab0', '#e8d0ff', 'stripes'), skirt: cloth('#e86a2a', '#ffe0a0', 'dots'), hairStyle: 'puffs' },
  { skin: S3, shirt: cloth('#e8e4d8', '#908a78', 'plain'), pants: cloth('#2a4a7a', '#122', 'plain'), hairStyle: 'curly', hair: '#181210' },
  { skin: S1, shirt: cloth('#3aa04a', '#e0ffd0', 'dots'), skirt: cloth('#c83a3a', '#ffd0c0', 'plain'), hairStyle: 'bun' },
  { skin: S2, shirt: cloth('#2a7ac8', '#c8e8ff', 'plaid'), pants: cloth('#6a5a4a', '#332', 'plain'), hairStyle: 'short' },
];
const makeVillagers = () => villagers.map((o, i) => makeDoll({ bare: true, shoe: o.skin, buttons: false, hairStyle: 'short', hair: '#140c08', ...o, seed: 30 + i, scale: 0.96 + (i % 3) * 0.045 }));

// ---------- utilería propia ----------
export function makeDrum(kind = 'bombo') {
  const g = new THREE.Group();
  const wood = lam(0xffffff, { map: P.woodTex(kind === 'bombo' ? '#a8461c' : '#8a5a28', '#3a1a06', 2, 1, 41) });
  const skin = lam(0xf0e2bc, { color: 0xf0e2bc, emissive: 0x282008 }), rope = lam(0xf4ecd0), rim = lam(0x4a2408);
  const body = kind === 'bombo' ? [0.34, 0.34, 0.52] : [0.2, 0.13, 0.75];
  mesh(cyl(body[0], body[1], body[2], 24), wood, [0, 0, 0], g);
  for (const s of [1, -1]) {
    const r = s > 0 ? body[0] : body[1];
    mesh(cyl(r * 0.98, r * 0.98, 0.02, 24), skin, [0, s * (body[2] / 2 + 0.008), 0], g);
    mesh(new THREE.TorusGeometry(r, 0.028, 8, 28), rim, [0, s * body[2] / 2, 0], g, { r: [Math.PI / 2, 0, 0] });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283, b = ((i + 0.5) / 12) * 6.283;
    const A = new THREE.Vector3(Math.cos(a) * (body[0] + 0.015), body[2] / 2, Math.sin(a) * (body[0] + 0.015));
    const B = new THREE.Vector3(Math.cos(b) * (body[1] + 0.015), -body[2] / 2, Math.sin(b) * (body[1] + 0.015));
    const d = B.clone().sub(A), m = mesh(new THREE.CylinderGeometry(0.009, 0.009, d.length(), 5), rope, null, g, { cast: false });
    m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  }
  return g;
}
function makeShrimp() {
  const g = new THREE.Group(), m = lam(0xff7a3a, { color: 0xff7a3a, emissive: 0x6a1e00 });
  for (let i = 0; i < 7; i++) { const a = -0.6 + i * 0.45; mesh(sph(0.055 - i * 0.005, 10, 8), m, [Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0], g); }
  for (const s of [-1, 1]) mesh(cyl(0.004, 0.004, 0.18, 4), m, [0.12, -0.12, s * 0.02], g, { r: [0, 0, 0.8] });
  const halo = sprite(dotTex(), 0xff9a50, 0.6, 0.55, g, true);
  return g;
}
function makeShoes() {
  const g = new THREE.Group(), m = lam(0xe0201a, { color: 0xe0201a, emissive: 0x4a0400 });
  for (const s of [-1, 1]) {
    mesh(sph(0.11, 16, 12), m, [s * 0.1, 0, 0], g, { s: [0.8, 0.6, 1.35] });
    mesh(new THREE.TorusGeometry(0.06, 0.016, 8, 16), lam(0xffe9d0), [s * 0.1, 0.06, -0.04], g, { r: [Math.PI / 2, 0, 0] });
  }
  sprite(dotTex(), 0xffd080, 0.45, 0.8, g, true);
  return g;
}
const flatMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
function makeFootprint(parent, x, y, z, ry, kind, s = 1) {
  const g = group(parent, [x, y, z]); g.rotation.y = ry;
  const m = flatMat(0x1c1006, 0.82);
  const flat = (geo, px, pz, sx = 1, sz = 1) => { const q = new THREE.Mesh(geo, m); q.rotation.x = -Math.PI / 2; q.position.set(px, 0.004, pz); q.scale.set(sx, sz, 1); g.add(q); };
  if (kind === 'hueco') { flat(new THREE.CircleGeometry(0.16 * s, 22), 0, 0); const r = new THREE.Mesh(new THREE.TorusGeometry(0.175 * s, 0.028 * s, 6, 24), lam(0x6a4a2a)); r.rotation.x = Math.PI / 2; g.add(r); }
  else { flat(new THREE.CircleGeometry(0.11 * s, 18), 0, 0, 1, 1.7); for (let i = 0; i < 5; i++) flat(new THREE.CircleGeometry((0.035 - i * 0.004) * s, 10), (i - 2) * 0.052 * s, 0.23 * s - Math.abs(i - 1) * 0.015 * s); }
  return g;
}

// ---------- ambientes de luz ----------
const PRE = {
  dusk: { sky: [0x2e2a62, 0xc85a78, 0xffa858, 0xffc070, 0x8a4470], dir: [-0.55, 0.3, -0.75], sunC: 0xffb060, sunI: 2.6, hemi: [0xc8a0d8, 0x6a4a30, 1.55], rim: [0xff8a50, 1.0], fog: [0xc87c68, 40, 280], deep: 0x24343c, ridge: [0x7a4e82, 0x684068, 0x4a3448], mist: [0xffc0a0, 0.16], glow: 0xffb050, stars: 0, disc: 0.045, night: false, water: [0xc88a6c, 0x7a4a78, 0x9a6a40] },
  day: { sky: [0x3a70b4, 0x86b4d8, 0xd8e6e4, 0xfff0d0, 0xf4f2ec], dir: [-0.45, 0.7, 0.3], sunC: 0xfff0d8, sunI: 1.85, hemi: [0xcfe0ff, 0x5a5a34, 1.5], rim: [0xbfd8ff, 0.4], fog: [0xb4ccd0, 50, 330], deep: 0x14584c, ridge: [0x82a2bc, 0x5e8a94, 0x3a6a58], mist: [0xffffff, 0.08], glow: 0x2a1c12, stars: 0, disc: 0.03, night: false, water: [0x8ab4bc, 0x4a7ea8, 0x585440] },
  night: { sky: [0x14286a, 0x2e58a8, 0x6c9cd8, 0xdce8ff, 0x384e8c], dir: [-0.3, 0.55, -0.6], sunC: 0xc0d8ff, sunI: 2.2, hemi: [0x8ab0f8, 0x343c66, 2.2], rim: [0x9ac0ff, 1.3], fog: [0x3e68ac, 30, 230], deep: 0x0e2c56, ridge: [0x34569a, 0x264478, 0x1a325c], mist: [0xa8c6ff, 0.2], glow: 0xffb048, stars: 0.9, disc: 0.05, night: true, water: [0x4c78b8, 0x2a4a90, 0x56688c] },
  dawn: { sky: [0x4c5e94, 0xb898b4, 0xf6ccae, 0xffdcb0, 0xe4aeb8], dir: [0.7, 0.26, -0.6], sunC: 0xffd0a8, sunI: 2.0, hemi: [0xd8d0f0, 0x5a5040, 1.65], rim: [0xffc0a0, 0.7], fog: [0xbcb0bc, 16, 190], deep: 0x274a58, ridge: [0x9e90b0, 0x847696, 0x5c6070], mist: [0xf0e2e8, 0.4], glow: 0x5a3818, stars: 0, disc: 0.045, night: false, water: [0xc09aa4, 0x7a78a0, 0x8a7058] },
};

function outdoorRig(scene) {
  scene.fog = new THREE.Fog(0x88aacc, 40, 260);
  const sky = makeSky(); scene.add(sky.mesh);
  const ridges = [makeRidge(430, 30, 40, 3), makeRidge(350, 15, 26, 4), makeRidge(285, 7, 15, 5)];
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
      sun.color.set(cur.sunC); sun.intensity = cur.sunI;
      hemi.color.set(cur.hemi[0]); hemi.groundColor.set(cur.hemi[1]); hemi.intensity = cur.hemi[2];
      rim.color.set(cur.rim[0]); rim.intensity = cur.rim[1]; rim.position.set(cur.dir[0] * 10, 6, cur.dir[2] * 10);
      scene.fog.color.set(cur.fog[0]); scene.fog.near = cur.fog[1]; scene.fog.far = cur.fog[2];
      const w = water.u;
      w.deep.value.set(cur.deep); w.hor.value.set(cur.water[0]); w.top.value.set(cur.water[1]); w.sunCol.value.set(cur.water[2]);
      w.sunDir.value.copy(u.sunDir.value); w.fogColor.value.set(cur.fog[0]); w.fogNear.value = cur.fog[1]; w.fogFar.value = cur.fog[2];
      ridges.forEach((m, i) => m.material.color.set(cur.ridge[i]));
    },
    aim(f) { sun.target.position.set(f[0], 0, f[2]); sun.position.set(f[0] + cur.dir[0] * 60, cur.dir[1] * 60, f[2] + cur.dir[2] * 60); },
  };
}

function mistLayer(scene, n, area, y0, seed) {
  const r = rng(seed), list = [];
  for (let i = 0; i < n; i++) { const s = sprite(puffTex(), 0xffffff, 0.3, 5 + r() * 8, scene); list.push({ s, x: (r() - 0.5) * area[0], z: area[1] + r() * (area[2] - area[1]), y: y0 + r() * 0.5 }); }
  return {
    set(c, o) { list.forEach((m) => { m.s.material.color.set(c); m.s.material.opacity = o; }); },
    tick(t) { list.forEach((m) => m.s.position.set(((((m.x + t * 0.45 + area[0] / 2) % area[0]) + area[0]) % area[0]) - area[0] / 2, m.y, m.z)); },
  };
}

function propKit(scene) {
  const pr = {}, add = (k, o) => { pr[k] = o; scene.add(o); return o; };
  add('canoe', P.makeCanoe(0xffe0c0, 0x1f7a9a)); add('canoe2', P.makeCanoe(0xd0f0d8, 0xc84a22)); add('canoe3', P.makeCanoe(0xf4d8a0, 0x2a8a4a));
  add('paddle', P.makePaddle());
  add('shoes', makeShoes()); add('shrimp', makeShrimp());
  add('hat', makePalmHat());
  pr.drum = Array.from({ length: 7 }, (_, i) => add('d' + i, makeDrum(i % 3 === 1 ? 'cununo' : 'bombo')));
  pr.stick = Array.from({ length: 2 }, (_, i) => { const g = add('st' + i, new THREE.Group()); mesh(cyl(0.022, 0.022, 0.42, 8), lam(0x5a3010), [0, 0, 0], g); mesh(sph(0.06, 10, 8), lam(0xf0e2bc), [0, 0.22, 0], g); return g; });
  pr.torch = Array.from({ length: 6 }, (_, i) => add('to' + i, P.makeTorch()));
  pr.fish = Array.from({ length: 14 }, (_, i) => add('f' + i, P.makeFish()));
  pr.notes = motes({ n: 46, box: [-1.3, 0, -0.8, 1.3, 2.6, 0.8], size: 0.14, color: 0xffe08a, opacity: 0.95, seed: 71 }); scene.add(pr.notes);
  pr.leaves = motes({ n: 70, box: [-2.5, 0, -2.5, 2.5, 3.5, 2.5], size: 0.17, color: 0x4a7a26, opacity: 1, additive: false, seed: 72 }); scene.add(pr.leaves);
  pr.splash = motes({ n: 90, box: [-0.9, -0.35, -0.9, 0.9, 0.9, 0.9], size: 0.1, color: 0xeafcff, opacity: 0.9, additive: false, seed: 73 }); scene.add(pr.splash);
  return pr;
}
const hide = (all, pr) => { all.forEach((d) => { d.root.visible = false; if (d.hat) d.hat.visible = true; }); for (const k in pr) { const o = pr[k]; if (Array.isArray(o)) o.forEach((x) => (x.visible = false)); else o.visible = false; } };

function cast() {
  const c = {
    nay: makeDoll(nayeliOpts()), ros: makeDoll(rosauraOpts()), boni: makeDoll(boniOpts()),
    fake: makeDoll(rosauraOpts({ molinillo: true })), tunda: makeDoll(tundaTrueOpts()),
    kid: makeDoll(nayeliOpts({ shirt: cloth('#2aa0c8', '#e0f8ff', 'stripes'), skirt: null, pants: cloth('#2a3a6a', '#111', 'plain'), hairStyle: 'short', skin: S3, shoe: S3, seed: 17 })),
    vill: makeVillagers(),
  };
  c.fake.pose(0);
  return c;
}
const list = (c) => [c.nay, c.ros, c.boni, c.fake, c.tunda, c.kid, ...c.vill];

// ---------- caserío sobre palos ----------
// junta las mallas quietas por material: menos llamadas de dibujo, render mucho más rápido
function bake(scene, root) {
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

// hornea lo que ya está en la escena (ramas, raíces, piedras) antes de meter muñecos y utilería
function bakeStatic(scene, keep = []) {
  scene.updateMatrixWorld(true);
  const skip = new Set(keep), dead = [];
  scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !skip.has(o) && !o.material.isShaderMaterial && !Array.isArray(o.material) && o.frustumCulled) dead.push(o); });
  const holder = new THREE.Group();
  dead.forEach((o) => { o.matrixWorld.decompose(o.position, o.quaternion, o.scale); o.parent.remove(o); holder.add(o); });
  bake(scene, holder);
}

export function villageScene() {
  const scene = new THREE.Scene();
  const rig = outdoorRig(scene);
  const water = makeWater(700, 320); water.mesh.position.set(0, -0.32, -150); scene.add(water.mesh);
  const still = new THREE.Group();
  // playa de barro (z>0), tierra firme y calle de arena
  const sandT = groundTex('#a4875a', ['#8a6e44', '#c2a878', '#6a5436', '#d4bc8c'], 90, 2, 7);
  const beach = new THREE.PlaneGeometry(600, 7, 200, 10);
  { const p = beach.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, -Math.max(0, (y - 0.3) / 3.2) * 0.8); } beach.computeVertexNormals(); }
  mesh(beach, lam(0xffffff, { map: sandT }), [0, 0.006, 0.5], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  const grassT = groundTex('#5c8034', ['#47691f', '#7a9c3a', '#8a7a44', '#4a5a2a'], 70, 20, 9);
  mesh(new THREE.PlaneGeometry(600, 140), lam(0xffffff, { map: grassT }), [0, 0, 74], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  const roadT = groundTex('#c2a270', ['#a88a58', '#dcc494', '#8a6e48', '#e6d2a6'], 2, 16, 17);
  const road = lam(0xffffff, { map: roadT });
  mesh(new THREE.PlaneGeometry(4.6, 56), road, [0, 0.012, 32], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  mesh(new THREE.PlaneGeometry(60, 2.6), road, [0, 0.016, 13.8], scene, { r: [-Math.PI / 2, 0, 0], cast: false });

  const fl = makeFlora(scene), r = rng(61);
  const clear = (x, z) => Math.abs(x) < 21 && z < 46;
  for (let i = 0; i < 210; i++) { const x = (r() - 0.5) * 230, z = 17 + r() * r() * 70; if (clear(x, z)) continue; fl.tree(x, z, 1.1 + r() * 1.1); if (i % 2 === 0) fl.bush(x + 2, z - 2, 1.1 + r()); }
  for (let i = 0; i < 60; i++) { const x = (r() - 0.5) * 150, z = 6 + r() * 30; if (Math.abs(x) < 19) continue; fl.palm(x, z, 1 + r() * 0.6); }
  [[-12.2, 4.4], [12.4, 4.6], [-22, 5], [25, 6], [-12, 21], [11.8, 30], [-3.8, 30], [4, 38], [-19, 13.8]].forEach(([x, z], i) => fl.palm(x, z, 0.95 + (i % 3) * 0.16));
  for (let i = 0; i < 150; i++) { const x = (r() - 0.5) * 120, z = 6 + r() * 36; if (Math.abs(x) > 3.2 && Math.abs(z - 13.8) > 2) fl.bush(x, z, 0.5 + r() * 0.6); }
  fl.grass(-40, 3.6, -3, 44, 1500); fl.grass(3, 3.6, 40, 44, 1500);
  // manglar a lado y lado del estero
  for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1, x = s * (23 + r() * 50), z = -6 - r() * 55; fl.tree(x, z, 0.9 + r() * 0.8, undefined, -0.4); fl.bush(x - s * 1.5, z, 1 + r() * 0.8, undefined, -0.3); }
  for (let i = 0; i < 130; i++) fl.tree((r() - 0.5) * 260, -66 - r() * 44, 1.2 + r());
  for (let i = 0; i < 24; i++) fl.palm((r() - 0.5) * 140, -62 - r() * 10, 1.1 + r() * 0.4);
  fl.build();

  // casas sobre palos con pasarelas, a lado y lado de la calle y del muelle
  const houses = [], plank = lam(0xffffff, { map: P.woodTex('#97683c', '#3a2410', 1, 1, 12) }), pole = lam(0x4a3018);
  const walls = ['#4fb0b8', '#e8b04a', '#d86a5a', '#7ab060', '#c88ac0', '#e8d0a0', '#78a8d0', '#e07a9a'];
  const trims = [0xf2e2b0, 0x2a5a8a, 0x2a6a5a, 0xf2e2b0, 0x3a4a8a, 0x9a3a2a, 0xf2e2b0, 0x2a5a6a];
  let hn = 0;
  const stilt = (x, z, ry, h = 1.5) => {
    const k = hn++ % walls.length;
    const g = group(still, [x, 0, z]); g.rotation.y = ry;
    for (const px of [-2.4, 0, 2.4]) for (const pz of [-1.8, 0, 2.6]) mesh(cyl(0.12, 0.14, h + 0.7, 8), pole, [px, (h - 0.7) / 2, pz], g);
    mesh(box(5.4, 0.14, 5.0), plank, [0, h, 0.45], g);
    const house = P.makeHouse(g, 0, -0.1, 0, { wall: walls[k], trim: trims[k] }); house.g.position.y = h + 0.07; houses.push(house);
    for (let i = 0; i < 11; i++) if (i !== 5) mesh(box(0.07, 0.7, 0.07), pole, [-2.65 + i * 0.53, h + 0.4, 2.9], g);
    for (const sx of [-1, 1]) mesh(box(2.2, 0.08, 0.1), pole, [sx * 1.6, h + 0.76, 2.9], g);
    return house;
  };
  // calle de tierra
  for (const [z, i] of [[8.5, 0], [19.5, 1], [27, 2], [34.5, 3]]) { stilt(-7.6 - (i % 2) * 0.5, z, Math.PI / 2, 0.45); stilt(7.6 + (i % 2) * 0.5, z + 0.4, -Math.PI / 2, 0.45); }
  for (const [x, z, a] of [[-15.5, 8, 0.9], [15.5, 9, -0.9], [-16, 20, 1.2], [16, 21, -1.2], [-15, 31, 1.4], [16.5, 32, -1.4]]) stilt(x, z, a, 0.45);
  // muelle sobre el estero
  for (const z of [-7, -15, -23, -31, -39]) for (const s of [-1, 1]) {
    stilt(s * 7.2, z + (s > 0 ? -1.2 : 0), -s * Math.PI / 2, 1.5);
    const zz = z + (s > 0 ? -1.2 : 0), run = 3.2, rise = 1.14;
    mesh(box(Math.hypot(run, rise), 0.1, 1.0), plank, [s * 2.9, 0.94, zz], still, { r: [0, 0, s * Math.atan2(rise, run)] });
  }
  for (const [x, z, a] of [[-14.5, -11, 0.8], [15, -13, -0.8], [-15, -24, 0.7], [14.5, -27, -0.7], [-14, -37, 0.6], [15, -40, -0.6]]) stilt(x, z, a, 1.7);
  for (let i = 0; i < 112; i++) mesh(box(2.6, 0.1, 0.4), plank, [0, 0.36, 1.2 - i * 0.43], still, { r: [0, Math.sin(i * 7) * 0.015, 0] });
  for (let i = 0; i < 24; i++) for (const s of [-1, 1]) mesh(cyl(0.1, 0.12, 1.4, 8), pole, [s * 1.25, -0.05, 1.2 - i * 2.05], still);
  // capilla al fondo del muelle
  const chapel = group(still, [0, 0, -52]);
  const white = lam(0xf4efe2), red = lam(0xb03a2a), wood = lam(0x5a3a1c);
  for (const px of [-3, 0, 3]) for (const pz of [-2.5, 2.5]) mesh(cyl(0.16, 0.18, 2.2, 8), pole, [px, 0.4, pz], chapel);
  mesh(box(7.4, 0.2, 6.2), plank, [0, 1.5, 0], chapel);
  mesh(box(5.6, 3.2, 4.6), white, [0, 3.2, 0], chapel);
  for (const s of [-1, 1]) mesh(box(3.5, 0.18, 5.2), red, [s * 1.45, 5.45, 0], chapel, { r: [0, 0, -s * 0.62] });
  mesh(box(1.7, 6.4, 1.7), white, [0, 4.8, 1.8], chapel);
  mesh(new THREE.ConeGeometry(1.45, 1.6, 4), red, [0, 8.8, 1.8], chapel, { r: [0, Math.PI / 4, 0] });
  mesh(box(0.14, 1.1, 0.14), wood, [0, 10.1, 1.8], chapel); mesh(box(0.6, 0.14, 0.14), wood, [0, 10.25, 1.8], chapel);
  mesh(box(1.2, 2.0, 0.12), wood, [0, 2.6, 2.68], chapel);
  mesh(box(0.7, 0.9, 0.1), wood, [0, 6.6, 2.68], chapel);
  // puesto de pescado
  mesh(box(2.3, 0.08, 0.95), plank, [-2.6, 0.82, 2.0], still);
  for (const sx of [-1.05, 1.05]) for (const sz of [-0.38, 0.38]) mesh(cyl(0.05, 0.06, 0.82, 7), pole, [-2.6 + sx, 0.41, 2.0 + sz], still);
  for (const sx of [-1.4, 1.4]) mesh(cyl(0.06, 0.07, 3.3, 7), pole, [-2.6 + sx, 1.65, 0.85], still);
  mesh(box(3.4, 0.1, 1.5), lam(0xffffff, { map: P.thatchTex(), side: THREE.DoubleSide }), [-2.6, 3.35, 0.9], still, { r: [0.14, 0, 0] });
  mesh(box(0.5, 0.5, 0.5), plank, [1.45, 0.25, 2.4], still);
  // faroles, ropa tendida y canastos
  const lampPos = [];
  for (let i = 0; i < 6; i++) lampPos.push([(i % 2 ? 1 : -1) * 1.55, 0.3, -3 - i * 7.5]);
  for (let i = 0; i < 5; i++) lampPos.push([(i % 2 ? 1 : -1) * 2.7, 0, 9 + i * 8]);
  const halos = [], bulb = new THREE.MeshBasicMaterial({ color: 0xffd080 });
  for (const [x, y, z] of lampPos) {
    mesh(cyl(0.06, 0.08, 3.0, 7), pole, [x, y + 1.3, z], still);
    mesh(sph(0.17, 10, 8), bulb, [x, y + 2.9, z], scene, { cast: false });
    const h = sprite(dotTex(), 0xffa840, 0.7, 2.4, scene, true); h.position.set(x, y + 2.9, z); halos.push(h);
  }
  const clothes = [];
  [['#e8582a', -7.4, 3.4], ['#2a8ad8', -6.6, 3.4], ['#f6bc1c', -5.8, 3.4], ['#3aa04a', 3.0, 16.5], ['#d84a8a', 3.8, 16.5], ['#f0ece0', 4.6, 16.5]].forEach(([col, x, z]) => {
    const c = mesh(box(0.62, 0.8, 0.05), lam(col), [x, 1.45, z], scene); clothes.push(c);
  });
  for (const [x0, z] of [[-6.6, 3.4], [3.8, 16.5]]) { mesh(box(2.8, 0.03, 0.03), pole, [x0, 1.88, z], still); for (const s of [-1.4, 1.4]) mesh(cyl(0.05, 0.06, 1.95, 7), pole, [x0 + s, 0.95, z], still); }
  for (let i = 0; i < 16; i++) { const x = (i % 2 ? 1 : -1) * (3.4 + r() * 1.2), z = 6 + r() * 30; mesh(cyl(0.34, 0.26, 0.5, 12), lam(0xb08a48), [x, 0.25, z], still); }
  [[-3.6, -3, 1.6, 0xffd0a0], [3.8, -18, 1.5, 0xb0e0e8], [-3.7, -28, 1.7, 0xe8f0c0], [20, -5, 0.15, 0xffffff], [-20, -16, 0.4, 0xffd0a0], [3.6, -36, 1.55, 0xffffff]].forEach(([x, z, ry, col]) => { const k = P.makeCanoe(col); k.position.set(x, -0.36, z); k.rotation.y = ry; k.scale.setScalar(0.85); still.add(k); });
  for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 60, z = -r() * 2.2; if (Math.abs(x) < 2.2) continue; const s = P.makeRock(200 + i, 0.12 + r() * 0.25, 0.1 + r() * 0.15, 0.12 + r() * 0.25); s.position.set(x, -0.1, z); scene.add(s); }
  bake(scene, still);
  bakeStatic(scene, clothes);
  // huellas en el barro: piecitos de niña, un pie y un hueco
  const prints = group(scene);
  for (let i = 0; i < 8; i++) {
    const x = 2.6 + i * 0.62, z = 2.3 + i * 0.27;
    makeFootprint(prints, x, 0.02, z + 0.55 + (i % 2) * 0.16, Math.PI / 2 - 0.4, 'pie', 0.75);
    makeFootprint(prints, x + 0.3, 0.02, z - 0.2, Math.PI / 2 - 0.4, i % 2 ? 'hueco' : 'pie', 1.2);
  }

  const c = cast(), all = list(c); all.forEach((d) => scene.add(d.root));
  const pr = propKit(scene);
  const fire = motes({ n: 240, box: [-22, 0.3, -36, 22, 6, 24], size: 0.2, color: 0xfff07a, opacity: 0.95, seed: 5 }); scene.add(fire);
  const dust = motes({ n: 200, box: [-15, 0.3, -14, 15, 7, 24], size: 0.07, color: 0xffe8b0, opacity: 0.75, seed: 7 }); scene.add(dust);
  const mist = mistLayer(scene, 40, [90, -56, -8], 0, 3);
  return {
    scene, c, all, pr, prints, lamp: rig.lamp,
    preset(n) {
      rig.apply(n, water);
      houses.forEach((h) => { h.glow.color.set(rig.cur.glow); h.inside.color.set(rig.cur.night ? 0xffa24a : 0x1c1008); });
      mist.set(rig.cur.mist[0], rig.cur.mist[1]); fire.visible = rig.cur.night; dust.visible = !rig.cur.night;
      const lit = rig.cur.night || n === 'dusk';
      halos.forEach((h) => (h.visible = lit)); bulb.color.set(lit ? 0xffd080 : 0xd8d0b0);
    },
    reset(t, focus) {
      hide(all, pr); prints.visible = false; rig.lamp.intensity = 0; rig.aim(focus);
      fire.tick(t, { drift: 0.7 }); dust.tick(t, { rise: 0.12, drift: 0.5 }); mist.tick(t);
      clothes.forEach((c, i) => (c.rotation.x = Math.sin(t * 2 + i) * 0.14));
      pr.torch.forEach((x) => x.flame.tick(t));
    },
  };
}

// ---------- manglar ----------
export function mangroveScene() {
  const scene = new THREE.Scene();
  const rig = outdoorRig(scene);
  const water = makeWater(500, 300); water.mesh.position.set(0, -0.32, -110); scene.add(water.mesh);
  const mudT = groundTex('#877254', ['#6a5638', '#a68c68', '#5a5434', '#7a8c4a'], 40, 14, 29);
  // orilla de barro donde ocurre todo (z >= -4) y canal de agua detrás
  const shore = new THREE.PlaneGeometry(300, 70, 120, 70);
  { const p = shore.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -Math.max(0, (y - 32.5) / 2.5) * 0.8 + (Math.abs(x) > 7 ? Math.sin(x * 1.7) * Math.sin(y * 1.3) * 0.12 : 0)); } shore.computeVertexNormals(); }
  mesh(shore, lam(0xffffff, { map: mudT }), [0, 0.004, 31], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  const r = rng(83), fl = makeFlora(scene);
  const bark = lam(0xffffff, { map: P.woodTex('#8a6c50', '#4a3424', 2, 1, 51) }), bark2 = lam(0x6e5440);
  const greens = [0x3f8a3a, 0x57983a, 0x2f7040, 0x6aa236];
  // árbol de mangle: raíces zancudas arqueadas
  const mangrove = (x, z, s) => {
    const h = 1.5 * s + r() * s;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.283 + r() * 0.5, R = (1.0 + r() * 0.9) * s;
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, h * (0.65 + r() * 0.5), z), new THREE.Vector3(x + Math.cos(a) * R * 0.85, h * (0.9 + r() * 0.3), z + Math.sin(a) * R * 0.85), new THREE.Vector3(x + Math.cos(a) * R * 1.2, -0.45, z + Math.sin(a) * R * 1.2));
      mesh(new THREE.TubeGeometry(curve, 14, (0.055 + r() * 0.035) * s, 7), i % 2 ? bark : bark2, null, scene);
    }
    const top = [x + (r() - 0.5) * s, h + (2.2 + r()) * s, z + (r() - 0.5) * s];
    const d = new THREE.Vector3(top[0] - x, top[1] - h, top[2] - z);
    const trunk = mesh(new THREE.CylinderGeometry(0.1 * s, 0.2 * s, d.length() + 0.4, 9), bark, null, scene);
    trunk.position.set((x + top[0]) / 2, (h + top[1]) / 2 - 0.1, (z + top[2]) / 2);
    trunk.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    for (let i = 0; i < 4; i++) fl.bush(top[0] + (r() - 0.5) * 2.4 * s, top[2] + (r() - 0.5) * 2.4 * s, (1.1 + r() * 0.5) * s, greens[(r() * 4) | 0], top[1] - 0.6 * s + (r() - 0.3) * s);
  };
  // claro central en |x|<5, z entre -3 y 7
  [[-6.5, -1.5, 1.15], [6.8, -2.2, 1.2], [-9, 3.5, 1.3], [9.5, 2.5, 1.25], [-5.8, -6.5, 1.0], [5.4, -7.5, 1.05], [-13, -3, 1.4], [13, -4, 1.45], [-11, 10, 1.2], [11.5, 11, 1.2]].forEach((a) => mangrove(...a));
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1; mangrove(s * (8 + r() * 26), -22 + r() * 36, 0.9 + r() * 0.7); }
  for (let i = 0; i < 34; i++) { const x = (r() - 0.5) * 70, z = -24 - r() * 22; if (Math.abs(x) > 13) mangrove(x, z, 1.1 + r() * 0.8); }
  for (let i = 0; i < 130; i++) fl.tree((r() - 0.5) * 200, -58 - r() * 45, 1.3 + r() * 1.1);
  for (let i = 0; i < 24; i++) fl.palm((r() - 0.5) * 120, -50 - r() * 8, 1.2 + r() * 0.5);
  for (let i = 0; i < 150; i++) { const x = (r() - 0.5) * 70, z = -20 + r() * 34; if (Math.abs(x) > 5.5) fl.bush(x, z, 0.3 + r() * 0.5, undefined, -0.1); }
  fl.grass(-18, -2.5, -4.5, 9, 420); fl.grass(4.5, -2.5, 18, 9, 420);
  for (let i = 0; i < 60; i++) { const x = (r() - 0.5) * 50; if (Math.abs(x) > 5) fl.reed(x, -3.8 - r() * 2, 0.7 + r() * 0.6); }
  fl.build();
  const far = new THREE.Group(), stiltM = lam(0x3a2814), deck = lam(0x7a5430), glows = [];
  [[-10.5, -40, '#4fb0b8', 0.3], [-4.8, -46, '#e8b04a', 0.1], [0.8, -42, '#d86a5a', -0.05], [6.6, -47, '#7ab060', -0.15], [11.5, -39, '#c88ac0', -0.3]].forEach(([x, z, wall, ry]) => {
    const g = group(far, [x, 0, z]); g.rotation.y = ry;
    for (const px of [-2, 0, 2]) for (const pz of [-1.4, 1.6]) mesh(cyl(0.11, 0.13, 2.0, 6), stiltM, [px, 0.5, pz], g);
    mesh(box(4.8, 0.14, 4.0), deck, [0, 1.5, 0.2], g);
    const h = P.makeHouse(g, 0, 0, 0, { wall }); h.g.position.y = 1.57; glows.push(h.glow);
    const s = sprite(dotTex(), 0xffa840, 0.55, 2.2, scene, true); s.position.set(x, 3.0, z + 2.6);
  });
  bake(scene, far);
  for (let i = 0; i < 34; i++) { const x = (r() - 0.5) * 34, z = -3 + r() * 12; if (Math.abs(x) < 3.5) continue; const s = P.makeRock(400 + i, 0.15 + r() * 0.3, 0.1 + r() * 0.2, 0.15 + r() * 0.3); s.position.set(x, 0, z); scene.add(s); }

  bakeStatic(scene);
  const c = cast(), all = list(c); all.forEach((d) => scene.add(d.root));
  const pr = propKit(scene);
  const fire = motes({ n: 200, box: [-14, 0.2, -16, 14, 5.5, 3], size: 0.17, color: 0xfff07a, opacity: 0.95, seed: 25 }); scene.add(fire);
  const mist = mistLayer(scene, 44, [60, -30, 2], -0.1, 13);
  return {
    scene, c, all, pr, lamp: rig.lamp,
    preset(n) { rig.apply(n, water); glows.forEach((g) => g.color.set(rig.cur.night ? 0xffb048 : 0x2a1c12)); mist.set(rig.cur.mist[0], rig.cur.mist[1]); fire.visible = rig.cur.night; },
    reset(t, focus) {
      hide(all, pr); rig.lamp.intensity = 0; rig.aim(focus);
      fire.tick(t, { drift: 0.6 }); mist.tick(t); pr.torch.forEach((x) => x.flame.tick(t));
    },
  };
}

// ---------- cuarto de la casa ----------
export function roomScene() {
  const scene = new THREE.Scene();
  const bg = canvasTex(8, 256, (g, w, h) => { g.fillStyle = '#1c1208'; g.fillRect(0, 0, w, h); });
  scene.background = bg;
  const r = rng(91);
  const hemi = new THREE.HemisphereLight(0xaec4ff, 0x4a3424, 1.6);
  const key = new THREE.DirectionalLight(0xbcd4ff, 1.8); key.position.set(5, 8, 7); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });
  const lamp = new THREE.PointLight(0xffa850, 8, 12, 1.5); lamp.position.set(-2.8, 3.0, 0.4);
  const moon = new THREE.PointLight(0x6a9cff, 12, 11, 1.4); moon.position.set(2.6, 2.4, -2);
  scene.add(hemi, key, lamp, moon);
  mesh(new THREE.PlaneGeometry(24, 24), lam(0xffffff, { map: P.woodTex('#8a5a34', '#2e1808', 4, 4, 3) }), [0, 0, 4], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  const wallT = P.woodTex('#3f8a92', '#16424a', 2, 2, 22);
  const wm = lam(0xffffff, { map: wallT });
  // pared del fondo con puerta abierta a la derecha
  for (let i = 0; i < 40; i++) {
    const x = -7.8 + i * 0.4;
    if (x > 1.35 && x < 3.85) { mesh(box(0.385, 4.4, 0.14), wm, [x, 5.6, -3.1], scene); continue; }
    mesh(box(0.385, 7.8, 0.14), wm, [x, 3.9 + (i % 2) * 0.02, -3.1], scene);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++) mesh(box(0.14, 7.8, 0.385), wm, [s * 6.1, 3.9, -3 + i * 0.4], scene);
  const doorT = canvasTex(384, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#20468e'); gr.addColorStop(0.6, '#6e9ed8'); gr.addColorStop(1, '#2a4c7a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4f8ff'; g.beginPath(); g.arc(270, 90, 36, 0, 7); g.fill();
    const q = rng(4);
    g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) g.fillRect(q() * w, q() * 200, 2, 2);
    for (const [col, base] of [['#1e3e70', 300], ['#122a50', 350]]) { g.fillStyle = col; for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(q() * w, base + q() * 50, 14 + q() * 30, 0, 7); g.fill(); } g.fillRect(0, base + 30, w, h); }
    g.fillStyle = '#3a68a8'; g.fillRect(0, 420, w, 92); g.strokeStyle = 'rgba(220,235,255,.6)'; g.lineWidth = 3; for (let i = 0; i < 24; i++) { const y = 426 + q() * 80, x = q() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 + q() * 30, y); g.stroke(); }
    g.fillStyle = '#4a3420'; g.fillRect(0, 488, w, 24);
  });
  const dawnT = canvasTex(384, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7a84b8'); gr.addColorStop(0.55, '#f4bc98'); gr.addColorStop(1, '#8a8090'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffe2a8'; g.beginPath(); g.arc(230, 285, 40, 0, 7); g.fill();
    const q = rng(4);
    for (const [col, base] of [['#6a6c84', 300], ['#485260', 350]]) { g.fillStyle = col; for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(q() * w, base + q() * 50, 14 + q() * 30, 0, 7); g.fill(); } g.fillRect(0, base + 30, w, h); }
    g.fillStyle = '#9a8c9c'; g.fillRect(0, 420, w, 92); g.strokeStyle = 'rgba(255,225,200,.7)'; g.lineWidth = 3; for (let i = 0; i < 24; i++) { const y = 426 + q() * 80, x = q() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 + q() * 30, y); g.stroke(); }
    g.fillStyle = '#5a4430'; g.fillRect(0, 488, w, 24);
  });
  const doorM = new THREE.MeshBasicMaterial({ map: doorT });
  mesh(new THREE.PlaneGeometry(2.6, 3.5), doorM, [2.6, 1.72, -3.3], scene, { cast: false, receive: false });
  const frame = lam(0xf0d890);
  for (const x of [1.36, 3.84]) mesh(box(0.14, 3.5, 0.26), frame, [x, 1.75, -3.04], scene);
  mesh(box(2.6, 0.16, 0.26), frame, [2.6, 3.46, -3.04], scene);
  // techo de palma y vigas
  mesh(box(14, 0.22, 0.22), lam(0x4a2a12), [0, 5.3, -2.7], scene);
  const th = lam(0xffffff, { map: P.thatchTex(), side: THREE.DoubleSide });
  mesh(box(14, 0.12, 4), th, [0, 6.4, -1.6], scene, { r: [0.55, 0, 0] });
  // colgados: red, canasto y farol
  const net = P.makeNet(2.4, 2.0); net.position.set(-4.3, 3.6, -2.9); scene.add(net);
  for (let i = 0; i < 6; i++) { const f = P.makeFish(); f.position.set(-1.9 + i * 0.36, 4.5, -2.85); f.rotation.z = Math.PI / 2; f.scale.setScalar(0.8); scene.add(f); mesh(cyl(0.006, 0.006, 0.55, 4), lam(0x2a1a0a), [-1.9 + i * 0.36, 5.0, -2.85], scene, { cast: false }); }
  mesh(cyl(0.012, 0.012, 1.8, 5), lam(0x2a1a10), [-2.8, 4.3, -1.6], scene);
  const lantern = group(scene, [-2.8, 3.3, -1.6]);
  const glowM = new THREE.MeshBasicMaterial({ color: 0xffc860 });
  mesh(cyl(0.16, 0.16, 0.32, 14), glowM, [0, 0, 0], lantern, { cast: false });
  for (const y of [-0.2, 0.2]) mesh(cyl(0.2, 0.2, 0.07, 14), lam(0x2a1a10), [0, y, 0], lantern, { cast: false });
  const halo = sprite(dotTex(), 0xffa040, 0.5, 1.8, lantern, true);
  // camas: la grande de la mamá y la pequeña de la niña
  const bed = (x, z, w, l, col, col2) => {
    const g = group(scene, [x, 0, z]);
    mesh(box(w, 0.2, l), lam(0x6a3a18), [0, 0.42, 0], g);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(cyl(0.08, 0.07, 0.45, 8), lam(0x4a2a12), [sx * (w / 2 - 0.1), 0.22, sz * (l / 2 - 0.1)], g);
    mesh(box(w - 0.08, 0.2, l - 0.08), lam(0xefe6d2), [0, 0.6, 0], g);
    const pillow = mesh(sph(0.34, 18, 12), lam(0xfbf6ea), [-w / 2 + 0.42, 0.78, 0], g, { s: [0.9, 0.45, 1.5] });
    const blanket = mesh(box(w * 0.56, 0.16, l + 0.04), cloth(col, col2, 'plaid'), [w * 0.2, 0.74, 0], g);
    return { g, blanket };
  };
  const big = bed(-2.3, -1.2, 3.2, 1.5, '#d85a2a', '#ffe0a0');
  const small = bed(1.3, 1.1, 2.3, 1.15, '#2a8a6a', '#c8f8e0');
  mesh(cyl(0.34, 0.26, 0.42, 16), lam(0xb08a48), [-4.8, 0.22, 0.6], scene);
  mesh(cyl(1.1, 1.1, 0.02, 30), lam(0xc89a5a), [-0.6, 0.015, 1.9], scene, { cast: false });
  const c = { nay: makeDoll(nayeliOpts()), ros: makeDoll(rosauraOpts()) };
  const all = [c.nay, c.ros]; all.forEach((d) => scene.add(d.root));
  const dust = motes({ n: 90, box: [-5, 0.5, -2.8, 5, 5, 3], size: 0.04, color: 0xcfe0ff, opacity: 0.8, seed: 19 }); scene.add(dust);
  return {
    scene, c, all, small, big,
    preset(n) {
      const night = n === 'night', dawn = n === 'dawn';
      doorM.map = dawn ? dawnT : doorT;
      hemi.color.set(night ? 0x9ab8ff : dawn ? 0xffe0d8 : 0xffdcb4); hemi.intensity = night ? 1.75 : 1.6;
      key.color.set(night ? 0xbcd4ff : dawn ? 0xffd8b8 : 0xffc890); key.intensity = night ? 1.6 : 2.0;
      lamp.intensity = night ? 4 : dawn ? 3 : 16; glowM.color.set(night ? 0x8a5a20 : 0xffc860); halo.material.opacity = night ? 0.18 : 0.55;
    },
    reset(t) {
      all.forEach((d) => { d.root.visible = false; d.body.rotation.y = 0; }); small.blanket.position.y = big.blanket.position.y = 0.74;
      lantern.rotation.z = Math.sin(t * 1.1) * 0.04; dust.tick(t, { rise: 0.08, drift: 0.2 });
    },
  };
}
