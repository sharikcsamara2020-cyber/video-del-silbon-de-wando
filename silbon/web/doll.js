// Muñecos articulados de madera/juguete con ojos grandes, cejas y boca móviles
import * as THREE from 'three';
import { canvasTex, lam, mesh, group, sph, cyl, box, tor, rng, clamp, grain } from './util.js';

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

function limb(parent, len, r, mat, jointMat) {
  mesh(cyl(r * 0.92, r * 1.05, len, 14), mat, [0, -len / 2, 0], parent);
  mesh(sph(r * 1.12, 14, 10), jointMat, [0, 0, 0], parent);
}

export function makeDoll(o) {
  const d = {
    skin: '#c98d62', shirt: cloth('#dcd3bd', '#8a6a45', 'plain'), pants: cloth('#4a5568', '#222a38', 'plain'),
    hair: '#241a16', hairStyle: 'short', scale: 1, skirt: null, hat: null, mustache: false, beard: false, iris: '#4a2a14',
    wrinkles: false, seed: 1, shoe: '#2a1b12', ...o,
  };
  const skin = lam(d.skin), dark = lam(0x1a120e), white = lam(0xfbf8f2, { color: 0xfbf8f2, emissive: 0x1c1a18 });
  const hairM = lam(d.hair);
  const root = new THREE.Group();
  const body = group(root);
  const hips = group(body, [0, 0.92, 0]);
  mesh(cyl(0.235, 0.215, 0.2, 20), d.pants, [0, 0.02, 0], hips);
  mesh(cyl(0.245, 0.245, 0.06, 20), lam(0x3a2414), [0, 0.11, 0], hips);
  mesh(box(0.1, 0.075, 0.03), lam(0xd9a63c), [0, 0.11, 0.245], hips);
  // piernas
  const legs = [-1, 1].map((sx) => {
    const up = group(hips, [sx * 0.13, -0.04, 0]);
    limb(up, 0.42, 0.11, d.skirt ? skin : d.pants, skin);
    const kn = group(up, [0, -0.43, 0]);
    limb(kn, 0.4, 0.095, d.skirt || d.bare ? skin : d.pants, d.skirt || d.bare ? skin : d.pants);
    const foot = group(kn, [0, -0.41, 0]);
    mesh(sph(0.12, 16, 12), lam(d.shoe), [0, -0.01, 0.055], foot, { s: [1, 0.62, 1.45] });
    if (d.molinillo && sx === 1) {
      kn.children.forEach((ch) => (ch.visible = false));
      const wm = lam(0xc8904a, { color: 0xc8904a, emissive: 0x1c0e02 }), dk = lam(0x6a3c16);
      mesh(cyl(0.045, 0.055, 0.42, 10), wm, [0, -0.2, 0], kn);
      for (const [y, rr] of [[-0.04, 0.09], [-0.12, 0.07]]) mesh(cyl(rr, rr, 0.04, 14), dk, [0, y, 0], kn);
      mesh(sph(0.15, 18, 14), wm, [0, -0.39, 0], kn, { s: [1, 0.85, 1] });
      for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; mesh(box(0.035, 0.2, 0.035), dk, [Math.cos(a) * 0.14, -0.39, Math.sin(a) * 0.14], kn, { r: [0, -a, 0] }); }
      mesh(tor(0.15, 0.02), dk, [0, -0.39, 0], kn, { r: [Math.PI / 2, 0, 0] });
    }
    return { up, kn, foot };
  });
  // torso
  const torso = group(hips, [0, 0.12, 0]);
  mesh(cyl(0.255, 0.225, 0.56, 22), d.shirt, [0, 0.28, 0], torso);
  mesh(sph(0.255, 22, 12), d.shirt, [0, 0.555, 0], torso, { s: [1, 0.5, 1] });
  if (d.buttons !== false) for (let i = 0; i < 4; i++) mesh(sph(0.022, 8, 6), lam(0x5a3a20), [0, 0.12 + i * 0.12, 0.255 - (3 - i) * 0.006], torso);
  if (d.skirt) mesh(cyl(0.25, 0.44, 0.66, 26, true), Object.assign(d.skirt, { side: THREE.DoubleSide }), [0, -0.22, 0], torso);
  if (d.shawl) mesh(cyl(0.12, 0.36, 0.34, 26, true), Object.assign(d.shawl, { side: THREE.DoubleSide }), [0, 0.5, 0], torso);
  // brazos
  const arms = [-1, 1].map((sx) => {
    const sh = group(torso, [sx * 0.31, 0.5, 0]);
    limb(sh, 0.36, 0.085, d.shirt, d.shirt);
    const el = group(sh, [0, -0.37, 0]);
    limb(el, 0.33, 0.072, skin, skin);
    const hand = group(el, [0, -0.38, 0]);
    mesh(sph(0.095, 16, 12), skin, [0, 0, 0], hand, { s: [0.9, 1.05, 0.75] });
    mesh(sph(0.04, 10, 8), skin, [-sx * 0.07, 0.02, 0.05], hand);
    return { sh, el, hand, sx };
  });
  // cabeza
  const neck = group(torso, [0, 0.62, 0]);
  mesh(cyl(0.09, 0.1, 0.12, 14), skin, [0, 0.02, 0], neck);
  const head = group(neck, [0, 0.4, 0]);
  const R = 0.39;
  mesh(sph(R, 40, 28), skin, [0, 0, 0], head);
  for (const sx of [-1, 1]) {
    mesh(sph(0.085, 14, 10), skin, [sx * R * 0.99, -0.02, 0], head, { s: [0.55, 1, 0.8] });
    mesh(sph(0.055, 12, 8), lam(0xd8745c, { color: 0xd8745c, transparent: true, opacity: 0.35 }), [sx * 0.225, -0.11, 0.305], head, { s: [1.2, 0.75, 0.3], cast: false });
  }
  mesh(sph(0.052, 14, 10), skin, [0, -0.075, R - 0.005], head, { s: [1, 0.9, 1] });
  const eyeWhite = d.glow ? new THREE.MeshBasicMaterial({ color: 0xffd9a0 }) : white;
  const irisM = d.glow ? new THREE.MeshBasicMaterial({ color: 0xe8420c }) : lam(d.iris);
  const eyes = [-1, 1].map((sx) => {
    const e = group(head, [sx * 0.143, 0.045, R - 0.028]);
    e.rotation.y = sx * 0.3;
    const ball = group(e);
    mesh(sph(0.112, 22, 16), eyeWhite, [0, 0, 0], ball, { s: [1, 1, 0.42], receive: false });
    const pupil = group(ball, [0, 0, 0.047]);
    mesh(sph(0.058, 18, 12), irisM, [0, 0, 0], pupil, { s: [1, 1, 0.3], cast: false, receive: false });
    mesh(sph(0.032, 14, 10), dark, [0, 0, 0.012], pupil, { s: [1, 1, 0.35], cast: false });
    mesh(sph(0.014, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), [0.018, 0.022, 0.024], pupil, { cast: false });
    mesh(tor(0.116, 0.017), dark, [0, 0, 0.018], e, { cast: false });
    const lid = mesh(box(0.19, 0.022, 0.02), dark, [0, 0, 0.055], e, { cast: false }); lid.visible = false;
    return { e, ball, pupil, lid, sx };
  });
  mesh(box(0.07, 0.018, 0.018), dark, [0, 0.055, R + 0.02], head, { cast: false });
  // gotas de sudor para las caras de terror
  const sweat = [[-0.3, 0.17, 0.27], [0.32, 0.1, 0.25], [0.25, 0.23, 0.29]].map(([x, y, z]) => {
    const m = mesh(sph(0.026, 8, 6), lam(0xcfeeff, { color: 0xcfeeff, emissive: 0x3a5a78 }), [x, y, z], head, { s: [0.8, 1.6, 0.8], cast: false });
    m.visible = false; return m;
  });
  const brows = [-1, 1].map((sx) => {
    const b = group(head, [sx * 0.15, 0.205, R - 0.045]);
    mesh(cyl(0.02, 0.02, 0.15, 8), d.browColor ? lam(d.browColor) : hairM, [0, 0, 0], b, { r: [0, 0, Math.PI / 2], cast: false });
    b.rotation.y = sx * 0.36;
    return { b, sx };
  });
  // boca: abierta (habla), sonrisa y gesto triste
  const mouth = group(head, [0, -0.19, R - 0.052]);
  mouth.rotation.x = 0.45;
  const open = mesh(sph(0.072, 18, 12), lam(0x3a0f0c), [0, 0, 0.012], mouth, { s: [1, 0.6, 0.35], cast: false });
  const smile = mesh(tor(0.08, 0.014, Math.PI * 0.8), dark, [0, 0.045, 0.026], mouth, { r: [0, 0, Math.PI * 1.1], cast: false });
  const sad = mesh(tor(0.07, 0.013, Math.PI * 0.7), dark, [0, -0.06, 0.026], mouth, { r: [0, 0, Math.PI * 0.15], cast: false });
  let goldTooth = null;
  if (d.gold) {
    goldTooth = group(mouth, [0, 0.01, 0.045]);
    const g = new THREE.MeshBasicMaterial({ color: 0xffd23a });
    mesh(box(0.034, 0.042, 0.02), g, [0.028, 0, 0], goldTooth, { cast: false });
    mesh(box(0.034, 0.038, 0.018), lam(0xf4efe0), [-0.015, 0, 0], goldTooth, { cast: false });
  }
  // dientes: los de susto y los colmillos de la Tunda
  const toothM = lam(0xfff8e8, { color: 0xfff8e8, emissive: 0x4a463c });
  const teeth = group(mouth, [0, 0, 0.042]);
  mesh(box(0.082, 0.02, 0.01), toothM, [0, 0.052, 0], teeth, { cast: false });
  teeth.visible = false;
  const fangs = group(mouth, [0, 0, 0.05]);
  if (d.fangs) for (let i = -3; i <= 3; i++) {
    const big = Math.abs(i) === 2 ? 1.9 : 1;
    mesh(new THREE.ConeGeometry(0.012, 0.04 * big, 6), toothM, [i * 0.028, 0.038 - 0.02 * (big - 1), -Math.abs(i) * 0.004], fangs, { r: [Math.PI, 0, 0], cast: false });
    if (i % 2) mesh(new THREE.ConeGeometry(0.01, 0.032, 6), toothM, [i * 0.028, -0.036, -Math.abs(i) * 0.004], fangs, { cast: false });
  }
  fangs.visible = false;
  if (d.wrinkles) for (const y of [0.29, 0.33]) mesh(tor(0.18, 0.006, Math.PI * 0.6), lam(0x8a5a40), [0, y - 0.16, R * 0.9], head, { r: [-0.25, 0, Math.PI * 0.2], cast: false });
  if (d.mustache) for (const sx of [-1, 1]) mesh(sph(0.075, 12, 8), hairM, [sx * 0.062, -0.135, R - 0.02], head, { s: [1.15, 0.36, 0.5], r: [0, sx * 0.2, -sx * 0.25], cast: false });
  // cabello
  const cap = (rad, theta, rx) => mesh(new THREE.SphereGeometry(rad, 32, 18, 0, Math.PI * 2, 0, theta), hairM, [0, 0.005, -0.004], head, { r: [rx, 0, 0] });
  if (d.hairStyle === 'short') cap(R * 1.045, 1.18, -0.42);
  if (d.hairStyle === 'bun') { cap(R * 1.05, 1.3, -0.5); mesh(sph(0.17, 18, 14), hairM, [0, R * 0.98, -0.12], head); }
  if (d.hairStyle === 'braids') {
    cap(R * 1.055, 1.3, -0.48);
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 5; i++) mesh(sph(0.085 - i * 0.008, 12, 10), hairM, [sx * (0.37 + i * 0.012), -0.08 - i * 0.12, -0.04], head);
      mesh(sph(0.05, 10, 8), lam(0xd0281e), [sx * 0.43, -0.66, -0.04], head);
    }
    mesh(sph(0.06, 10, 8), lam(0xd0281e), [0.26, 0.29, 0.2], head);
  }
  if (d.hairStyle === 'puffs') {
    cap(R * 1.05, 1.25, -0.45);
    for (const sx of [-1, 1]) {
      mesh(sph(0.19, 20, 16), hairM, [sx * 0.27, 0.34, -0.05], head);
      mesh(tor(0.1, 0.028), lam(0xe8362a), [sx * 0.21, 0.26, -0.03], head, { r: [Math.PI / 2, -sx * 0.66, 0] });
    }
  }
  if (d.hairStyle === 'curly') {
    const q = rng(d.seed * 5 + 3);
    for (let i = 0; i < 90; i++) { const a = q() * 6.283, el = 0.05 + q() * 1.35; const z = Math.cos(a) * Math.cos(el); if (z > 0.55 && el < 0.75) continue; mesh(sph(0.075, 8, 6), hairM, [Math.sin(a) * Math.cos(el) * R, Math.sin(el) * R, z * R], head); }
  }
  if (d.hairStyle === 'wild') {
    const q = rng(d.seed * 9 + 1), greens = [0x1f3a1c, 0x2e4a22, 0x14240f, 0x4a5a24].map((c) => lam(c));
    cap(R * 1.05, 1.3, -0.5);
    for (let i = 0; i < 80; i++) {
      const a = 0.7 + q() * (6.283 - 1.4), g = group(head, [Math.sin(a) * 0.36, 0.1 + q() * 0.28, Math.cos(a) * 0.34]);
      g.rotation.set(-Math.cos(a) * (0.3 + q() * 0.5), 0, Math.sin(a) * (0.3 + q() * 0.6));
      const len = 0.5 + q() * 0.9;
      mesh(new THREE.ConeGeometry(0.05, len, 6), greens[(q() * 4) | 0], [0, -len / 2, 0], g, { r: [Math.PI, 0, 0] });
    }
  }
  if (d.beard) {
    const q = rng(d.seed * 3 + 11), bm = lam(d.beard);
    for (let i = 0; i < 46; i++) { const u = q() * 2 - 1, v = q(); mesh(sph(0.06, 8, 6), bm, [u * 0.24, -0.27 - v * 0.14 + u * u * 0.14, 0.29 - u * u * 0.12 - v * 0.04], head); }
  }
  if (d.scarf && d.knot) for (const sx of [-1, 1]) mesh(new THREE.ConeGeometry(0.11, 0.3, 10), d.scarf, [sx * 0.11, R * 1.14, 0.03], head, { r: [0, 0, -sx * 0.75] });
  if (d.scarf) {
    mesh(new THREE.SphereGeometry(R * 1.09, 32, 18, 0, Math.PI * 2, 0, 1.22), d.scarf, [0, 0.01, -0.01], head, { r: [-0.45, 0, 0] });
    mesh(sph(0.11, 12, 10), d.scarf, [0, 0.14, -R * 1.02], head);
  }
  let hat = null;
  if (d.hat === 'vueltiao') { hat = makeHat(); hat.position.set(0, 0.29, -0.06); hat.rotation.x = -0.24; head.add(hat); }
  if (d.hat === 'palma') { hat = makePalmHat(); hat.position.set(0, 0.3, -0.05); hat.rotation.x = -0.2; head.add(hat); }

  root.scale.setScalar(d.scale);
  const rnd = rng(d.seed * 77 + 1), phase = rnd() * 10;
  const api = { root, body, hips, torso, neck, head, legs, arms, hat, goldTooth, mouth };

  // pose base + respiración + parpadeo; cada plano ajusta encima
  api.pose = (t, p = {}) => {
    const br = Math.sin(t * 2.1 + phase);
    body.position.y = (p.bob || 0);
    hips.position.y = 0.92 - (p.sit ? 0.42 : 0) - (p.crouch || 0);
    hips.rotation.set(0, p.twist || 0, 0);
    torso.rotation.set((p.lean || 0) + br * 0.012, p.turn || 0, p.sway || br * 0.015);
    torso.scale.set(1, 1 + br * 0.008, 1);
    head.rotation.set((p.nod || 0) + Math.sin(t * 1.3 + phase) * 0.035, (p.look || 0) + Math.sin(t * 0.7 + phase * 2) * 0.07, (p.tilt || 0) + Math.sin(t * 0.9 + phase) * 0.03);
    const idle = (i) => [0.04 + br * 0.02, 0, (i ? 1 : -1) * (0.1 + br * 0.02)];
    arms.forEach((a, i) => {
      const s = (i ? p.armR : p.armL) || idle(i);
      a.sh.rotation.set(s[0], s[1], s[2]);
      const e = i ? p.elbowR : p.elbowL;
      a.el.rotation.set(e === undefined ? -0.18 : e, 0, 0);
    });
    legs.forEach((l, i) => {
      if (p.sit) { l.up.rotation.set(-1.45, 0, (i ? 1 : -1) * 0.12); l.kn.rotation.set(1.45, 0, 0); return; }
      const w = p.walk !== undefined ? Math.sin(p.walk + i * Math.PI) : 0;
      l.up.rotation.set(w * 0.62, 0, (i ? 1 : -1) * 0.02);
      l.kn.rotation.set(p.walk !== undefined ? Math.max(0, Math.cos(p.walk + i * Math.PI)) * -0.0 + Math.max(0, -w) * 0.15 + Math.max(0, Math.cos(p.walk + i * Math.PI)) * 0.8 : 0, 0, 0);
    });
    if (p.walk !== undefined && !p.armL) arms.forEach((a, i) => { a.sh.rotation.x = -Math.sin(p.walk + i * Math.PI) * 0.6; });
    const fear = p.fear || 0;
    const bt = (t + phase) % 3.7, blink = p.shut || (!fear && bt < 0.13);
    eyes.forEach((e) => {
      e.ball.visible = !blink; e.lid.visible = blink;
      e.pupil.position.x = clamp(p.eyeX ?? Math.sin(t * 0.8 + phase) * 0.6, -1, 1) * 0.026;
      e.pupil.position.y = clamp(p.eyeY ?? 0, -1, 1) * 0.026;
      e.e.scale.setScalar(1 + 0.2 * fear);
      e.pupil.scale.setScalar(fear ? 0.55 : p.wide ? 0.78 : 1);
      if (fear) { e.pupil.position.x += Math.sin(t * 23 + e.sx) * 0.006; e.pupil.position.y += Math.cos(t * 29) * 0.004; }
    });
    // temblor
    body.position.x = Math.sin(t * 43 + phase) * 0.011 * fear;
    head.rotation.z += Math.sin(t * 31 + phase) * 0.03 * fear;
    sweat.forEach((m, i) => { m.visible = fear > 0.5; m.position.y = [0.17, 0.1, 0.23][i] - ((t * 0.09 + i * 0.37) % 0.1); });
    const brow = p.brow || 0; // -1 preocupado, +1 enojado/maligno
    brows.forEach(({ b, sx }) => {
      b.rotation.z = sx * brow * 0.42;
      b.position.y = 0.205 + (p.wide ? 0.035 : 0) + (brow < 0 ? 0.015 : -brow * 0.03) + Math.sin(t * 1.7 + phase) * 0.006;
    });
    const talk = p.talk || 0, mood = p.mood ?? 0.3; // -1 triste, +1 sonrisa
    open.visible = talk > 0.08 || !!p.gasp;
    open.scale.set(p.gasp ? 0.75 : 0.95 - talk * 0.2, p.gasp ? 1.05 : 0.25 + talk * 0.9, 0.35);
    smile.visible = !open.visible && mood >= 0;
    sad.visible = !open.visible && mood < 0;
    if (fear) {
      brows.forEach(({ b, sx }) => { b.rotation.z = -sx * 0.55; b.position.y = 0.265; });
      open.visible = true; open.scale.set(1.15 + Math.sin(t * 19) * 0.05, 1.55 + Math.sin(t * 13) * 0.1, 0.35); smile.visible = sad.visible = false;
    }
    teeth.visible = fear > 0.5;
    fangs.visible = !!p.grin || (!!d.fangs && !!p.gasp);
    if (goldTooth) goldTooth.visible = !!p.grin;
    if (p.grin) { open.visible = true; open.scale.set(1.45, 0.65, 0.35); smile.visible = sad.visible = false; }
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
