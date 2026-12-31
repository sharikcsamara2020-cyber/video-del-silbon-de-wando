// Planos de "La Candileja", parte 1. Tiempos en segundos, pegados a las palabras de la narración.
// Cada lugar abre con plano alto "de estadio"; al nombrar un personaje, cuerpo entero con su entorno.
import * as THREE from 'three';
import { lerp, clamp, smooth } from './util.js';
import { hAt, riverX, riverHW, shoreX, WATER_Y } from './caserio.js';

const PI = Math.PI;
export const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
export const hand = (d, i) => { d.root.updateMatrixWorld(true); return d.arms[i].hand.getWorldPosition(new THREE.Vector3()); };
export const hold = (o, d, i, dy = 0) => { o.visible = true; o.position.copy(hand(d, i)); o.position.y += dy; };
export const put = (d, t, x, y, z, ry, pose) => { d.at(x, y, z, ry); d.pose(t, pose); return d; };
export const sm = (t, a, b) => smooth((t - a) / (b - a));
export const lampAt = (S, x, y, z, i = 14, col = 0xffa850) => { S.lamp.position.set(x, y, z); S.lamp.intensity = i; S.lamp.color.set(col); };
export const say = (t, a, b) => (t > a && t < b ? 0.25 + Math.abs(Math.sin(t * 9.5)) * 0.65 : 0);
export function walk(d, t, a, b, t0, t1, pose = {}, ryEnd, y) {
  const u = clamp((t - t0) / (t1 - t0)), x = lerp(a[0], b[0], u), z = lerp(a[1], b[1], u), moving = u > 0 && u < 1;
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]) * u;
  d.at(x, y ?? hAt(x, z), z, moving || ryEnd === undefined ? face(a[0], a[1], b[0], b[1]) : ryEnd);
  d.pose(t, { ...pose, ...(moving ? { walk: dist * 5.0 } : {}) });
  return d;
}
// sentada en el suelo, piernas al frente y la falda recogida
export function sitFloor(d, t, x, z, ry, pose = {}) {
  d.at(x, -0.52 * d.root.scale.y + hAt(x, z), z, ry); d.pose(t, { ...pose, sit: true });
  d.legs.forEach((l, i) => { const s = i ? 1 : -1; l.up.rotation.set(-1.5, 0, s * 0.16); l.kn.rotation.set(0.1, 0, 0); l.foot.rotation.set(0.3, 0, 0); });
  if (d.skirtM) { d.skirtM.scale.set(1.12, 0.42, 1.35); d.skirtM.position.set(0, -0.14, 0.06); }
  return d;
}
export function sitSeat(d, t, x, z, ry, pose = {}, y = 0) {
  d.at(x, y, z, ry); d.pose(t, { ...pose, sit: true });
  if (d.skirtM) { d.skirtM.scale.set(1.05, 0.55, 1.2); d.skirtM.position.set(0, -0.2, 0.08); }
  return d;
}
// dormida boca arriba sobre la estera
export function lie(d, t, x, z, ry, pose = {}) {
  d.at(x, 0.24, z, 0); d.pose(t, { shut: true, ...pose });
  if (d.skirtM) d.skirtM.scale.set(0.82, 1.02, 0.5);
  d.root.rotation.order = 'YXZ'; d.root.rotation.set(-PI / 2, ry, 0);
  return d;
}
function show(S, o, x, y, z, ry = 0, rx = 0, rz = 0) { o.visible = true; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; }
export function tears(S, t, d) {
  const p = S.pr.tears; p.visible = true; d.root.updateMatrixWorld(true);
  p.position.set(0, -0.08 - ((t * 0.05) % 0.09), 0.39); d.head.localToWorld(p.position); d.head.getWorldQuaternion(p.quaternion);
}
// ola de gente caminando por el caserío
const ROUTES = [[[-1, 14], [-1.5, -6]], [[3, -1], [3, -24]], [[-14, 3], [-4, -9]], [[1, -11], [-12, -22]], [[8, 0], [-2, 5]], [[-3, 24], [2, 9]], [[2.5, -26], [0, -8]], [[-18, -2], [-13, 14]]];
export function crowd(S, t, ids = [0, 1, 2, 3, 4, 5, 6, 7]) {
  ids.forEach((i) => {
    const [a, b] = ROUTES[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const d = t * (0.6 + (i % 3) * 0.1) + i * 3.7, m = d % (2 * len), back = m > len, u = (back ? 2 * len - m : m) / len;
    const x = lerp(a[0], b[0], u), z = lerp(a[1], b[1], u);
    put(S.c.vill[i], t, x, hAt(x, z), z, back ? face(b[0], b[1], a[0], a[1]) : face(a[0], a[1], b[0], b[1]), { walk: d * 5.0 });
  });
}

// recorrido de las llamas: desde la cima del cerro hasta la orilla
const TRACK = [[-35, -52], [-27, -44], [-20, -34], [-10, -24], [3, -16], [9.5, -9], [10.5, -4]];
export function path(u) {
  const n = TRACK.length - 1, k = clamp(u) * n, i = Math.min(n - 1, Math.floor(k)), f = k - i;
  const x = lerp(TRACK[i][0], TRACK[i + 1][0], f), z = lerp(TRACK[i][1], TRACK[i + 1][1], f);
  return [x, Math.max(hAt(x, z), WATER_Y) + 0.25 + Math.abs(Math.sin(u * 46)) * 0.45, z];
}
export function flames(S, t, p, s = 1, opt = {}) {
  S.cand.set(t, p, s, opt);
  const k = opt.power ?? 1, fl = 1 + Math.sin(t * 13) * 0.18 + Math.sin(t * 29) * 0.1;
  S.fire.position.set(p[0], p[1] + 2.2 * s, p[2] + 0.6); S.fire.intensity = 30 * s * k * fl;
}
const rolling = (S, t, u, s = 1.6, opt = {}) => flames(S, t, path(u), s, { path, u, ground: hAt(path(u)[0], path(u)[2]), ...opt });

// ---------- lugares ----------
const EST = [-8.3, 4.0]; // estera junto al horno
const WORK = [-7.3, 3.4];
const SHORE = (z, off = 0.8) => [shoreX(z) - off, z];

export const shots = [];
const add = (t0, light, camA, tgtA, camB, tgtB, fov, act) => shots.push([t0, 'caserio', light, camA, tgtA, camB, tgtB, fov, act]);

// ===== gancho: las tres llamas (noche) =====
add(0, 'night', [4, 25, 70], [-9, 4, -20], [1, 19, 58], [-11, 4, -24], 50, (S, { t }) => {
  rolling(S, t, 0.02 + sm(t, 0.6, 9) * 0.3, 1.9);
  crowd(S, t, [1, 2]);
});
add(3.6, 'night', [-4, 9, 4], [-24, 6, -38], [-7, 7.5, -4], [-23, 5, -38], 46, (S, { t }) => {
  rolling(S, t, 0.14 + sm(t, 3.6, 6.2) * 0.2, 1.7);
});
add(6.0, 'night', [1.5, 4.4, -2], [-12, 3.0, -23], [-0.5, 3.8, -5], [-12, 2.9, -23], 46, (S, { t }) => {
  rolling(S, t, 0.44 + sm(t, 6, 9.2) * 0.08, 1.35, { cry: 1.2 });
});
add(9.0, 'night', [4.6, 3.6, 12.5], [9.0, 1.7, -3], [5.2, 3.0, 10.8], [9.1, 1.7, -3], 46, (S, { t }) => {
  const [x, z] = [9.3, 1.8];
  rolling(S, t, 0.76 + sm(t, 9, 11.6) * 0.13, 1.05);
  put(S.c.tes, t, x, hAt(x, z), z, lerp(-0.2, face(x, z, 8, -9), sm(t, 9.2, 9.8)) * (1 - sm(t, 10.6, 11.3)), { fear: sm(t, 9.6, 10.2), armL: [-0.7 * sm(t, 9.8, 10.4), 0, -0.3], armR: [-0.7 * sm(t, 9.8, 10.4), 0, 0.3], elbowL: -1.2, elbowR: -1.2, lean: -0.08 });
});
add(11.6, 'night', [7.4, 2.3, 8.0], [9.5, 1.5, -1], [7.9, 1.9, 6.8], [9.4, 1.8, -1], 50, (S, { t }) => {
  const [x, z] = [9.3, 1.8], k = sm(t, 11.6, 12.4);
  rolling(S, t, 0.89 + sm(t, 12.2, 14.4) * 0.11, 1.0 + sm(t, 12.3, 14) * 0.35);
  put(S.c.tes, t, x, hAt(x, z), z, -0.15, { crouch: 0.55 * k, lean: 0.16 * k, fear: t > 12.5 ? 1 : 0, shut: t < 12.4, nod: t < 12.4 ? 0.3 : -0.05, look: sm(t, 13.0, 13.8) * 0.9, armL: [-1.0, 0, 0.42], armR: [-1.0, 0, -0.42], elbowL: -1.55, elbowR: -1.55 });
});

// ===== el pescador viejo (atardecer) =====
add(14.5, 'dusk', [0.5, 8.5, 17], [13, 1.2, -9], [3.0, 6.2, 12], [13, 1.2, -8], 46, (S, { t }) => {
  show(S, S.pr.log, 10.4, 0.2, -1.95, 0.35, 0, PI / 2);
  sitSeat(S.c.isi, t, 10.5, -1.75, face(10.5, -1.75, 8, 8), { armL: [-0.85, 0, 0.1], armR: [-0.85, 0, -0.1], elbowL: -0.9 - Math.sin(t * 4) * 0.2, elbowR: -0.9 + Math.sin(t * 4) * 0.2, nod: 0.25, lean: 0.1 }, -0.15);
  show(S, S.pr.net, 10.35, 0.5, -1.0, face(10.5, -1.75, 8, 8), -1.15); S.pr.net.scale.setScalar(0.55);
});
add(18.0, 'dusk', [7.6, 2.3, 3.6], [10.7, 1.15, -1.5], [8.1, 2.05, 2.8], [10.7, 1.25, -1.6], 46, (S, { t, talk }) => {
  const look = sm(t, 18.4, 19.2);
  show(S, S.pr.log, 10.4, 0.2, -1.95, 0.35, 0, PI / 2);
  sitSeat(S.c.isi, t, 10.5, -1.75, face(10.5, -1.75, 8, 3), { armL: [-0.85, 0, 0.1], armR: [-0.85, 0, -0.1], elbowL: -1.0, elbowR: -1.0, nod: 0.25 - look * 0.28, lean: 0.1, brow: -0.4, mood: -0.2 }, -0.15);
  show(S, S.pr.net, 10.2, 0.5, -1.05, face(10.5, -1.75, 8, 3), -1.15); S.pr.net.scale.setScalar(0.55);
});
add(20.7, 'night', [3, 4.6, 8], [15.5, 2.4, -14], [5.5, 3.8, 3.5], [15.5, 2.6, -14], 46, (S, { t }) => {
  flames(S, t, [16, WATER_Y + 0.3 + Math.sin(t * 2.4) * 0.18, -14], 1.45, { ground: WATER_Y, cry: 1.3 });
});

// ===== el Tolima, el caserío y la ceiba (día) =====
add(23.6, 'day', [46, 31, 62], [0, 3, -34], [28, 24, 56], [-6, 4, -34], 50, (S, { t }) => { crowd(S, t); });
add(27.4, 'day', [-3, 13, 34], [-4, 1.8, -10], [1, 10, 26], [-4, 2.0, -12], 46, (S, { t }) => { crowd(S, t); });
add(29.8, 'day', [3.4, 2.4, 4], [-2.6, 4.6, -18], [5.8, 6.2, 10], [-2.6, 4.4, -18], 54, (S, { t }) => {
  crowd(S, t, [0, 2, 3, 6]);
  sitFloor(S.c.vill[6], t, -0.6, -13.6, 0.4, { mood: 0.8 }); sitFloor(S.c.vill[7], t, 0.4, -14.2, -0.5, { mood: 0.8, talk: say(t, 30, 33) });
});

// ===== doña Tránsito y Rosalba =====
const shaping = (S, t, extra = {}, rosa) => {
  const d = S.c.tran, [x, z] = WORK, ry = 0.5, w = Math.sin(t * 3.1);
  sitSeat(d, t, x, z, ry, { armL: [-0.95 + w * 0.06, 0, 0.22], armR: [-0.95 - w * 0.06, 0, -0.22], elbowL: -0.75 - w * 0.15, elbowR: -0.75 + w * 0.15, lean: 0.2, nod: 0.18, mood: 0.8, brow: -0.3, ...extra }, -0.12);
  show(S, S.pr.wip, x + Math.sin(ry) * 0.78, 0, z + Math.cos(ry) * 0.78, ry);
  S.wipPot.rotation.y = t * 1.5; S.wipPot.scale.set(0.66 + Math.sin(t * 3.1) * 0.02, 0.6 + Math.sin(t * 1.1) * 0.05, 0.66 + Math.sin(t * 3.1) * 0.02);
};
add(34.6, 'day', [3.5, 8.5, 19], [-8, 1.0, 0], [1.0, 5.5, 14.5], [-8, 1.0, 1.5], 46, (S, { t }) => { shaping(S, t); crowd(S, t, [1, 3]); });
add(37.0, 'day', [-3.6, 2.5, 8.9], [-7.2, 1.05, 3.6], [-4.2, 2.25, 7.9], [-7.2, 1.15, 3.6], 46, (S, { t }) => { shaping(S, t, { nod: 0.24 - sm(t, 38.0, 38.8) * 0.2, mood: 0.9 }); });
add(40.2, 'day', [-1.6, 2.9, 11], [-6.2, 1.1, 3.2], [-2.6, 2.5, 9.6], [-6.4, 1.2, 3.2], 46, (S, { t }) => {
  const look = sm(t, 40.8, 41.8);
  shaping(S, t, { look: look * 0.7, nod: 0.2 - look * 0.32, mood: 1 });
  walk(S.c.ros, t, [-3.0, -0.4], [-5.5, 2.9], 40.2, 42.2, { mood: 1, armR: [-0.5, 0, -0.2], elbowR: -1.6 }, face(-5.5, 2.9, -7.3, 3.4));
  hold(S.pr.jug, S.c.ros, 1, 0.02);
});

// ===== la noche del aguacero =====
const CROSS_Z = -6;
add(45.0, 'storm', [2, 11, 20], [18, 0, -10], [5, 8.5, 14], [18, 0, -8], 48, (S, { t }) => {
  const u = sm(t, 45.0, 49), x = lerp(shoreX(CROSS_Z) + 8.5, shoreX(CROSS_Z) + 5.2, u);
  S.pr.rain.visible = true; S.pr.rain.tick(t, [14, 0, -4]);
  const d = S.c.ros; d.rebozo.visible = true;
  put(d, t, x, hAt(x, CROSS_Z), CROSS_Z, -PI / 2, { walk: (t - 45) * 2.6, fear: 0.4, armL: [-0.3, 0, -1.2], armR: [-0.3, 0, 1.2], elbowL: -0.5, elbowR: -0.5 });
  show(S, S.pr.rings, x, WATER_Y + 0.04, CROSS_Z); S.pr.rings.tick(t);
});
add(47.4, 'storm', [9.4, 2.6, 2.6], [15.4, 0.3, -6], [10.2, 2.2, 1.4], [15.6, 0.1, -6], 46, (S, { t }) => {
  const x = shoreX(CROSS_Z) + 5.2 + sm(t, 47.4, 49.4) * 0.7, sink = sm(t, 47.8, 49.2);
  S.pr.rain.visible = true; S.pr.rain.tick(t, [14, 0, -5]);
  const d = S.c.ros; d.rebozo.visible = t < 48.4;
  if (t < 49.3) put(d, t, x, hAt(x, CROSS_Z) - sink * 1.5, CROSS_Z + sink * 0.5, -PI / 2 + sink * 0.8, { fear: 1, armL: [-2.6 + Math.sin(t * 9) * 0.3, 0, -0.45], armR: [-2.7 + Math.cos(t * 8) * 0.3, 0, 0.45], elbowL: -0.4, elbowR: -0.4 });
  show(S, S.pr.rings, x, WATER_Y + 0.04, CROSS_Z); S.pr.rings.tick(t);
  if (t > 48.0) { show(S, S.pr.splash, x, WATER_Y, CROSS_Z); S.pr.splash.tick((t - 48.0) * 0.75); }
  if (t > 48.4) { const q = S.pr.reb; show(S, q, x + (t - 48.4) * 0.25, WATER_Y + 0.05, CROSS_Z + (t - 48.4) * 0.7, t * 0.4); q.wave(t, 0.05); }
});
add(49.5, 'storm', [8, 3.4, 9], [16, -0.3, -3], [9.4, 2.8, 7], [16.2, -0.3, -2], 46, (S, { t }) => {
  S.pr.rain.visible = true; S.pr.rain.tick(t, [14, 0, -2]);
  const q = S.pr.reb; show(S, q, 15.6 - sm(t, 49.5, 51.8) * 0.6, WATER_Y + 0.06, -4.6 + (t - 49.5) * 0.75, t * 0.35); q.wave(t, 0.06);
  show(S, S.pr.rings, q.position.x, WATER_Y + 0.04, q.position.z); S.pr.rings.tick(t * 0.6);
});
add(51.8, 'dawn', [7.0, 2.7, 9.6], [12.4, 0.5, 1.0], [8.0, 2.3, 8.0], [12.2, 0.7, 0.6], 46, (S, { t }) => {
  const [x, z] = SHORE(-0.4, 0.35), k = sm(t, 52.6, 53.4), d = S.c.tran;
  put(d, t, x, hAt(x, z), z, face(x, z, 14, 2), { crouch: 0.6 * k, lean: 0.34 * k, nod: 0.3, mood: -1, brow: -1, armL: [-0.9 * k, 0, 0.2], armR: [-0.9 * k, 0, -0.2], elbowL: -0.5, elbowR: -0.5 });
  const q = S.pr.reb, f = sm(t, 52.0, 53.3);
  if (t < 53.5) { show(S, q, lerp(15.4, x + 0.75, f), WATER_Y + 0.07, lerp(1.8, z + 0.45, f), 0.6); q.wave(t, 0.04); }
  else { const h = hand(d, 0).add(hand(d, 1)).multiplyScalar(0.5); show(S, q, h.x, h.y - 0.05, h.z, d.root.rotation.y); q.wave(t * 0.3, 0.02, 0.8); }
});
add(54.6, 'dawn', [3.6, 3.6, 10.6], [11.4, 0.9, -0.4], [5.4, 2.9, 8.2], [11.2, 1.0, -0.2], 46, (S, { t }) => {
  const [x, z] = SHORE(-0.2, 1.2), ry = face(x, z, 6, 7), d = S.c.tran;
  d.rebozo.visible = true;
  put(d, t, x, hAt(x, z), z, ry, { mood: -1, brow: -1, nod: 0.22, armL: [-0.25, 0, -0.55], armR: [-0.25, 0, 0.55], elbowL: -0.4, elbowR: -0.4, look: Math.sin(t * 0.8) * 0.1 });
  const a = [x - 0.66, z - 0.34], b = [x + 0.62, z + 0.44];
  put(S.c.jn, t, a[0], hAt(...a), a[1], ry, { mood: -0.8, look: t > 57.1 ? 0.0 : 0.5, nod: t > 57.1 ? -0.1 : 0.15, armR: [-0.3, 0, 0.55] });
  put(S.c.en, t, b[0], hAt(...b), b[1], ry, { mood: -0.8, look: t > 57.8 ? 0 : -0.5, nod: t > 57.8 ? -0.1 : 0.15, armL: [-0.3, 0, -0.55] });
});

// ===== el juramento =====
const GRAVE = [-22, -34];
const vow = (S, t, talking, hug = 0) => {
  const [gx, gz] = GRAVE, gy = hAt(gx, gz);
  show(S, S.pr.tomb, gx + 0.2, gy, gz - 0.75, -PI / 2 + 0.2);
  const x = gx - 0.5, z = gz + 1.45, ry = -PI / 2 + 0.55, d = S.c.tran;
  const fx = Math.sin(ry), fz = Math.cos(ry), sx = Math.cos(ry), sz = -Math.sin(ry);
  d.rebozo.visible = true;
  put(d, t, x, hAt(x, z), z, ry, { mood: -0.7, brow: -0.8, talk: talking, nod: 0.06 + hug * 0.3, crouch: 0.55 * hug, lean: 0.18 * hug, armR: hug ? [-1.1 * hug, 0, 0.5 * hug] : [-0.62, 0, 0.42], elbowR: hug ? -0.7 : -1.75, armL: hug ? [-1.1 * hug, 0, -0.5 * hug] : undefined, elbowL: hug ? -0.7 : undefined });
  const k = 0.74 - 0.14 * hug;
  const a = [x - sx * k + fx * 0.2, z - sz * k + fz * 0.2], b = [x + sx * k + fx * 0.2, z + sz * k + fz * 0.2];
  put(S.c.jn, t, a[0], hAt(...a), a[1], ry + hug * 0.7, { mood: -0.7, nod: -0.18, look: 0.5 });
  put(S.c.en, t, b[0], hAt(...b), b[1], ry - hug * 0.7, { mood: -0.7, nod: -0.18, look: -0.5 });
};
add(59.6, 'dusk', [-37, 10, -22], [-21.5, 2.0, -34.5], [-32.5, 6.6, -26], [-21.5, 2.2, -34], 46, (S, { t }) => vow(S, t, 0));
add(63.4, 'dusk', [-28.6, 4.0, -29.4], [-22.2, 2.5, -33.2], [-27.4, 3.7, -30], [-22.2, 2.55, -33.1], 46, (S, { t, talk }) => vow(S, t, talk(64.9, 71.3)));
add(68.0, 'dusk', [-27, 3.6, -30.4], [-22.2, 2.2, -33.2], [-36, 10.5, -21], [-20.5, 2.6, -35], 46, (S, { t, talk }) => vow(S, t, talk(68, 71.3), sm(t, 68.2, 69.6)));

// ===== "y cumplió" =====
const boys = (S, t, pa, pb, poseA = {}, poseB = {}) => { put(S.c.jn, t, pa[0], hAt(...pa), pa[1], pa[2], poseA); put(S.c.en, t, pb[0], hAt(...pb), pb[1], pb[2], poseB); };
add(72.3, 'day', [-2.4, 3.6, 10], [-6.8, 0.8, 4.4], [-3.4, 2.9, 8.8], [-6.8, 0.85, 4.4], 46, (S, { t }) => {
  const d = S.c.tran, [x, z] = [-7.7, 4.0];
  const give = sm(t, 73.6, 75.4);
  d.rebozo.visible = true;
  put(d, t, x, 0, z, 0.9, { crouch: 0.42, lean: 0.24, nod: 0.2, mood: 1, armR: [-0.95 - give * 0.2, 0, -0.1], elbowR: -0.7 + give * 0.3 });
  sitFloor(S.c.jn, t, -6.2, 4.5, -2.0, { mood: 1, armL: [-0.7, 0, 0.1], armR: [-0.7, 0, -0.1], elbowL: -1.1, elbowR: -1.1, nod: 0.1 });
  sitFloor(S.c.en, t, -6.4, 5.6, -2.5, { mood: 1, talk: say(t, 74, 76), armL: [-0.7, 0, 0.1], armR: [-0.7, 0, -0.1], elbowL: -1.3, elbowR: -1.0 });
  const h = hand(d, 1);
  if (t < 75.2) show(S, S.pr.plate, h.x, h.y + 0.05, h.z); else show(S, S.pr.plate, -5.85, 0.28, 4.35);
});
add(76.2, 'day', [-1.8, 3.4, 13.4], [-7.4, 0.8, 5.4], [-2.6, 3.0, 11.8], [-7.4, 0.8, 5.4], 46, (S, { t }) => {
  const HIT = 77.45, k = sm(t, 76.6, 76.95), thr = sm(t, 77.0, 77.2);
  boys(S, t, [-4.4, 6.9, face(-4.4, 6.9, -7.6, 5.6)], [-4.9, 8.0, face(-4.9, 8.0, -7.6, 5.8)], { mood: 1, brow: 0.7, armR: t < 77.6 ? [lerp(0, -2.7, k) + thr * 1.9, 0, 0.2] : undefined, elbowR: -0.4, grin: t > 77.8 }, { mood: 1, talk: t > 77.7 ? 0.5 + Math.sin(t * 17) * 0.4 : 0, armL: t > 77.8 ? [-2.4, 0, -0.5] : undefined, bob: t > 77.8 ? Math.abs(Math.sin(t * 11)) * 0.12 : 0 });
  S.pr.pots.visible = true;
  S.breakPots.forEach((p, i) => (p.m.visible = !(i === 0 && t >= HIT)));
  const a = hand(S.c.jn, 1), f = clamp((t - 77.15) / (HIT - 77.15));
  if (t < HIT) { const from = f <= 0 ? a : new THREE.Vector3(lerp(-4.6, -7.6, f), lerp(1.2, 0.5, f) + Math.sin(f * PI) * 0.5, lerp(6.8, 5.6, f)); show(S, S.pr.stone, from.x, from.y, from.z, t * 9, t * 7); }
  else {
    const u = t - HIT; show(S, S.pr.shards, -7.6, 0.36, 5.6);
    S.pr.shards.children.forEach((q) => { const d = q.userData, T = (d.up + Math.sqrt(d.up * d.up + 4 * 4.9 * 0.3)) / 9.8, e = Math.min(u, T); q.position.set(Math.cos(d.a) * d.v * e, Math.max(-0.3 + d.rest * 0.4, d.up * e - 4.9 * e * e), Math.sin(d.a) * d.v * e); q.rotation.set(e * d.sp, e * d.sp * 0.7, 0); });
    if (u < 0.6) { show(S, S.pr.splash, -7.6, 0.3, 5.6); S.pr.splash.tick(u * 0.7); }
  }
});
add(79.4, 'day', [-4.2, 2.6, 10.8], [-7.3, 1.1, 4.8], [-4.8, 2.4, 9.8], [-7.3, 1.15, 4.8], 46, (S, { t, talk }) => {
  const d = S.c.tran; d.rebozo.visible = true;
  put(d, t, -7.9, 0, 4.6, 0.85, { mood: 1, talk: talk(79.6, 81.4), armL: [-0.5, 0, -0.75], armR: [-0.5, 0, 0.75], elbowL: -0.9, elbowR: -0.9, tilt: 0.14, bob: Math.abs(Math.sin(t * 7)) * 0.025 });
  boys(S, t, [-6.1, 5.2, face(-6.1, 5.2, -3, 9)], [-6.4, 6.3, face(-6.4, 6.3, -3, 10)], { mood: 1, grin: true }, { mood: 1 });
  S.pr.pots.visible = true; S.breakPots.forEach((p, i) => (p.m.visible = i > 0));
  show(S, S.pr.shards, -7.6, 0.36, 5.6); S.pr.shards.children.forEach((q) => { const u = q.userData; q.position.set(Math.cos(u.a) * u.v * 0.5, -0.3 + u.rest * 0.4, Math.sin(u.a) * u.v * 0.5); });
});

// ===== crecieron =====
const grown = (S, t, pa, pb, poseA = {}, poseB = {}) => { put(S.c.jac, t, pa[0], hAt(pa[0], pa[1]), pa[1], pa[2], poseA); put(S.c.elo, t, pb[0], hAt(pb[0], pb[1]), pb[1], pb[2], poseB); };
add(83.0, 'day', [8, 11, 27], [-2, 1.0, 0], [3.4, 4.2, 16.5], [-1, 1.4, 3], 46, (S, { t }) => {
  walk(S.c.jac, t, [-1.9, -5], [-1.3, 7.5], 82.6, 90, { brow: 0.9, mood: 0.4, lean: -0.05 });
  walk(S.c.elo, t, [-0.3, -5.6], [0.4, 6.8], 82.6, 90, { brow: 0.9, mood: -0.2, lean: -0.06 });
  crowd(S, t, [1, 2, 6]);
});
add(85.0, 'day', [1.0, 3.2, 15], [0.1, 0.9, 4], [1.6, 2.9, 13.6], [-0.5, 0.9, 4], 50, (S, { t }) => {
  const run = sm(t, 85.7, 86.8), dx = lerp(-1.4, -5.2, run), dz = lerp(5.2, 7.4, run);
  show(S, S.pr.dog, dx, 0, dz, t < 85.7 ? face(dx, dz, 2, 4) : face(-1.4, 5.2, -5.2, 7.4));
  S.pr.dog.tick(t, t < 85.7 ? { bark: true } : { phase: (t - 85.7) * 16 });
  const thr = sm(t, 85.3, 85.55), k = sm(t, 85.0, 85.3);
  grown(S, t, [2.2, 3.9, face(2.2, 3.9, -2, 5.6)], [1.6, 5.9, face(1.6, 5.9, -2, 6)], { brow: 1, grin: t > 85.7, armR: [lerp(0, -2.7, k) + thr * 1.9, 0, 0.2], elbowR: -0.4 }, { brow: 1, mood: 0.6, talk: say(t, 85.6, 86.6), armL: [-1.5, 0, 0.1], elbowL: -0.2 });
  const f = clamp((t - 85.45) / 0.4);
  if (t < 85.9) { const a = f <= 0 ? hand(S.c.jac, 1) : new THREE.Vector3(lerp(1.7, dx, f), lerp(1.7, 0.5, f), lerp(4.1, dz, f)); show(S, S.pr.stone, a.x, a.y, a.z, t * 9); }
});
add(86.6, 'day', [3.6, 3.6, 14.4], [-1.0, 0.8, 4.4], [2.6, 3.0, 13], [-1.2, 0.8, 4.4], 50, (S, { t }) => {
  walk(S.c.jac, t, [-4.4, 3.6], [1.2, 6.2], 86.4, 89.2, { grin: true, brow: 0.8, armL: [-1.4, 0, 0.3], armR: [-1.4, 0, -0.3], elbowL: -1.0, elbowR: -1.0, lean: 0.2 });
  S.pr.hens.forEach((h, i) => { const u = (t - 86.6) * (1.5 + i * 0.2); show(S, h, 0.6 + Math.sin(i * 2.4 + u) * 1.5 - 0.3 * i, 0, 5.4 + Math.cos(i * 1.7 + u * 1.2) * 1.3, i * 1.7 + u * 1.6); h.tick(t, { run: true, ph: i * 2 }); });
  const c = S.c.jac; const h = hand(c, 0).add(hand(c, 1)).multiplyScalar(0.5);
  const q = S.pr.hens[0]; q.position.set(h.x, h.y - 0.2, h.z);
});
add(87.8, 'day', [3.0, 2.7, 12.2], [-0.4, 0.8, 4.8], [3.4, 2.5, 11.6], [-0.4, 0.8, 4.8], 46, (S, { t }) => {
  const push = sm(t, 88.0, 88.35), fall = sm(t, 88.3, 88.9);
  grown(S, t, [-1.6, 4.7, face(-1.6, 4.7, 0.2, 5.0)], [-2.2, 6.0, face(-2.2, 6.0, 0.2, 5.0)], { brow: 1, mood: -0.3, armL: [-1.45 * push, 0, 0.15], armR: [-1.45 * push, 0, -0.15], elbowL: -0.2, elbowR: -0.2, lean: 0.14 * push }, { brow: 0.8, grin: true });
  const d = S.c.chi, x = -0.5 + fall * 1.1;
  put(d, t, x, -fall * 0.02, 5.0, face(x, 5, -1.6, 4.7), { fear: push > 0.5 && fall < 0.9 ? 1 : 0, mood: -1, brow: -1 });
  if (fall > 0) { d.root.rotation.order = 'YXZ'; d.root.rotation.x = -1.25 * fall; d.root.position.y = 0.12 * fall; }
  S.pr.hens.slice(1, 3).forEach((h, i) => { show(S, h, 2.2 + i * 0.7, 0, 3.4 + i * 1.4, i * 2 + t * 0.2); h.tick(t, { ph: i * 3 }); });
});
add(90.0, 'day', [1.8, 3.4, 14.5], [-6.0, 1.1, 3.6], [0.4, 3.0, 12], [-6.4, 1.2, 3.6], 46, (S, { t, talk }) => {
  const a = sm(t, 92.2, 93.0);
  walk(S.c.vec, t, [-0.4, 6.0], [-3.9, 3.3], 90.0, 91.6, { brow: 1, mood: -1, talk: say(t, 91.0, 92.6), armR: [-1.05 - Math.sin(t * 9) * 0.25, 0, 0.1], elbowR: -1.1 }, face(-3.9, 3.3, -5.8, 4.05));
  walk(S.c.chi, t, [0.6, 7.0], [-3.2, 4.4], 90.0, 91.8, { mood: -1, brow: -1, armR: [-1.9, 0, -0.4], elbowR: -1.9 }, face(-3.6, 5.8, -6, 4));
  const d = S.c.tran; d.rebozo.visible = true;
  walk(d, t, [-7.4, 2.8], [-5.8, 4.05], 91.7, 92.8, { brow: 0.6, mood: -0.3, talk: talk(92, 93.6), armL: [-0.15, 0, -1.25 * a], armR: [-0.15, 0, 1.25 * a], elbowL: -0.25, elbowR: -0.25 }, face(-5.8, 4.05, -4.0, 4.7));
  grown(S, t, [-7.4, 4.6, face(-7.4, 4.6, -4, 5)], [-7.5, 3.3, face(-7.5, 3.3, -4, 5)], { brow: 0.9, grin: true, armL: [-0.6, 0, 0.55], armR: [-0.6, 0, -0.55], elbowL: -1.9, elbowR: -1.9 }, { brow: 0.9, mood: 0.6 });
});

// ===== lo vendió todo =====
add(95.0, 'day', [2.5, 5.2, 16], [-6.0, 0.9, 2.4], [0.6, 4.2, 13.5], [-6.0, 0.9, 2.6], 46, (S, { t }) => {
  const d = S.c.tran; d.rebozo.visible = true;
  put(d, t, -6.2, 0, 2.7, 0.75, { mood: -0.7, brow: -0.6, nod: 0.18, armR: [-0.9, 0, -0.15], elbowR: -0.9 });
  const h = hand(d, 1); if (t < 96.4) show(S, S.pr.aretes, h.x, h.y + 0.04, h.z);
  const a = S.c.vill[2];
  walk(a, t, [-4.9, 3.6], [1.2, 8.6], 96.1, 99.4, { mood: 1, armL: [-1.05, 0, 0.12], armR: [-1.05, 0, -0.12], elbowL: -0.55, elbowR: -0.55 });
  const m = hand(a, 0).add(hand(a, 1)).multiplyScalar(0.5); show(S, S.pr.coser, m.x, m.y - 0.02, m.z, a.root.rotation.y);
  const go = [[-5.6, 0.6], [-0.4, 5.0]], u = clamp((t - 97.4) / 3.4);
  const bx = lerp(go[0][0], go[1][0], u), bz = lerp(go[0][1], go[1][1], u), ry = face(...go[0], ...go[1]), fx = Math.sin(ry), fz = Math.cos(ry), dist = u * 7.2;
  [[S.c.vill[1], 1.5, ry + PI], [S.c.vill[5], -1.5, ry]].forEach(([v, off, face_], i) => {
    put(v, t, bx + fx * off, 0, bz + fz * off, ry, { walk: dist * 5 + i * 1.6, armL: [-0.75, 0, 0.1], armR: [-0.75, 0, -0.1], elbowL: -0.5, elbowR: -0.5 });
  });
  show(S, S.pr.cama, bx, 0.42, bz, ry);
});
add(99.6, 'dusk', [-2.0, 3.8, 11.8], [-7.4, 0.9, 2.6], [-3.4, 3.2, 10.0], [-8.0, 0.8, 3.4], 46, (S, { t }) => {
  const d = S.c.tran; d.rebozo.visible = true;
  walk(d, t, [-6.2, 2.7], [-7.9, 3.9], 99.8, 101.6, { mood: -0.8, brow: -0.6, nod: 0.3 }, face(-7.9, 3.9, -4, 9));
  show(S, S.pr.estera, ...[EST[0], 0.03, EST[1]], 0.3);
});
add(101.8, 'night', [-4.0, 3.6, 10.6], [-8.4, 0.5, 3.8], [-4.8, 3.0, 9.4], [-8.5, 0.5, 3.8], 46, (S, { t }) => {
  show(S, S.pr.estera, EST[0], 0.03, EST[1], 0.3);
  const d = S.c.tran; d.rebozo.visible = true;
  lie(d, t, EST[0] + 0.25, EST[1] + 0.82, 0.3, { mood: -0.7, armL: [-0.05, 0, -0.06], armR: [-0.05, 0, 0.06], elbowL: -0.2, elbowR: -0.2 });
  lampAt(S, -9.7, 1.0, 4.1, 7, 0xff8a30);
});

// ===== le habla al rebozo =====
const nightSit = (S, t, pose, rx = 0) => {
  show(S, S.pr.estera, EST[0], 0.03, EST[1], 0.3);
  const d = sitFloor(S.c.tran, t, EST[0], EST[1] - 0.1, 0.55, pose);
  const h = hand(d, 0).add(hand(d, 1)).multiplyScalar(0.5);
  show(S, S.pr.reb, h.x, h.y + 0.02, h.z, 0.55, rx); S.pr.reb.wave(t * 0.25, 0.02, 0.7);
  lampAt(S, -9.6, 1.3, 4.8, 9, 0xff9038);
  if (t > 110.4) tears(S, t, d);
  return d;
};
const cradle = { armL: [-0.85, 0, 0.25], armR: [-0.85, 0, -0.25], elbowL: -0.9, elbowR: -0.9 };
add(105.2, 'night', [2.5, 8.5, 18], [-8, 1.0, 0], [-1.6, 5.0, 12.5], [-8.2, 0.8, 3.4], 46, (S, { t }) => {
  nightSit(S, t, { ...cradle, nod: 0.3, mood: -1 });
});
add(108.4, 'night', [-4.7, 2.3, 9.0], [-8.2, 0.75, 4.0], [-5.6, 1.9, 7.9], [-8.2, 0.9, 4.0], 46, (S, { t, talk }) => {
  const up = sm(t, 108.6, 109.6);
  nightSit(S, t, { armL: [-0.95 - up * 0.3, 0, 0.3], armR: [-0.95 - up * 0.3, 0, -0.3], elbowL: -1.1 - up * 0.35, elbowR: -1.1 - up * 0.35, nod: 0.22, mood: -1, brow: -1, talk: talk(109.9, 113.9), shut: t > 111 && t < 111.6 });
});
add(111.9, 'night', [-4.4, 2.6, 9.6], [-7.6, 0.8, 3.6], [1.0, 9.5, 17], [-9, 0.8, -2], 46, (S, { t, talk }) => {
  nightSit(S, t, { ...cradle, nod: 0.36, mood: -1, brow: -1, shut: true, talk: talk(111.9, 113.9) });
});

// ===== don Isidro le advierte =====
const DOOR = [-6.9, 1.5];
add(115.2, 'day', [6, 7.5, 18], [-4, 1.2, 0], [2.5, 5.2, 13.5], [-6, 1.2, 1], 46, (S, { t }) => {
  walk(S.c.isi, t, [2.6, -1.6], [-4.9, 2.6], 115.2, 118.6, { mood: -0.3, brow: -0.3 }, face(-4.9, 2.6, ...DOOR));
  S.c.tran.rebozo.visible = true;
  put(S.c.tran, t, DOOR[0], 0, DOOR[1] - 0.2, face(...DOOR, -4.9, 2.6), { mood: 0.2 });
  crowd(S, t, [1, 6]);
});
const atDoor = (S, t, talk, slam) => {
  S.c.tran.rebozo.visible = true;
  const back = sm(t, 123.9, 124.7);
  put(S.c.tran, t, DOOR[0] - back * 0.15, 0.02, DOOR[1] - 0.2 - back * 0.75, face(...DOOR, -4.9, 2.6) * (1 - back * 0.6), { brow: slam ? 1 : -0.2, mood: slam ? -1 : 0.1, armR: back ? [-1.1, 0, 0.2] : undefined, elbowR: back ? -0.6 : undefined });
  put(S.c.isi, t, -5.0, 0, 2.8, face(-5.0, 2.8, ...DOOR), { talk, brow: -0.7, mood: -0.4, armR: [-1.25 - Math.sin(t * 2.6) * 0.22, 0, 0.2], elbowR: -0.9, lean: 0.05 });
  S.casa.hinge.rotation.y = -1.9 * (1 - sm(t, 124.35, 124.85));
};
add(118.6, 'day', [-0.8, 3.0, 9.4], [-5.8, 1.5, 1.4], [-1.6, 2.7, 8.4], [-5.8, 1.6, 1.4], 46, (S, { t, talk }) => atDoor(S, t, talk(118.7, 123.2), false));
add(123.6, 'day', [-2.6, 2.4, 7.8], [-6.6, 1.3, 1.2], [-3.0, 2.3, 7.2], [-6.8, 1.3, 1.2], 46, (S, { t }) => atDoor(S, t, 0, true));

// ===== hombres bravos =====
const BENCH = [4.6, -7.4];
const drink = (S, t, extra = {}) => {
  const ry = -0.22;
  [[S.c.jac, 3.55, -7.55, 0], [S.c.elo, 4.65, -7.8, 1]].forEach(([d, x, z, i]) => {
    const up = (Math.sin(t * 1.7 + i * 2.6) + 1) / 2, lift = sm(up, 0.62, 0.95);
    sitSeat(d, t, x, z, ry, { armR: [-0.7 - lift * 0.75, 0, -0.05], elbowR: -0.9 - lift * 1.1, nod: -lift * 0.28, grin: i === 0 && !lift, talk: i ? 0.3 + Math.abs(Math.sin(t * 8)) * 0.4 : 0, brow: 0.6, tilt: (i ? -1 : 1) * 0.1, ...(extra[i] || {}) }, -0.05);
    hold(S.pr.bottles[i], d, 1, 0.06);
  });
};
add(127.4, 'day', [5.6, 6.2, 14], [-0.2, 1.3, -4.5], [3.4, 3.2, 7.4], [0.1, 1.35, -3.8], 46, (S, { t }) => {
  walk(S.c.jac, t, [-1.9, -8.4], [-0.5, -1.6], 127.0, 130.7, { brow: 1, mood: -0.3, lean: -0.08 });
  walk(S.c.elo, t, [-0.5, -9.0], [0.9, -2.2], 127.0, 130.7, { brow: 1, mood: -0.3, lean: -0.08 });
  put(S.c.vill[0], t, -2.7, 0, -2.4, face(-2.7, -2.4, 0, -4), { fear: 0.4, mood: -0.6 }); put(S.c.vill[3], t, 2.2, 0, -5.0, face(2.2, -5, 0, -4), { mood: -0.6, brow: -0.5 });
  crowd(S, t, [1, 6]);
});
add(130.7, 'day', [6.6, 3.0, -0.4], [3.6, 1.1, -7.8], [5.9, 2.6, -1.4], [3.8, 1.15, -7.8], 50, (S, { t }) => {
  drink(S, t);
});
add(133.0, 'day', [10.4, 5.0, 3.4], [0, 0.9, -3.4], [8.6, 4.2, 2.4], [-1.2, 0.9, -1.4], 50, (S, { t }) => {
  drink(S, t);
  const d = S.c.tran; d.rebozo.visible = true;
  const w = Math.sin(t * 3.3);
  sitSeat(d, t, -1.4, 0.2, 0.9, { armL: [-0.95 + w * 0.08, 0, 0.22], armR: [-0.95 - w * 0.08, 0, -0.22], elbowL: -0.75, elbowR: -0.75, lean: 0.28, nod: 0.28, mood: -0.5, brow: -0.6 }, -0.12);
  show(S, S.pr.wip, -1.4 + Math.sin(0.9) * 0.78, 0, 0.2 + Math.cos(0.9) * 0.78, 0.9); S.wipPot.rotation.y = t * 1.5;
});
const shout = (S, t, bow) => {
  const up = sm(t, 135.0, 135.6);
  sitSeat(S.c.jac, t, 3.35, -7.55, -0.22, { grin: true, brow: 0.8, look: 0.3 }, -0.05); hold(S.pr.bottles[0], S.c.jac, 1, 0.06);
  if (up < 0.5) { sitSeat(S.c.elo, t, 4.65, -7.8, -0.22, { brow: 1, mood: -1 }, -0.05); }
  else put(S.c.elo, t, 4.4, 0, -6.6, face(4.4, -6.6, 4.3, -4.6), { brow: 1, mood: -1, talk: say(t, 135.8, 137.4), lean: 0.14, armR: [-1.5 - Math.sin(t * 11) * 0.1, 0, 0.08], elbowR: -0.12 });
  const d = S.c.tran; d.rebozo.visible = true;
  walk(d, t, [2.0, -0.6], [4.25, -4.7], 134.2, 136.0, { mood: -1, brow: -1, nod: 0.12 + bow * 0.34, lean: bow * 0.14, armL: [-0.95, 0, 0.18], armR: [-0.95, 0, -0.18], elbowL: -0.7, elbowR: -0.7 }, face(4.25, -4.7, 4.4, -6.6));
  const h = hand(d, 0).add(hand(d, 1)).multiplyScalar(0.5); show(S, S.pr.plate, h.x, h.y + 0.04, h.z);
  [[0, 1.4, -4.2], [3, 7.6, -4.6], [4, 1.6, -6.4]].forEach(([i, x, z]) => put(S.c.vill[i], t, x, 0, z, face(x, z, 4.3, -5.6), { mood: -0.6, brow: -0.6, wide: t > 136.6 }));
};
add(134.6, 'dusk', [10.6, 4.6, 3.6], [3.4, 1.0, -5.6], [8.6, 3.2, 0.6], [4.2, 1.3, -5.8], 46, (S, { t }) => shout(S, t, sm(t, 137.0, 138.0)));
add(140.0, 'dusk', [8.0, 2.7, -1.0], [4.1, 1.15, -5.8], [7.2, 2.4, -1.8], [4.2, 1.1, -5.6], 46, (S, { t }) => shout(S, t, sm(t, 140.1, 141.0)));

// ===== la noche de San Juan =====
const fiesta = (S, t) => {
  S.lanterns.visible = true; S.bonfires.forEach((b) => (b.visible = true));
  S.fire.position.set(0.2, 2.2, -5.2); S.fire.intensity = 34 * (1 + Math.sin(t * 13) * 0.12 + Math.sin(t * 29) * 0.07);
  S.c.vill.forEach((d, i) => {
    const a = (i / 8) * PI * 2 + t * 0.55, x = 0.2 + Math.cos(a) * 2.9, z = -5.2 + Math.sin(a) * 2.5;
    put(d, t, x, 0, z, face(x, z, x - Math.sin(a), z + Math.cos(a)), { walk: t * 6 + i, mood: 1, armL: [-2.5 - Math.sin(t * 4 + i) * 0.4, 0, -0.4], armR: [-2.5 + Math.sin(t * 4 + i) * 0.4, 0, 0.4], elbowL: -0.5, elbowR: -0.5, bob: Math.abs(Math.sin(t * 6 + i)) * 0.07 });
  });
};
add(144.4, 'night', [13, 17, 33], [-2, 1.5, -10], [8, 11, 23], [-3, 1.6, -5], 48, (S, { t }) => {
  fiesta(S, t);
});
const demand = (S, t, talkJ, stand = 0) => {
  fiesta(S, t);
  show(S, S.pr.estera, EST[0], 0.03, EST[1], 0.3);
  const d = S.c.tran; d.rebozo.visible = true;
  sitFloor(d, t, EST[0], EST[1] - 0.1, face(EST[0], EST[1], -5.6, 4.6), { mood: -1, brow: -1, nod: -0.16, armL: [-0.5, 0, 0.14], armR: [-0.5, 0, -0.14], elbowL: -1.1, elbowR: -1.1 });
  lampAt(S, -7.0, 2.4, 5.6, 9, 0xff9038);
};
add(149.0, 'night', [-2.6, 2.9, 11.4], [-6.9, 1.2, 4.0], [-3.4, 2.5, 10.2], [-7.0, 1.2, 4.0], 46, (S, { t, talk }) => {
  demand(S, t);
  put(S.c.jac, t, -6.3, 0, 4.4, face(-6.3, 4.4, ...EST), { brow: 1, mood: -1, talk: talk(149.1, 154.6), lean: 0.14, nod: 0.24, armR: [-1.1 - Math.sin(t * 5) * 0.14, 0, 0.1], elbowR: -0.5 });
  put(S.c.elo, t, -5.9, 0, 3.0, face(-5.9, 3.0, ...EST), { brow: 1, grin: true, nod: 0.18, armL: [-0.6, 0, 0.55], armR: [-0.6, 0, -0.55], elbowL: -1.9, elbowR: -1.9 });
});
add(152.6, 'night', [-11.6, 3.6, 10.6], [-4.6, 1.3, 0.4], [-11.0, 3.3, 9.6], [-3.8, 1.4, -0.6], 50, (S, { t, talk }) => {
  demand(S, t);
  const p = sm(t, 153.0, 153.6);
  put(S.c.jac, t, -6.3, 0, 4.4, face(-6.3, 4.4, ...EST), { brow: 1, mood: -0.6, talk: talk(152.6, 154.6), armL: [-1.45 * p, 0, -1.25 * p], elbowL: -0.15 });
  put(S.c.elo, t, -5.9, 0, 3.0, face(-5.9, 3.0, ...EST), { brow: 1, grin: true, armL: [-0.6, 0, 0.55], armR: [-0.6, 0, -0.55], elbowL: -1.9, elbowR: -1.9 });
});

// ===== el freno =====
const POSTE = [-3.0, 6.5];
add(156.2, 'night', [0.8, 2.4, 12.6], [-3.5, 1.4, 6.3], [0.0, 2.2, 11.2], [-3.5, 1.45, 6.3], 46, (S, { t }) => {
  demand(S, t); S.fire.intensity *= 0.4;
  lampAt(S, -2.4, 2.2, 8.4, 7, 0xffa050);
  const take = sm(t, 156.9, 157.4), back = sm(t, 157.6, 158.2), d = S.c.jac;
  put(d, t, -3.75, 0, 6.6, lerp(face(-3.75, 6.6, ...POSTE), face(-3.75, 6.6, ...EST), back), { brow: 1, mood: -1, armR: [-1.75 * take + back * 0.7, 0, 0.12], elbowR: -0.35 - back * 0.6 });
  if (t < 157.4) show(S, S.pr.freno, -2.85, 1.82, 6.5, 0.4);
  else { const h = hand(d, 1); show(S, S.pr.freno, h.x, h.y - 0.06, h.z, d.root.rotation.y, 0, Math.sin(t * 7) * 0.12 * (1 - sm(t, 157.5, 159.5))); }
});
const holding = (S, t, k = 1) => {
  const d = S.c.jac;
  put(d, t, -6.2, 0, 4.45, face(-6.2, 4.45, ...EST), { brow: k, mood: -1, armR: [-1.05, 0, 0.12], elbowR: -0.95, lean: 0.06 });
  const h = hand(d, 1); show(S, S.pr.freno, h.x, h.y - 0.06, h.z, d.root.rotation.y);
};
add(158.3, 'night', [-4.6, 2.2, 9.2], [-7.2, 1.1, 4.1], [-5.2, 1.9, 8.2], [-7.6, 1.05, 4.0], 46, (S, { t }) => {
  demand(S, t); holding(S, t);
  S.lanterns.visible = false; S.bonfires.forEach((b) => (b.visible = false)); S.c.vill.forEach((d) => (d.root.visible = false)); S.fire.intensity = 0;
  put(S.c.elo, t, -6.0, 0, 3.0, face(-6.0, 3.0, ...EST), { brow: 0.6, grin: true });
});
add(160.6, 'moonless', [-4.6, 1.9, 8.0], [-8.3, 0.95, 4.0], [-5.6, 1.6, 7.0], [-8.3, 1.05, 4.0], 46, (S, { t }) => {
  const up = sm(t, 161.4, 163.6), d = S.c.tran;
  show(S, S.pr.estera, EST[0], 0.03, EST[1], 0.3);
  d.rebozo.visible = true;
  sitFloor(d, t, EST[0], EST[1] - 0.1, face(EST[0], EST[1], -5.4, 5.8), { nod: 0.42 - up * 0.52, brow: -1 + sm(t, 162.6, 164) * 2, mood: -1, shut: t < 161.7, wide: t > 163.6, eyeX: 0 });
  lampAt(S, -7.5, 0.55, 5.3, 6.5 + Math.sin(t * 23) * 2 * sm(t, 162, 164), 0xff8a34);
  S.fire.position.set(-9.9, 1.6, 4.4); S.fire.intensity = 16 + Math.sin(t * 17) * 4;
  S.horno.set(t, 0.6 + sm(t, 162, 164.6) * 0.8);
});
add(164.6, 'moonless', [-4.6, 1.0, 8.6], [-8.2, 1.2, 4.2], [-4.0, 0.8, 9.6], [-8.2, 1.7, 4.2], 50, (S, { t }) => {
  const up = sm(t, 165.0, 166.6), d = S.c.tran, ry = face(EST[0], EST[1], -5.4, 5.8);
  show(S, S.pr.estera, EST[0], 0.03, EST[1], 0.3);
  d.rebozo.visible = true;
  put(d, t, EST[0], 0.03, EST[1] + 0.05, ry, { crouch: 0.62 * (1 - up), lean: 0.3 * (1 - up), nod: -0.05 + 0.12 * up, brow: 1, mood: -1, wide: true, eyeX: 0, armL: [-0.05, 0, -0.34 * up], armR: [-0.05, 0, 0.34 * up], elbowL: -0.25, elbowR: -0.25 });
  lampAt(S, -7.5, 0.6 + up * 0.5, 5.6, 6 + up * 4 + Math.sin(t * 19) * 1.5, 0xff7a2a);
  S.fire.position.set(-9.9, 1.7, 4.4); S.fire.intensity = 18 + up * 26 + Math.sin(t * 21) * 6;
  S.horno.set(t, 1.4 + up * 0.9);
  holding(S, t, 0); const j = S.c.jac, k = sm(t, 165.6, 166.8);
  j.at(-6.2 + k * 0.75, 0, 4.45 + k * 0.2, face(-6.2, 4.45, ...EST)); j.pose(t, { fear: k > 0.3 ? 1 : 0, lean: -0.14 * k, armR: [-1.05 + k * 0.5, 0, 0.12], elbowR: -0.95 });
  const h = hand(j, 1); show(S, S.pr.freno, h.x, h.y - 0.06, h.z, j.root.rotation.y);
  put(S.c.elo, t, -5.9 + k * 0.7, 0, 3.0 - k * 0.3, face(-5.9, 3.0, ...EST), { fear: k > 0.3 ? 1 : 0, lean: -0.14 * k });
});
add(168.4, 'night', [8, 14, 34], [-12, 3, -22], [3, 18, 52], [-14, 5, -30], 50, (S, { t }) => {
  const k = sm(t, 169.4, 171.4);
  if (t > 169.4) { const p = path(0.04); flames(S, t, p, 0.4 + k * 1.6, { power: k, path, u: 0.04, ground: hAt(p[0], p[2]) }); }
  S.horno.set(t, 1.8);
  show(S, S.pr.estera, EST[0], 0.03, EST[1], 0.3);
});
add(171.8, 'night', [3, 18, 52], [-14, 5, -30], [2, 22, 64], [-14, 6, -32], 50, (S, { t }) => {
  rolling(S, t, 0.04 + (t - 171.8) * 0.035, 2.0);
});

export const FX = {
  key: /llamas|^rece$|quiera|arde|ceiba|Tránsito|Rosalba|^ahogó|rebozo|^juró|^nada|^que$^|ollas|perros|cama|estera|perdóname|árbol|puerta|inútil|comida|moneda|mula|freno|^pie$/i,
  shakes: [[12.55, 0.9, 0.16], [47.9, 0.8, 0.09], [77.45, 0.6, 0.07], [124.8, 0.7, 0.12], [136.6, 0.8, 0.08], [166.1, 1.6, 0.1]],
  flashes: [[12.55, '255,190,110'], [46.1, '200,220,255'], [47.85, '210,230,255'], [166.15, '255,170,80']],
  sepia: [], endAt: 172.0, badge: 4.2, next: 'Sigue la parte 2',
};
