// Muñecos articulados de madera/juguete con ojos grandes, cejas y boca móviles
import * as THREE from 'three';
import { canvasTex, lam, mesh, group, sph, cyl, box, tor, rng, clamp, smooth, grain } from './util.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function cloth(base, line, kind = 'plaid') {
  return lam(0xffffff, {
    map: canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      grain(g, w, h, 1400, ['rgba(255,255,255,.07)', 'rgba(0,0,0,.09)'], 3);
      g.fillStyle = line; g.strokeStyle = line;
      if (kind === 'plaid') { for (let i = 0; i < w; i += 32) { g.globalAlpha = .55; g.fillRect(i, 0, 6, h); g.fillRect(0, i, w, 6); g.globalAlpha = .3; g.fillRect(i + 14, 0, 2, h); g.fillRect(0, i + 14, w, 2); } }
      if (kind === 'dots') { for (let y = 16; y < h; y += 32) for (let x = 16; x < w; x += 32) { g.beginPath(); g.arc(x + ((y / 32) % 2) * 16, y, 4, 0, 7); g.fill(); } }
      if (kind === 'stripes') { for (let i = 0; i < w; i += 28) g.fillRect(i, 0, 8, h); }
      if (kind === 'plain') { g.globalAlpha = .25; for (let i = 0; i < w; i += 8) g.fillRect(i, 0, 1, h); }
    }),
  });
}

const strawTex = () => canvasTex(256, 256, (g, w, h) => {
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 4 < 2 ? '#e8d5a6' : (i % 4 === 2 ? '#2e2620' : '#d9c08a'); g.beginPath(); g.arc(128, 128, 128 - i * 8, 0, 7); g.fill(); }
  grain(g, w, h, 900, ['rgba(90,60,20,.25)', 'rgba(255,240,200,.25)'], 4);
});

export const HIP = 1.1;
const L1 = 0.5, L2 = 0.485, ANK = 0.085, HS = 0.76, TAU = Math.PI * 2;

// pieza de miembro que se adelgaza, con articulaciones redondas
function limb(parent, len, r0, r1, mat, jointMat) {
  mesh(cyl(r0, r1, len, 16), mat, [0, -len / 2, 0], parent);
  mesh(sph(r0 * 1.04, 16, 12), jointMat, [0, 0, 0], parent);
  mesh(sph(r1 * 1.04, 16, 12), mat, [0, -len, 0], parent);
}
const geos = new Map();
const once = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };
const put = (geo, p, r = [0, 0, 0], sc = [1, 1, 1]) => {
  const g = geo.clone(); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...sc))); return g;
};
// mano con palma, cuatro dedos y pulgar (la palma mira hacia el cuerpo)
const handGeo = (sx) => once('hand' + sx, () => {
  const cap = new THREE.CapsuleGeometry(0.0165, 0.062, 4, 8), parts = [put(new THREE.SphereGeometry(0.062, 16, 12), [0, -0.035, 0], [0, 0, 0], [0.62, 1.05, 1.05])];
  [-0.044, -0.0148, 0.0148, 0.044].forEach((z, i) => parts.push(put(cap, [-sx * 0.008, -0.108 - (i === 1 || i === 2 ? 0.008 : 0), z], [0, 0, -sx * 0.26])));
  parts.push(put(cap, [-sx * 0.022, -0.05, 0.066], [-0.62, 0, -sx * 0.2], [1.1, 0.9, 1.1]));
  return mergeGeometries(parts);
});
const toeGeo = () => once('toes', () => mergeGeometries([-0.052, -0.022, 0.006, 0.031, 0.054].map((x, i) => put(new THREE.SphereGeometry(0.022 - i * 0.0016, 10, 8), [x, -0.04, 0.215 - i * 0.008], [0, 0, 0], [1, 0.85, 1.25]))));
// cabello con mechones, para que no se vea como un casco liso
const hairGeo = (R, theta, tilt, key) => once('hair' + key, () => {
  const r = rng(91), parts = [], lock = new THREE.SphereGeometry(0.05, 7, 5), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, 0));
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 230; i++) {
    const a = r() * TAU, t = Math.acos(1 - r() * (1 - Math.cos(theta)));
    const n = new THREE.Vector3(Math.sin(t) * Math.sin(a), Math.cos(t), Math.sin(t) * Math.cos(a));
    const down = new THREE.Vector3(n.x * n.y, n.y * n.y - 1, n.z * n.y).normalize();
    const dir = down.addScaledVector(new THREE.Vector3(0.5, 0, 0.4), r() * 0.5).normalize().applyQuaternion(q);
    n.applyQuaternion(q);
    const m = new THREE.Matrix4().compose(n.clone().multiplyScalar(R * 1.035), new THREE.Quaternion().setFromUnitVectors(up, dir), new THREE.Vector3(0.62, 1.55 + r() * 0.8, 0.42));
    const g = lock.clone(); g.applyMatrix4(m); parts.push(g);
  }
  return mergeGeometries(parts);
});
// cráneo de una sola pieza: algo más ancho arriba, con mentón
const headGeo = (R) => once('head', () => {
  const g = new THREE.SphereGeometry(R, 56, 42), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) * 0.97, y = p.getY(i) * 1.02 + 0.012, z = p.getZ(i) * 0.98;
    const low = clamp(-p.getY(i) / R);
    x *= 1 - 0.1 * low * low; y *= 1 + 0.06 * low; z += 0.035 * low * low * clamp(p.getZ(i) / R);
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
});
const torsoGeo = () => once('torso', () => new THREE.LatheGeometry([[0.215, -0.02], [0.218, 0.1], [0.228, 0.2], [0.258, 0.34], [0.268, 0.43], [0.252, 0.52], [0.2, 0.585], [0.11, 0.625], [0.0, 0.63]].map(([x, y]) => new THREE.Vector2(x, y)), 28));

export function makeDoll(o) {
  const d = {
    skin: '#c98d62', shirt: cloth('#dcd3bd', '#8a6a45', 'plain'), pants: cloth('#4a5568', '#222a38', 'plain'),
    hair: '#241a16', hairStyle: 'short', scale: 1, skirt: null, hat: null, mustache: false, beard: false, iris: '#4a2a14',
    wrinkles: false, seed: 1, shoe: '#2a1b12', girth: 1, ...o,
  };
  const skin = lam(d.skin), dark = lam(0x1a120e), white = lam(0xf4f0ea, { color: 0xf4f0ea, emissive: 0x161412 });
  const tone = new THREE.Color(d.skin), lipC = tone.clone().lerp(new THREE.Color(0x8a2a28), 0.45), lips = lam(lipC.getHex(), { color: lipC });
  const shadeC = tone.clone().multiplyScalar(0.72), shade = lam(shadeC.getHex() + 1, { color: shadeC });
  const hairM = lam(d.hair), sole = lam(0x241a10);
  const root = new THREE.Group();
  const body = group(root);
  const hips = group(body, [0, HIP, 0]);
  mesh(cyl(0.218, 0.2, 0.22, 24), d.pants, [0, 0.01, 0], hips, { s: [1, 1, 0.82] });
  mesh(sph(0.2, 20, 12), d.pants, [0, -0.09, 0], hips, { s: [1, 0.55, 0.82] });
  mesh(cyl(0.224, 0.224, 0.055, 24), lam(0x3a2414), [0, 0.105, 0], hips, { s: [1, 1, 0.82] });
  mesh(box(0.085, 0.065, 0.025), lam(0xd9a63c), [0, 0.105, 0.187], hips);
  // piernas
  const bareLeg = d.skirt || d.bare;
  const legs = [-1, 1].map((sx) => {
    const up = group(hips, [sx * 0.112, -0.04, 0]);
    limb(up, L1, 0.108, 0.078, d.skirt ? skin : d.pants, d.skirt ? skin : d.pants);
    const kn = group(up, [0, -L1, 0]);
    limb(kn, L2, 0.078, 0.052, bareLeg ? skin : d.pants, bareLeg ? skin : d.pants);
    if (!d.skirt) mesh(tor(d.bare ? 0.07 : 0.058, 0.016), d.pants, [0, d.bare ? -0.2 : -L2 + 0.045, 0], kn, { r: [Math.PI / 2, 0, 0] });
    if (d.bare && !d.skirt) mesh(cyl(0.085, 0.07, 0.2, 14, true), Object.assign(d.pants, { side: THREE.DoubleSide }), [0, -0.1, 0], kn);
    const foot = group(kn, [0, -L2, 0]);
    if (d.bare) {
      mesh(new THREE.CapsuleGeometry(0.068, 0.15, 6, 14), skin, [0, -0.032, 0.075], foot, { r: [Math.PI / 2, 0, 0], s: [1.05, 1, 0.68] });
      mesh(toeGeo(), skin, [0, 0, 0], foot);
    } else {
      mesh(new THREE.CapsuleGeometry(0.075, 0.15, 6, 16), lam(d.shoe), [0, -0.022, 0.07], foot, { r: [Math.PI / 2, 0, 0], s: [1.02, 1, 0.74] });
      mesh(box(0.135, 0.028, 0.25), sole, [0, -0.074, 0.07], foot);
      mesh(cyl(0.066, 0.07, 0.07, 16), lam(d.shoe), [0, 0.01, 0.0], foot);
    }
    return { up, kn, foot };
  });
  // torso
  const torso = group(hips, [0, 0.12, 0]);
  mesh(torsoGeo(), d.shirt, [0, 0, 0], torso, { s: [1, 1, 0.78] });
  for (const sx of [-1, 1]) mesh(sph(0.105, 16, 12), d.shirt, [sx * 0.215, 0.49, 0], torso, { s: [1.05, 0.9, 0.9] });
  if (d.buttons !== false) {
    mesh(box(0.028, 0.46, 0.01), d.shirt, [0, 0.3, 0.2], torso, { cast: false });
    for (let i = 0; i < 4; i++) mesh(sph(0.018, 8, 6), lam(0x5a3a20), [0, 0.11 + i * 0.125, [0.172, 0.192, 0.21, 0.198][i]], torso);
  }
  for (const sx of [-1, 1]) mesh(new THREE.ConeGeometry(0.06, 0.13, 4), d.shirt, [sx * 0.068, 0.59, 0.11], torso, { r: [2.2, sx * 0.3, sx * 0.55], s: [1, 1, 0.25] });
  const skirtM = d.skirt ? mesh(cyl(0.232, 0.43, 0.86, 30, true), Object.assign(d.skirt, { side: THREE.DoubleSide }), [0, -0.33, 0], torso, { s: [1, 1, 0.86] }) : null;
  if (d.shawl) mesh(cyl(0.12, 0.36, 0.34, 26, true), Object.assign(d.shawl, { side: THREE.DoubleSide }), [0, 0.5, 0], torso);
  // brazos
  const arms = [-1, 1].map((sx) => {
    const sh = group(torso, [sx * 0.29, 0.5, 0]);
    limb(sh, 0.4, 0.082, 0.064, d.shirt, d.shirt);
    const el = group(sh, [0, -0.4, 0]);
    limb(el, 0.34, 0.058, 0.042, skin, skin);
    mesh(cyl(0.072, 0.068, 0.07, 16), d.shirt, [0, -0.015, 0], el);
    mesh(tor(0.064, 0.014), d.shirt, [0, -0.055, 0], el, { r: [Math.PI / 2, 0, 0] });
    const hand = group(el, [0, -0.37, 0]);
    mesh(handGeo(sx), skin, [0, 0.012, 0], hand);
    return { sh, el, hand, sx };
  });
  // cabeza
  const neck = group(torso, [0, 0.62, 0]);
  mesh(cyl(0.078, 0.09, 0.2, 16), skin, [0, 0.04, 0], neck);
  const head = group(neck, [0, 0.33, 0]);
  head.scale.setScalar(HS);
  const R = 0.39;
  mesh(headGeo(R), skin, [0, 0, 0], head);
  for (const sx of [-1, 1]) {
    mesh(tor(0.062, 0.024, Math.PI * 2, 20), skin, [sx * R * 0.975, -0.02, 0], head, { r: [0, Math.PI / 2, 0], s: [0.8, 1.15, 1] });
    mesh(sph(0.04, 10, 8), shade, [sx * R * 0.955, -0.02, 0], head, { s: [0.35, 1, 0.8], cast: false });
    mesh(sph(0.058, 12, 8), lam(0xd8745c, { color: 0xd8745c, transparent: true, opacity: 0.24 }), [sx * 0.21, -0.11, 0.303], head, { s: [1.25, 0.75, 0.3], cast: false });
  }
  // nariz: puente, punta y fosas
  mesh(cyl(0.024, 0.038, 0.16, 12), skin, [0, -0.015, R - 0.004], head, { r: [-0.2, 0, 0], cast: false });
  mesh(sph(0.047, 16, 12), skin, [0, -0.09, R + 0.018], head, { s: [1.05, 0.88, 1] });
  for (const sx of [-1, 1]) {
    mesh(sph(0.026, 10, 8), skin, [sx * 0.04, -0.098, R], head);
    mesh(sph(0.01, 8, 6), shade, [sx * 0.024, -0.125, R + 0.028], head, { s: [1, 0.55, 1], cast: false });
  }
  const eyeWhite = d.glow ? new THREE.MeshBasicMaterial({ color: 0xffd9a0 }) : white;
  const irisM = d.glow ? new THREE.MeshBasicMaterial({ color: 0xe8420c }) : lam(d.iris);
  const lidGeo = once('lid', () => new THREE.SphereGeometry(0.093, 22, 12, 0, TAU, 0, 1.3));
  const lidLow = once('lidlow', () => new THREE.SphereGeometry(0.093, 22, 8, 0, TAU, Math.PI - 0.72, 0.72));
  const lash = once('lash', () => new THREE.TorusGeometry(0.093 * Math.sin(1.3), 0.0048, 6, 24, Math.PI));
  const skinL = lam(d.skin, { color: new THREE.Color(d.skin), side: THREE.DoubleSide });
  const eyes = [-1, 1].map((sx) => {
    const e = group(head, [sx * 0.135, 0.04, R - 0.036]);
    e.rotation.y = sx * 0.28;
    const ball = group(e);
    mesh(sph(0.087, 24, 18), eyeWhite, [0, 0, 0], ball, { s: [1.04, 0.95, 0.45], receive: false });
    const pupil = group(ball, [0, 0, 0.036]);
    mesh(sph(0.048, 20, 14), irisM, [0, 0, 0], pupil, { s: [1, 1, 0.3], cast: false, receive: false });
    mesh(sph(0.024, 14, 10), dark, [0, 0, 0.011], pupil, { s: [1, 1, 0.35], cast: false });
    mesh(sph(0.011, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), [0.015, 0.018, 0.02], pupil, { cast: false });
    const lidS = group(e); lidS.scale.set(1.05, 1.02, 0.6);
    const lid = group(lidS);
    mesh(lidGeo, skinL, [0, 0, 0], lid, { cast: false });
    mesh(lash, dark, [0, 0.093 * Math.cos(1.3), 0], lid, { r: [Math.PI / 2, 0, 0], cast: false });
    mesh(lidLow, skinL, [0, 0, 0], lidS, { cast: false });
    return { e, ball, pupil, lid, sx };
  });
  // gotas de sudor para las caras de terror
  const sweat = [[-0.3, 0.17, 0.27], [0.32, 0.1, 0.25], [0.25, 0.23, 0.29]].map(([x, y, z]) => {
    const m = mesh(sph(0.026, 8, 6), lam(0xcfeeff, { color: 0xcfeeff, emissive: 0x3a5a78 }), [x, y, z], head, { s: [0.8, 1.6, 0.8], cast: false });
    m.visible = false; return m;
  });
  const browM = d.browColor ? lam(d.browColor) : hairM;
  const brows = [-1, 1].map((sx) => {
    const b = group(head, [sx * 0.14, 0.178, R - 0.05]);
    for (let i = 0; i < 5; i++) mesh(sph(0.026 - Math.abs(i - 1.5) * 0.0035, 10, 8), browM, [sx * (i - 2) * 0.034, -Math.abs(i - 2) * Math.abs(i - 2) * 0.0038, -Math.abs(i - 1.5) * 0.008], b, { s: [1.35, 0.6, 0.7], cast: false });
    b.rotation.y = sx * 0.36;
    return { b, sx };
  });
  // boca con labios
  const mouth = group(head, [0, -0.2, R - 0.04]);
  mouth.rotation.x = 0.42;
  const open = group(mouth, [0, 0, 0.004]);
  mesh(sph(0.066, 20, 14), lam(0x2e0c0a), [0, 0, 0], open, { s: [1, 0.62, 0.32], cast: false });
  mesh(tor(0.064, 0.0085, TAU, 28), lips, [0, 0, 0.012], open, { s: [1, 0.62, 0.8], cast: false });
  const smile = group(mouth, [0, 0, 0.022]);
  mesh(tor(0.085, 0.0095, Math.PI * 0.56), lips, [0, 0.062, 0], smile, { r: [0, 0, Math.PI * 1.22], cast: false });
  mesh(sph(0.05, 14, 8), lips, [0, -0.028, -0.006], smile, { s: [1, 0.24, 0.35], cast: false });
  const sad = group(mouth, [0, 0, 0.022]);
  mesh(tor(0.08, 0.01, Math.PI * 0.56), lips, [0, -0.074, 0], sad, { r: [0, 0, Math.PI * 0.22], cast: false });
  mesh(sph(0.05, 14, 8), lips, [0, -0.022, -0.006], sad, { s: [0.9, 0.24, 0.35], cast: false });
  let goldTooth = null;
  if (d.gold) {
    goldTooth = group(mouth, [0, 0.01, 0.04]);
    const g = new THREE.MeshBasicMaterial({ color: 0xffd23a });
    mesh(box(0.03, 0.036, 0.018), g, [0.024, 0, 0], goldTooth, { cast: false });
    mesh(box(0.03, 0.032, 0.016), lam(0xf4efe0), [-0.013, 0, 0], goldTooth, { cast: false });
  }
  const toothM = lam(0xfff8e8, { color: 0xfff8e8, emissive: 0x4a463c });
  const teeth = group(mouth, [0, 0, 0.033]);
  mesh(box(0.074, 0.018, 0.01), toothM, [0, 0.047, 0], teeth, { cast: false });
  teeth.visible = false;
  const fangs = group(mouth, [0, 0, 0.042]);
  if (d.fangs) for (let i = -3; i <= 3; i++) mesh(new THREE.ConeGeometry(0.011, Math.abs(i) === 2 ? 0.07 : 0.036, 6), toothM, [i * 0.024, 0.03, -Math.abs(i) * 0.004], fangs, { r: [Math.PI, 0, 0], cast: false });
  fangs.visible = false;
  if (d.wrinkles) {
    for (const y of [0.27, 0.31]) mesh(tor(0.19, 0.0045, Math.PI * 0.55), shade, [0, y - 0.17, R * 0.8], head, { r: [-0.22, 0, Math.PI * 0.225], cast: false });
    for (const sx of [-1, 1]) mesh(tor(0.085, 0.004, Math.PI * 0.45), shade, [sx * 0.075, -0.19, 0.318], head, { r: [0, sx * 0.3, sx > 0 ? -Math.PI * 0.22 : Math.PI * 0.77], cast: false });
  }
  if (d.mustache) for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) mesh(sph(0.034 - i * 0.004, 10, 8), hairM, [sx * (0.022 + i * 0.034), -0.148 - i * i * 0.004, R - 0.014 - i * 0.012], head, { s: [1.4, 0.75, 0.7], r: [0, sx * 0.25, -sx * 0.28], cast: false });
  // cabello
  const cap = (rad, theta, rx, strands = true) => {
    mesh(new THREE.SphereGeometry(rad, 36, 20, 0, TAU, 0, theta), hairM, [0, 0.012, -0.006], head, { r: [rx, 0, 0] });
    if (strands) mesh(hairGeo(rad, theta * 0.93, rx, `${theta}_${rx}`), hairM, [0, 0.012, -0.006], head);
  };
  if (d.hairStyle === 'short') cap(R * 1.035, 1.2, -0.46);
  if (d.hairStyle === 'bun') { cap(R * 1.045, 1.3, -0.5); mesh(sph(0.17, 18, 14), hairM, [0, R * 0.98, -0.12], head); }
  if (d.hairStyle === 'braids') {
    cap(R * 1.045, 1.3, -0.48);
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 9; i++) mesh(sph(0.062 - i * 0.0035, 12, 10), hairM, [sx * (0.36 + i * 0.007 + (i % 2) * 0.018), -0.06 - i * 0.082, -0.03 + (i % 2) * 0.02], head);
      mesh(sph(0.04, 10, 8), lam(d.ribbon ?? 0xd0281e), [sx * 0.42, -0.8, -0.03], head);
    }
    if (!d.noFlower) mesh(sph(0.055, 10, 8), lam(0xd0281e), [0.26, 0.3, 0.2], head);
  }
  if (d.hairStyle === 'puffs') {
    cap(R * 1.04, 1.25, -0.45);
    for (const sx of [-1, 1]) {
      mesh(sph(0.18, 20, 16), hairM, [sx * 0.27, 0.34, -0.05], head);
      mesh(tor(0.095, 0.026), lam(0xe8362a), [sx * 0.21, 0.26, -0.03], head, { r: [Math.PI / 2, -sx * 0.66, 0] });
    }
  }
  if (d.beard) {
    const q = rng(d.seed * 3 + 11), bm = lam(d.beard);
    for (let i = 0; i < 46; i++) { const u = q() * 2 - 1, v = q(); mesh(sph(0.055, 8, 6), bm, [u * 0.24, -0.27 - v * 0.14 + u * u * 0.14, 0.29 - u * u * 0.12 - v * 0.04], head); }
  }
  let hat = null;
  if (d.hat === 'vueltiao') { hat = makeHat(); hat.position.set(0, 0.29, -0.06); hat.rotation.x = -0.24; head.add(hat); }
  if (d.hat === 'palma') { hat = makePalmHat(); hat.position.set(0, 0.3, -0.05); hat.rotation.x = -0.2; head.add(hat); }

  root.scale.setScalar(d.scale);
  const rnd = rng(d.seed * 77 + 1), phase = rnd() * 10;
  const api = { skirtM, root, body, hips, torso, neck, head, legs, arms, hat, goldTooth, mouth };

  // pierna con dos huesos: el pie llega al punto pedido y queda apoyado
  const ik = (l, z, y, pitch, hy, splay) => {
    const dy = y - (hy - 0.04), r = clamp(Math.hypot(z, dy), 0.2, L1 + L2 - 0.001);
    const a = Math.acos(clamp((L1 * L1 + r * r - L2 * L2) / (2 * L1 * r), -1, 1)), b = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - r * r) / (2 * L1 * L2), -1, 1));
    const th = Math.atan2(z, -dy) + a;
    l.up.rotation.set(-th, 0, splay); l.kn.rotation.set(b, 0, 0); l.foot.rotation.set(th - b + pitch, 0, 0);
  };

  // pose base + respiración + parpadeo + paso; cada plano ajusta encima
  api.pose = (t, p = {}) => {
    const br = Math.sin(t * 2.1 + phase), walking = p.walk !== undefined && !p.sit;
    const u0 = walking ? (((p.walk / TAU) % 1) + 1) % 1 : 0;
    const yaw = walking ? Math.cos(u0 * TAU) * 0.085 : 0;
    let hy = HIP - (p.sit ? 0.42 : 0) - (p.crouch || 0);
    if (walking) hy += -0.048 - 0.03 * Math.cos(2 * TAU * (u0 - 0.05));
    const shift = walking ? -Math.sin(u0 * TAU) * 0.032 : Math.sin(t * 0.55 + phase) * 0.011;
    body.position.y = p.bob || 0;
    hips.position.set(shift, hy, 0);
    hips.rotation.set(0, (p.twist || 0) - yaw, walking ? Math.sin(u0 * TAU) * 0.03 : 0);
    torso.rotation.set((p.lean || 0) + (walking ? 0.055 : 0) + br * 0.012, (p.turn || 0) + yaw * 1.9, (p.sway || br * 0.012) - (walking ? Math.sin(u0 * TAU) * 0.03 : 0));
    torso.scale.set(d.girth, 1 + br * 0.008, d.girth); neck.scale.set(1 / d.girth, 1, 1 / d.girth);
    head.rotation.set((p.nod || 0) - (walking ? 0.03 : 0) + Math.sin(t * 1.3 + phase) * 0.03, (p.look || 0) - (walking ? yaw * 0.8 : 0) + Math.sin(t * 0.7 + phase * 2) * 0.06, (p.tilt || 0) + Math.sin(t * 0.9 + phase) * 0.025);
    legs.forEach((l, i) => {
      if (p.sit) { l.up.rotation.set(-1.45, 0, (i ? 1 : -1) * 0.12); l.kn.rotation.set(1.45, 0, 0); l.foot.rotation.set(0, 0, 0); return; }
      const sx = i ? 1 : -1;
      if (!walking) { ik(l, sx * 0.035, ANK, 0, hy, sx * 0.03); return; }
      // 60 % del ciclo apoyado (el pie se queda quieto en el suelo) y 40 % en el aire
      const u = (u0 + i * 0.5) % 1, half = (p.stride || 0.377);
      let z, y = ANK, pitch;
      if (u < 0.6) {
        z = half * (1 - u / 0.3);
        const off = smooth((u - 0.42) / 0.18);
        pitch = -0.3 * (1 - smooth(u / 0.09)) + 0.62 * off; y += 0.1 * off;
      } else {
        const s = (u - 0.6) / 0.4;
        z = -half + 2 * half * smooth(s);
        y += 0.1 * (1 - s) * (1 - s) + 0.09 * Math.sin(Math.PI * s);
        pitch = 0.62 * (1 - smooth(s * 1.6)) - 0.3 * smooth((s - 0.55) / 0.45);
      }
      ik(l, z, y, pitch, hy, sx * 0.012);
    });
    arms.forEach((a, i) => {
      const s = i ? p.armR : p.armL, e = i ? p.elbowR : p.elbowL, out = a.sx * (0.1 + br * 0.015);
      if (s) { a.sh.rotation.set(s[0], s[1], s[2]); a.el.rotation.set(e === undefined ? -0.18 : e, 0, 0); return; }
      const swing = walking ? (i ? -1 : 1) * Math.cos(u0 * TAU) * 0.42 : 0.03 + br * 0.02;
      a.sh.rotation.set(swing, 0, out);
      a.el.rotation.set(e !== undefined ? e : walking ? -0.22 - Math.max(0, -swing) * 0.75 : -0.16, 0, 0);
    });
    const fear = p.fear || 0;
    const bt = (t + phase) % 3.7, shut = p.shut ? 1 : !fear && bt < 0.16 ? Math.sin((bt / 0.16) * Math.PI) : 0;
    const openLid = fear ? -0.62 : p.wide ? -0.46 : -0.24;
    eyes.forEach((e) => {
      e.lid.rotation.x = openLid + (1.18 - openLid) * shut;
      e.pupil.visible = shut < 0.8;
      e.pupil.position.x = clamp(p.eyeX ?? Math.sin(t * 0.8 + phase) * 0.6, -1, 1) * 0.022;
      e.pupil.position.y = clamp(p.eyeY ?? 0, -1, 1) * 0.02;
      e.e.scale.setScalar(1 + 0.2 * fear);
      e.pupil.scale.setScalar(fear ? 0.58 : p.wide ? 0.8 : 1);
      if (fear) { e.pupil.position.x += Math.sin(t * 23 + e.sx) * 0.005; e.pupil.position.y += Math.cos(t * 29) * 0.004; }
    });
    // temblor
    body.position.x = Math.sin(t * 43 + phase) * 0.011 * fear;
    head.rotation.z += Math.sin(t * 31 + phase) * 0.03 * fear;
    sweat.forEach((m, i) => { m.visible = fear > 0.5; m.position.y = [0.17, 0.1, 0.23][i] - ((t * 0.09 + i * 0.37) % 0.1); });
    const brow = p.brow || 0; // -1 preocupado, +1 enojado/maligno
    brows.forEach(({ b, sx }) => {
      b.rotation.z = sx * brow * 0.42;
      b.position.y = 0.178 + (p.wide ? 0.035 : 0) + (brow < 0 ? 0.015 : -brow * 0.028) + Math.sin(t * 1.7 + phase) * 0.004;
    });
    const talk = p.talk || 0, mood = p.mood ?? 0.3; // -1 triste, +1 sonrisa
    open.visible = talk > 0.08 || !!p.gasp;
    open.scale.set(p.gasp ? 0.8 : 1 - talk * 0.2, p.gasp ? 1.6 : 0.35 + talk * 1.35, 1);
    smile.visible = !open.visible && mood >= 0;
    sad.visible = !open.visible && mood < 0;
    if (fear) {
      brows.forEach(({ b, sx }) => { b.rotation.z = -sx * 0.55; b.position.y = 0.245; });
      open.visible = true; open.scale.set(1.18 + Math.sin(t * 19) * 0.05, 2.1 + Math.sin(t * 13) * 0.14, 1); smile.visible = sad.visible = false;
    }
    teeth.visible = fear > 0.5;
    fangs.visible = !!p.grin || (!!d.fangs && !!p.gasp);
    if (goldTooth) goldTooth.visible = !!p.grin;
    if (p.grin) { open.visible = true; open.scale.set(1.45, 0.9, 1); smile.visible = sad.visible = false; }
  };
  api.at = (x, y, z, ry = 0) => { root.visible = true; root.position.set(x, y, z); root.rotation.set(0, ry, 0); return api; };
  api.pose(0);
  return api;
}

export function makePalmHat() {
  const g = new THREE.Group();
  const straw = lam(0xffffff, { map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#d9b466'; c.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 16) { c.fillStyle = 'rgba(120,80,20,.35)'; c.fillRect(i, 0, 7, h); c.fillRect(0, i, w, 3); } }) });
  mesh(cyl(0.5, 0.56, 0.035, 30), straw, [0, 0, 0], g);
  mesh(sph(0.3, 22, 14), straw, [0, 0.04, 0], g, { s: [1, 0.8, 1] });
  mesh(tor(0.295, 0.028), lam(0x7a2a1a), [0, 0.07, 0], g, { r: [Math.PI / 2, 0, 0] });
  return g;
}

export function makeHat() {
  const g = new THREE.Group();
  const straw = lam(0xffffff, { map: strawTex() });
  const side = lam(0xffffff, { map: canvasTex(256, 64, (c) => { c.fillStyle = '#e2cd9a'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#2e2620'; c.fillRect(0, 16, 256, 10); c.fillRect(0, 40, 256, 8); for (let x = 0; x < 256; x += 12) c.fillRect(x, 28, 6, 10); }) });
  mesh(cyl(0.56, 0.58, 0.04, 36), [straw, straw, straw], [0, 0, 0], g);
  mesh(cyl(0.27, 0.34, 0.24, 30), [side, straw, straw], [0, 0.13, 0], g);
  return g;
}

// El Mohán: gigante de río, barba y melena larguísimas de musgo, ojos de brasa y dientes de oro
export function makeMohan() {
  const d = makeDoll({
    skin: '#7d6a55', shirt: lam(0x6d5a45), pants: lam(0x3f4a2a), hair: '#1f3324', hairStyle: 'none', buttons: false,
    glow: true, gold: true, bare: true, shoe: '#5a4a38', scale: 2.35, seed: 8, browColor: '#14241a',
  });
  const r = rng(31);
  const strands = ['#1f3324', '#2c4630', '#16261c', '#3b5638'].map((c) => lam(c));
  const locks = [];
  const lock = (parent, x, y, z, len, th, rz, rx) => {
    const g = group(parent, [x, y, z]);
    g.rotation.set(rx, 0, rz);
    mesh(cyl(th, th * 0.15, len, 7), strands[(r() * 4) | 0], [0, -len / 2, 0], g);
    locks.push([g, rz, rx, r() * 6]);
  };
  mesh(new THREE.SphereGeometry(0.42, 30, 18, 0, Math.PI * 2, 0, 1.3), strands[0], [0, 0.02, -0.02], d.head, { r: [-0.5, 0, 0] });
  for (let i = 0; i < 70; i++) { // melena hasta el suelo, detrás
    const a = 0.75 + (i / 69) * (Math.PI * 2 - 1.5);
    lock(d.head, Math.sin(a) * 0.37, 0.14 + r() * 0.1, Math.cos(a) * 0.36, 1.15 + r() * 0.55, 0.05 + r() * 0.025, Math.sin(a) * 0.16, -Math.cos(a) * 0.12);
  }
  for (let i = 0; i < 46; i++) { // barba
    const u = r() * 2 - 1;
    lock(d.head, u * 0.27, -0.2 - r() * 0.07 + Math.abs(u) * 0.08, 0.31 - Math.abs(u) * 0.09, (0.5 + r() * 0.55) * (1 - Math.abs(u) * 0.35), 0.045, u * 0.12, -0.16 - r() * 0.1);
  }
  for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) lock(d.head, sx * (0.04 + i * 0.03), -0.13, 0.385, 0.32 + i * 0.05, 0.028, sx * (0.5 + i * 0.13), -0.18);
  // puro
  const cig = group(d.head, [0.085, -0.19, 0.42]);
  cig.rotation.set(1.35, 0, -0.45);
  mesh(cyl(0.028, 0.034, 0.3, 10), lam(0x6b3d1d), [0, 0.13, 0], cig);
  const ember = mesh(sph(0.033, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff7a1a }), [0, 0.29, 0], cig);
  const pose0 = d.pose;
  d.pose = (t, p = {}) => {
    pose0(t, p);
    for (const [g, rz, rx, ph] of locks) g.rotation.set(rx + Math.sin(t * 1.5 + ph) * 0.035, 0, rz + Math.sin(t * 1.1 + ph) * 0.03);
    ember.scale.setScalar(1 + Math.sin(t * 9) * 0.12);
  };
  d.cigTip = ember;
  d.pose(0);
  return d;
}
