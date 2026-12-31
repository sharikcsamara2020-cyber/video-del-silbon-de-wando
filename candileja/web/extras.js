// Personajes y utilería que aparecen desde la parte 2 (incendio, cenizas, puerta del cielo, Nicanor y doña Elvira).
// Se crean una sola vez y nacen ocultos; caserio.reset() los vuelve a ocultar en cada cuadro.
import * as THREE from 'three';
import { makeDoll, cloth } from './doll.js';
import { makeFeltHat, withHat } from './llano.js';
import * as P from './props.js';
import { flameQuad, groundGlow } from './flames.js';
import { group, mesh, lam, sph, cyl, box, tor, rng, sprite, motes, dotTex, clamp, lerp } from './util.js';

const plain = (a, b) => cloth(a, b, 'plain');
export const CASA = [-7.4, 0, -0.6], CASA_RY = 0.24;
export const CIELO = [0, 120, -30];

function houseFire(S) {
  const g = group(S.scene, CASA); g.rotation.y = CASA_RY;
  // [x, y, z, ancho, alto, retardo]
  const spots = [
    [-1.9, 2.8, 1.9, 1.7, 2.3, 0.0], [0.1, 3.1, 1.65, 2.0, 2.8, 0.12], [1.9, 2.8, 1.9, 1.6, 2.2, 0.24],
    [-1.0, 3.5, 0.6, 2.2, 3.2, 0.2], [1.1, 3.6, 0.3, 2.1, 3.0, 0.35], [-2.3, 3.2, -0.4, 1.7, 2.4, 0.5], [2.4, 3.1, -0.5, 1.6, 2.3, 0.55],
    [0.0, 3.8, -0.2, 2.4, 3.6, 0.45], [-1.6, 2.9, -1.7, 1.6, 2.2, 0.65], [1.5, 2.9, -1.7, 1.6, 2.2, 0.7],
    [-1.55, 1.15, 2.0, 0.75, 1.3, 0.4], [2.45, 0.05, 1.8, 0.9, 2.0, 0.6], [-2.5, 0.05, 1.5, 0.9, 1.9, 0.75],
    [-0.85, 0.0, 2.05, 0.45, 1.5, 0.3], [0.9, 0.0, 2.05, 0.45, 1.7, 0.5],
  ];
  const q = spots.map(([x, y, z, w, h, d], i) => { const m = flameQuad(w, h, i * 1.7 + 0.3, 0, g); m.position.set(x, y, z); m.userData.d = d; return m; });
  const floor = groundGlow(g, 7.5); floor.position.y = 0.2;
  const sparks = motes({ n: 160, box: [-3, 2.5, -2, 3, 9.5, 2.6], size: 0.13, color: 0xffa040, seed: 31 }); g.add(sparks);
  const halo = sprite(dotTex(), 0xff6a18, 0.3, 11, g, true); halo.position.set(0, 3.4, -0.4); halo.material.fog = false;
  g.k = 1; g.door = 1; g.win = 1;
  const at = new THREE.Vector3();
  g.tick = (t, cam) => {
    q.forEach((m, i) => {
      let s = clamp((g.k - m.userData.d * 0.6) / 0.4);
      if (i >= 13) s *= g.door;
      if (i === 10) s *= g.win;
      m.visible = s > 0.01; m.material.uniforms.power.value = s;
      const f = 1 + Math.sin(t * (9 + (i % 4)) + i) * 0.1 + Math.sin(t * 19 + i) * 0.05;
      m.scale.set(0.55 + s * 0.45, (0.3 + 0.7 * s) * f, 1);
      if (cam) { m.getWorldPosition(at); m.rotation.y = Math.atan2(cam.position.x - at.x, cam.position.z - at.z) - g.rotation.y; }
    });
    sparks.visible = g.k > 0.3; sparks.tick(t, { rise: 1.8, drift: 0.5 });
    halo.material.opacity = 0.3 * g.k; floor.material.opacity = 0.65 * g.k;
  };
  g.visible = false;
  S.bonfires.push(g); // así faceCam la orienta y reset la apaga
  return g;
}

// candela regada donde cayó la lámpara
function spill(S) {
  const g = group(S.scene, [-4.75, 0, 2.45]);
  const q = [[0, 0, 0.9, 1.25], [0.4, 0.2, 0.6, 0.8], [-0.45, -0.1, 0.65, 0.9], [0.1, -0.4, 0.7, 1.0], [-0.2, 0.35, 0.45, 0.6]].map(([x, z, w, h], i) => { const m = flameQuad(w, h, i * 2.3 + 1, 0, g); m.position.set(x, 0.02, z); return m; });
  const floor = groundGlow(g, 1.9); floor.position.y = 0.21;
  g.k = 1;
  g.tick = (t, cam) => {
    q.forEach((m, i) => { const f = 1 + Math.sin(t * (11 + i) + i) * 0.14; m.scale.set(0.4 + g.k * 0.6, (0.25 + g.k * 0.75) * f, 1); if (cam) m.rotation.y = Math.atan2(cam.position.x - g.position.x, cam.position.z - g.position.z); });
    floor.material.opacity = 0.7 * g.k;
  };
  g.visible = false; S.bonfires.push(g); S.charco = g;
}

function ruins(S) {
  const g = group(S.scene, CASA); g.rotation.y = CASA_RY;
  const char = lam(0x1d140e), char2 = lam(0x33231a), ash = lam(0x5a5450), r = rng(404);
  mesh(box(4.7, 0.06, 3.5), ash, [0, 0.03, 0], g);
  for (let i = 0; i < 15; i++) { const h = 0.3 + r() * r() * 1.5; mesh(box(0.34, h, 0.16), r() < 0.5 ? char : char2, [-2.25 + i * 0.32, h / 2, -1.8], g); }
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const h = 0.25 + r() * r() * 1.4; mesh(box(0.16, h, 0.36), r() < 0.5 ? char : char2, [s * 2.4, h / 2, -1.6 + i * 0.35], g); }
  for (const x of [-2.4, -0.75, 0.75, 2.4]) { const h = 0.7 + r() * 1.4; mesh(cyl(0.07, 0.09, h, 8), char, [x, h / 2, 1.8], g, { r: [0, 0, (r() - 0.5) * 0.2] }); }
  for (let i = 0; i < 9; i++) mesh(cyl(0.07, 0.07, 1.2 + r() * 2, 7), i % 2 ? char : char2, [(r() - 0.5) * 3.6, 0.12 + r() * 0.35, (r() - 0.5) * 2.6], g, { r: [Math.PI / 2 + (r() - 0.5) * 0.4, r() * 3, (r() - 0.5) * 0.6] });
  const hot = new THREE.MeshBasicMaterial({ color: 0xff6a18 });
  const embers = Array.from({ length: 26 }, () => mesh(sph(0.035, 6, 5), hot, [(r() - 0.5) * 4.2, 0.1 + r() * 0.25, (r() - 0.5) * 3], g, { cast: false }));
  g.tick = (t, k = 1) => { hot.color.set(0xff6a18).multiplyScalar(0.55 + 0.45 * Math.sin(t * 3)); embers.forEach((e, i) => (e.visible = i < k * 26)); };
  g.visible = false; S.pr.ruina = g;
  return g;
}

// el techo cayendo
function fallingRoof(S) {
  const g = group(S.scene, CASA); g.rotation.y = CASA_RY;
  const thatch = lam(0x7a5426), dark = lam(0x2a1a0c), r = rng(505);
  const panel = (s) => {
    const p = group(g);
    mesh(box(5.6, 0.14, 2.9), thatch, [0, 0, 0], p);
    for (let i = 0; i < 26; i++) mesh(box(0.14 + r() * 0.3, 0.06, 0.6 + r() * 1.4), dark, [(r() - 0.5) * 5.2, 0.09, (r() - 0.5) * 2.2], p, { r: [0, (r() - 0.5) * 0.5, 0] });
    p.userData.s = s; return p;
  };
  const a = panel(1), b = panel(-1);
  g.tick = (u) => [a, b].forEach((p) => {
    const s = p.userData.s, k = clamp(u * u);
    p.position.set(0, lerp(3.35, 0.35 + (s > 0 ? 0.12 : 0), k), lerp(s * 1.25, s * 0.85, k));
    p.rotation.set(lerp(s * 0.48, -s * 0.16, k), s * 0.12 * k, s * 0.1 * k);
  });
  g.visible = false; S.pr.techo = g;
  return g;
}

function kerosene(S) {
  const t = group(S.scene); const wood = lam(0x8a5a30);
  mesh(box(0.56, 0.06, 0.46), wood, [0, 0.62, 0], t);
  for (const x of [-0.22, 0.22]) for (const z of [-0.17, 0.17]) mesh(cyl(0.025, 0.03, 0.6, 7), wood, [x, 0.3, z], t);
  t.visible = false; S.pr.mesa = t;
  const g = new THREE.Group(), brass = new THREE.MeshPhongMaterial({ color: 0xc89a30, shininess: 70, specular: 0xccaa66 });
  mesh(cyl(0.13, 0.15, 0.05, 16), brass, [0, 0.025, 0], g); mesh(sph(0.11, 16, 12), brass, [0, 0.11, 0], g, { s: [1, 0.75, 1] });
  mesh(cyl(0.05, 0.06, 0.05, 12), brass, [0, 0.2, 0], g);
  const flame = P.makeFlame(g, [0, 0.22, 0], 0.34);
  mesh(cyl(0.06, 0.085, 0.24, 16, true), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }), [0, 0.34, 0], g, { cast: false });
  mesh(tor(0.13, 0.008, Math.PI), brass, [0, 0.3, 0], g);
  g.tick = (tt) => flame.tick(tt);
  g.scale.setScalar(1.25); g.visible = false; S.scene.add(g); S.pr.lampara = g;
}

// siluetas de los dos muchachos en la ventana encendida
function silhouettes(S) {
  const g = group(S.scene, CASA); g.rotation.y = CASA_RY;
  const m = new THREE.MeshBasicMaterial({ color: 0x1c0802 });
  const who = [-1.67, -1.37].map((x, i) => {
    const p = group(g, [x, 1.32, 1.93]);
    mesh(sph(0.1, 14, 10), m, [0, 0.2, 0], p, { s: [1, 1.1, 0.4], cast: false });
    mesh(sph(0.15, 14, 10), m, [0, 0, 0], p, { s: [1, 0.8, 0.3], cast: false });
    const arms = [-1, 1].map((s) => { const a = group(p, [s * 0.09, 0.04, 0.01]); mesh(box(0.035, 0.26, 0.02), m, [0, 0.13, 0], a, { cast: false }); return a; });
    p.userData = { x, i, arms }; return p;
  });
  g.tick = (t) => who.forEach((p) => {
    const { x, i, arms } = p.userData;
    p.position.x = x + Math.sin(t * 5 + i * 2) * 0.05; p.position.y = 1.32 + Math.abs(Math.sin(t * 6.5 + i)) * 0.06;
    arms.forEach((a, k) => (a.rotation.z = (k ? -1 : 1) * (0.35 + Math.sin(t * 9 + i + k * 2) * 0.35)));
  });
  g.visible = false; S.pr.sombras = g;
}

function ashes(S) {
  const g = group(S.scene), r = rng(606), grey = lam(0x8e8a86), light = lam(0xd8d4ce);
  for (const [x, z, s] of [[-7.95, 2.75, 1], [-6.95, 3.05, 0.9], [-6.0, 2.7, 0.95]]) {
    mesh(sph(0.36, 20, 12), grey, [x, 0.03, z], g, { s: [s, 0.42 * s, s * 0.9] });
    for (let i = 0; i < 46; i++) { const a = r() * 6.28, q = r() * 0.42; mesh(sph(0.02 + r() * 0.025, 6, 4), r() < 0.5 ? light : grey, [x + Math.cos(a) * q * s, 0.02 + Math.max(0, 0.15 * (1 - q / 0.4)) * s, z + Math.sin(a) * q * s], g, { cast: false }); }
  }
  g.visible = false; S.pr.cenizas = g;
}

function lights(S) {
  const g = group(S.scene);
  const list = [0, 1, 2].map((i) => {
    const q = group(g);
    mesh(sph(i ? 0.09 : 0.12, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff0b0, fog: false }), [0, 0, 0], q, { cast: false });
    const h = sprite(dotTex(), 0xff9a28, 0.9, i ? 1.0 : 1.35, q, true); h.material.fog = false;
    q.userData.h = h; return q;
  });
  g.list = list;
  g.visible = false; S.pr.luces = g;
}

function smokes(S) {
  const g = group(S.scene);
  const cols = [[[-8.6, 2.6, -0.6], 3.6], [[-6.4, 2.8, -0.2], 4.2], [[-7.4, 2.4, -1.4], 3.2]].map(([p, rise]) => P.makeSmoke(g, p, { n: 16, rise: rise * 1.5, size: 1.9, color: 0x4a4248, opacity: 0.6, drift: 1.6, speed: 0.2 }));
  const low = [[[-8.3, 0.2, -0.8], 2.4], [[-6.7, 0.2, 0.2], 2.0]].map(([p, rise]) => P.makeSmoke(g, p, { n: 12, rise, size: 0.8, color: 0xc0bcc0, opacity: 0.5, drift: 0.8, speed: 0.18 }));
  const door = P.makeSmoke(g, [-6.95, 0.3, 1.3], { n: 16, rise: 2.4, size: 1.1, color: 0x6a6266, opacity: 0.55, drift: 0.6, speed: 0.34 });
  g.tick = (t, mode) => {
    cols.forEach((s) => { s.visible = mode === 'fire'; s.tick(t); });
    low.forEach((s) => { s.visible = mode === 'ruin'; s.tick(t); });
    door.visible = mode === 'fire'; door.tick(t);
  };
  g.visible = false; S.pr.humos = g;
}

// las puertas del cielo, sobre un mar de nubes
function heaven(S) {
  const g = group(S.scene, CIELO), r = rng(808);
  const cloud = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x6a6480 });
  const puff = (x, y, z, s) => mesh(sph(1, 16, 12), cloud, [x, y, z], g, { s: [s, s * 0.5, s * 0.9], cast: false, receive: false });
  for (let i = 0; i < 300; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 30, s = 1.3 + r() * 2.4; puff(Math.cos(a) * q, -0.5 * s - 0.25 - r() * 0.7, Math.sin(a) * q + 2, s); }
  for (let i = 0; i < 170; i++) { const a = r() * 6.28, q = 30 + r() * 75, s = 5 + r() * 8; puff(Math.cos(a) * q, -5 - r() * 3, Math.sin(a) * q, s); }
  for (const [x, y, z, s] of [[-9, 0.4, -7, 3.2], [9.5, 0.6, -8, 3.6], [-12, 1.6, -11, 3], [12.5, 1.8, -10, 2.8], [-6.5, -0.2, -8.5, 2.2], [6.8, -0.1, -8.8, 2.4]]) puff(x, y, z, s);
  const gold = new THREE.MeshPhongMaterial({ color: 0xffd060, emissive: 0x8a5a08, shininess: 80, specular: 0xffeecc });
  const Z = -7;
  for (const x of [-2.7, 2.7]) { mesh(cyl(0.3, 0.36, 6.6, 18), gold, [x, 3.3, Z], g); mesh(sph(0.46, 18, 14), gold, [x, 6.8, Z], g); mesh(cyl(0.48, 0.52, 0.3, 18), gold, [x, 0.15, Z], g); }
  mesh(tor(2.7, 0.17, Math.PI, 48), gold, [0, 6.6, Z], g); mesh(tor(2.2, 0.08, Math.PI, 48), gold, [0, 6.6, Z], g);
  for (let i = 1; i < 10; i++) { const a = (i / 10) * Math.PI; mesh(cyl(0.045, 0.045, 0.55, 8), gold, [Math.cos(a) * 2.45, 6.6 + Math.sin(a) * 2.45, Z], g, { r: [0, 0, a - Math.PI / 2] }); }
  const doors = [-1, 1].map((s) => {
    const p = group(g, [s * 2.4, 0, Z]);
    for (let i = 0; i < 7; i++) { const h = 5.6 + Math.sin((i / 6) * 1.57) * 1.1; mesh(cyl(0.045, 0.045, h, 8), gold, [-s * (0.12 + i * 0.36), h / 2 + 0.2, 0], p); mesh(sph(0.09, 10, 8), gold, [-s * (0.12 + i * 0.36), h + 0.22, 0], p); }
    for (const y of [0.5, 2.6, 5.0]) mesh(box(2.34, 0.11, 0.09), gold, [-s * 1.19, y, 0], p);
    for (const [x, y] of [[0.7, 3.8], [1.75, 3.8], [0.7, 1.5], [1.75, 1.5]]) mesh(tor(0.4, 0.05), gold, [-s * x, y, 0], p);
    p.userData.s = s; return p;
  });
  const halo = sprite(dotTex(), 0xffe0a0, 0.8, 17, g, true); halo.position.set(0, 3.2, Z - 2.5); halo.material.fog = false;
  const core = sprite(dotTex(), 0xffffff, 0.75, 6, g, true); core.position.set(0, 3.0, Z - 2); core.material.fog = false;
  const rays = Array.from({ length: 11 }, (_, i) => {
    const geo = new THREE.PlaneGeometry(0.5 + r() * 0.8, 20); geo.translate(0, 10, 0);
    const m = mesh(geo, new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), [0, 3.0, Z - 1.5], g, { cast: false, receive: false });
    m.userData.a = -1.5 + (i / 10) * 3.0; return m;
  });
  const sparks = motes({ n: 220, box: [-14, 0, -8, 14, 9, 14], size: 0.1, color: 0xfff0b0, seed: 44 }); g.add(sparks);
  g.tick = (t, { open = 0, glow = 1 } = {}) => {
    doors.forEach((p) => (p.rotation.y = -p.userData.s * open * 1.25));
    halo.material.opacity = 0.6 * glow * (1 + Math.sin(t * 2.2) * 0.06); halo.scale.setScalar(17 * (0.8 + glow * 0.3));
    core.material.opacity = Math.min(1, 0.55 * glow);
    rays.forEach((m, i) => { m.rotation.z = m.userData.a + Math.sin(t * 0.35 + i) * 0.07; m.material.opacity = 0.055 * glow * (0.7 + 0.5 * Math.sin(t * 1.3 + i * 2)); });
    sparks.tick(t, { rise: 0.35, drift: 0.5 });
  };
  g.visible = false; S.pr.cielo = g;
}

export function extras(S) {
  if (S.x) return S.x;
  const doll = (k, d) => { d.root.visible = false; S.c[k] = d; S.scene.add(d.root); return d; };
  doll('nic', withHat(makeDoll({ skin: '#b9784c', shirt: cloth('#f2efe6', '#2a5ad8', 'stripes'), pants: plain('#5a4a34', '#3a2e1c'), hair: '#140c06', shoe: '#3a2414', seed: 71, scale: 1.08 }), makeFeltHat(0x8a6a3a, 0x7a2a1a, 0.48)));
  doll('elv', makeDoll({ skin: '#ac7048', shirt: plain('#d4ead0', '#8ab090'), skirt: cloth('#23457a', '#9ac4f4', 'stripes'), hairStyle: 'bun', hair: '#5c4c44', seed: 73, wrinkles: true }));
  const fire = houseFire(S);
  spill(S);
  ruins(S); fallingRoof(S); kerosene(S); silhouettes(S); ashes(S); lights(S); smokes(S); heaven(S);
  // copias de los tiestos para romper tres ollas
  const shards2 = S.pr.shards.clone(), shards3 = S.pr.shards.clone();
  [shards2, shards3].forEach((g, k) => { g.visible = false; g.children.forEach((q, i) => (q.userData = { ...S.pr.shards.children[(i + 7 * (k + 1)) % S.pr.shards.children.length].userData })); S.scene.add(g); S.pr['shards' + (k + 2)] = g; });
  return (S.x = { fire });
}

// ---------- utilería de la parte 3 ----------
export function extras3(S) {
  extras(S);
  if (S.x3) return S.x3;
  const wood = lam(0x8a5a30), dark = lam(0x5a3a1c);
  const chair = group(S.scene);
  mesh(box(0.52, 0.07, 0.5), wood, [0, 0.46, 0], chair);
  for (const x of [-0.21, 0.21]) for (const z of [-0.2, 0.2]) mesh(cyl(0.028, 0.032, z < 0 ? 1.08 : 0.46, 8), dark, [x, z < 0 ? 0.54 : 0.23, z], chair);
  for (const y of [0.78, 1.0]) mesh(box(0.46, 0.09, 0.035), wood, [0, y, -0.2], chair);
  chair.visible = false; S.pr.silla = chair;
  const bolsa = new THREE.Group(), cloth1 = lam(0xb89058);
  mesh(sph(0.12, 14, 12), cloth1, [0, 0, 0], bolsa, { s: [1, 0.85, 1] }); mesh(cyl(0.035, 0.06, 0.08, 10), cloth1, [0, 0.12, 0], bolsa); mesh(tor(0.045, 0.014), dark, [0, 0.1, 0], bolsa, { r: [Math.PI / 2, 0, 0] });
  bolsa.visible = false; S.scene.add(bolsa); S.pr.bolsa = bolsa;
  const hat = makeFeltHat(0x8a6a3a, 0x7a2a1a, 0.48); hat.visible = false; S.scene.add(hat); S.pr.sombrero = hat;
  const fuegoH = group(S.scene);
  [[0, 0.5, 0.8], [1.57, 0.4, 0.66], [0.8, 0.3, 0.5]].forEach(([ry, w, h], i) => { const m = flameQuad(w, h, 3.1 * i + 0.7, 0, fuegoH); m.rotation.y = ry; m.position.x = (i - 1) * 0.07; });
  fuegoH.tick = (t) => fuegoH.children.forEach((m, i) => m.scale.set(1, 1 + Math.sin(t * (12 + i * 3) + i) * 0.18, 1));
  fuegoH.visible = false; S.pr.sombreroFuego = fuegoH;
  const lejos = group(S.scene);
  mesh(sph(0.3, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff0b0, fog: false }), [0, 0, 0], lejos, { cast: false });
  const h1 = sprite(dotTex(), 0xff9a28, 0.85, 3.4, lejos, true); h1.material.fog = false;
  lejos.tick = (t) => { h1.scale.setScalar(3.4 * (1 + Math.sin(t * 11) * 0.12 + Math.sin(t * 23) * 0.06)); };
  lejos.visible = false; S.pr.lejos = lejos;
  const loma = group(S.scene, [33, 0, -7]);
  const verde = lam(0x3c6a34), mata = lam(0x2c5228), r = rng(909);
  mesh(sph(1, 28, 18), verde, [0, -0.3, 0], loma, { s: [6.5, 4.6, 8.5] });
  for (let i = 0; i < 70; i++) {
    const a = r() * 6.28, q = 0.2 + r() * 0.75, x = Math.cos(a) * q * 6.2, z = Math.sin(a) * q * 8.0, y = -0.3 + 4.6 * Math.sqrt(Math.max(0, 1 - q * q));
    mesh(sph(0.28 + r() * 0.45, 10, 8), mata, [x, y, z], loma, { s: [1, 0.8 + r() * 0.5, 1] });
  }
  loma.visible = false; S.pr.loma = loma;
  return (S.x3 = {});
}
