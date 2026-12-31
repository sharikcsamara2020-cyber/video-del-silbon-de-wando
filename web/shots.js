// Planos de "La Tunda". Tiempos en segundos, pegados a las palabras de la narración.
// Regla de cámara: cada lugar abre con plano alto "de estadio"; al nombrar un personaje, plano medio de cuerpo entero con el entorno.
import * as THREE from 'three';
import { lerp, clamp, smooth } from './util.js';

const V = new THREE.Vector3(), W = new THREE.Vector3();
const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
const hand = (d, i) => { d.root.updateMatrixWorld(true); return d.arms[i].hand.getWorldPosition(new THREE.Vector3()); };
const hold = (o, d, i, dy = 0) => { o.visible = true; o.position.copy(hand(d, i)); o.position.y += dy; };

// camina de a->b entre t0 y t1; fuera de ese rango queda quieto
function walk(d, t, a, b, t0, t1, y = 0, pose = {}, ryEnd) {
  const u = clamp((t - t0) / (t1 - t0)), x = lerp(a[0], b[0], u), z = lerp(a[1], b[1], u), moving = u > 0 && u < 1;
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]) * u;
  d.at(x, y, z, moving || ryEnd === undefined ? face(a[0], a[1], b[0], b[1]) : ryEnd);
  d.pose(t, { ...pose, ...(moving ? { walk: dist * 4.2 } : {}) });
}
const put = (d, t, x, y, z, ry, pose) => { d.at(x, y, z, ry); d.pose(t, pose); return d; };
const torchArm = { armR: [-1.25, 0, 0.3], elbowR: -0.5 };
// cara y manos de terror
const SCARED = { fear: 1, armL: [-1.2, 0, 0.12], armR: [-1.2, 0, -0.12], elbowL: -2.0, elbowR: -2.0 };
const torch = (S, i, d) => { const o = S.pr.torch[i]; hold(o, d, 1, -0.15); };
function drummer(S, k, d, t, x, z, ry, on = true, pose = {}) {
  const b = on ? Math.sin(t * 11 + k * 2) : 0.6;
  put(d, t, x, 0, z, ry, { armL: [-0.75 - Math.max(0, b) * 0.45, 0, 0.12], armR: [-0.75 - Math.max(0, -b) * 0.45, 0, -0.12], elbowL: -0.6, elbowR: -0.6, mood: -0.2, brow: -0.3, ...pose });
  const dr = S.pr.drum[k]; dr.visible = true;
  dr.position.set(x + Math.sin(ry) * 0.62, 0.62, z + Math.cos(ry) * 0.62); dr.rotation.set(-0.15, ry, 0);
}
// gente del pueblo dando vueltas por calle, playa y muelle
const ROUTES = [[[-1.2, 6], [1.0, 20], 0], [[1.4, 24], [-0.6, 8], 0], [[-0.6, -3], [0.4, -22], 0.41], [[0.6, -30], [-0.4, -8], 0.41], [[-9, 2.4], [-3.8, 3.2], 0], [[11, 2.6], [5, 1.4], 0], [[-4, 13.8], [-1, 14.2], 0]];
function crowd(S, t, ids = [0, 1, 2, 3, 4, 5, 6], speed = 0.6) {
  ids.forEach((i) => {
    const [a, b, y] = ROUTES[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const d = t * speed + i * 3.7, m = d % (2 * len), back = m > len, u = (back ? 2 * len - m : m) / len;
    put(S.c.vill[i], t, lerp(a[0], b[0], u), y, lerp(a[1], b[1], u), back ? face(b[0], b[1], a[0], a[1]) : face(a[0], a[1], b[0], b[1]), { walk: d * 4.2 });
  });
}
function canoeTrip(S, key, vill, t, x, z, i, torchI) {
  const c = S.pr[key]; c.visible = true; c.position.set(x, -0.36 + Math.sin(t * 2 + i) * 0.03, z); c.rotation.set(0, 0, 0);
  vill.forEach((v, k) => {
    put(S.c.vill[v], t, x + (k ? 1.1 : -1.1), -0.2, z, -Math.PI / 2, { sit: true, ...(k === 0 ? torchArm : { armL: [-0.9, 0, 0], armR: [-0.9, 0, 0] }) });
    if (k === 0) torch(S, torchI, S.c.vill[v]);
  });
}
const lampAt = (S, x, y, z, i = 18) => { S.lamp.position.set(x, y, z); S.lamp.intensity = i; };

// ---------- cuarto ----------
function sleepRos(S, t, awake) {
  const r = S.c.ros; r.at(-1.45, 1.0, -1.2, 0); r.root.rotation.set(-Math.PI / 2, Math.PI / 2, 0, 'YXZ');
  r.pose(t, { shut: !awake, mood: 0.2, armL: [0.05, 0, -0.12], armR: [0.05, 0, 0.12] });
  S.big.blanket.position.y = 1.08;
}
function lieNay(S, t, pose, roll = 0) {
  const n = S.c.nay; n.at(2.15, 0.96, 1.1, 0); n.root.rotation.set(-Math.PI / 2, Math.PI / 2, 0, 'YXZ'); n.body.rotation.y = roll;
  n.pose(t, { armL: [0.05, 0, -0.12], armR: [0.05, 0, 0.12], ...pose });
  S.small.blanket.position.y = 1.02;
}

// [inicio, escena, luz, camA, miraA, camB, miraB, fov, acción]
export const shots = [
  // ── 1 · gancho ──
  [0, 'village', 'night', [-11, 25, 48], [0, 3, -16], [-3, 16, 34], [0, 2.5, -14], 52, () => {}],
  [3.55, 'room', 'night', [-0.2, 5.4, 13.8], [-0.5, 1.3, -0.8], [0, 4.8, 12.4], [-0.3, 1.3, -0.8], 50, (S, { t }) => {
    sleepRos(S, t);
    if (t < 4.6) lieNay(S, t, { shut: t < 4.1, wide: t >= 4.1 });
    else { S.small.blanket.position.y = 0.74; put(S.c.nay, t, 1.2, 0.3, 1.15, 2.5, { sit: true, wide: true, look: 0.2, mood: 0.4 }); }
  }],
  [7.3, 'room', 'night', [-0.4, 5.4, 13.8], [-0.2, 1.3, -0.8], [0, 5.0, 12.6], [0.2, 1.3, -1.2], 50, (S, { t }) => {
    sleepRos(S, t);
    walk(S.c.nay, t, [1.3, 0.2], [2.6, -2.7], 7.5, 9.6, 0, { mood: 0.4, wide: true });
  }],
  [9.5, 'room', 'night', [0.2, 5.4, 13.2], [0.2, 1.2, -1], [-1.2, 4.6, 10.8], [-0.8, 1.1, -1], 48, (S, { t }) => {
    sleepRos(S, t);
    walk(S.c.nay, t, [2.5, -2.0], [2.7, -3.1], 9.4, 11.2, 0, {});
  }],
  [13.2, 'mangrove', 'night', [2.5, 7, 22], [-1, 2.2, -3], [1, 4.5, 14], [-1.6, 1.8, -2], 46, (S, { t }) => {
    put(S.c.fake, t, -1.8, 0, -1.2, 0.2, { mood: 0.9, armR: [-1.3, 0, 0.1], elbowR: -0.9 + Math.sin(t * 5) * 0.35 });
    lampAt(S, -1.8, 3, 0.5, 8);
  }],

  // ── 2 · el pueblo ──
  [15.2, 'village', 'day', [-20, 24, 44], [0, 2, -15], [3, 25, 47], [0, 2, -15], 52, (S, { t }) => crowd(S, t)],
  [19.45, 'village', 'day', [1.2, 11, 27], [0, 2, -6], [0.3, 5.6, 5], [0, 1.6, -24], 56, (S, { t }) => crowd(S, t)],
  [24.35, 'village', 'day', [-1.0, 6.6, 6.5], [3.4, 0.1, -4.6], [0.2, 4.8, 3.2], [3.6, 0.1, -4.4], 44, (S, { t }) => {
    const bob = (p) => -1.12 + Math.sin(t * 3 + p) * 0.08;
    put(S.c.kid, t, 2.9, bob(0), -3.6, 0.5, { armL: [-2.5 + Math.sin(t * 8) * 0.7, 0, -0.4], armR: [-2.5 - Math.sin(t * 8) * 0.7, 0, 0.4], mood: 1, talk: 0.7 });
    put(S.c.nay, t, 4.5, bob(2), -5.2, 0.2, { armL: [-2.3 - Math.sin(t * 7) * 0.7, 0, -0.5], armR: [-2.3 + Math.sin(t * 7) * 0.7, 0, 0.5], mood: 1 });
    S.pr.splash.visible = true; S.pr.splash.position.set(3.6, -0.05, -4.3); S.pr.splash.tick(t, { rise: 0.9, drift: 0.2 });
    crowd(S, t, [2, 3, 4]);
  }],
  [27.6, 'village', 'day', [8, 14, 24], [-3, 2, -14], [10, 19, 30], [-22, 2, -30], 50, (S, { t }) => crowd(S, t)],
  [29.15, 'mangrove', 'night', [0, 19, 36], [0, 2, -9], [0, 10, 21], [0, 2.2, -8], 50, (S, { t }) => {
    if (t > 31) { put(S.c.tunda, t, -6.4, -0.3, -3.6, 0.5, { mood: 0.6 }); }
  }],

  // ── 3 · la pelea ──
  [33.8, 'village', 'day', [3.5, 5.2, 16], [-1.8, 1.5, -1], [0.2, 2.9, 9.6], [-2.3, 1.35, 1.2], 44, (S, { t }) => {
    put(S.c.ros, t, -2.6, 0, 1.15, 0.15, { armR: [-1.0 + Math.sin(t * 3) * 0.25, 0, 0.1], elbowR: -0.8, armL: [-0.7, 0, -0.1], elbowL: -0.8, mood: 0.8, talk: (Math.sin(t * 7) + 1) * 0.3 });
    hold(S.pr.fish[13], S.c.ros, 1, 0.1);
    for (let i = 0; i < 12; i++) { const f = S.pr.fish[i]; f.visible = true; f.position.set(-3.35 + (i % 4) * 0.5, 0.93, 1.75 + ((i / 4) | 0) * 0.26); f.rotation.set(Math.PI / 2, 0, (i % 3) * 0.2 - 0.2); }
    put(S.c.vill[1], t, -4.5, 0, 2.7, face(-4.5, 2.7, -2.6, 1.6), { mood: 0.7 });
    put(S.c.vill[2], t, -0.5, 0, 2.9, face(-0.5, 2.9, -2.6, 1.6), { armR: [-0.9, 0, 0], elbowR: -0.8 });
    crowd(S, t, [0, 2 + 1, 5]);
  }],
  [38.6, 'village', 'dusk', [2.2, 4.4, 11.8], [-0.1, 1.2, 1.4], [0.6, 3.4, 9.3], [-0.1, 1.15, 1.9], 40, (S, { t }) => {
    put(S.c.nay, t, 0.35, 0, 2.3, face(0.35, 2.3, -1.2, 2.6) * 0.6, { armR: [-1.25, 0, 0.5], mood: -0.8, brow: 0.5, talk: (Math.sin(t * 9) + 1) * 0.35, look: -0.3 });
    put(S.c.ros, t, -1.15, 0, 2.3, 0.7, { armL: [-0.3, 0, -0.5], armR: [-0.3, 0, 0.5], mood: -0.7, brow: -0.8, look: Math.sin(t * 3.2) * 0.25 });
    const s = S.pr.shoes; s.visible = true; s.position.set(1.45, 0.72, 2.4); s.rotation.y = -0.4;
    lampAt(S, 1.4, 1.8, 3, 5);
  }],
  [42.05, 'room', 'night', [0.4, 5.6, 13], [0, 1.1, -0.4], [1.2, 4.6, 10.8], [0.4, 1.1, -0.2], 48, (S, { t }) => {
    lieNay(S, t, { shut: t > 44.2, mood: -1, brow: -1 }, -0.75);
    put(S.c.ros, t, -1.4, 0.3, -0.55, 0.8, { sit: true, mood: -0.8, brow: -1, nod: 0.2 });
  }],

  // ── 4 · la voz ──
  [46.85, 'village', 'night', [12, 17, 33], [-3, 1.5, -5], [6, 9.5, 22], [-5, 1.2, -1], 48, (S, { t }) => {
    walk(S.c.nay, t, [2.5, 4.2], [-9, 1.4], 46.6, 51.5, 0, { mood: 0.6 });
    lampAt(S, S.c.nay.root.position.x, 2.6, S.c.nay.root.position.z + 1.2, 14);
  }],
  [50.65, 'mangrove', 'night', [1.5, 8, 20], [-0.5, 2, -2.5], [0.5, 5.2, 14], [-0.9, 1.5, -1], 46, (S, { t }) => {
    put(S.c.fake, t, -1.9, 0, -1.1, 0.45, { mood: 1, armR: [-1.2, 0, 0.2], elbowR: -1 + Math.sin(t * 5) * 0.3 });
    walk(S.c.nay, t, [3.4, 3.0], [0.8, 0.4], 50.4, 55.6, 0, { wide: true, mood: 0.7 }, -1.9);
    lampAt(S, -1.2, 3, 1, 10);
  }],
  [55.25, 'mangrove', 'night', [2.8, 3.8, 10], [-0.6, 1.25, -0.4], [1.6, 3.0, 7.6], [-0.9, 1.3, -0.6], 40, (S, { t, talk }) => {
    put(S.c.fake, t, -1.7, 0, -0.9, 0.55, { mood: 1, talk: talk(56.6, 58.4), armL: [-1.25, 0, 0.3], armR: [-1.25, 0, -0.3], elbowL: -0.4, elbowR: -0.4 });
    V.copy(hand(S.c.fake, 0)).add(hand(S.c.fake, 1)).multiplyScalar(0.5);
    S.pr.shoes.visible = true; S.pr.shoes.position.copy(V); S.pr.shoes.position.y += 0.08; S.pr.shoes.rotation.y = 0.55;
    put(S.c.nay, t, 0.6, 0, 0.4, -1.9, { wide: true, mood: 0.9 });
    lampAt(S, -0.5, 2.6, 1.2, 9);
  }],

  // ── 5 · los pies ──
  [60.55, 'mangrove', 'night', [2.6, 5, 12.5], [-0.6, 1.2, -0.7], [1.4, 3.8, 9.5], [-1.2, 1.2, -0.8], 42, (S, { t }) => {
    put(S.c.fake, t, -1.7, 0, -0.9, 1.0, { mood: 1, armL: [-1.1, 0, 0.45], armR: [-1.1, 0, -0.45] });
    walk(S.c.nay, t, [0.6, 0.4], [-0.9, -0.55], 60.9, 61.9, 0, { mood: 1, shut: t > 61.9, armL: [-1.3, 0, 0.35], armR: [-1.3, 0, -0.35] }, -1.95);
    lampAt(S, -0.6, 2.8, 1.5, 9);
  }],
  [62.85, 'mangrove', 'night', [1.8, 3.4, 8], [-1.1, 1.1, -0.6], [1.2, 2.9, 6.6], [-1.2, 0.95, -0.7], 38, (S, { t, u }) => {
    put(S.c.fake, t, -1.8, 0, -0.9, 0.55, { mood: 0.8, nod: 0.25 });
    put(S.c.nay, t, -0.6, 0, -0.35, -1.6, { nod: 0.15 + 0.4 * smooth(u * 2), eyeY: -1, wide: true, brow: -1, mood: -0.3 });
    lampAt(S, -0.5, 2, 1.4, 9);
  }],
  [64.75, 'mangrove', 'night', [-0.2, 2.4, 8.8], [-1.3, 1.15, -0.8], [-0.9, 1.9, 7.4], [-1.5, 1.0, -0.9], 38, (S, { t }) => {
    put(S.c.fake, t, -1.8, 0, -0.9, 0.3, { mood: 0.9, grin: t > 69 });
    walk(S.c.nay, t, [-0.6, -0.35], [0.5, 0.5], 67, 70.6, 0, { wide: true, brow: -1, ...(t > 68.4 ? SCARED : {}) }, -1.5);
    lampAt(S, -1.3, 1.1, 1.0, 11);
  }],
  [70.75, 'mangrove', 'night', [0.4, 3.0, 8.6], [-1.5, 1.7, -0.9], [1.4, 7.5, 16], [-1.2, 1.8, -1], 44, (S, { t }) => {
    put(S.c.tunda, t, -1.8, 0, -0.9, 0.55, { grin: true, brow: 1, armL: [-0.8, 0, -1.2], armR: [-0.8, 0, 1.2], wide: true });
    put(S.c.nay, t, 0.75, 0, 0.9, -0.55, { ...SCARED, look: -0.25, lean: -0.12 });
    const l = S.pr.leaves; l.visible = true; l.position.set(-1.8, 0, -0.6); l.tick(t, { rise: 1.6, drift: 1.2 });
    lampAt(S, -0.9, 2.4, 1.4, 16);
  }],

  // ── 6 · el camarón ──
  [74.2, 'mangrove', 'night', [2.4, 3.8, 10], [-0.3, 1.3, -0.3], [1.3, 3.0, 7.8], [-0.2, 1.25, 0], 40, (S, { t, u }) => {
    const give = smooth((t - 75.4) / 1.6);
    put(S.c.nay, t, 0.55, 0, 0.3, -1.1, { fear: t < 77.4 ? 1 : 0, wide: true, brow: -1, talk: t > 77.4 ? (Math.sin(t * 9) + 1) * 0.25 : 0 });
    put(S.c.tunda, t, -0.95, 0, 0.1, 1.45, { lean: 0.22 * give, armR: [-0.5 - 1.05 * give, 0, -0.1], elbowR: -0.35, grin: true, brow: 1 });
    if (t < 77.6) hold(S.pr.shrimp, S.c.tunda, 1, 0.06);
    lampAt(S, 0, 2.6, 1.8, 10);
  }],
  [78.5, 'mangrove', 'night', [3.0, 3.6, 8.6], [0, 1.2, -0.2], [1.4, 2.7, 6.6], [0.35, 1.1, 0.1], 38, (S, { t }) => {
    put(S.c.nay, t, 0.45, 0, 0.35, -0.15, { wide: true, eyeX: Math.sin(t * 2.2), eyeY: 0.3, mood: 0.9, tilt: Math.sin(t * 1.4) * 0.14 });
    put(S.c.tunda, t, -0.75, 0, -0.75, 0.45, { grin: true, brow: 1, armR: [-1.1, 0, 0.55], nod: 0.2 });
    lampAt(S, 0.8, 2.4, 1.8, 9);
  }],
  [83.7, 'mangrove', 'night', [0.5, 5.5, 14], [-2, 1.4, 0], [0.5, 12, 24], [-3.5, 1.2, -1], 48, (S, { t }) => {
    const laugh = (Math.sin(t * 11) + 1) * 0.4;
    walk(S.c.tunda, t, [-0.8, 0.2], [-7.6, 1.4], 83.8, 89.6, 0, { talk: t > 85.6 ? laugh : 0, armR: [0.5, 0, 0.3], look: t > 84.6 ? 1.25 : 0, grin: t > 85.8 });
    walk(S.c.nay, t, [0.6, 0.8], [-6.2, 2.0], 83.8, 89.6, 0, { mood: 0.8, armL: [-0.7, 0, -0.3] });
    lampAt(S, S.c.nay.root.position.x, 2.6, 1.2, 12);
  }],

  // ── 7 · la búsqueda ──
  [89.4, 'room', 'dawn', [-0.6, 5.0, 13], [0.4, 1.3, -0.4], [0.8, 4.4, 10.8], [1.0, 1.4, 0], 48, (S, { t }) => {
    const hit = t > 91.4;
    put(S.c.ros, t, 1.2, 0, 0.0, 0.1, { nod: 0.3, mood: -1, brow: -1, wide: hit, fear: hit ? 1 : 0, armL: hit ? [-1.6, 0, 0.35] : [-0.4, 0, -0.2], armR: hit ? [-1.6, 0, -0.35] : [-0.9, 0, 0.1], elbowL: hit ? -1.6 : -0.2, elbowR: hit ? -1.6 : -0.6 });
  }],
  [92.85, 'village', 'dawn', [-18, 22, 40], [0, 1, -9], [5, 20, 38], [0, 1, -9], 52, (S, { t }) => {
    crowd(S, t, [0, 1, 2, 3, 4, 5, 6], 1.6);
    walk(S.c.ros, t, [-1, 2], [6, 2.6], 92.6, 97, 0, { mood: -1, brow: -1, talk: (Math.sin(t * 6) + 1) * 0.4 });
    const c = S.pr.canoe; c.visible = true; c.position.set(-7 - (t - 93) * 0.6, -0.36, -5); c.rotation.set(0, 0, 0);
    put(S.c.boni, t, c.position.x - 0.8, -0.2, -5, -Math.PI / 2, { sit: true, armL: [-0.9, 0, 0], armR: [-0.9 + Math.sin(t * 3) * 0.4, 0, 0] });
  }],
  [96.75, 'village', 'dawn', [-5, 6.2, 12.5], [3.6, 0.6, 1.4], [-2.4, 5.6, 10.6], [4.2, 0.4, 2.2], 44, (S, { t }) => {
    S.prints.visible = true;
    put(S.c.ros, t, 2.4, 0, 1.0, 0.6, { nod: 0.3, eyeY: -1, mood: -1, brow: -1, armR: [-1.5, 0, -0.35], elbowR: -1.5 });
    put(S.c.vill[0], t, 4.4, 0, 0.9, 0.1, { nod: 0.3, mood: -0.5 });
    put(S.c.vill[4], t, 6.3, 0, 1.3, -0.4, { nod: 0.3, armR: [-0.9, 0, 0], brow: -0.6 });
    crowd(S, t, [2, 3]);
  }],
  [99.0, 'village', 'dawn', [1.0, 6.0, 9.6], [4.6, 0, 2.8], [1.6, 5.8, 10.6], [4.8, 0.4, 2.4], 44, (S, { t }) => {
    S.prints.visible = true;
    put(S.c.ros, t, 2.4, 0, 1.0, 0.6, { nod: 0.35, eyeY: -1, mood: -1, brow: -1 });
    put(S.c.vill[0], t, 4.4, 0, 0.9, 0.1, { nod: 0.35, mood: -0.5 });
    put(S.c.vill[4], t, 6.3, 0, 1.3, -0.4, { nod: 0.35, brow: -0.6 });
  }],

  // ── 8 · don Bonifacio ──
  [105.0, 'village', 'day', [-1.6, 4.6, 17], [0, 1.6, 4], [-0.8, 3.4, 13.4], [0, 1.45, 7], 42, (S, { t }) => {
    const off = t > 108.35;
    put(S.c.boni, t, 0, 0, 7.4, 0.05, { nod: off ? 0.18 : 0, mood: -0.4, brow: -0.5, armR: off ? [-0.75, 0, -0.2] : (t > 108 ? [-2.7, 0, -0.3] : undefined), elbowR: off ? -1.1 : (t > 108 ? -1.2 : undefined) });
    if (off) { S.c.boni.hat.visible = false; hold(S.pr.hat, S.c.boni, 1, 0.05); S.pr.hat.rotation.set(0.9, 0, 0); S.pr.hat.scale.setScalar(1.05); }
    put(S.c.ros, t, -1.7, 0, 7.0, 0.55, { mood: -1, brow: -1 });
    put(S.c.vill[0], t, 1.8, 0, 6.3, -0.5, { mood: -0.5 });
    put(S.c.vill[5], t, -2.6, 0, 5.6, 0.6, { mood: -0.5 });
    crowd(S, t, [2, 3]);
  }],
  [109.65, 'village', 'day', [2.4, 3.6, 13.6], [-0.5, 1.4, 7], [1.8, 3.0, 12], [-0.5, 1.5, 7.2], 40, (S, { t, talk }) => {
    put(S.c.boni, t, 0, 0, 7.4, -0.25, { talk: talk(109.6, 112.8), brow: 0.2, mood: -0.4, armL: [-0.9 + Math.sin(t * 2.6) * 0.3, 0, -0.3], elbowL: -0.9 });
    put(S.c.ros, t, -1.55, 0, 7.2, 0.75, { mood: -1, brow: -1, fear: t > 111 ? 1 : 0 });
    put(S.c.vill[0], t, 1.8, 0, 6.0, -0.5, { mood: -0.5 });
    put(S.c.vill[5], t, -2.6, 0, 5.4, 0.6, { mood: -0.5 });
    crowd(S, t, [2, 3]);
  }],
  [113.55, 'village', 'day', [1.8, 3.6, 13.4], [-0.2, 1.4, 7], [10, 19, 38], [-1, 2, -8], 48, (S, { t }) => {
    const beat = t > 115.7;
    drummer(S, 0, S.c.boni, t, 0, 7.4, 0.15, beat, { mood: 0.2, brow: 0.3 });
    drummer(S, 1, S.c.vill[0], t, 1.9, 6.4, -0.3, t > 116.6);
    drummer(S, 2, S.c.vill[5], t, -2.0, 6.2, 0.4, t > 117.2);
    drummer(S, 3, S.c.vill[4], t, 0.3, 4.9, 0, t > 117.6);
    put(S.c.ros, t, -1.5, 0, 8.0, 0.8, { mood: 0.2 });
    crowd(S, t, [1, 2, 3, 6]);
  }],

  // ── 9 · los tambores ──
  [120.6, 'village', 'night', [12, 19, 31], [-6, 0, -10], [3, 13, 24], [-9, 0.5, -11], 50, (S, { t }) => {
    const x = -2.5 - (t - 120.6) * 0.75;
    canoeTrip(S, 'canoe', [0, 1], t, x - 1.5, -3.2, 0, 0);
    canoeTrip(S, 'canoe2', [2, 3], t, x - 3.5, -11, 1, 1);
    canoeTrip(S, 'canoe3', [4, 5], t, x, -19, 2, 2);
    walk(S.c.boni, t, [3, 2.6], [-6, 2.0], 120.6, 127, 0, torchArm); torch(S, 3, S.c.boni);
    walk(S.c.vill[6], t, [5, 3.4], [-4, 3.0], 120.6, 127, 0, torchArm); torch(S, 4, S.c.vill[6]);
    lampAt(S, x, 2, -8, 26);
  }],
  [126.35, 'mangrove', 'night', [3, 9, 19], [-0.3, 1.2, -0.5], [-2, 6.5, 15], [-0.3, 1.3, -0.5], 46, (S, { t }) => drumCircle(S, t, t < 127.8)],
  [129.0, 'mangrove', 'night', [-1.2, 4.6, 12.5], [1.0, 1.3, -1.2], [0.2, 3.4, 9], [1.9, 1.35, -2.2], 42, (S, { t }) => {
    drumCircle(S, t, t < 131, true);
    boatMom(S, t, { talk: t > 131 ? 0.35 + Math.sin(t * 4) * 0.3 : 0, shut: t > 131.6, mood: -0.6, brow: -1, armR: [-1.3, 0, -0.35], elbowR: -1.4, tilt: Math.sin(t * 1.6) * 0.12 });
    if (t > 131) notesAt(S, t, 2.5, 0.9, -2.0);
  }],
  [133.9, 'mangrove', 'night', [2.4, 4, 9.5], [1.6, 1.4, -2], [-1, 7.5, 17], [-0.8, 1.6, -1], 44, (S, { t }) => {
    drumCircle(S, t, false, true);
    boatMom(S, t, { talk: 0.3 + Math.sin(t * 4) * 0.3, shut: true, mood: -0.3, armR: [-1.3, 0, -0.35], elbowR: -1.4, tilt: Math.sin(t * 1.6) * 0.12 });
    notesAt(S, t, 2.5, 0.9, -2.0);
  }],

  // ── 10 · las dos mamás ──
  [138.55, 'mangrove', 'night', [1.6, 5, 13], [-2.2, 1.4, -0.5], [0.4, 3.6, 10], [-1.4, 1.2, 0], 42, (S, { t }) => {
    drumCircle(S, t, false, true);
    walk(S.c.fake, t, [-7.5, -1.0], [-1.6, 0.3], 138.6, 142, 0, { mood: 0.9, armR: [-0.3, 0, 0.4] }, 0.5);
    walk(S.c.nay, t, [-6.3, -0.4], [-0.4, 0.7], 138.6, 142, 0, { mood: 0.6, armL: [-0.3, 0, -0.4] }, 0.4);
    lampAt(S, -2, 3, 1.8, 10);
  }],
  [142.05, 'mangrove', 'night', [-1.6, 4, 9.5], [1.6, 1.3, -1.6], [-0.6, 3.4, 8.2], [2.4, 1.3, -2.4], 42, (S, { t }) => {
    drumCircle(S, t, false, true);
    boatMom(S, t, { mood: -0.6, brow: -1, wide: true, fear: t > 143 ? 1 : 0, armR: [-1.4, 0, -0.3], armL: [-1.4, 0, 0.3] });
    put(S.c.fake, t, -1.6, 0, 0.3, 1.0, { mood: 0.9 });
    put(S.c.nay, t, -0.4, 0, 0.7, 2.0, { wide: true });
    lampAt(S, 2, 3, 0, 14);
  }],
  [144.7, 'mangrove', 'night', [0.4, 4.2, 11.8], [0, 1.25, 0.2], [0, 3.4, 9.6], [0, 1.25, 0.3], 40, (S, { t, talk }) => {
    drumCircle(S, t, false, true);
    twoMoms(S, t, { talk: talk(144.7, 146), armR: [-1.0, 0, 0.1] }, { talk: talk(144.7, 146), armL: [-1.0, 0, -0.1] });
    put(S.c.nay, t, 0, 0, 0.55, 0, { wide: true, brow: -1, look: Math.sin((t - 146) * 2.4) * 0.5 });
  }],
  [148.45, 'mangrove', 'night', [0, 3.2, 9.2], [0, 1.2, 0.3], [0, 2.7, 7.8], [0, 1.15, 0.4], 40, (S, { t }) => {
    drumCircle(S, t, false, true);
    twoMoms(S, t, { mood: 0.8 }, { fear: 1 });
    const look = t < 149.7 ? -0.7 : 0.7;
    put(S.c.nay, t, 0, 0, 0.55, t < 149.7 ? -0.3 : 0.3, { wide: true, brow: -1, look, nod: t > 150.9 ? 0.45 : 0, eyeY: t > 150.9 ? -1 : 0 });
  }],
  [151.0, 'mangrove', 'night', [0.3, 2.8, 9.4], [0, 1.15, 0.3], [0, 2.0, 7.9], [0, 0.8, 0.3], 40, (S, { t }) => {
    drumCircle(S, t, false, true);
    twoMoms(S, t, { mood: 0.9, grin: t > 153.4 }, { fear: 1 });
    put(S.c.nay, t, 0, 0, -0.35, 0, { nod: 0.45, eyeY: -1 });
    lampAt(S, 0, 0.9, 2.2, 9);
  }],

  // ── 11 · final ──
  [154.95, 'mangrove', 'night', [2.6, 4, 10.5], [0.6, 1.3, 0], [1.6, 3.4, 8.6], [0.9, 1.35, 0.1], 40, (S, { t }) => {
    drumCircle(S, t, false, true);
    const hug = smooth((t - 155.2) / 0.9);
    put(S.c.ros, t, 1.2, 0, 0.3, -0.5, { mood: 1, shut: t > 156, armL: [-1.2, 0, 0.45 * hug], armR: [-1.2, 0, -0.45 * hug] });
    put(S.c.nay, t, lerp(0, 0.85, hug), Math.sin(hug * Math.PI) * 0.5 + 0.55 * hug, lerp(0.55, 0.65, hug), face(0, 0, 1, -0.6) * hug, { mood: 1, shut: hug > 0.9, armL: [-1.7, 0, 0.3], armR: [-1.7, 0, -0.3] });
    put(S.c.fake, t, -1.1, 0, 0.3, 0.9, { mood: -0.8, brow: 1 });
  }],
  [157.05, 'mangrove', 'night', [1.6, 5.5, 14], [-1.2, 1.5, -0.3], [3, 9, 20], [-4, 1.6, -2], 46, (S, { t }) => {
    drumCircle(S, t, true, true, false);
    put(S.c.ros, t, 1.2, 0, 0.3, -1.0, { mood: 0.4, armL: [-1.2, 0, 0.45], armR: [-1.2, 0, -0.45] });
    put(S.c.nay, t, 0.85, 0.55, 0.65, -0.9, { armL: [-1.7, 0, 0.3], armR: [-1.7, 0, -0.3] });
    walk(S.c.tunda, t, [-1.1, 0.3], [-10, -1.2], 157.5, 160.3, 0, { gasp: true, brow: 1, armL: [-2.6, 0, -0.6], armR: [-2.6, 0, 0.6], look: 1.25 });
    const l = S.pr.leaves; l.visible = true; l.position.copy(S.c.tunda.root.position); l.tick(t, { rise: 2, drift: 1.4 });
    lampAt(S, -1, 3, 1.5, 14);
  }],
  [160.05, 'village', 'night', [-16, 19, 38], [0, 3, -15], [9, 24, 46], [0, 3, -15], 52, (S, { t }) => {
    crowd(S, t, [0, 1, 2, 3, 4, 5]);
    put(S.c.ros, t, -0.6, 0, 3.4, 0.2, { mood: 1 }); put(S.c.nay, t, 0.5, 0, 3.6, -0.2, { mood: 1 });
    walk(S.c.boni, t, [0.5, 24], [-0.3, 8], 160, 172, 0, torchArm); torch(S, 0, S.c.boni);
    lampAt(S, 0, 2.5, 5, 20);
  }],
  [167.15, 'mangrove', 'night', [0.8, 4.0, 12], [-0.2, 1.5, -0.5], [0, 1.7, 6.6], [0, 0.85, -0.4], 40, (S, { t }) => {
    if (t < 169.75) put(S.c.fake, t, 0, 0, -0.5, 0, { mood: 1, armR: [-1.2, 0, 0.2], elbowR: -1 + Math.sin(t * 5) * 0.35, eyeX: 0, tilt: 0.12 });
    else put(S.c.tunda, t, 0, 0, -0.5, 0, { grin: true, brow: 1, wide: true, armL: [-1.5, 0, -0.5], armR: [-1.5, 0, 0.5], eyeX: 0 });
    lampAt(S, 0.6, 1.4, 1.6, 9);
  }],

  // ── tarjeta final ──
  [171.1, 'village', 'night', [6, 22, 46], [0, 5, -18], [-4, 26, 54], [0, 5, -18], 52, (S, { t }) => crowd(S, t)],
];

function drumCircle(S, t, on, soft, left = true) {
  const seats = [[-2.8, 0.7, 1.35], [-2.5, 3.0, 2.3], [4.0, 1.9, -1.9], [4.4, -0.7, -1.4]];
  seats.forEach(([x, z, ry], k) => { if (left || x > 0) drummer(S, k + 3, S.c.vill[k], t, x, z, ry, on && (t < 137.6 || t > 155)); });
  if (left) {
    put(S.c.boni, t, -3.7, 0, -0.5, 1.3, {});
    if (on && !soft) drummer(S, 0, S.c.boni, t, -3.7, -0.5, 1.3, true);
    put(S.c.vill[5], t, -3.9, 0, 2.2, 1.6, torchArm); torch(S, 1, S.c.vill[5]);
  }
  put(S.c.vill[4], t, 5.0, 0, 0.7, -1.4, torchArm); torch(S, 0, S.c.vill[4]);
  put(S.c.vill[6], t, 4.0, 0, 4.4, -2.6, torchArm); torch(S, 2, S.c.vill[6]);
  if (!S.lamp.intensity) lampAt(S, 0, 3, 2.5, 14);
}
function boatMom(S, t, pose) {
  const c = S.pr.canoe; c.visible = true; c.position.set(2.7, -0.36 + Math.sin(t * 1.7) * 0.025, -2.5); c.rotation.set(0, 0.25, 0);
  put(S.c.ros, t, 2.5, -0.02, -2.45, -0.3, { sit: true, ...pose });
}
function twoMoms(S, t, a, b) {
  const c = S.pr.canoe; c.visible = true; c.position.set(3.4, -0.36, -2.7); c.rotation.set(0, 0.25, 0);
  put(S.c.fake, t, -1.05, 0, 0.3, 0.35, a);
  put(S.c.ros, t, 1.05, 0, 0.3, -0.35, b);
}
function notesAt(S, t, x, y, z) { const n = S.pr.notes; n.visible = true; n.position.set(x, y, z); n.tick(t, { rise: 0.45, drift: 0.35 }); }
