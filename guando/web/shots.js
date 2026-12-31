// Planos de "El Guando". Tiempos en segundos, pegados a las palabras de la narración.
// Regla de cámara: cada lugar abre con plano alto "de estadio"; al nombrar un personaje, plano de cuerpo entero con su entorno.
import * as THREE from 'three';
import { lerp, clamp, smooth } from './util.js';
import { deckY } from './pueblo.js';
import { mount } from './horse.js';

const PI = Math.PI;
const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
const hand = (d, i) => { d.root.updateMatrixWorld(true); return d.arms[i].hand.getWorldPosition(new THREE.Vector3()); };
const hold = (o, d, i, dy = 0) => { o.visible = true; o.position.copy(hand(d, i)); o.position.y += dy; };
const put = (d, t, x, y, z, ry, pose) => { d.at(x, y, z, ry); d.pose(t, pose); return d; };
const seg = (t, a, b) => clamp((t - a) / (b - a));
const sm = (t, a, b) => smooth(seg(t, a, b));
const lampAt = (S, x, y, z, i = 14) => { S.lamp.position.set(x, y, z); S.lamp.intensity = i; };
const laugh = (t) => (Math.sin(t * 13) + 1) * 0.45;
const say = (t, a, b) => (t > a && t < b ? 0.25 + Math.abs(Math.sin(t * 9.5)) * 0.65 : 0);
const flat = () => 0;

// camina de a->b entre t0 y t1; fuera de ese rango queda quieto
function walk(d, t, a, b, t0, t1, pose = {}, ryEnd, y = 0) {
  const u = seg(t, t0, t1), x = lerp(a[0], b[0], u), z = lerp(a[1], b[1], u), moving = u > 0 && u < 1;
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]) * u;
  d.at(x, y, z, moving || ryEnd === undefined ? face(a[0], a[1], b[0], b[1]) : ryEnd);
  d.pose(t, { ...pose, ...(moving ? { walk: dist * 5.0 } : {}) });
  return d;
}

// ---------- el guando: cuatro cargueros y la camilla ----------
// puestos: 0 y 1 adelante, 2 y 3 atrás (el 3 es "el último"). lx<0 carga con la mano derecha.
const SPOTS = [[0.64, 1.65], [-0.64, 1.65], [0.64, -1.65], [-0.64, -1.65]];
const spotAt = (i, x, z, ry) => { const [lx, lz] = SPOTS[i], c = Math.cos(ry), s = Math.sin(ry); return [x + lx * c + lz * s, z - lx * s + lz * c]; };
const grip = (i) => (SPOTS[i][0] > 0 ? { armL: [-0.9, 0, 0.1], elbowL: -2.1 } : { armR: [-0.9, 0, -0.1], elbowR: -2.1 });
function procesion(S, t, x, z, ry, { dist = 0, moving = true, crew = 'ghost', ground = flat, bent = [], hide = [], poses = [], high = 1.8, body = true, tilt = 0, carry = true } = {}) {
  SPOTS.forEach((_, i) => {
    if (hide.includes(i)) return;
    const d = S.c[crew][i], [wx, wz] = spotAt(i, x, z, ry), b = bent[i] || 0, ph = dist * 5.0 + (i % 2) * 0.55;
    const base = crew === 'ghost' ? { shut: true, mood: -1 } : { mood: -0.6, brow: -0.6 };
    put(d, t, wx, ground(wz), wz, ry, { ...base, ...grip(i), lean: 0.06 + b * 0.36, nod: 0.12 + b * 0.22, crouch: b * 0.14, ...(moving ? { walk: ph } : {}), ...(poses[i] || {}) });
  });
  if (!carry) return;
  const f = ground(spotAt(0, x, z, ry)[1]), k = ground(spotAt(2, x, z, ry)[1]);
  const g = S.pr.guando; g.visible = true; g.body.visible = body;
  g.position.set(x, (f + k) / 2 + high + (moving ? Math.sin(dist * 10) * 0.022 : 0), z);
  g.rotation.order = 'YXZ'; g.rotation.set(Math.atan2(k - f, 3.3), ry, tilt);
}
// el que no tiene ojos: levanta el sombrero y quedan dos huecos
function noEyes(d, u) {
  d.hat.position.y = 0.2 + 0.13 * u; d.hat.rotation.x = 0.14 - 0.5 * u; d.socket.visible = u > 0.45;
}

// gente del pueblo yendo y viniendo
const ROUTES = [[[-10, 6], [8, 5]], [[11, -2], [2, -11]], [[-2.5, 10], [-1.5, -12]], [[9, 9.4], [-9, 9.8]], [[0.6, 14], [1.2, 42]], [[-1.5, 30], [-1, 13]], [[6, -12], [12, 4]], [[-11, -10], [-2, 2]]];
function crowd(S, t, ids = [0, 1, 2, 3, 4, 5, 6, 7], speed = 0.7) {
  ids.forEach((i) => {
    const [a, b] = ROUTES[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const d = t * speed + i * 3.7, m = d % (2 * len), back = m > len, u = (back ? 2 * len - m : m) / len;
    put(S.c.vill[i], t, lerp(a[0], b[0], u), 0, lerp(a[1], b[1], u), back ? face(b[0], b[1], a[0], a[1]) : face(a[0], a[1], b[0], b[1]), { walk: d * 5.0 });
  });
}
function puffs(S, t, x, y, z, s = 1, o = 0.35, c = 0xb8c8e0) { const p = S.pr.puffs; p.visible = true; p.position.set(x, y, z); p.scale.setScalar(s); p.tick(t, c, o); }
function candle(S, t, d, i = 1) {
  const c = S.pr.candle; hold(c, d, i, -0.05);
  const f = 1 + Math.sin(t * 17) * 0.14 + Math.sin(t * 29) * 0.08; c.flame.scale.set(1, f, 1);
  lampAt(S, c.position.x, c.position.y + 0.55, c.position.z + 0.55, 3.2 * f);
}
function kick(S, t, x, y, z, s = 1) { const k = S.pr.kick; k.visible = true; k.position.set(x, y, z); k.scale.setScalar(s); k.tick(t, { rise: 0.5, drift: 0.7 }); }
function tears(S, t, d) { const p = S.pr.tears; p.visible = true; d.root.updateMatrixWorld(true); d.head.getWorldPosition(p.position); p.position.x += 0.0; p.position.z -= 0.0; const fwd = new THREE.Vector3(0, 0, 0.33).applyQuaternion(d.root.quaternion); p.position.add(fwd); p.tick(t, { fall: 0.55 }); }
const CARRY_J = { armR: [-0.9, 0, -0.1], elbowR: -2.1 };
// Julián en el puesto del último
function julianCarga(S, t, x, z, ry, pose = {}, ground = flat) {
  const [wx, wz] = spotAt(3, x, z, ry);
  return put(S.c.jul, t, wx, ground(wz), wz, ry, { ...CARRY_J, lean: 0.34, nod: 0.12, crouch: 0.12, mood: -0.8, brow: -1, ...pose });
}

// [inicio, escena, luz, camA, miraA, camB, miraB, fov, acción]
export const shots = [
  // ── 1 · gancho ──
  [0, 'pueblo', 'night', [-10, 30, 62], [0, 2.5, -6], [-3.5, 17, 46], [0, 2.5, 0], 50, (S, { t }) => {
    procesion(S, t, 0, lerp(31, 28, t / 4.6), PI, { dist: t * 0.6 }); lampAt(S, 1.4, 3.4, 26, 18);
  }],
  [4.55, 'pueblo', 'night', [-1.6, 2.6, 25.0], [2.6, 1.7, 32.0], [-1.0, 2.3, 26.6], [3.0, 1.7, 32.2], 46, (S, { t }) => {
    procesion(S, t, -0.3, lerp(41, 39.6, seg(t, 4.55, 7)), PI, { dist: t * 0.6 });
    put(S.c.vill[1], t, 3.1, 0, 31.4, -2.15, { wide: true, brow: -1, mood: -0.6, look: t > 5.6 ? -0.5 : 0.4, armR: [-1.0, 0, -0.3], elbowR: -2.0, lean: t > 6.2 ? -0.1 : 0.05 });
    lampAt(S, 1.8, 2.8, 29.6, 8);
  }],
  [7.0, 'pueblo', 'night', [2.3, 2.8, 14.6], [0, 1.6, 22.6], [1.7, 2.3, 15.8], [0, 1.6, 22.4], 46, (S, { t }) => {
    procesion(S, t, 0, lerp(24.6, 22.6, seg(t, 7, 10)), PI, { dist: (t - 7) * 0.66, bent: [0, 0, 0, 0.5] });
    lampAt(S, 1.8, 3.0, 18.5, 14);
  }],
  [10.0, 'pueblo', 'moonless', [2.8, 1.7, 29.0], [0.1, 1.8, 22.6], [2.0, 1.9, 26.6], [0.5, 1.95, 23.2], 48, (S, { t }) => {
    const u = sm(t, 11.6, 12.5), z = lerp(22.2, 21.4, seg(t, 10, 11.6));
    procesion(S, t, 0, z, PI, { dist: Math.min(t - 10, 1.6) * 0.5, moving: t < 11.6, bent: [0, 0, 0, 0.6 * (1 - u)], poses: [undefined, undefined, undefined, { turn: -1.0 * u, look: -1.7 * u, armL: [-1.45 * u, 0, -0.15], elbowL: -0.18 - 0.2 * u }] });
    lampAt(S, 2.2, 2.6, z + 4.2, 10);
  }],

  // ── 2 · San Roque ──
  [14.6, 'pueblo', 'day', [-34, 30, 46], [0, 2, -2], [-12, 24, 54], [0, 3, -8], 52, (S, { t }) => {
    crowd(S, t, [0, 1, 2, 3, 5, 6, 7]);
    mount(S.c.vill[4], S.pr.horse, t, lerp(10, 3, seg(t, 14.6, 19.9)), 7.6, -PI / 2, { dist: (t - 14.6) * 1.32, moving: true, pose: { mood: 1 } });
  }],
  [19.9, 'pueblo', 'dusk', [3.1, 1.5, 27.2], [-0.8, 1.7, 21.0], [2.9, 2.2, 29.2], [-0.7, 1.9, 22.4], 50, (S, { t }) => {
    crowd(S, t, [5, 2], 0.6); puffs(S, t, 0, -0.1, 13, 1.2, 0.3);
    mount(S.c.vill[4], S.pr.horse, t, -0.8, 19.2 + (t - 19.9) * 1.1, 0.06, { dist: (t - 19.9) * 1.1, moving: true, pose: { mood: 1, look: 0.25 } });
  }],
  [23.2, 'pueblo', 'night', [7.0, 2.2, 7.5], [-3.6, 5.8, -16], [5.0, 2.6, 4.5], [-4.6, 6.6, -16], 52, (S, { t }) => {
    const d = S.pr.dog, u = seg(t, 24.6, 27.6); d.visible = true; d.scale.setScalar(1.4);
    d.position.set(lerp(1.0, 9.5, u), 0, lerp(-2.0, 1.6, u)); d.rotation.set(0, u > 0 ? face(1, -2, 9.5, 1.6) : -0.6, 0); d.tick(t, { bark: false, phase: u > 0 && u < 1 ? t * 14 : undefined });
    S.ch.bell.rotation.x = t > 23.9 ? Math.sin((t - 23.9) * 5.2) * 0.55 : 0;
    lampAt(S, 3.6, 2.6, -0.5, 7);
  }],

  // ── 3 · don Próspero (recuerdo) ──
  [27.9, 'pueblo', 'day', [-1.8, 3.4, 3.4], [-11.0, 1.9, -1.2], [-4.4, 2.6, 1.4], [-10.6, 1.7, -1.2], 46, (S, { t }) => {
    walk(S.c.pro, t, [-12.6, 0.4], [-9.9, -0.9], 27.9, 29.8, { mood: 1, nod: -0.16, armL: [0.3, 0, -0.5], armR: t > 29.9 ? [-1.3, 0, -0.2] : [0.3, 0, 0.5], elbowR: -1.3 }, 1.25);
    if (t > 29.9) hold(S.pr.coin, S.c.pro, 1, 0.09);
    const h = S.pr.horse2; h.visible = true; h.position.set(-12.2, 0, -4.4); h.rotation.set(0, 0.75, 0); h.tick(t, { neigh: Math.sin(sm(t, 30.4, 31.4) * PI) * 0.6 });
  }],
  [31.5, 'pueblo', 'day', [-4.2, 2.7, -3.6], [-9.5, 1.5, -0.2], [-5.2, 2.4, -2.9], [-9.5, 1.6, -0.2], 46, (S, { t }) => {
    const no = sm(t, 33.2, 33.8), drink = sm(t, 34.6, 35.2);
    const w = put(S.c.vill[1], t, -8.6, 0, 0.5, face(-8.6, 0.5, -10.2, -0.9), { brow: -1, mood: -0.8, lean: 0.1, armR: [-1.35, 0, -0.15], elbowR: -0.55, talk: say(t, 31.7, 33.0) });
    put(S.c.pro, t, -10.2, 0, -0.9, face(-10.2, -0.9, -8.6, 0.5), { brow: 1, mood: -1, look: no * 0.8 * (1 - drink) + Math.sin(t * 9) * 0.3 * no * (1 - drink), nod: -0.2 * drink, armL: [-0.3 - no * 0.9, 0, -0.5], elbowL: -1.3, armR: drink > 0 ? [-1.35, 0, 0.25] : [0.05, 0, 0.1], elbowR: drink > 0 ? -2.0 : -0.2 });
    hold(S.pr.cup, w, 1, 0.06);
    if (drink > 0.3) hold(S.pr.coin, S.c.pro, 1, 0.02);
  }],
  [36.2, 'pueblo', 'dusk', [4.0, 4.4, 10.8], [0, 0.9, 1.4], [5.6, 7.8, 12.4], [0, 0.6, 0], 50, (S, { t }) => {
    const g = S.pr.guando; g.visible = true; g.position.set(0, 0.3, 1.6); g.rotation.set(0, 0.55, 0);
    [[[-1.6, 1.0], [-9, -2.5]], [[1.7, 1.8], [9.5, 4]], [[-1.2, 3.4], [-6.5, 9.5]], [[1.0, -0.4], [4.5, -9]], [[2.2, 3.6], [6.5, 10]], [[-2.4, -0.2], [-9.5, -8]]].forEach(([a, b], i) => walk(S.c.vill[i], t, a, b, 36.9 + i * 0.22, 43 + i * 0.22, { nod: 0.2, mood: -0.5, brow: 0.5 }, face(a[0], a[1], b[0], b[1])));
  }],

  // ── 4 · los peones y el río ──
  [40.6, 'pueblo', 'storm', [1.6, 3.0, 12.0], [0, 1.5, 3.0], [0.6, 2.5, 10.2], [0, 1.55, 3.0], 46, (S, { t }) => {
    [-1.65, -0.55, 0.55, 1.65].forEach((x, i) => {
      const got = t > 42.9 + i * 0.4;
      const d = put(S.c.peon[i], t, x, 0, 3.0 - Math.abs(x) * 0.2, -x * 0.12, { mood: got ? 0.6 : -0.3, brow: -0.3, nod: got ? 0.15 : 0, ...(got ? { armR: [-0.95, 0, -0.1], elbowR: -1.2 } : {}) });
      if (got) hold(S.pr['coin' + (i + 1)], d, 1, 0.07);
    });
    walk(S.c.vill[4], t, [4.2, 4.6], [2.7, 3.6], 40.6, 42.4, { armR: [-1.1, 0, -0.1], elbowR: -0.8, mood: -0.2 }, -1.9);
    const g = S.pr.guando; g.visible = true; g.position.set(-0.4, 0.3, 0.4); g.rotation.set(0, 1.45, 0);
    lampAt(S, 0, 2.8, 6.0, 10);
  }],
  [45.3, 'pueblo', 'storm', [2.6, 3.0, 29.5], [0, 1.6, 20.0], [2.2, 2.4, 30.5], [0, 1.55, 22.6], 46, (S, { t }) => {
    const z = lerp(18.6, 22.8, seg(t, 45.3, 49.8));
    procesion(S, t, 0, z, 0, { crew: 'peon', dist: (t - 45.3) * 0.93, bent: [0.2, 0.2, 0.3, 0.3] });
    lampAt(S, 1.8, 3.2, z + 3.6, 14);
  }],
  [49.8, 'pueblo', 'storm', [-2.9, 1.9, 30.4], [0.1, 1.45, 23.6], [-2.6, 1.3, 29.6], [0.1, 1.4, 24.0], 46, (S, { t }) => {
    const z = lerp(23.0, 24.0, seg(t, 49.8, 52.4)), w = sm(t, 49.8, 51.6);
    procesion(S, t, 0, z, 0, { crew: 'peon', dist: (t - 49.8) * 0.4, high: 1.8 - 0.12 * w, bent: [0.4 + 0.5 * w, 0.4 + 0.5 * w, 0.5 + 0.5 * w, 0.5 + 0.5 * w], poses: [0, 1, 2, 3].map(() => ({ talk: say(t, 50.4, 52.2), brow: -1, wide: false })) });
    lampAt(S, -1.6, 2.8, z + 3.4, 11);
  }],
  [52.4, 'puente', 'storm', [11.6, 3.4, 5.4], [0.6, 1.3, 0], [10.0, 2.6, 3.6], [1.2, 0.8, 0], 46, (S, { t }) => {
    const throwU = sm(t, 54.2, 54.9), z = lerp(2.6, 0, sm(t, 52.4, 53.6));
    procesion(S, t, 0, z, PI, { crew: 'peon', ground: deckY, dist: Math.min(t - 52.4, 1.2) * 1.6, moving: t < 53.6, body: t < 54.35, high: 1.8 + 0.2 * throwU, tilt: 0.55 * throwU, bent: [0.4, 0.4, 0.4, 0.4], poses: [0, 1, 2, 3].map(() => ({ brow: 1, mood: -1, talk: say(t, 53.0, 54.3), turn: throwU * -0.4 })) });
    if (t >= 54.35) {
      const u = seg(t, 54.35, 55.15), m = S.pr.mummy; m.visible = true;
      m.position.set(lerp(0.4, 3.6, u), u < 1 ? lerp(2.73, -0.55, u * u) + Math.sin(u * PI) * 0.5 : -0.62, z);
      m.rotation.set(0, 0, -u * 1.9);
    }
    if (t > 55.1) { const s = S.pr.splash; s.visible = true; s.position.set(3.6, -0.65, z); const q = seg(t, 55.1, 56.2); s.scale.set(0.6 + q, (1 - q) * 1.4 + 0.15, 0.6 + q); s.tick(t, { rise: 1.6, drift: 0.4 }); }
    lampAt(S, 3.0, 3.4, 2.2, 14);
  }],
  [55.8, 'puente', 'storm', [10.4, 2.4, -2.6], [3.6, 0.1, 1.0], [14.8, 7.8, 1.0], [4.0, -0.8, 0.4], 48, (S, { t }) => {
    const m = S.pr.mummy, u = seg(t, 55.8, 58.9);
    m.visible = true; m.position.set(lerp(3.7, 7.4, u), -0.64 + Math.sin(t * 2.6) * 0.04 - 0.1 * u, lerp(0, -0.8, u)); m.rotation.set(0, 1.3 + u * 0.6, Math.sin(t * 1.9) * 0.1);
    procesion(S, t, 0, lerp(3.0, 8.0, u), 0, { crew: 'peon', ground: deckY, dist: (t - 55.8) * 1.6, carry: false, poses: [0, 1, 2, 3].map(() => ({ armL: null, armR: null, nod: 0.25, mood: -0.8 })) });
    lampAt(S, 5.0, 2.6, 1.6, 9);
  }],

  // ── 5 · Julián y don Evaristo ──
  [58.9, 'pueblo', 'night', [24, 24, 38], [0, 2, -6], [21, 17, 30], [2, 2, -4], 50, (S, { t }) => {
    crowd(S, t, [0, 3], 0.4); put(S.c.jul, t, 12.6, 0, 5.6, -1.6, { mood: 1 });
  }],
  [60.2, 'pueblo', 'night', [5.4, 2.7, 9.8], [12.6, 1.6, 5.7], [7.2, 2.2, 8.4], [12.4, 1.65, 5.8], 46, (S, { t }) => {
    const sip = sm(t, 61.7, 62.2) * (1 - sm(t, 63.0, 63.4));
    const j = put(S.c.jul, t, 12.2, 0, 5.8, -1.05, { mood: 1, talk: t > 63.3 ? laugh(t) : 0, nod: -0.3 * sip, sway: Math.sin(t * 2.3) * 0.09, look: Math.sin(t * 1.2) * 0.2, armR: [-0.5 - 1.1 * sip, 0, 0.15], elbowR: -1.0 - 0.9 * sip, armL: [0.1, 0, -0.3] });
    hold(S.pr.bottle, j, 1, 0.08); S.pr.bottle.rotation.set(0, 0, 0.1 + 1.6 * sip);
    put(S.c.vill[2], t, 14.1, 0, 7.9, -2.0, { mood: 0.6 });
    atado(S, t);
    lampAt(S, 11.0, 2.8, 8.0, 9);
  }],
  [64.4, 'pueblo', 'night', [2.0, 7.0, 17.0], [9.5, 1.4, 3.2], [1.0, 5.0, 14.0], [7.5, 1.5, 2.0], 48, (S, { t }) => {
    const j = walk(S.c.jul, t, [12.4, 5.6], [7.8, 3.3], 64.4, 68, { mood: 1, sway: Math.sin(t * 3) * 0.12, armR: [-0.3, 0, 0.3], elbowR: -0.6 });
    hold(S.pr.bottle, j, 1, -0.1);
    atado(S, t);
    lampAt(S, j.root.position.x, 3.0, j.root.position.z + 2, 10);
  }],
  [66.4, 'pueblo', 'night', [4.2, 2.6, -6.2], [0.8, 2.4, -15], [2.8, 2.2, -8.4], [1.1, 2.0, -15], 46, (S, { t }) => {
    const up = sm(t, 69.3, 69.8);
    const e = put(S.c.eva, t, 1.2, 0.27, -14.9, 0.25, { brow: -0.8, mood: -0.5, talk: say(t, 69.9, 70.3), armL: [-2.5 * up - 0.1, 0, -0.35 * up], elbowL: -0.5, armR: [-1.0, 0, -0.15], elbowR: -0.8 });
    candle(S, t, e);
  }],
  [70.3, 'pueblo', 'night', [3.2, 3.4, -0.6], [0.2, 2.1, -11], [2.4, 3.0, -2.2], [0.4, 2.1, -12], 48, (S, { t }) => {
    const e = put(S.c.eva, t, 1.2, 0.27, -14.9, -0.05, { brow: -1, mood: -0.8, talk: say(t, 70.4, 73.9), armL: [-1.5, 0, -1.15 + Math.sin(t * 7) * 0.15], elbowL: -0.2, armR: [-1.0, 0, -0.15], elbowR: -0.8 });
    put(S.c.jul, t, -0.5, 0, -7.6, PI - 0.15, { mood: 1, sway: Math.sin(t * 2.3) * 0.07, look: t > 72 ? -0.4 : 0 });
    candle(S, t, e);
  }],
  [73.0, 'pueblo', 'moonless', [-0.4, 2.3, -9.4], [1.2, 2.0, -15], [0.2, 2.15, -10.8], [1.2, 2.05, -15], 44, (S, { t }) => {
    const e = put(S.c.eva, t, 1.2, 0.27, -14.9, -0.05, { wide: true, brow: -1, mood: -1, talk: say(t, 73.0, 73.9), armL: [-1.1, 0, 0.3], elbowL: -2.0, armR: [-1.0, 0, -0.15], elbowR: -0.8 });
    candle(S, t, e);
  }],

  // ── 6 · chiqui, chaca ──
  [75.5, 'pueblo', 'night', [-2.3, 2.6, 25.0], [0.1, 1.7, 15.4], [-1.9, 2.3, 25.4], [0.1, 1.7, 19.0], 46, (S, { t }) => {
    const j = walk(S.c.jul, t, [0.3, 14.4], [0, 20.4], 75.5, 79.3, { mood: 1, nod: -0.2, talk: t < 77.4 ? laugh(t) : 0, sway: Math.sin(t * 3) * 0.1, armL: t < 77.4 ? [-0.6, 0, -0.5] : undefined, elbowL: -1.0 });
    lampAt(S, 0.8, 3.0, j.root.position.z + 3, 9);
  }],
  [78.7, 'pueblo', 'moonless', [1.7, 3.2, 14.0], [-0.1, 1.7, 28], [1.2, 2.6, 16.4], [-0.1, 1.7, 29], 48, (S, { t }) => {
    put(S.c.jul, t, 0, 0, 20.4, 0, { look: t > 79.8 ? Math.sin((t - 79.8) * 3.4) * 0.8 * (1 - sm(t, 81.2, 81.8)) : 0, wide: t > 80, mood: -0.3, brow: -0.5 });
    puffs(S, t, 0, 0.1, 33, 1.4, 0.5);
    lampAt(S, 1.2, 3.0, 18.2, 8);
  }],
  [82.0, 'pueblo', 'moonless', [2.2, 0.55, 25.6], [0, 0.45, 32.6], [1.6, 0.5, 26.6], [0, 0.45, 32.0], 27, (S, { t }) => {
    const z = lerp(35.4, 33.8, seg(t, 82, 84.6));
    procesion(S, t, 0, z, PI, { dist: (t - 82) * 0.62 });
    puffs(S, t, 0, 0.0, z - 1.4, 0.8, 0.3);
    lampAt(S, 1.4, 1.2, z - 4.2, 9);
  }],
  [84.6, 'pueblo', 'moonless', [-1.9, 2.4, 26.0], [0.5, 1.8, 20.4], [-1.3, 2.3, 24.6], [1.1, 1.85, 20.4], 46, (S, { t }) => {
    const u = sm(t, 85.0, 86.4);
    put(S.c.jul, t, lerp(0, 2.0, u), 0, 20.4, lerp(0, -0.35, u), { wide: true, brow: -1, mood: -0.7, armL: [-0.4, 0, -0.4], armR: [-0.4, 0, 0.4], elbowL: -1.2, elbowR: -1.2, ...(u > 0 && u < 1 ? { walk: u * 8 } : {}) });
    lampAt(S, 0.4, 2.8, 23.6, 9);
  }],
  [86.7, 'pueblo', 'moonless', [2.6, 3.6, 14.4], [0.2, 1.5, 27], [2.3, 3.0, 16.0], [0.1, 1.5, 27], 46, (S, { t }) => {
    const z = lerp(33.4, 29.6, seg(t, 86.7, 89.6));
    put(S.c.jul, t, 2.0, 0, 20.4, -0.2, { wide: true, brow: -1, mood: -0.7 });
    procesion(S, t, 0, z, PI, { dist: (t - 86.7) * 1.3 });
    puffs(S, t, 0, 0.2, z + 0.8, 1.1, 0.42);
    lampAt(S, 1.2, 3.2, z - 4.6, 10);
  }],
  [89.6, 'pueblo', 'moonless', [-2.2, 2.0, 21.8], [0, 1.9, 27.8], [-1.6, 1.85, 22.8], [0, 1.9, 27.4], 44, (S, { t }) => {
    const z = lerp(29.6, 28.2, seg(t, 89.6, 91.7));
    procesion(S, t, 0, z, PI, { dist: (t - 89.6) * 0.66 });
    lampAt(S, -1.0, 2.6, z - 4.4, 10);
  }],
  [91.7, 'pueblo', 'moonless', [-2.8, 5.6, 20.4], [0, 1.6, 27.0], [-2.9, 5.0, 29.8], [0, 1.6, 26.6], 46, (S, { t }) => {
    const z = lerp(28.2, 26.4, seg(t, 91.7, 95.8));
    procesion(S, t, 0, z, PI, { dist: (t - 91.7) * 0.46 });
    put(S.c.jul, t, 2.3, 0, 21.0, -0.3, { wide: true, brow: -1 });
    lampAt(S, -1.8, 3.6, z - 1, 12);
  }],

  // ── 7 · la moneda ──
  [95.8, 'pueblo', 'moonless', [3.1, 2.0, 25.2], [0.55, 1.55, 28.0], [3.05, 1.7, 24.6], [0.6, 1.45, 27.5], 50, (S, { t }) => {
    const z = lerp(26.4, 25.8, seg(t, 95.8, 98.6));
    procesion(S, t, 0, z, PI, { dist: (t - 95.8) * 0.24, moving: t < 98.6, bent: [0, 0, 0, 1], poses: [undefined, undefined, undefined, { talk: say(t, 97.6, 98.6) * 0.5 }] });
    lampAt(S, 2.4, 2.6, z + 4.2, 10);
  }],
  [99.0, 'pueblo', 'moonless', [3.0, 2.4, 21.4], [1.1, 1.6, 27.2], [2.9, 2.2, 22.4], [1.2, 1.6, 27.2], 46, (S, { t }) => {
    procesion(S, t, 0, 25.8, PI, { moving: false, bent: [0, 0, 0, 0.9] });
    const j = walk(S.c.jul, t, [2.6, 24.4], [2.0, 27.0], 99.0, 100.7, {}, face(2.0, 27.0, 0.64, 27.45));
    if (t >= 100.7) j.pose(t, { talk: say(t, 100.7, 102.0), mood: 0.7, brow: 0.3, armR: [-0.9, 0, 0.2], elbowR: -1.1 });
    lampAt(S, 2.6, 2.8, 24.4, 9);
  }],
  [102.4, 'pueblo', 'moonless', [3.1, 2.3, 22.2], [1.0, 1.65, 27.3], [2.9, 2.2, 23.2], [0.95, 1.7, 27.3], 46, (S, { t }) => {
    procesion(S, t, 0, 25.8, PI, { moving: false, bent: [0, 0, 0, 0.9], poses: [undefined, undefined, undefined, { nod: 0.5 }] });
    put(S.c.jul, t, 2.0, 0, 26.6, face(2.0, 26.6, 0.64, 27.45), { brow: -0.4, mood: -0.3 });
    lampAt(S, 2.6, 2.8, 24.4, 8);
  }],
  [104.8, 'pueblo', 'moonless', [3.15, 2.5, 22.2], [1.3, 1.45, 27.2], [2.9, 2.35, 23.2], [1.35, 1.45, 27.2], 44, (S, { t }) => {
    const u = sm(t, 104.8, 105.5);
    procesion(S, t, 0, 25.8, PI, { moving: false, bent: [0, 0, 0, 0.5], poses: [undefined, undefined, undefined, { turn: -0.5 * u, look: -0.5 * u, nod: 0.35, armL: [-1.25 * u, 0, -0.2], elbowL: -0.4 }] });
    const j = put(S.c.jul, t, 1.95, 0, 27.1, -1.45, { nod: 0.3, wide: t > 105.4, armR: [-1.15, 0, 0], elbowR: -0.55 });
    if (t > 105.2) hold(S.pr.coin, j, 1, 0.12);
    const s = S.pr.drip; if (t > 105.2) { s.visible = true; s.position.copy(S.pr.coin.position); s.scale.setScalar(0.3); s.tick(t, { fall: 0.6 }); }
    lampAt(S, 2.4, 2.4, 25.2, 8);
  }],
  [106.6, 'pueblo', 'moonless', [3.0, 2.8, 21.2], [0.6, 1.5, 27.2], [2.9, 2.4, 22.6], [0.4, 1.55, 27.2], 46, (S, { t }) => {
    const aside = sm(t, 106.7, 107.8), take = sm(t, 107.2, 108.6);
    procesion(S, t, 0, 25.8, PI, { moving: false, hide: [3] });
    const g = S.c.ghost[3];
    put(g, t, lerp(0.64, -0.4, aside), 0, lerp(27.45, 30.5, sm(t, 107.0, 109.4)), lerp(PI, 0, aside), { shut: true, mood: -1, nod: 0.3, ...(t > 107 && t < 109.4 ? { walk: t * 5 } : {}) });
    const [sx, sz] = spotAt(3, 0, 25.8, PI);
    put(S.c.jul, t, lerp(1.95, sx, take), 0, lerp(27.1, sz, take), lerp(-1.45, -PI, take), { ...(take > 0.6 ? CARRY_J : { armR: [-1.15, 0, 0], elbowR: -0.55 }), mood: 0.4, ...(take > 0 && take < 1 ? { walk: take * 7 } : {}) });
    lampAt(S, 2.4, 2.8, 24.4, 9);
  }],

  // ── 8 · cargando una montaña ──
  [109.4, 'pueblo', 'moonless', [3.0, 1.0, 23.0], [0.3, 1.7, 27.2], [2.9, 1.3, 23.8], [0.4, 1.4, 27.4], 54, (S, { t }) => {
    const w = sm(t, 110.6, 112.6);
    procesion(S, t, 0, 25.8, PI, { moving: false, hide: [3], high: 1.8 - 0.14 * w });
    julianCarga(S, t, 0, 25.8, PI, { lean: 0.05 + 0.42 * w, crouch: 0.3 * w, nod: -0.05, wide: w > 0.3, talk: say(t, 111, 113) * 0.6, armL: [-0.5 - 0.6 * w, 0, -0.5], elbowL: -1.2, mood: -1 });
    if (w > 0.1) kick(S, t, 0.64, 0, 27.4, 0.5);
    lampAt(S, 2.4, 2.4, 25.0, 10);
  }],
  [113.6, 'pueblo', 'moonless', [3.1, 2.4, 24.0], [0.5, 1.65, 27.3], [2.8, 2.3, 24.6], [0.5, 1.7, 27.4], 46, (S, { t }) => {
    const pull = Math.sin((t - 113.6) * 9);
    procesion(S, t, 0, 25.8, PI, { moving: false, hide: [3], high: 1.68 });
    const j = julianCarga(S, t, 0, 25.8, PI, { lean: 0.2 - 0.18 * pull, turn: 0.25 * pull, wide: true, talk: 0.5, armL: [-1.5 + pull * 0.2, 0, 0.75], elbowL: -1.7, armR: [-0.9 - 0.12 * pull, 0, -0.1] });
    j.root.position.x += pull * 0.07;
    lampAt(S, 2.4, 2.6, 25.0, 10);
  }],
  [115.6, 'pueblo', 'moonless', [3.0, 2.7, 24.4], [0.45, 1.8, 27.2], [2.3, 2.45, 25.0], [0.45, 1.85, 27.3], 44, (S, { t }) => {
    procesion(S, t, 0, 25.8, PI, { moving: false, hide: [3], high: 1.68 });
    julianCarga(S, t, 0, 25.8, PI, { fear: t > 116.6 ? 1 : 0, wide: true, lean: 0.2, look: -0.4 });
    lampAt(S, 2.2, 2.8, 25.2, 9);
  }],
  [118.9, 'pueblo', 'moonless', [2.3, 2.5, 28.0], [0.55, 2.0, 24.2], [1.7, 2.3, 26.5], [0.66, 2.05, 24.2], 44, (S, { t }) => {
    const u = sm(t, 119.1, 120.3), k = sm(t, 120.45, 120.9);
    procesion(S, t, 0, 25.8, PI, { moving: false, hide: [3], high: 1.68, poses: [undefined, { turn: -0.95 * u, look: -1.65 * u, nod: 0.12 - 0.25 * k, mood: -1 }] });
    noEyes(S.c.ghost[1], k);
    julianCarga(S, t, 0, 25.8, PI, { fear: 1, lean: 0.2 });
    lampAt(S, 1.7, 2.7, 26.0, 7 + 6 * k);
  }],

  // ── 9 · el puente ──
  [123.2, 'puente', 'night', [18, 7.5, 3.2], [0, 1.0, 1.4], [12.5, 4.2, 2.6], [0, 1.6, 1.6], 48, (S, { t }) => {
    const z = lerp(4.2, 1.6, seg(t, 123.2, 124.9));
    procesion(S, t, 0, z, PI, { ground: deckY, dist: (t - 123.2) * 1.5, hide: [3], body: true });
    julianCarga(S, t, 0, z, PI, { walk: (t - 123.2) * 6.3, fear: 1 }, deckY);
    lampAt(S, 2.6, 3.6, z, 14);
  }],
  [124.9, 'puente', 'night', [3.2, 4.6, 7.2], [0, 2.2, 0.6], [2.6, 3.9, 5.6], [0, 2.3, 0.6], 44, (S, { t }) => {
    const move = t > 125.6 ? (Math.sin((t - 125.6) * 2.2) > -0.3 ? 1 : 0.25) : 0;
    procesion(S, t, 0, 0.8, PI, { ground: deckY, moving: false, hide: [3] });
    julianCarga(S, t, 0, 0.8, PI, { fear: t > 126 ? 1 : 0, wide: true }, deckY);
    const b = S.pr.guando.body; b.rotation.set(0, 0, Math.sin(t * 13) * 0.16 * move); b.position.y = 0.25 + Math.max(0, Math.sin(t * 7)) * 0.07 * move;
    lampAt(S, 1.6, 4.0, 2.6, 10);
  }],
  [128.0, 'puente', 'night', [4.8, 3.7, 3.8], [0, 2.3, 0.8], [4.1, 3.5, 3.5], [0, 2.5, 0.8], 46, (S, { t }) => sentado(S, t, sm(t, 128.3, 130.6))],
  [131.6, 'puente', 'night', [3.9, 3.4, 4.6], [0, 2.5, 0.9], [3.4, 3.3, 4.0], [0, 2.65, 0.9], 44, (S, { t }) => sentado(S, t, 1, { talk: say(t, 131.8, 135.0), point: sm(t, 132.0, 132.6) })],
  [135.0, 'puente', 'night', [-9.5, 5.6, 9.5], [0, 1.8, -2], [-13, 10.5, 15], [0, 1.0, -7], 48, (S, { t }) => {
    const z = lerp(0.8, -5.0, seg(t, 135.0, 138.4));
    sentado(S, t, 1, { z, walking: true, point: 1 });
    lampAt(S, -2.0, 3.6, z + 2, 13);
  }],

  // ── 10 · las campanas ──
  [138.4, 'pueblo', 'night', [-1.8, 2.2, -3.0], [-6.8, 5.4, -16], [-3.3, 2.1, -4.8], [-6.9, 5.7, -16], 54, (S, { t }) => {
    const pull = Math.sin((t - 139.6) * 5.2), on = t > 139.6 ? 1 : 0;
    const e = put(S.c.eva, t, -6.9, 0, -14.9, 0.3, { wide: true, brow: -1, mood: -0.8, crouch: 0.08 * on * (1 + pull), armL: [-2.3 - 0.45 * pull * on, 0, 0.3], armR: [-2.3 - 0.45 * pull * on, 0, -0.3], elbowL: -0.7, elbowR: -0.7 });
    const h = hand(e, 1), r = S.pr.rope; r.visible = true; r.position.set(-6.9, h.y - 0.5, -15.25); r.scale.set(1, 11.6 - h.y, 1);
    S.ch.bell.rotation.x = on * Math.sin((t - 139.6) * 5.2 + 1.2) * 0.75;
    lampAt(S, -5.6, 2.4, -12.8, 9);
  }],
  [142.9, 'pueblo', 'night', [1.6, 2.4, -4.0], [-2.6, 1.6, -12], [0.8, 2.2, -5.2], [-1.8, 1.6, -10.6], 46, (S, { t }) => {
    const e = walk(S.c.eva, t, [-3.6, -12.4], [-1.2, -9.0], 142.9, 145.4, { wide: true, brow: -0.8, mood: -0.6, lean: 0.1, armR: [-1.15, 0, -0.15], elbowR: -0.85 });
    candle(S, t, e);
  }],
  [144.5, 'puente', 'night', [-2.6, 2.5, 3.6], [0.2, 2.0, 8.6], [-1.9, 2.3, 5.0], [0.2, 2.05, 8.6], 46, (S, { t }) => {
    const e = put(S.c.eva, t, 0.3, deckY(8.6), 8.6, PI + 0.12, { wide: true, brow: 1, mood: -0.8, lean: 0.12, talk: say(t, 144.7, 148.2), armL: [-2.2, 0, -0.5 + Math.sin(t * 6) * 0.2], elbowL: -0.6, armR: [-1.15, 0, -0.15], elbowR: -0.85 });
    candle(S, t, e);
  }],
  [147.0, 'puente', 'night', [3.0, 4.2, 13.6], [0, 1.6, 0], [2.4, 3.4, 12.4], [0, 1.8, -1], 46, (S, { t }) => {
    const e = put(S.c.eva, t, -0.7, deckY(8.6), 8.6, PI - 0.1, { talk: say(t, 147.0, 148.2), armL: [-2.2, 0, -0.5 + Math.sin(t * 6) * 0.2], elbowL: -0.6, armR: [-1.15, 0, -0.15], elbowR: -0.85 });
    candle(S, t, e);
    sentado(S, t, 1, { z: -2.0, walking: true });
  }],
  [149.2, 'puente', 'night', [3.1, 2.6, -5.0], [0.45, 1.9, -1.3], [2.4, 2.35, -3.9], [0.5, 1.95, -1.3], 44, (S, { t, talk }) => {
    procesion(S, t, 0, -3.0, PI, { ground: deckY, moving: false, hide: [3] });
    const j = julianCarga(S, t, 0, -3.0, PI, { wide: false, shut: t > 151.6, nod: 0.05, talk: say(t, 150.4, 153.4) * 0.8, lean: 0.22 }, deckY);
    tears(S, t, j);
    lampAt(S, 2.0, 3.0, -3.0, 9);
  }],

  // ── 11 · amén ──
  [153.6, 'puente', 'night', [3.8, 3.4, 4.4], [0.4, 1.4, -1.4], [3.2, 3.0, 3.6], [0.5, 1.1, -0.4], 46, (S, { t }) => {
    const free = sm(t, 154.6, 155.5), z = lerp(-3.0, -4.6, seg(t, 154.8, 157.7));
    procesion(S, t, 0, z, PI, { ground: deckY, moving: t > 154.8, dist: seg(t, 154.8, 157.7) * 1.6, hide: [3] });
    const [sx, sz] = spotAt(3, 0, -3.0, PI), jz = lerp(sz, 0.3, free);
    put(S.c.jul, t, lerp(sx, 0.55, free), deckY(jz), jz, lerp(PI, PI - 0.3, free), { ...(free > 0.15 ? { armR: [-1.0 * free, 0, 0.5], armL: [-0.6, 0, -0.5], elbowL: -0.8, elbowR: -0.6 } : CARRY_J), crouch: 0.35 * free, lean: -0.22 * free, wide: true, mood: -0.3, brow: -0.8, shut: t < 154.5 });
    lampAt(S, 2.4, 3.2, 0.6, 12);
  }],
  [157.7, 'puente', 'night', [12.5, 3.6, 7.5], [2.4, 0.6, -0.5], [11.0, 2.8, 6.0], [3.8, -0.2, -0.5], 46, (S, { t }) => {
    const u = seg(t, 157.7, 161.0), x = lerp(2.6, 6.4, u);
    procesion(S, t, x, -0.6, PI / 2, { dist: (t - 157.7) * 1.1, ground: () => lerp(0.0, -2.5, smooth(u)) });
    puffs(S, t, x, -0.1, -0.6, 1.0 + u * 0.5, 0.35 + 0.35 * u);
    put(S.c.jul, t, 0.9, deckY(1.4), 1.4, 1.7, { wide: true, brow: -0.8, mood: -0.3, crouch: 0.1 });
    lampAt(S, 3.0, 3.4, 2.0, 12);
  }],
  [161.2, 'puente', 'dawn', [1.9, 2.8, 5.4], [0.25, 1.55, 1.0], [1.2, 2.4, 4.2], [0.25, 1.6, 1.0], 44, (S, { t }) => {
    const open = sm(t, 162.0, 162.9);
    const j = put(S.c.jul, t, 0.3, deckY(1.0) - 0.0, 1.0, 0.25, { crouch: 0.28, nod: 0.36 - 0.06 * open, brow: -0.9, mood: -0.8, wide: t > 164.3, fear: t > 164.6 ? 1 : 0, armR: [-0.62 - 0.12 * open, 0, -0.04], elbowR: -1.05, armL: [-0.45, 0, -0.2], elbowL: -1.0 });
    if (t > 162.4) { if (t < 164.0) hold(S.pr.coin, j, 1, 0.12); else { hold(S.pr.bone, j, 1, 0.1); S.pr.bone.rotation.set(0, 0.25, 0.1); S.pr.bone.scale.setScalar(0.55); } }
    puffs(S, t, 0, -0.2, -3.2, 1.6, 0.35, 0xffd8c0);
    lampAt(S, 1.4, 2.6, 3.0, 7);
  }],
  [165.2, 'pueblo', 'moonless', [3.0, 2.3, 40.8], [-3.4, 1.7, 37.4], [2.9, 2.1, 38.6], [-3.6, 1.7, 37.2], 52, (S, { t }) => {
    const z = lerp(41.2, 36.6, seg(t, 165.2, 168.6));
    procesion(S, t, -0.5, z, PI, { dist: (t - 165.2) * 1.3 });
    lampAt(S, 1.4, 2.8, 38.0, 12);
  }],
  [168.6, 'pueblo', 'moonless', [0.5, 2.1, 29.8], [0.3, 1.9, 35.0], [0.62, 2.1, 32.4], [0.62, 2.05, 35.0], 44, (S, { t }) => {
    const k = sm(t, 169.6, 170.0);
    procesion(S, t, 0, 36.6, PI, { moving: false, poses: [{ nod: 0.12 - 0.22 * k }, { nod: 0.12 - 0.22 * k }] });
    noEyes(S.c.ghost[0], k); noEyes(S.c.ghost[1], k);
    lampAt(S, 0.6, 2.6, 32.6, 7 + 6 * k);
  }],
  [171.5, 'pueblo', 'night', [-3, 14, 52], [0, 2.5, 6], [-9, 27, 60], [0, 2.5, -6], 50, (S, { t }) => {
    procesion(S, t, 0, lerp(33, 37, seg(t, 171.5, 177)), 0, { dist: (t - 171.5) * 0.73 });
    lampAt(S, 1.4, 3.2, 36, 16);
  }],
];

// el muerto se sienta en el guando, con Julián cargando
function sentado(S, t, u, { talk = 0, point = 0, z = 0.8, walking = false } = {}) {
  const dist = walking ? (0.8 - z) : 0;
  procesion(S, t, 0, z, PI, { ground: deckY, moving: walking, dist, hide: [3], body: false });
  julianCarga(S, t, 0, z, PI, { fear: u > 0.3 ? 1 : 0, wide: true, ...(walking ? { walk: dist * 4.2 } : {}) }, deckY);
  const g = S.pr.guando; g.drape.visible = true;
  const gy = g.position.y, d = S.c.dead;
  put(d, t, 0, gy - 0.56, z - 0.15, 0, { sit: true, lean: lerp(-1.45, 0.08, u), nod: lerp(0.35, -0.05, u), brow: 1, mood: -1, talk, wide: u > 0.8, ...(point > 0 ? { armR: [-1.45 * point, 0, -0.1], elbowR: -0.15, grin: talk === 0 } : {}), armL: [0.2 * u, 0, -0.35], elbowL: -0.4 });
  d.legs.forEach((l, i) => { l.up.rotation.set(-1.55, 0, (i ? 1 : -1) * 0.08); l.kn.rotation.set(0.05, 0, 0); });
  if (u > 0.15) { const s = S.pr.drip; s.visible = true; s.position.set(0, gy + 0.75, z - 0.05); s.scale.setScalar(1); s.tick(t, { fall: 1.1 }); }
  lampAt(S, 1.8, 4.0, z + 2.6, 9);
}

// el caballo amarrado frente a la tienda
function atado(S, t) { const h = S.pr.horse; h.visible = true; h.position.set(12.9, 0, 2.3); h.rotation.set(0, -0.35, 0); h.tick(t, {}); }
