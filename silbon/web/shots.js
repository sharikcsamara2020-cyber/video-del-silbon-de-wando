// Planos de "El Silbón". Tiempos en segundos, pegados a las palabras de la narración.
// Regla de cámara: cada lugar abre con plano alto "de estadio"; al nombrar un personaje, plano de cuerpo entero con su entorno.
import * as THREE from 'three';
import { lerp, clamp, smooth } from './util.js';

const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
const hand = (d, i) => { d.root.updateMatrixWorld(true); return d.arms[i].hand.getWorldPosition(new THREE.Vector3()); };
const hold = (o, d, i, dy = 0) => { o.visible = true; o.position.copy(hand(d, i)); o.position.y += dy; };
const put = (d, t, x, y, z, ry, pose) => { d.at(x, y, z, ry); d.pose(t, pose); return d; };
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lampAt = (S, x, y, z, i = 18) => { S.lamp.position.set(x, y, z); S.lamp.intensity = i; };
const laugh = (t) => (Math.sin(t * 13) + 1) * 0.45;
const SCARED = { fear: 1, armL: [-1.2, 0, 0.12], armR: [-1.2, 0, -0.12], elbowL: -2.0, elbowR: -2.0 };

// camina de a->b entre t0 y t1; fuera de ese rango queda quieto
function walk(d, t, a, b, t0, t1, y = 0, pose = {}, ryEnd) {
  const u = seg(t, t0, t1), x = lerp(a[0], b[0], u), z = lerp(a[1], b[1], u), moving = u > 0 && u < 1;
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]) * u;
  d.at(x, y, z, moving || ryEnd === undefined ? face(a[0], a[1], b[0], b[1]) : ryEnd);
  d.pose(t, { ...pose, ...(moving ? { walk: dist * 4.2 } : {}) });
}

// jinete: el caballo lleva al muñeco sentado en la silla, con las piernas abiertas
function ride(d, h, t, x, y, z, ry, { moving = false, gallop = false, rear = 0, pose = {} } = {}) {
  h.visible = true; h.position.set(x, y, z); h.rotation.set(0, ry, 0);
  h.tick(t, { moving, gallop, rear, phase: t * (gallop ? 12.5 : 6.2) });
  h.updateMatrixWorld(true);
  const all = h.children[0], q = all.getWorldQuaternion(new THREE.Quaternion());
  const saddle = new THREE.Vector3(0, 1.57, -0.06).applyMatrix4(all.matrixWorld);
  d.at(x, y, z, ry);
  d.pose(t, { sit: true, armL: [-0.85, 0, 0.1], armR: [-0.85, 0, -0.1], elbowL: -0.75, elbowR: -0.75, ...pose });
  d.root.position.copy(saddle).sub(new THREE.Vector3(0, 0.5 * d.root.scale.y, 0).applyQuaternion(q));
  d.root.quaternion.copy(q);
  d.legs.forEach((l, i) => { const s = i ? 1 : -1; l.up.rotation.set(-0.72, 0, s * 0.7); l.kn.rotation.set(0.95, 0, -s * 0.55); });
}

// El Silbón: altísimo, con el costal al hombro
const CARRY = { lean: 0.1, nod: 0.16, brow: 1, mood: -0.6, eyeX: 0, armR: [-1.0, 0, -0.1], elbowR: -2.0, armL: [0.06, 0, -0.16] };
function silbon(S, t, x, z, ry, pose = {}, w = 1.42, h = 2.55, y = 0) {
  const d = S.c.sil; d.tall(w, h); d.hat.rotation.x = 0.13; d.hat.scale.setScalar(1); put(d, t, x, y, z, ry, { ...CARRY, ...pose }); return d;
}
function silbonWalk(S, t, a, b, t0, t1, pose = {}, ryEnd, w = 1.42, h = 2.55) {
  const d = S.c.sil, u = seg(t, t0, t1), moving = u > 0 && u < 1, dist = Math.hypot(b[0] - a[0], b[1] - a[1]) * u;
  silbon(S, t, lerp(a[0], b[0], u), lerp(a[1], b[1], u), moving || ryEnd === undefined ? face(a[0], a[1], b[0], b[1]) : ryEnd, { ...pose, ...(moving ? { walk: dist * 1.9, bob: Math.abs(Math.sin(dist * 1.9)) * 0.03 } : {}) }, w, h);
  return d;
}

// gente del hato yendo y viniendo
const ROUTES = [[[-1.2, 6], [1.0, 24]], [[1.4, 30], [-0.6, 12]], [[-6, 2.4], [-12, 5.5]], [[5, 1.6], [12, 1.2]], [[-9, 13.8], [2, 13.4]], [[12, 14], [3, 13.6]], [[-3, 3.6], [4, 5.2]], [[1.5, 18], [-1.5, 36]]];
function crowd(S, t, ids = [0, 1, 2, 3, 4, 5, 6, 7], speed = 0.6) {
  ids.forEach((i) => {
    const [a, b] = ROUTES[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const d = t * speed + i * 3.7, m = d % (2 * len), back = m > len, u = (back ? 2 * len - m : m) / len;
    put(S.c.vill[i], t, lerp(a[0], b[0], u), 0, lerp(a[1], b[1], u), back ? face(b[0], b[1], a[0], a[1]) : face(a[0], a[1], b[0], b[1]), { walk: d * 4.2 });
  });
}

// parranda en el caney
function parranda(S, t) {
  const beat = t * 8.2, sway = Math.sin(beat / 2);
  const y = 0.16;
  // arpa
  put(S.c.vill[0], t, 7.0, y, -40.9, 0.4, { armL: [-1.25 + Math.sin(beat) * 0.18, 0, 0.35], armR: [-1.15 - Math.sin(beat * 1.3) * 0.22, 0, -0.35], elbowL: -0.7, elbowR: -0.7, mood: 1, sway: sway * 0.05 });
  const hp = S.pr.harp; hp.visible = true; hp.position.set(7.3, y, -40.3); hp.rotation.set(0, 0.4, 0);
  // cuatro
  const cu = put(S.c.vill[2], t, 11.55, y, -40.4, -0.35, { armL: [-0.95, 0, 0.3], elbowL: -1.6, armR: [-0.55 + Math.sin(beat * 2) * 0.16, 0, -0.1], elbowR: -1.5, mood: 1, talk: 0.3 + sway * 0.2 });
  const c = S.pr.cuatro; c.visible = true; c.position.set(cu.root.position.x - 0.18, y + 1.3, cu.root.position.z + 0.38); c.rotation.set(0, -0.35, -1.15);
  // maracas
  const mr = put(S.c.vill[5], t, 9.9, y, -41.9, -0.05, { armL: [-1.5 + Math.sin(beat * 2) * 0.3, 0, -0.1], armR: [-1.5 - Math.sin(beat * 2) * 0.3, 0, 0.1], elbowL: -1.2, elbowR: -1.2, mood: 1 });
  S.pr.maraca.forEach((m, i) => { hold(m, mr, i, 0.02); m.rotation.set(Math.sin(beat * 2 + i * 3) * 0.5, 0, (i ? -1 : 1) * 0.3); });
  // parejas
  [[1, 3, 7.4, -37.6, 0], [4, 7, 11.4, -37.4, 2.4]].forEach(([a, b, px, pz, ph]) => {
    const an = t * 1.9 + ph, dx = Math.cos(an) * 0.55, dz = Math.sin(an) * 0.55, hop = Math.abs(Math.sin(beat + ph)) * 0.08;
    put(S.c.vill[a], t, px + dx, y, pz + dz, face(dx, dz, -dx, -dz), { walk: beat * 1.3, bob: hop, armL: [-1.3, 0, 0.1], armR: [-1.3, 0, -0.1], mood: 1 });
    put(S.c.vill[b], t, px - dx, y, pz - dz, face(-dx, -dz, dx, dz), { walk: beat * 1.3 + 1.6, bob: hop, armL: [-1.3, 0, 0.1], armR: [-1.3, 0, -0.1], mood: 1 });
  });
  // Ramiro zapatea en el centro
  put(S.c.ram, t, 9.4, y, -38.6, Math.sin(t * 1.2) * 0.45, { walk: beat * 1.6, bob: Math.abs(Math.sin(beat * 1.6)) * 0.07, lean: 0.08, armL: [0.55, 0, -0.45], armR: [0.55, 0, 0.45], elbowL: -1.0, elbowR: -1.0, mood: 1, talk: t % 2 < 0.8 ? 0.6 : 0, sway: sway * 0.08 });
  S.pr.kick.visible = true; S.pr.kick.position.set(9.4, y, -38.4); S.pr.kick.scale.setScalar(0.55); S.pr.kick.tick(t, { rise: 0.7, drift: 0.4 });
  lampAt(S, 9.4, 3.0, -37.2, 16);
}

// corredor: El Silbón descarga el costal y cuenta los huesos
function counting(S, t, { down = true, look = 0 } = {}) {
  const busy = t > 131 && t < 156.9;
  const reach = busy ? Math.max(0, Math.sin((t - 132.3) * (Math.PI * 2 / 0.9))) : 0;
  const d = silbon(S, t, 1.35, -3.2, -1.05, { sit: true, lean: 0.42, nod: 0.25, look, armR: [-0.85 - reach * 0.3, 0, -0.15], elbowR: -0.5, armL: [-0.7, 0, 0.12], elbowL: -0.5 }, 1.22, 1.36, 0.24);
  d.sack.visible = !down;
  d.hat.rotation.x = -0.38; d.hat.scale.setScalar(0.66);
  const s = S.pr.sack; s.visible = down; s.position.set(1.85, 0.62, -2.55); s.rotation.set(0, -0.6, 0.12); s.scale.setScalar(1.05);
  const n = clamp(Math.floor(t - 132.35) + 1, 0, 3) + (t > 135.2 ? clamp(Math.floor((t - 135.2) / 0.9) + 1, 0, 6) : 0);
  S.pr.bones.forEach((b, i) => { if (i >= Math.min(n, 9)) return; b.visible = true; b.position.set(-0.5 + (i % 5) * 0.27, 0.31, -3.05 + ((i / 5) | 0) * 0.55); b.rotation.set(0, 1.45 + Math.sin(i * 7) * 0.25, 0); });
  lampAt(S, -1.6, 2.2, -1.2, 9);
}

// casa por dentro
function tranca(S, t) {
  const u = smooth(seg(t, 125.0, 125.7));
  S.hinge.rotation.y = -1.35 * (1 - u);
  S.bar.visible = t > 125.55; S.bar.position.y = 1.62 + (1 - smooth(seg(t, 125.55, 126.0))) * 0.55;
}
function candle(S, t, d) {
  const c = S.pr.candle; hold(c, d, 1, -0.05); c.position.z += 0.06;
  const f = 1 + Math.sin(t * 17) * 0.14 + Math.sin(t * 29) * 0.08;
  c.flame.scale.set(1, f, 1);
  S.flameL.position.copy(c.position); S.flameL.position.y += 0.5; S.flameL.position.z += 0.3; S.flameL.intensity = 9 * f;
}
const ABU = { armR: [-1.15, 0, -0.15], elbowR: -0.85 };
function kneel(d, t, x, z, ry, pose) {
  put(d, t, x, 0, z, ry, { crouch: 0.42, ...pose });
  d.legs.forEach((l) => { l.up.rotation.set(0.05, 0, 0); l.kn.rotation.set(1.6, 0, 0); });
}
function tears(S, t, d) {
  const p = S.pr.tears; p.visible = true; d.root.updateMatrixWorld(true); d.head.getWorldPosition(p.position); p.position.z += 0.42;
  p.tick(t, { fall: 0.55 });
}

// [inicio, escena, luz, camA, miraA, camB, miraB, fov, acción]
export const shots = [
  // ── 1 · gancho ──
  [0, 'hato', 'night', [-12, 26, 50], [0, 2.5, -15], [-5, 19, 38], [0, 2.5, -13], 52, (S, { t }) => crowd(S, t, [0, 1, 4])],
  [3.45, 'sabana', 'night', [1.5, 4.6, 14.5], [-0.4, 2.3, -3], [0.8, 3.5, 10.8], [-0.5, 2.1, -3], 46, (S, { t }) => {
    put(S.c.ram, t, 0.35, 0, 1.0, -0.2, { look: Math.sin(t * 1.7) * 0.7, wide: true, brow: -0.6, mood: -0.3 });
    silbonWalk(S, t, [-11, -34], [-6, -33], 3.4, 8.5, {}, 0.4);
    lampAt(S, 0.5, 2.6, 2.8, 9);
  }],
  [8.45, 'sabana', 'night', [-1.0, 3.2, 10.8], [0.1, 2.4, -0.4], [-0.3, 2.7, 9.2], [0.2, 2.9, -0.8], 50, (S, { t }) => {
    put(S.c.ram, t, -0.35, 0, 1.6, 0.05, { ...SCARED, fear: t > 9.3 ? 1 : 0.4 });
    if (t > 11.65) {
      const up = smooth(seg(t, 11.65, 12.6));
      silbon(S, t, 0.55, -0.8, -0.15, { lean: 0.08 + 0.14 * up, nod: 0.3 }, 1.3, lerp(0.6, 2.35, up), lerp(-1.2, 0, up));
    }
    lampAt(S, -0.6, 2.4, 3.4, 8);
  }],

  // ── 2 · Las Ánimas ──
  [14.6, 'hato', 'day', [-24, 25, 46], [0, 2, -16], [2, 27, 50], [0, 1.5, -17], 52, (S, { t }) => crowd(S, t)],
  [19.85, 'hato', 'day', [9.5, 3.4, 17], [-4.5, 2.8, -9], [5.5, 4.0, 14], [-6.5, 3.0, -12], 54, (S, { t }) => {
    crowd(S, t, [0, 2, 4, 6], 0.8);
    S.pr.kick.visible = true; S.pr.kick.position.set(2, 0.1, 4); S.pr.kick.scale.set(2.4, 1.6, 2); S.pr.kick.tick(t, { rise: 0.35, drift: 2.4 });
  }],
  [23.3, 'hato', 'dusk', [-2, 8.5, 17], [-14.5, 0.8, -2.5], [-5, 6, 11], [-14, 1.0, -1.5], 46, (S, { t }) => {
    ride(S.c.papa, S.pr.horse2, t, lerp(-7.5, -10.8, seg(t, 23.3, 26.2)), 0, 6.6, -2.25, { moving: true, pose: { armR: [-2.5 + Math.sin(t * 7) * 0.3, 0, 0.3], elbowR: -0.5 } });
    walk(S.c.vill[0], t, [-8.6, 3.4], [-11.4, 4.6], 23.3, 26.2, 0, { armL: [-1.4, 0, -0.5], armR: [-1.4, 0, 0.5] });
    put(S.c.vill[5], t, -8.2, 0, 1.0, -1.5, { armR: [-1.6, 0, 0], elbowR: -0.3 });
  }],
  [26.2, 'hato', 'dusk', [1.6, 4.4, 12.4], [0, 1.7, -1], [0.6, 3.5, 9.6], [-0.1, 1.6, -0.6], 46, (S, { t }) => {
    const hush = smooth(seg(t, 26.6, 27.4));
    put(S.c.abu, t, -0.35, 0, 1.6, 0.1, { brow: -0.8, mood: -0.4, armR: [-1.3 * hush, 0, -0.55 * hush], elbowR: -2.1 * hush, wide: t > 28.4, look: t > 28.4 ? -0.6 : 0 });
    put(S.c.vill[1], t, -2.0, 0, -0.2, 0.4, { brow: -0.6, mood: -0.4, look: t > 28.4 ? -0.7 : 0.3 });
    put(S.c.vill[4], t, 1.7, 0, 0.2, -0.35, { brow: -0.6, mood: -0.4, look: t > 28.4 ? -0.8 : -0.3 });
    put(S.c.vill[6], t, 1.0, 0, 2.6, -0.2, { wide: true, mood: -0.2, look: t > 28.4 ? -0.6 : 0 });
    lampAt(S, 0, 2.6, 3.6, 7);
  }],

  // ── 3 · Ramiro y su papá ──
  [29.9, 'hato', 'day', [6.5, 6.5, 19], [0, 1.8, 0], [1.2, 3.6, 10.6], [0, 2.0, 1.4], 46, (S, { t }) => {
    const u = seg(t, 29.9, 32.7), moving = u < 1, x = lerp(-8, 0.1, smooth(u)), z = lerp(6.5, 2.2, smooth(u));
    ride(S.c.ram, S.pr.horse, t, x, 0, z, moving ? face(-8, 6.5, 0.1, 2.2) : lerp(face(-8, 6.5, 0.1, 2.2), 0.45, smooth(seg(t, 32.7, 33.4))), { moving, gallop: moving, rear: t > 33.8 ? Math.sin(seg(t, 33.8, 35.0) * Math.PI) * 0.55 : 0, pose: { mood: 1, nod: -0.12, armR: moving ? [-2.7 + Math.sin(t * 9) * 0.4, 0, 0.5] : [-0.85, 0, -0.1], elbowR: -0.5 } });
    if (moving) { S.pr.kick.visible = true; S.pr.kick.position.set(x - 1, 0, z + 0.3); S.pr.kick.scale.setScalar(1); S.pr.kick.tick(t, { rise: 0.6, drift: -1 }); }
    put(S.c.vill[1], t, -3.6, 0, 0.6, 0.6, { mood: 1, armL: [-1.4, 0, 0.45], armR: [-1.4, 0, -0.45], elbowL: -0.9 + Math.sin(t * 9) * 0.3, elbowR: -0.9 + Math.sin(t * 9) * 0.3 });
    put(S.c.vill[2], t, 3.4, 0, 0.4, -0.7, { mood: 1 });
    put(S.c.papa, t, 2.3, 0, -0.9, -0.45, { mood: -0.3 });
  }],
  [34.95, 'hato', 'day', [0.8, 4.4, 13.6], [0, 1.6, 1.0], [0.3, 3.5, 10.8], [0, 1.6, 1.2], 44, (S, { t }) => {
    const up = smooth(seg(t, 37.9, 38.4));
    put(S.c.ram, t, 0.95, 0, 1.4, -1.05, { brow: 1, mood: -0.8, lean: 0.12, talk: t > 35.5 && t < 37.8 ? 0.35 + Math.abs(Math.sin(t * 9)) * 0.6 : 0, armR: up > 0 ? [-2.7 * up - 0.3, 0, 0.35 * up] : [-0.9, 0, 0.1], elbowR: up > 0 ? -0.5 : -1.0, armL: [-0.2, 0, -0.35] });
    put(S.c.papa, t, -0.95, 0, 1.3, 1.05, { brow: -0.6, mood: -0.8, wide: t > 38, lean: -0.08 * up, nod: t > 38.8 ? 0.18 : 0 });
    put(S.c.abu, t, -2.0, 0, -0.7, 0.55, { brow: -1, mood: -1, wide: t > 37 });
    put(S.c.vill[1], t, 2.2, 0, -0.6, -0.55, { brow: -0.8, mood: -0.8, armL: [-1.7, 0, 0.45], elbowL: -2.0, wide: true });
    put(S.c.vill[5], t, -3.0, 0, 1.2, 1.2, { brow: -0.6, mood: -0.6 });
    put(S.c.vill[2], t, 3.1, 0, 1.0, -1.2, { brow: -0.6, mood: -0.6 });
  }],
  [39.4, 'hato', 'day', [-2.4, 3.9, 11.4], [-0.4, 1.45, 0.8], [-1.4, 3.1, 9.0], [-0.3, 1.45, 1.0], 42, (S, { t }) => {
    // se santigua: frente, pecho, un hombro y el otro
    const k = seg(t, 40.6, 42.0), P = [[-2.3, 0, -0.55, -1.9], [-1.0, 0, -0.55, -2.1], [-1.2, 0, 0.0, -2.3], [-1.2, 0, -0.8, -2.0]];
    const i = Math.min(3, Math.floor(k * 4)), a = k > 0 && k < 1 ? P[i] : null;
    put(S.c.abu, t, -0.9, 0, 1.6, 0.45, { brow: -1, mood: -0.8, ...(a ? { armR: [a[0], a[1], a[2]], elbowR: a[3], shut: true } : {}), talk: t > 41.8 && t < 45 ? 0.25 + Math.abs(Math.sin(t * 8)) * 0.5 : 0, ...(t > 43.6 ? { armR: [-1.35, 0, -0.1], elbowR: -0.3, wide: true } : {}) });
    put(S.c.ram, t, 1.0, 0, 1.2, -0.75, { brow: t < 43.6 ? 1 : -0.4, mood: -0.6, armL: [-0.25, 0, -0.3] });
    put(S.c.papa, t, -0.1, 0, -1.3, 0.1, { brow: -0.8, mood: -1, nod: 0.3 });
    put(S.c.vill[1], t, 2.4, 0, -0.7, -0.55, { brow: -0.8, mood: -0.8 });
  }],

  // ── 4 · el otro ──
  [45.9, 'sabana', 'dusk', [6, 7.5, 22], [-1.5, 1.6, -3], [3, 4.8, 15], [-1.0, 1.6, -1.5], 46, (S, { t }) => {
    put(S.c.otro, t, -0.4, 0, 0.8, 0.3, { nod: 0.4, shut: t > 49, mood: -1, brow: -1, armL: [0.05, 0, -0.1], armR: [0.05, 0, 0.1] });
    const h = S.pr.oldhat; h.visible = true; h.position.set(1.15, 0.06, 1.6); h.rotation.set(0.1, 0.5, 0.06);
    lampAt(S, 0.6, 2.4, 3, 5);
  }],
  [50.15, 'sabana', 'dusk', [2.4, 4.8, 12.8], [0.2, 1.4, -0.8], [0.9, 3.8, 10.4], [0.2, 1.4, -0.8], 44, (S, { t }) => {
    put(S.c.otro, t, 0, 0, -1.55, 0, { nod: 0.3, mood: -1, brow: -1, shut: t > 52.2 && t < 53.4, armL: [0.55, 0, -0.05], armR: [0.55, 0, 0.05], elbowL: -0.9, elbowR: -0.9 });
    for (const y of [1.15, 1.45]) { const b = S.pr.bones[y > 1.3 ? 1 : 0]; b.visible = false; }
    const sw = t > 52.1 && t < 53.4 ? Math.sin((t - 52.1) * 7) : 0;
    put(S.c.abuelo, t, -1.85, 0, 0.2, 2.2 - 1.2, { brow: 1, mood: -0.8, armR: [-2.2 + sw * 0.9, 0, 0.25], elbowR: -0.5, talk: t > 55 ? 0.5 : 0 });
    const w = S.pr.whip; hold(w, S.c.abuelo, 1); w.rotation.set(0.5 - sw * 1.1, 1.0, -0.4);
    const d = S.pr.dog; d.visible = t > 53.4; const u = seg(t, 53.4, 54.6);
    d.position.set(lerp(4.0, 1.35, u), 0, lerp(2.0, 0.2, u)); d.rotation.set(0, -2.0, 0); d.scale.setScalar(1.25); d.tick(t, { bark: u >= 1, phase: u < 1 ? t * 15 : undefined });
    lampAt(S, 0.4, 2.6, 2.2, 8);
  }],
  [55.9, 'sabana', 'dusk', [-1.2, 2.2, 10.6], [0.1, 2.0, -1.2], [1.0, 2.0, 12.4], [0.1, 3.4, -1.5], 48, (S, { t }) => {
    const m = smooth(seg(t, 58.3, 59.9));
    if (t < 58.3) put(S.c.otro, t, 0, 0, -1.55, 0, { nod: 0.3, mood: -1, brow: -1, wide: true, armL: [0.55, 0, -0.05], armR: [0.55, 0, 0.05], elbowL: -0.9, elbowR: -0.9 });
    else silbon(S, t, 0, -1.35, 0, { nod: 0.25 * (1 - m) + 0.18 }, lerp(1.0, 1.42, m), lerp(1.0, 2.55, m));
    put(S.c.abuelo, t, -2.3, 0, 0.6, 1.25, { brow: 1, mood: -0.8, talk: t > 56.1 && t < 59 ? 0.4 + Math.abs(Math.sin(t * 8)) * 0.5 : 0, armR: [-1.6, 0, 0.2], elbowR: -0.15 });
    const l = S.pr.kick; l.visible = m > 0; l.position.set(0, 0, -1.2); l.scale.set(1.2, 2.4 * m + 0.3, 1.2); l.tick(t, { rise: 1.6, drift: 0.9 });
    lampAt(S, 0.6, 2.0, 2.4, 10);
  }],

  // ── 5 · la parranda ──
  [60.6, 'hato', 'dusk', [1.8, 3.8, 11.4], [0, 1.55, 1.0], [1.0, 3.2, 9.6], [0, 1.6, 1.2], 42, (S, { t }) => {
    put(S.c.ram, t, 0.35, 0, 2.0, 0.1, { mood: 1, talk: t > 61 ? laugh(t) : 0, nod: -0.18, armR: [-1.2 + Math.sin(t * 9) * 0.25, 0, 0.35], elbowR: -1.0, armL: [-0.1, 0, -0.45] });
    put(S.c.abu, t, -1.6, 0, 0.4, 0.75, { brow: -1, mood: -1, look: Math.sin(t * 3) * 0.3 });
    ride(S.c.vill[7], S.pr.horse3, t, 40, 0, 40, 0); S.c.vill[7].root.visible = false;
    S.pr.horse.visible = true; S.pr.horse.position.set(3.0, 0, 0.2); S.pr.horse.rotation.set(0, -0.6, 0); S.pr.horse.tick(t);
    lampAt(S, 0, 2.6, 4, 8);
  }],
  [62.7, 'hato', 'night', [-3.0, 10, -7.0], [9.4, 1.5, -16.0], [0.5, 8.2, -18.5], [9.4, 1.5, -29.5], 46, (S, { t }) => {
    const u = seg(t, 62.7, 67.4), z = lerp(-14, -33.5, u);
    const y = z < -21.9 && z > -32.1 ? Math.sin(((-21.9 - z) / 10.2) * Math.PI) * 0.34 + 0.11 : 0;
    ride(S.c.ram, S.pr.horse, t, 9.4, y, z, Math.PI, { moving: true, pose: { mood: 1, look: u < 0.3 ? 0.5 : 0 } });
    parrandaFar(S, t);
    lampAt(S, 10.6, 3.0, z + 1, 14);
  }],
  [67.4, 'hato', 'night', [11.0, 6.0, -23.5], [9.4, 1.4, -39.8], [8.4, 4.8, -26.6], [9.4, 1.4, -39.8], 46, (S, { t }) => parranda(S, t)],
  [70.55, 'hato', 'night', [11.2, 3.2, -30.6], [9.4, 1.55, -39], [9.8, 2.9, -31.8], [9.4, 1.5, -39], 44, (S, { t }) => parranda(S, t)],
  [72.8, 'sabana', 'moonless', [15, 14, 27], [0.6, 1.2, -4], [8, 9, 19], [0.2, 1.4, -1], 48, (S, { t }) => {
    const x = lerp(5.8, 1.6, seg(t, 72.8, 78.2));
    ride(S.c.ram, S.pr.horse, t, x, 0, 0.6, -Math.PI / 2, { moving: true, pose: { look: Math.sin(t * 1.1) * 0.6 } });
    lampAt(S, x, 3.2, 2.6, 13);
  }],

  // ── 6 · el silbido cerquita ──
  [78.2, 'sabana', 'moonless', [3.6, 3.6, 10.4], [0.2, 1.9, 0.6], [2.2, 3.0, 8.4], [0.0, 2.1, 0.6], 44, (S, { t }) => {
    const u = seg(t, 78.2, 79.0), x = lerp(1.6, 0.3, u);
    ride(S.c.ram, S.pr.horse, t, x, 0, 0.6, -Math.PI / 2 + 0.35, { moving: u < 1, pose: { wide: t > 80, look: t > 80 ? Math.sin((t - 80) * 2.6) * 0.9 : 0, mood: -0.3, brow: -0.7 } });
    lampAt(S, 0.6, 2.8, 3.2, 10);
  }],
  [82.1, 'sabana', 'moonless', [-6, 4, 12], [0, 1.6, -1], [8, 15, 27], [-3, 1.0, -8], 50, (S, { t }) => {
    ride(S.c.ram, S.pr.horse, t, 0.3, 0, 0.6, -Math.PI / 2 + 0.35, { pose: { look: Math.sin((t - 80) * 2.6) * 0.9, brow: -0.6 } });
    lampAt(S, 0.6, 2.8, 3.2, 10);
  }],
  [84.55, 'sabana', 'moonless', [-4.4, 3.2, 9.6], [-0.4, 2.3, -0.5], [-2.8, 2.9, 8.0], [0.0, 2.3, -0.5], 46, (S, { t }) => {
    ride(S.c.ram, S.pr.horse, t, 0.3, 0, 0.6, -0.9, { pose: { wide: true, brow: -0.8, eyeX: t > 85.4 ? 1 : 0, look: t > 85.4 ? 0.5 : 0, mood: -0.3 } });
    silbon(S, t, 13, -38, -0.35, {});
    lampAt(S, -1, 2.8, 3.2, 10);
  }],
  [87.5, 'sabana', 'moonless', [1.4, 3.4, 10.6], [0, 1.9, 0.6], [0.4, 3.1, 9.2], [-0.2, 2.0, 0.6], 44, (S, { t }) => {
    const go = seg(t, 91.7, 94), x = lerp(0.3, -2.6, go);
    ride(S.c.ram, S.pr.horse, t, x, 0, 0.6, lerp(-0.75, -Math.PI / 2, smooth(seg(t, 91.2, 92))), { moving: go > 0, pose: { mood: 1, nod: t < 89.4 ? -0.3 : -0.05, talk: t > 87.8 && t < 89.3 ? laugh(t) : (t < 91.2 ? 0.3 + Math.abs(Math.sin(t * 9)) * 0.4 : 0), armR: t < 91.2 ? [-1.5 + Math.sin(t * 4) * 0.3, 0, 0.5] : [-0.85, 0, -0.1], elbowR: -0.8 } });
    lampAt(S, x + 0.4, 2.8, 3.2, 10);
  }],

  // ── 7 · el silbido lejos ──
  [93.9, 'sabana', 'moonless', [13, 7.5, 9], [-4, 1.6, -1], [6, 6.0, 10], [-7, 1.6, -1], 46, (S, { t }) => {
    const x = lerp(1, -7, seg(t, 93.9, 98.1));
    ride(S.c.ram, S.pr.horse, t, x, 0, 0.6, -Math.PI / 2, { moving: true, pose: { look: t > 96.4 ? -0.7 : 0, mood: t > 96.4 ? -0.3 : 0.8 } });
    lampAt(S, x + 0.4, 3.0, 2.8, 12);
  }],
  [98.1, 'sabana', 'moonless', [4, 9, 22], [-8, 2, -8], [12, 19, 34], [-10, 1.5, -18], 50, (S, { t }) => {
    ride(S.c.ram, S.pr.horse, t, -7, 0, 0.6, -Math.PI / 2, { pose: { look: -0.5, brow: -0.6 } });
    silbonWalk(S, t, [-26, -46], [-20, -43], 98.1, 102.4, {}, 0.5);
    lampAt(S, -6.4, 3.0, 2.8, 14);
  }],
  [102.45, 'sabana', 'moonless', [-12.4, 3.2, 8.4], [-7.0, 2.1, 0.6], [-11.0, 2.7, 7.2], [-7.0, 2.2, 0.6], 48, (S, { t }) => {
    const r = Math.sin(seg(t, 103.1, 105.2) * Math.PI);
    ride(S.c.ram, S.pr.horse, t, -7, 0, 0.6, -Math.PI / 2, { rear: r * 0.75, pose: { ...(t > 103.3 ? { fear: 1 } : {}), armL: [-1.1, 0, 0.2], armR: [-1.1, 0, -0.2], lean: r * 0.3 } });
    S.pr.kick.visible = true; S.pr.kick.position.set(-7, 0, 0.8); S.pr.kick.scale.set(1.3, 1.2, 1.3); S.pr.kick.tick(t, { rise: 1.1, drift: 1.2 });
    lampAt(S, -8.6, 2.6, 3.4, 11);
  }],
  [105.3, 'sabana', 'moonless', [-0.6, 3.8, 5.6], [-7.0, 2.6, 0.6], [-2.2, 3.3, 4.4], [-7.0, 2.75, 0.6], 44, (S, { t }) => {
    const turn = smooth(seg(t, 105.6, 106.6));
    ride(S.c.ram, S.pr.horse, t, -7, 0, 0.6, -Math.PI / 2, { pose: { wide: true, brow: -1, mood: -0.6, turn: 1.0 * turn, look: 1.2 * turn, ...(t > 106.6 ? { fear: 1 } : {}) } });
    lampAt(S, -4.6, 2.8, 3.0, 10);
  }],

  // ── 8 · El Silbón ──
  [108.4, 'sabana', 'moonless', [3.6, 0.9, 12.6], [0, 1.9, -1], [3.0, 1.4, 14.2], [0, 4.0, -1], 50, (S, { t }) => {
    silbon(S, t, 0, -0.6, 0.25, {});
    lampAt(S, 1.6, 1.6, 2.6, 9);
  }],
  [112.4, 'sabana', 'moonless', [-3.4, 3.6, 11.4], [0, 4.0, -0.6], [-1.8, 4.4, 9.6], [0, 4.4, -0.6], 46, (S, { t }) => {
    silbon(S, t, 0, -0.6, -0.15, { nod: 0.16 + smooth(seg(t, 113.8, 114.8)) * 0.22 });
    lampAt(S, -1.2, 4.6, 2.8, 8);
  }],
  [115.25, 'sabana', 'moonless', [8.4, 3.6, 11.6], [-1.6, 2.9, 0.6], [5.6, 3.2, 11.0], [1.6, 2.9, 0.6], 46, (S, { t }) => {
    silbonWalk(S, t, [-4.6, 0.6], [3.2, 0.6], 115.25, 120.6, {});
    const x = S.c.sil.root.position.x;
    S.pr.kick.visible = true; S.pr.kick.position.set(x - 0.6, 0, 0.8); S.pr.kick.scale.setScalar(0.9); S.pr.kick.tick(t, { rise: 0.4, drift: 0.6 });
    lampAt(S, x + 1.4, 3.0, 3.6, 10);
  }],
  [120.65, 'sabana', 'moonless', [0.8, 0.8, 12.6], [0, 3.2, 0], [0.2, 1.1, 10.2], [0, 3.8, 0], 52, (S, { t }) => {
    const u = smooth(seg(t, 121.2, 122.4));
    silbon(S, t, 0, 0, 0.02, { lean: 0.1 + 0.22 * u, nod: 0.3 - 0.55 * u, armL: [-0.9 * u, 0, -0.5 * u] });
    lampAt(S, 0.4, 1.4, 3.2, 12);
  }],

  // ── 9 · el conteo ──
  [123.0, 'hato', 'moonless', [6.5, 13, 46], [0, 1.6, 8], [3.6, 7.0, 25], [0, 1.8, 2], 50, (S, { t }) => {
    const z = lerp(33, 3, seg(t, 123.0, 125.0));
    ride(S.c.ram, S.pr.horse, t, 0, 0, z, Math.PI, { moving: true, gallop: true, pose: { fear: 1, lean: 0.3 } });
    S.pr.kick.visible = true; S.pr.kick.position.set(0, 0, z + 1.4); S.pr.kick.scale.setScalar(1.3); S.pr.kick.tick(t, { rise: 1.0, drift: 0.4 });
    lampAt(S, 1.2, 3.2, z - 1, 16);
  }],
  [125.0, 'casa', 'night', [1.8, 3.8, 9.6], [0, 1.6, -1.8], [0.9, 3.2, 7.8], [0, 1.55, -2], 48, (S, { t }) => {
    tranca(S, t);
    const push = seg(t, 125.0, 125.7);
    put(S.c.ram, t, lerp(0.9, 0.35, push), 0, lerp(-1.2, -2.25, push), Math.PI + 0.35, t < 126.2 ? { fear: 1, armL: [-1.55, 0, 0.1], armR: [-1.55, 0, -0.1], elbowL: -0.35, elbowR: -0.35 } : { fear: 1 });
    if (t >= 126.0) put(S.c.ram, t, 0.9, 0, -1.6, lerp(Math.PI + 0.35, 2 * Math.PI - 0.25, smooth(seg(t, 126.0, 126.55))), SCARED);
  }],
  [126.6, 'hato', 'moonless', [-6.6, 2.7, 5.8], [0.8, 1.8, -3.8], [-4.6, 2.2, 3.4], [1.0, 1.65, -3.6], 48, (S, { t }) => counting(S, t, { down: t > 128.9 })],
  [130.5, 'hato', 'moonless', [-3.6, 2.2, 2.6], [0.6, 1.4, -3.4], [-2.6, 1.85, 1.2], [0.5, 1.35, -3.4], 48, (S, { t }) => counting(S, t)],

  // ── 10 · la abuela ──
  [135.8, 'casa', 'night', [0.6, 5.6, 13.4], [0, 1.3, -0.6], [-0.4, 4.4, 10.6], [-0.3, 1.35, -0.4], 48, (S, { t }) => {
    S.bar.visible = true;
    const lit = t > 137.2;
    put(S.c.abu, t, -1.25, 0, 0.4, 0.3, { ...ABU, brow: -1, mood: -0.8 });
    if (lit) candle(S, t, S.c.abu); else { hold(S.pr.candle, S.c.abu, 1, -0.05); S.pr.candle.flame.scale.setScalar(0.001); }
    put(S.c.ram, t, 1.15, 0, -0.9, -0.5, SCARED);
    put(S.c.papa, t, -3.7, 0.62, -1.7, 0.5, { sit: true, wide: true, mood: -0.4 });
  }],
  [138.3, 'casa', 'night', [-2.8, 3.6, 9.6], [-0.4, 1.5, -0.6], [-1.6, 3.1, 8.0], [0.3, 1.6, -1.2], 46, (S, { t }) => {
    put(S.c.abu, t, -1.15, 0, 0.6, 0.55, { ...ABU, brow: -1, mood: -0.8, talk: t < 142 ? 0.2 + Math.abs(Math.sin(t * 8)) * 0.55 : 0, armL: [-1.0, 0, -0.35], elbowL: -1.0 });
    candle(S, t, S.c.abu);
    put(S.c.ram, t, 0.75, 0, -0.6, -0.65, { wide: true, brow: -1, mood: -1, fear: t > 140.6 ? 1 : 0 });
    const sh = S.pr.shadow; sh.visible = t > 139.8 && t < 142.4; sh.position.x = 3.6 + lerp(0.75, -0.55, seg(t, 139.8, 142.4)); sh.scale.setScalar(0.95);
  }],
  [142.55, 'casa', 'night', [0.4, 6.0, 14.6], [0, 1.2, -0.6], [0.2, 4.8, 11.8], [0, 1.25, -0.4], 48, (S, { t }) => {
    const pt = t > 144.1;
    put(S.c.abu, t, -1.3, 0, 0.7, pt ? 1.15 : 0.1, { ...ABU, brow: -0.4, mood: -0.6, talk: t < 145.9 ? 0.2 + Math.abs(Math.sin(t * 8)) * 0.55 : 0, armL: pt ? [-1.55, 0, 0.1] : [-2.3 + Math.sin(t * 6) * 0.3, 0, -0.5], elbowL: pt ? -0.1 : -0.6 });
    candle(S, t, S.c.abu);
    put(S.c.ram, t, 0.95, 0, 0.3, -1.1, { wide: true, brow: -1, mood: -1, nod: pt ? 0.2 : 0 });
    put(S.c.papa, t, 2.3, 0, 0.0, -0.85, { brow: -0.4, mood: -0.5 });
    put(S.c.mama, t, -3.2, 0, -0.5, 0.7, { wide: true, mood: -0.8, brow: -1, armR: [-1.6, 0, -0.45], elbowR: -2.0 });
    put(S.c.kid, t, 3.5, 0, -0.4, -0.7, { fear: 1 });
  }],
  [146.2, 'casa', 'night', [1.4, 3.8, 10.4], [0.2, 1.2, 0.2], [0.8, 3.0, 8.4], [0.4, 1.2, 0.3], 44, (S, { t }) => {
    const k = smooth(seg(t, 147.4, 148.2));
    if (k <= 0.02) put(S.c.ram, t, -0.3, 0, 0.8, 1.2, { nod: 0.3, mood: -1, brow: -1 });
    else kneel(S.c.ram, t, -0.3, 0.8, 1.35, { crouch: 0.42 * k, nod: 0.3, mood: -1, brow: -1, shut: t > 148.6, armL: [-0.9, 0, 0.35], armR: [-0.9, 0, -0.35], elbowL: -1.2, elbowR: -1.2 });
    put(S.c.papa, t, 1.15, 0, 0.7, -1.2, { brow: -0.5, mood: -0.4, nod: 0.25 });
    put(S.c.abu, t, -1.75, 0, -0.4, 0.55, { ...ABU, brow: -0.6, mood: -0.3 });
    candle(S, t, S.c.abu);
    tears(S, t, S.c.ram);
  }],

  // ── 11 · final ──
  [150.35, 'casa', 'night', [-0.4, 3.0, 8.6], [0.3, 1.2, 0.7], [0.2, 2.7, 7.4], [0.35, 1.25, 0.7], 42, (S, { t }) => {
    const h = smooth(seg(t, 150.6, 151.5));
    kneel(S.c.ram, t, -0.05, 0.8, 1.45, { nod: 0.1, mood: -0.6, shut: true, armL: [-1.5 * h, 0, 0.3], armR: [-1.5 * h, 0, -0.3], elbowL: -0.5, elbowR: -0.5 });
    kneel(S.c.papa, t, lerp(1.2, 0.62, h), 0.72, -1.45, { crouch: 0.42 * h, lean: 0.12 * h, mood: 0.2, brow: -0.5, shut: h > 0.9, armL: [-1.45 * h, 0, 0.35], armR: [-1.45 * h, 0, -0.35], elbowL: -0.55, elbowR: -0.55 });
    put(S.c.abu, t, -1.7, 0, -0.4, 0.6, { ...ABU, mood: 0.4 });
    candle(S, t, S.c.abu);
  }],
  [152.55, 'casa', 'night', [-2.2, 3.0, 8.4], [0.3, 1.1, -1.0], [-1.2, 2.4, 6.6], [0.4, 1.0, -1.4], 48, (S, { t }) => {
    const d = S.pr.dog; d.visible = true; d.position.set(0.95, 0, -0.9); d.rotation.set(0, -2.25, 0); d.scale.setScalar(1.35); d.tick(t, { bark: true });
    kneel(S.c.ram, t, 2.3, 0.9, 1.45, { nod: 0.1, mood: -0.4, wide: true });
    kneel(S.c.papa, t, 2.95, 0.82, -1.45, { brow: -0.5, wide: true });
    put(S.c.abu, t, -1.6, 0, -1.0, 0.85, { ...ABU, brow: -0.8, wide: true });
    candle(S, t, S.c.abu);
  }],
  [156.6, 'hato', 'moonless', [-4.6, 2.2, 4.0], [0.9, 1.6, -3.5], [-4.0, 2.0, 3.2], [0.9, 1.75, -3.5], 48, (S, { t }) => counting(S, t, { look: smooth(seg(t, 157.0, 157.6)) * 1.1 })],
  [158.15, 'hato', 'moonless', [-7, 8, 17], [1, 2.4, -1], [-9, 13, 27], [2, 2.0, 2], 50, (S, { t }) => {
    if (t < 159.5) { silbon(S, t, 1.3, -1.0, 0.4, { lean: 0.3 * (1 - seg(t, 158.6, 159.4)) }); S.c.sil.sack.visible = t > 158.9; const s = S.pr.sack; s.visible = t <= 158.9; s.position.set(1.9, 0.62, -2.3); }
    else silbonWalk(S, t, [1.3, -1.0], [19.0, -5.0], 159.5, 165.5, {});
    lampAt(S, 0.5, 3, 1.5, 10);
  }],
  [162.5, 'hato', 'dawn', [-24, 20, 36], [-4, 1.2, -5], [-4, 24, 46], [0, 1.5, -13], 52, (S, { t }) => {
    crowd(S, t, [0, 1, 2, 3, 4, 5, 6, 7], 0.9);
    walk(S.c.papa, t, [-7.6, 3.4], [-3.4, 4.4], 162.5, 167, 0, { mood: 1 });
    walk(S.c.ram, t, [-8.6, 4.4], [-4.4, 5.4], 162.5, 167, 0, { mood: 1 });
  }],
  [167.0, 'sabana', 'moonless', [1.2, 4.2, 14.5], [0, 2.6, -6], [0.5, 3.4, 11.5], [0, 2.8, -4], 48, (S, { t }) => {
    if (t < 169.75) silbon(S, t, -3.4, -30, 0.1, {});
    else silbon(S, t, 0, 1.4, 0, { lean: 0.34, nod: -0.24, armL: [-1.3, 0, -0.7] });
    lampAt(S, 0.3, 1.8, 5, t < 169.75 ? 6 : 14);
  }],

  // ── tarjeta final ──
  [171.3, 'hato', 'night', [7, 22, 46], [0, 4, -18], [-4, 27, 55], [0, 4, -18], 52, (S, { t }) => {
    crowd(S, t, [0, 1, 4, 7]);
    silbonWalk(S, t, [-4.5, 14], [6.5, 14], 171.3, 178, {}, undefined, 1.4, 2.4);
  }],
];

// la parranda vista de lejos mientras Ramiro va llegando
function parrandaFar(S, t) {
  const keep = S.lamp.intensity, pos = S.lamp.position.clone(), ram = S.c.ram, state = [ram.root.position.clone(), ram.root.quaternion.clone()];
  const legs = ram.legs.map((l) => [l.up.rotation.clone(), l.kn.rotation.clone()]);
  const kickOn = S.pr.kick.visible;
  parranda(S, t);
  S.pr.kick.visible = kickOn;
  ram.root.position.copy(state[0]); ram.root.quaternion.copy(state[1]); ram.pose(t, { sit: true, armL: [-0.85, 0, 0.1], armR: [-0.85, 0, -0.1], elbowL: -0.75, elbowR: -0.75, mood: 1 });
  ram.legs.forEach((l, i) => { l.up.rotation.copy(legs[i][0]); l.kn.rotation.copy(legs[i][1]); });
  S.lamp.intensity = keep; S.lamp.position.copy(pos);
}
