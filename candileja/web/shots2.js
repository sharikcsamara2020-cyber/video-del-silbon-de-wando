// Planos de "La Candileja", parte 2: el "no", el incendio, las cenizas, la puerta del cielo y la candela en el playón.
import * as THREE from 'three';
import { lerp, clamp, smooth } from './util.js';
import { hAt, shoreX, WATER_Y } from './caserio.js';
import { face, hand, hold, put, sm, lampAt, say, walk, sitFloor, sitSeat, tears, crowd, path, flames } from './shots1.js';
import { extras, CIELO } from './extras.js';

const PI = Math.PI;
export const shots = [];
const NIGHT = (l) => l === 'night' || l === 'moonless' || l === 'storm';
const add = (t0, light, camA, tgtA, camB, tgtB, fov, act) => shots.push([t0, 'caserio', light, camA, tgtA, camB, tgtB, fov, (S, a) => {
  const x = extras(S);
  if (!S.trim) { S.trim = true; S.scene.traverse((o) => { if (o.isPoints && o.material.color.getHex() === 0xcfff6a) o.material.size = 0.065; }); }
  S.casa.g.visible = t0 < 119;
  if (t0 >= 119) { S.pr.ruina.visible = true; S.pr.ruina.tick(a.t, 0); }
  S.casa.glow.color.set(NIGHT(light) ? 0xffb250 : light === 'dusk' ? 0xd88a3a : 0x241a12);
  act(S, a, x);
}]);
const show = (o, x, y, z, ry = 0, rx = 0, rz = 0) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const mid = (d) => hand(d, 0).add(hand(d, 1)).multiplyScalar(0.5);
const SHORE = (z, off = 0.8) => [shoreX(z) - off, z];

// ---------- el patio ----------
const DOORSTEP = [-6.9, 1.6], CASA_LOG = 0.24;
const T = [-7.2, 3.4], J = [-5.55, 4.15], E = [-5.8, 2.75], TABLE = [-5.35, 1.95];
const lampTable = (S, t, lit = true) => {
  show(S.pr.mesa, TABLE[0], 0, TABLE[1], 0.2);
  show(S.pr.lampara, TABLE[0], 0.65, TABLE[1]); S.pr.lampara.tick(t);
  if (lit) lampAt(S, TABLE[0] + 0.5, 1.5, TABLE[1] + 1.2, 6 + Math.sin(t * 17) * 0.8, 0xffa850);
};
const putH = (d, t, p, to, pose) => put(d, t, p[0], 0, p[1], face(p[0], p[1], to[0], to[1]), pose);

// ===== "nunca les dijo que no" =====
const standoff = (S, t, { tr = {}, jac = {}, elo = {}, bridle = 0, jp = J, ep = E } = {}) => {
  const d = S.c.tran; d.rebozo.visible = true;
  putH(d, t, T, J, { mood: -1, brow: -1, ...tr });
  putH(S.c.jac, t, jp, T, { brow: 1, mood: -1, armR: [-1.0 - bridle * 0.22, 0, 0.12], elbowR: -0.95 + bridle * 0.3, lean: 0.08 * bridle, ...jac });
  const h = hand(S.c.jac, 1); show(S.pr.freno, h.x, h.y - 0.06, h.z, S.c.jac.root.rotation.y);
  putH(S.c.elo, t, ep, T, { brow: 0.8, grin: true, ...elo });
  S.pr.pots.visible = true; S.breakPots.forEach((p) => (p.m.visible = true));
};
add(0, 'moonless', [5.5, 10, 21], [-6.5, 1.6, 1.5], [0.4, 5.6, 13], [-6.7, 1.2, 3.2], 46, (S, { t }) => {
  standoff(S, t); lampTable(S, t); S.horno.set(t, 1.5);
  S.fire.position.set(-9.9, 1.7, 4.4); S.fire.intensity = 16 + Math.sin(t * 17) * 3;
});
// recuerdos: le robaron, la gritaron
add(3.4, 'day', [0.8, 4.0, 12.5], [-6.4, 1.1, 3.2], [-0.4, 3.4, 11], [-6.4, 1.1, 3.4], 46, (S, { t }) => {
  putH(S.c.tran, t, DOORSTEP, [-2, 6], { mood: -1, brow: -1, nod: 0.2 });
  const a = walk(S.c.jac, t, [-6.6, 3.0], [-3.4, 6.0], 3.0, 6.0, { grin: true, armL: [-1.05, 0, 0.12], armR: [-1.05, 0, -0.12], elbowL: -0.55, elbowR: -0.55 });
  const m = mid(a); show(S.pr.coser, m.x, m.y - 0.02, m.z, a.root.rotation.y);
  const b = walk(S.c.elo, t, [-8.0, 3.6], [-4.6, 6.4], 3.0, 6.0, { grin: true, armR: [-0.7, 0, -0.1], elbowR: -1.2 });
  hold(S.pr.jug, b, 1, 0.02);
});
add(4.75, 'day', [-2.9, 2.7, 9.2], [-6.5, 1.2, 3.3], [-3.5, 2.4, 8.2], [-6.6, 1.2, 3.3], 46, (S, { t }) => {
  putH(S.c.tran, t, T, J, { mood: -1, brow: -1, nod: 0.4, lean: 0.14 });
  putH(S.c.jac, t, J, T, { brow: 1, mood: -1, talk: say(t, 4.8, 6.2), lean: 0.2, armR: [-1.5 - Math.sin(t * 11) * 0.12, 0, 0.08], elbowR: -0.15 });
  putH(S.c.elo, t, E, T, { brow: 1, mood: -1, talk: say(t, 5.0, 6.2), armL: [-2.2, 0, -0.5], elbowL: -0.6 });
});
add(6.3, 'moonless', [-3.2, 1.7, 8.8], [-7.0, 1.35, 3.3], [1.6, 10.5, 20], [-7.2, 2.0, 0.4], 46, (S, { t }) => {
  standoff(S, t, { tr: { brow: 0.2, nod: -0.05 } }); lampTable(S, t); S.horno.set(t, 1.5);
  S.fire.position.set(-9.9, 1.7, 4.4); S.fire.intensity = 14 + Math.sin(t * 17) * 3;
});

// ===== el "no" =====
add(11.7, 'moonless', [-6.0, 2.9, 10.6], [-6.4, 1.3, 3.5], [-6.6, 2.4, 9.0], [-6.6, 1.3, 3.5], 46, (S, { t }) => {
  const k = sm(t, 12.2, 13.6);
  standoff(S, t, { bridle: k, jp: [lerp(J[0], -6.15, k), lerp(J[1], 3.9, k)], tr: { fear: 0.25 * k, lean: -0.07 * k }, jac: { talk: say(t, 12.4, 14.2) } });
  lampTable(S, t);
});
add(14.6, 'moonless', [-7.0, 2.5, 8.9], [-6.75, 1.15, 3.5], [-7.2, 2.1, 7.6], [-6.85, 1.2, 3.5], 46, (S, { t }) => {
  const d = S.c.tran;
  standoff(S, t, { bridle: 1, jp: [-6.15, 3.9], tr: { fear: 0.3, lean: -0.06, nod: 0.12 - sm(t, 17.8, 18.6) * 0.18, armL: [-0.75, 0, 0.42], armR: [-0.75, 0, -0.42], elbowL: -1.55, elbowR: -1.55, talk: t > 18.0 && t < 18.3 ? 0.3 : 0 } });
  if (t > 16.2) tears(S, t, d);
  lampTable(S, t); lampAt(S, -5.6, 2.0, 5.4, 8, 0xff9a48);
});
add(19.6, 'moonless', [-4.8, 3.3, 11.4], [-6.4, 1.3, 3.4], [-5.6, 3.0, 10.2], [-6.6, 1.3, 3.4], 46, (S, { t }) => {
  const no = sm(t, 20.2, 20.55), back = sm(t, 20.5, 21.4);
  const d = S.c.tran;
  standoff(S, t, { bridle: 1 - back, jp: [-6.15 + back * 0.75, 3.9 + back * 0.3], tr: { brow: 0.6 * no, mood: -0.4, talk: t > 20.25 && t < 20.9 ? 0.9 : 0, nod: -0.14 * no, lean: 0.04, armL: [-0.3 - no * 1.1, 0, 0.2], armR: [-0.3, 0, -0.15], elbowL: -0.35 }, jac: { wide: t > 20.4, gasp: t > 20.4 && t < 22.6 }, elo: { grin: t < 20.4, wide: t > 20.4, mood: -0.6, brow: t > 20.4 ? -0.6 : 0.8 } });
  lampTable(S, t); lampAt(S, -6.0, 2.6, 5.6, 7 + no * 9, 0xff8a34);
  S.horno.set(t, 0.8 + no * 1.4);
});

// ===== se quedaron fríos y rompieron las ollas =====
add(23.0, 'moonless', [-8.8, 3.0, 10.4], [-6.2, 1.2, 3.5], [-8.2, 2.7, 9.2], [-6.2, 1.25, 3.5], 46, (S, { t }) => {
  const d = S.c.tran; d.rebozo.visible = true;
  putH(d, t, T, J, { brow: 0.3, mood: -0.6, nod: -0.1 });
  const go = sm(t, 24.6, 25.3);
  putH(S.c.jac, t, [-5.4, 4.2], T, { wide: go < 0.5, gasp: go < 0.5, mood: -1, brow: lerp(-0.8, 1, go), armR: [-0.2, 0, 0.14], elbowR: -0.3 });
  putH(S.c.elo, t, E, T, { wide: go < 0.5, gasp: go < 0.5, mood: -1, brow: lerp(-0.8, 1, go) });
  show(S.pr.freno, -5.0, 0.09, 4.7, 0.6, -PI / 2);
  lampTable(S, t);
});
const HITS = [26.45, 27.4, 28.25], SPOTS = [[-7.6, 5.6], [-6.6, 5.9], [-8.5, 6.2]];
function burst(g, at, u) {
  show(g, at[0], 0.36, at[1]);
  g.children.forEach((q) => { const d = q.userData, T0 = (d.up + Math.sqrt(d.up * d.up + 4 * 4.9 * 0.3)) / 9.8, e = Math.min(u, T0); q.position.set(Math.cos(d.a) * d.v * e, Math.max(-0.3 + d.rest * 0.4, d.up * e - 4.9 * e * e), Math.sin(d.a) * d.v * e); q.rotation.set(e * d.sp, e * d.sp * 0.7, 0); });
}
const broken = (S, t) => {
  S.pr.pots.visible = true; S.breakPots.forEach((p, i) => (p.m.visible = t < HITS[i]));
  [S.pr.shards, S.pr.shards2, S.pr.shards3].forEach((g, i) => { if (t >= HITS[i]) burst(g, SPOTS[i], t - HITS[i]); });
};
const smash = (t, hit) => { const up = sm(t, hit - 0.55, hit - 0.18), down = sm(t, hit - 0.16, hit); return { armL: [-2.8 * up + 2.2 * down, 0, -0.15], armR: [-2.8 * up + 2.2 * down, 0, 0.15], elbowL: -0.4, elbowR: -0.4, lean: -0.1 * up + 0.4 * down, crouch: 0.2 * down }; };
add(25.3, 'moonless', [-1.8, 4.6, 13.8], [-7.3, 0.9, 5.2], [-3.0, 3.6, 11.8], [-7.3, 0.9, 5.2], 46, (S, { t }) => {
  const d = S.c.tran; d.rebozo.visible = true;
  putH(d, t, [-8.0, 3.9], SPOTS[1], { brow: -1, mood: -1, talk: say(t, 25.6, 28.5), armL: [-1.3 - Math.sin(t * 9) * 0.3, 0, -0.3], armR: [-1.3 + Math.sin(t * 9) * 0.3, 0, 0.3], elbowL: -0.5, elbowR: -0.5 });
  const j3 = sm(t, 27.0, 27.8);
  putH(S.c.jac, t, [lerp(-7.0, -8.7, j3), lerp(4.8, 5.3, j3)], j3 < 0.5 ? SPOTS[0] : SPOTS[2], { brow: 1, mood: -1, ...smash(t, t < 26.9 ? HITS[0] : HITS[2]) });
  putH(S.c.elo, t, [-5.7, 5.3], SPOTS[1], { brow: 1, mood: -1, ...smash(t, HITS[1]) });
  broken(S, t);
  lampAt(S, -5.4, 2.6, 7.6, 9, 0xff9038); lampTable(S, t, false);
});
add(28.9, 'moonless', [-11.6, 5.4, 12.8], [-6.6, 0.8, 4.2], [-10.2, 4.4, 11.2], [-6.6, 0.9, 4.0], 46, (S, { t }) => {
  const d = S.c.tran; d.rebozo.visible = true;
  putH(d, t, [-8.2, 3.6], [-6, 5], { brow: -1, mood: -1, nod: 0.25, armL: [-0.9, 0, 0.45], armR: [-0.9, 0, -0.45], elbowL: -1.7, elbowR: -1.7 });
  const sh = Math.sin(t * 13) * 0.18;
  putH(S.c.elo, t, [-5.9, 5.0], [-5.0, 8], { brow: 1, mood: -1, nod: 0.3, armL: [-1.25 + sh, 0, 0.1], armR: [-1.25 + sh, 0, -0.1], elbowL: -0.6, elbowR: -0.6 });
  const m = mid(S.c.elo); show(S.pr.jug, m.x, m.y + 0.12, m.z, 0, PI, sh);
  walk(S.c.jac, t, [-8.7, 5.3], [-5.0, 3.2], 29.0, 31.8, { brow: 1, mood: -1, lean: 0.12, look: Math.sin(t * 4) * 0.5 });
  broken(S, 40);
  lampTable(S, t);
});

// ===== el rebozo =====
const DROP = [-6.0, 4.75];
add(32.3, 'moonless', [-5.4, 3.2, 10.6], [-6.4, 1.1, 3.6], [-6.0, 2.8, 9.2], [-6.5, 1.0, 3.8], 46, (S, { t }) => {
  const d = S.c.tran, grab = sm(t, 32.6, 33.1), pull = sm(t, 33.15, 33.7), toss = sm(t, 34.0, 34.5);
  d.rebozo.visible = t < 33.15;
  putH(d, t, T, pull > 0.5 ? DROP : E, { brow: -1, mood: -1, fear: t > 33.1 && t < 34.6 ? 0.5 : 0, lean: 0.1 * pull, talk: say(t, 33.2, 35.4), armL: t > 33.15 ? [-1.4, 0, -0.2] : undefined, armR: t > 33.15 ? [-1.4, 0, 0.2] : undefined, elbowL: -0.3, elbowR: -0.3 });
  const ep = [lerp(E[0], -6.55, grab) + pull * 0.55, lerp(E[1], 3.0, grab) + pull * 0.2];
  putH(S.c.elo, t, ep, toss > 0.1 ? DROP : T, { brow: 1, mood: -1, talk: say(t, 33.3, 34.4), armR: [-1.45 * grab + pull * 0.5 - toss * 1.2 * (1 - sm(t, 34.5, 35.0)), 0, 0.1], elbowR: -0.4 - pull * 0.5 + toss * 0.6, lean: 0.14 * toss });
  putH(S.c.jac, t, [-5.0, 4.0], T, { brow: 0.8, grin: true });
  const q = S.pr.reb;
  if (t >= 33.15 && t < 34.3) { const h = hand(S.c.elo, 1); show(q, h.x, h.y - 0.1, h.z, t * 0.6, 0.6); q.wave(t * 2, 0.07, 0.65); }
  else if (t >= 34.3) { const h = hand(S.c.elo, 1), k = sm(t, 34.3, 34.8); show(q, lerp(h.x, DROP[0], k), lerp(h.y - 0.1, 0.07, k), lerp(h.z, DROP[1], k), 0.7); q.wave(t * (1 - k), 0.06 * (1 - k) + 0.025, 0.1); }
  broken(S, 40); lampTable(S, t); lampAt(S, -5.2, 2.6, 6.8, 8, 0xff9038);
});
add(36.55, 'day', [6.8, 2.9, 7.6], [11.7, 1.1, -0.2], [8.0, 2.3, 5.6], [11.7, 1.2, -0.3], 46, (S, { t }) => {
  const d = S.c.ros, [x, z] = [11.7, -0.3];
  d.rebozo.visible = true;
  const turn = sm(t, 36.6, 38.4);
  put(d, t, x, hAt(x, z), z, lerp(face(x, z, 20, -4), face(x, z, 7.4, 6.6), turn), { mood: 1, brow: 0, armL: [-0.65, 0, 0.3], armR: [-0.65, 0, -0.3], elbowL: -1.5, elbowR: -1.5, tilt: 0.12 });
});
add(39.25, 'moonless', [-3.6, 2.1, 8.8], [-6.2, 0.85, 4.5], [-4.5, 1.7, 7.4], [-6.3, 0.95, 4.4], 46, (S, { t }) => {
  const d = S.c.tran, down = sm(t, 39.4, 40.4), up = sm(t, 41.2, 42.4);
  const p = [lerp(T[0], -6.45, down), lerp(T[1], 4.35, down)];
  putH(d, t, p, up > 0.5 ? [-4.5, 7] : DROP, { mood: -1, brow: -1, crouch: 0.55 * down * (1 - up * 0.45), lean: 0.34 * down - up * 0.24, nod: 0.2 + up * 0.12, shut: t > 42.6, armL: [-1.15 * down + up * 0.2, 0, 0.12 + up * 0.14], armR: [-1.15 * down + up * 0.2, 0, -0.12 - up * 0.14], elbowL: -0.35 - up * 0.65, elbowR: -0.35 - up * 0.65, tilt: up * 0.2 });
  if (t > 41.6) tears(S, t, d);
  const c = 0.55 * down * (1 - up * 0.45); if (d.skirtM) { d.skirtM.scale.set(1 + c * 0.3, 1 - c * 0.3, 0.86 + c * 1.5); d.skirtM.position.set(0, -0.33 + c * 0.16, c * 0.18); }
  const q = S.pr.reb;
  if (up <= 0.02) { show(q, DROP[0], 0.07, DROP[1], 0.7); q.wave(0, 0.025, 0.1); }
  else { const h = mid(d); show(q, lerp(DROP[0], h.x, up), lerp(0.07, h.y + 0.02, up), lerp(DROP[1], h.z, up), lerp(0.7, d.root.rotation.y, up)); q.wave(t * 0.25, 0.02, 0.75 * up); }
  putH(S.c.jac, t, [-4.7, 3.5], p, { brow: 1, mood: -0.5 }); putH(S.c.elo, t, [-5.5, 2.5], p, { brow: 0.9, grin: true });
  broken(S, 40); lampTable(S, t); lampAt(S, -5.0, 2.2, 6.6, 8, 0xff9a48);
});

// ===== la lámpara =====
add(44.7, 'moonless', [-0.8, 4.2, 12.8], [-6.6, 1.1, 3.2], [-1.8, 3.6, 11.2], [-6.6, 1.1, 3.0], 46, (S, { t }) => {
  const d = S.c.tran; d.rebozo.visible = true;
  const w = Math.sin(t * 8);
  putH(d, t, [-7.3, 3.3], [-5.6, 3.2], { brow: -1, mood: -1, talk: say(t, 44.9, 46.8), armL: [-1.9 - w * 0.35, 0, -0.55], armR: [-1.9 + w * 0.35, 0, 0.55], elbowL: -0.5, elbowR: -0.5 });
  const push = Math.sin(t * 6) * 0.2;
  putH(S.c.jac, t, [-5.3 + push, 3.8], [-6, 3.0], { brow: 1, mood: -1, talk: say(t, 45.4, 46.8), armL: [-1.45, 0, 0.1], armR: [-1.45 + w * 0.4, 0, -0.1], lean: 0.18 });
  putH(S.c.elo, t, [-5.9 - push * 0.6, 2.7], [-5.3, 3.8], { brow: 1, mood: -1, armL: [-1.45 - w * 0.4, 0, 0.1], armR: [-1.45, 0, -0.1], lean: 0.16 });
  broken(S, 40); lampTable(S, t);
});
add(47.0, 'moonless', [-6.6, 2.8, 9.0], [-6.1, 0.95, 2.4], [-6.0, 2.2, 7.6], [-5.8, 0.65, 2.3], 46, (S, { t }) => {
  const d = S.c.tran; d.rebozo.visible = true;
  const s = Math.sin(t * 9) * 0.12, hit = sm(t, 48.45, 48.75);
  putH(d, t, [-6.9 + s, 2.95], [-5.9, 2.7], { brow: -1, mood: -1, talk: say(t, 47.1, 49), armL: [-1.45, 0, 0.1], armR: [-1.45, 0, -0.1], elbowL: -0.3, elbowR: -0.3, lean: 0.1 });
  putH(S.c.elo, t, [-6.0 + s + hit * 0.3, 2.65 - hit * 0.4], [-6.9, 2.95], { brow: 1, mood: -1, lean: -0.1 - hit * 0.16, armL: [-1.4, 0, 0.1], armR: [-1.4, 0, -0.1], elbowL: -0.3, elbowR: -0.3, wide: t > 48.7, gasp: t > 49.3 });
  putH(S.c.jac, t, [-4.0, 4.3], TABLE, { brow: 0.4, wide: t > 48.8, gasp: t > 49.3 });
  const fall = sm(t, 48.65, 49.45);
  show(S.pr.mesa, TABLE[0], 0, TABLE[1], 0.2, 0, -0.24 * sm(t, 48.5, 48.75) * (1 - sm(t, 49.3, 49.8)));
  const L = S.pr.lampara;
  show(L, TABLE[0] + 0.62 * fall, lerp(0.65, 0.16, fall * fall), TABLE[1] + 0.5 * fall, 0, fall * 0.5, -1.75 * fall); L.tick(t);
  if (t < 49.45) lampAt(S, L.position.x + 0.3, L.position.y + 0.7, L.position.z + 0.7, 8, 0xffa850);
  else {
    const k = sm(t, 49.45, 50.4);
    S.fire.position.set(-4.7, 0.8, 2.8); S.fire.intensity = 8 + 26 * k;
    S.charco.visible = true; S.charco.k = k;
  }
});
add(50.3, 'moonless', [1.6, 4.6, 12.4], [-7.0, 2.2, 0.4], [5.0, 8.8, 19], [-7.2, 2.8, -0.2], 46, (S, { t }, x) => {
  const k = sm(t, 50.3, 53.1) * 0.34 + sm(t, 53.1, 53.9) * 0.66;
  x.fire.visible = true; x.fire.k = k; x.fire.door = 0.5;
  S.pr.humos.visible = true; S.pr.humos.tick(t, 'fire');
  S.fire.position.set(-6.4, 3.2, 3.4); S.fire.intensity = 14 + k * 56 + Math.sin(t * 17) * 6;
  lampTable(S, t, false); S.pr.lampara.visible = false;
  if (t > 53.6) crowd(S, t, [1, 2]);
});

// ===== salió ahogada en humo =====
const burning = (S, t, x, { k = 1, door = 1, win = 1 } = {}) => {
  x.fire.visible = true; x.fire.k = k; x.fire.door = door; x.fire.win = win;
  S.pr.humos.visible = true; S.pr.humos.tick(t, 'fire');
  S.fire.position.set(-5.6, 3.4, 4.6); S.fire.intensity = 48 + Math.sin(t * 17) * 7 + Math.sin(t * 29) * 4;
  S.casa.glow.color.set(0xff8a28).multiplyScalar(0.85 + 0.15 * Math.sin(t * 13));
};
add(56.45, 'moonless', [-3.4, 2.7, 9.6], [-6.8, 1.35, 1.8], [-3.9, 2.4, 8.4], [-6.6, 1.3, 2.2], 48, (S, { t }, x) => {
  burning(S, t, x, { door: 0.3 });
  const d = S.c.tran, cough = Math.max(0, Math.sin(t * 6.5)) ** 2;
  walk(d, t, [-7.15, 0.75], [-6.5, 3.4], 56.7, 59.0, { mood: -1, brow: -1, lean: 0.3 + cough * 0.16, nod: 0.2 + cough * 0.2, shut: cough > 0.5, gasp: cough > 0.4, armL: [-1.5, 0, 0.55], armR: [-0.5, 0, 0.2], elbowL: -1.9, stride: 0.22 });
});
add(59.25, 'moonless', [-4.0, 3.0, 10.0], [-7.4, 1.55, 1.8], [-5.6, 2.4, 7.4], [-8.0, 1.5, 1.7], 46, (S, { t }, x) => {
  burning(S, t, x, { door: 0.6, win: t > 60.2 ? 0 : 1 }); S.casa.hinge.rotation.y = 0;
  S.pr.sombras.visible = t > 60.2; S.pr.sombras.tick(t);
  const d = S.c.tran, turn = sm(t, 59.5, 60.3), grip = sm(t, 61.4, 62.0);
  put(d, t, -6.2, 0, 3.6, lerp(face(-6.2, 3.6, -3.7, 7), face(-6.2, 3.6, -8.3, 1.4), turn), { fear: turn > 0.5 ? 1 : 0, mood: -1, brow: -1, armL: [-2.2 * grip, 0, 0.35 * grip], armR: [-2.2 * grip, 0, -0.35 * grip], elbowL: -1.9 * grip, elbowR: -1.9 * grip });
});
add(63.9, 'moonless', [-4.6, 2.2, 7.4], [-6.95, 1.25, 1.3], [-5.3, 1.9, 6.0], [-6.95, 1.25, 1.2], 48, (S, { t }, x) => {
  burning(S, t, x, { door: 0.45 });
  S.casa.hinge.rotation.y = -0.03 * Math.max(0, Math.sin(t * 17));
  const d = S.c.tran, yank = Math.sin(t * 9.5);
  putH(d, t, [-6.7 + yank * 0.04, 2.15 + yank * 0.1], [-6.97, 1.15], { mood: -1, brow: -1, talk: say(t, 64.3, 68), lean: 0.12 - yank * 0.14, armL: [-1.35, 0, 0.18], armR: [-1.35, 0, -0.18], elbowL: -0.35 - Math.max(0, yank) * 0.5, elbowR: -0.35 - Math.max(0, yank) * 0.5 });
  show(S.pr.log, -6.95, 0.95, 1.45, CASA_LOG, 0, PI / 2 - 0.3);
});
// ===== don Isidro la detiene =====
add(68.25, 'moonless', [1.8, 4.6, 13.2], [-6.4, 1.4, 2.4], [0.2, 3.8, 11.2], [-6.4, 1.4, 2.6], 46, (S, { t }, x) => {
  burning(S, t, x); S.casa.hinge.rotation.y = 0;
  const run = sm(t, 68.25, 69.4);
  const d = S.c.tran; d.rebozo.visible = false;
  putH(d, t, [-6.6, 2.7], [-7.0, 1.0], { mood: -1, brow: -1, lean: 0.16, armL: [-1.4, 0, 0.1], armR: [-0.5, 0, 0.3], look: run * -0.5 });
  const ip = [lerp(-2.6, -5.75, run), lerp(5.4, 3.3, run)];
  put(S.c.isi, t, ip[0], 0, ip[1], face(ip[0], ip[1], -6.6, 2.7), { mood: -1, brow: -1, talk: say(t, 68.4, 70.6), lean: 0.1, armL: [-1.45 * run, 0, 0.2], armR: [-1.3 * run, 0, -0.1], elbowL: -0.3, elbowR: -0.4, ...(run < 1 ? { walk: run * 22 } : {}) });
  [[0, -2.2, 3.4], [3, -3.0, 1.0], [2, -10.0, 6.4], [5, -4.2, 6.8]].forEach(([i, vx, vz]) => put(S.c.vill[i], t, vx, 0, vz, face(vx, vz, -7, 1), { fear: i % 2 ? 0.6 : 0, mood: -1, brow: -1 }));
});
add(71.2, 'moonless', [-2.4, 3.0, 9.8], [-6.7, 1.3, 2.2], [-3.4, 2.5, 8.4], [-6.9, 1.3, 1.8], 46, (S, { t }, x) => {
  burning(S, t, x, { door: 0.8 });
  S.casa.hinge.rotation.y = -1.9 * sm(t, 72.2, 72.6);
  const d = S.c.tran; d.rebozo.visible = true;
  walk(d, t, [-6.6, 2.7], [-6.98, 0.95], 72.0, 74.3, { mood: -1, brow: 0.6, lean: 0.14 });
  const reach = sm(t, 71.6, 72.3);
  putH(S.c.isi, t, [-5.75, 3.3], [-6.9, 1.5], { mood: -1, brow: -1, gasp: t > 72, wide: true, lean: 0.14 * reach, armL: [-1.5, 0, 0.1], armR: [-1.2 - reach * 0.3, 0, -0.1], elbowL: -0.15 });
  show(S.pr.log, -5.7, 0.14, 1.9, 0.5, 0, PI / 2);
});
add(74.35, 'moonless', [-5.0, 1.9, 7.0], [-6.95, 1.25, 1.3], [-5.6, 1.7, 5.8], [-6.95, 1.3, 1.2], 48, (S, { t }, x) => {
  const fade = sm(t, 77.6, 79.4);
  burning(S, t, x, { door: 1 });
  const d = S.c.tran; d.rebozo.visible = true;
  const turn = sm(t, 74.4, 75.3) * (1 - sm(t, 76.8, 77.6));
  put(d, t, -6.98, 0.02, 1.25 - fade * 0.7, lerp(PI + 0.24, 0.3, turn), { mood: 0.6, brow: -0.6, talk: say(t, 74.6, 77.3), armL: [-0.75, 0, 0.42], armR: [-0.75, 0, -0.42], elbowL: -1.55, elbowR: -1.55, tilt: 0.08 });
});

// ===== el techo se vino abajo =====
add(79.55, 'moonless', [3.6, 7.4, 16.4], [-7.4, 2.4, 0], [1.8, 6.2, 13.6], [-7.4, 1.9, 0.2], 46, (S, { t }, x) => {
  const fall = sm(t, 80.35, 81.15);
  if (t < 80.35) burning(S, t, x);
  else {
    S.casa.g.visible = false;
    S.pr.ruina.visible = true; S.pr.ruina.tick(t);
    S.pr.techo.visible = true; S.pr.techo.tick(fall);
    x.fire.visible = true; x.fire.k = lerp(1, 0.62, sm(t, 81.0, 83.3)); x.fire.door = 0;
    S.pr.humos.visible = true; S.pr.humos.tick(t, 'fire');
    S.fire.position.set(-6.0, 2.4, 3.6); S.fire.intensity = 55 - 22 * sm(t, 81, 83.3) + (t < 81.5 ? 30 : 0);
  }
  [[0, -2.2, 3.4], [3, -3.0, 1.0], [2, -10.6, 6.4], [5, -4.2, 6.8]].forEach(([i, vx, vz]) => put(S.c.vill[i], t, vx, 0, vz, face(vx, vz, -7, 0), { fear: t > 80.4 ? 0.7 : 0, mood: -1, brow: -1 }));
  putH(S.c.isi, t, [-4.9, 4.4], [-7.4, 0], { mood: -1, brow: -1, armL: [-2.0 * sm(t, 80.5, 81), 0, 0.3], elbowL: -1.6 });
});
const MOURN = [[0, -3.6, 3.8], [3, -3.4, 1.2], [2, -10.8, 5.2], [5, -10.4, 8.0], [4, -9.4, 6.8]];
const aftermath = (S, t) => {
  S.casa.g.visible = false;
  S.pr.ruina.visible = true; S.pr.ruina.tick(t, 0.3);
  S.pr.humos.visible = true; S.pr.humos.tick(t, 'ruin');
  S.pr.cenizas.visible = true;
  const q = S.pr.reb; show(q, -6.95, 0.1, 4.0, 0.25); q.wave(t * 0.5, 0.018);
  MOURN.forEach(([i, x, z]) => put(S.c.vill[i], t, x, 0, z, face(x, z, -7, 2.8), { mood: -1, brow: -1, nod: 0.3, shut: i === 4 }));
};
add(83.35, 'dawn', [9, 10, 23], [-7, 1.0, 1], [2.6, 6.0, 15], [-7, 0.8, 2.2], 46, (S, { t }) => {
  aftermath(S, t);
  putH(S.c.isi, t, [-5.0, 4.6], [-7, 3], { mood: -1, brow: -1, nod: 0.28 });
});
add(87.15, 'dawn', [-3.4, 3.8, 9.4], [-6.9, 0.3, 3.2], [-4.6, 3.0, 7.8], [-6.95, 0.25, 3.4], 46, (S, { t }) => {
  aftermath(S, t);
  const d = S.c.isi, k = sm(t, 88.0, 89.4);
  putH(d, t, [-5.35, 4.35], [-6.95, 3.4], { mood: -1, brow: -1, crouch: 0.5 * k, lean: 0.3 * k, nod: 0.25, armR: [-1.0 * k, 0, 0.1], armL: [-0.4 * k, 0, 0.3], elbowR: -0.3 });
});

// ===== las tres luces =====
function tinyLights(S, t, posOf, k = 1) { const g = S.pr.luces; g.visible = true; g.list.forEach((q, i) => { const p = posOf(i); q.position.set(p[0], p[1], p[2]); q.scale.setScalar(k); q.userData.h.material.opacity = 0.8 + Math.sin(t * 9 + i * 2) * 0.18; }); }
const ASH = [[-6.95, 0.25, 3.05], [-7.95, 0.25, 2.75], [-6.0, 0.25, 2.7]];
const rise = (t, i) => { const u = sm(t, 94.9 + i * 0.35, 97.0 + i * 0.3); return [ASH[i][0] + Math.sin(t * 2.4 + i * 2) * 0.35 * u, ASH[i][1] + u * (1.8 + (i ? 0 : 0.6)), ASH[i][2] + Math.cos(t * 2.1 + i) * 0.3 * u]; };
add(91.95, 'dawn', [5.4, 2.9, 6.0], [12.2, 1.1, 2.1], [6.6, 2.5, 4.8], [12.2, 1.2, 2.1], 46, (S, { t }) => {
  aftermath(S, t);
  put(S.c.isi, t, 11.4, hAt(11.4, 2.4), 2.4, face(11.4, 2.4, -7, 2.8), { mood: -1, brow: -1, wide: t > 93.8, armL: [-1.9 * sm(t, 93.6, 94.3), 0, 0.3], elbowL: -1.9 });
});
add(94.75, 'dawn', [-2.4, 3.2, 10.4], [-6.9, 1.3, 2.8], [-3.2, 3.0, 9.2], [-6.9, 1.7, 2.8], 46, (S, { t }) => {
  aftermath(S, t);
  tinyLights(S, t, (i) => rise(t, i));
  S.fire.position.set(-6.9, 2.4, 3.4); S.fire.intensity = 14 * sm(t, 95, 96.5);
});
const CEIBA = [-2.6, -18];
add(97.1, 'dawn', [4.6, 7.0, 0.6], [-2.6, 5.0, -18], [8.0, 10, 5], [-12, 5.5, -30], 46, (S, { t }) => {
  aftermath(S, t);
  const go = sm(t, 99.1, 100.7);
  tinyLights(S, t, (i) => {
    const a = -1.2 + (t - 97.1) * 2.9 - i * 0.75, R = 5.2;
    const x = CEIBA[0] + Math.cos(a) * R, z = CEIBA[1] + Math.sin(a) * R, y = 4.6 + Math.sin(t * 3 + i * 2) * 0.6 + i * 0.3;
    return [lerp(x, -30 - i * 2, go), lerp(y, 13 + i, go), lerp(z, -46 - i, go)];
  }, 2.1);
});

// ===== las puertas del cielo =====
const [HX, HY, HZ] = CIELO;
const sky = (S, t, o) => { S.pr.cielo.visible = true; S.pr.cielo.tick(t, o); lampAt(S, HX + 0.8, HY + 2.6, HZ - 2.5, 6 + (o.glow || 1) * 4, 0xffd890); };
const soul = (S, t, z, ry, pose = {}) => { const d = S.c.tran; d.rebozo.visible = true; put(d, t, HX, HY, z, ry, { mood: -0.6, brow: -0.6, ...pose }); return d; };
add(102.45, 'dawn', [3.6, 124.0, -14.0], [0, 122.0, -32], [2.4, 123.2, -19.5], [0, 122.0, -34], 48, (S, { t }) => {
  sky(S, t, { glow: 0.8 });
  const u = sm(t, 102.45, 106.2);
  soul(S, t, lerp(-24.5, -31, u), PI, u < 1 ? { walk: u * 26, stride: 0.26 } : {});
});
add(106.5, 'dawn', [3.4, 122.1, -34.2], [0, 121.3, -30.6], [2.8, 122.0, -33.8], [0, 121.4, -30.8], 48, (S, { t }) => {
  const k = sm(t, 107.2, 108.9);
  sky(S, t, { open: k, glow: 0.8 + k * 0.5 });
  soul(S, t, -31, PI - 0.5 * 0, { nod: -0.2 * k, wide: t > 108.4, armL: [-0.75, 0, 0.42], armR: [-0.75, 0, -0.42], elbowL: -1.55, elbowR: -1.55 });
});
add(108.85, 'dawn', [-7.0, 123.0, -24.5], [0, 122.4, -33.5], [-5.6, 122.3, -25.6], [0, 122.0, -33], 48, (S, { t }) => {
  sky(S, t, { open: 1, glow: 1.2 + Math.sin(t * 3) * 0.12 });
  soul(S, t, -31, PI, { nod: -0.22 });
  const a = sm(t, 109.4, 110.4);
  if (a > 0) { put(S.c.jn, t, -1.15, HY - 0.9 * (1 - a), -32.4, 0.35, { mood: 0.8 }); put(S.c.en, t, 1.15, HY - 0.9 * (1 - a), -32.6, -0.35, { mood: 0.8 }); }
});
add(115.05, 'dawn', [3.0, 121.9, -34.0], [0, 121.15, -30.9], [2.4, 121.7, -33.3], [0, 121.2, -30.9], 46, (S, { t, talk }) => {
  sky(S, t, { open: 1, glow: 0.9 });
  const d = soul(S, t, -31, PI, { talk: talk(115.1, 117.0), mood: -0.8, brow: -1, nod: -0.1, armL: [-0.85, 0, 0.45], armR: [-0.85, 0, -0.45], elbowL: -1.7, elbowR: -1.7 });
  if (t > 115.4) tears(S, t, d);
});
add(117.3, 'dawn', [1.8, 123.2, -21], [0, 123, -36], [1.2, 123.8, -18.5], [0, 123.4, -36], 48, (S, { t }) => {
  sky(S, t, { open: 1, glow: 1.3 + sm(t, 117.4, 118) * 0.6 });
  const k = sm(t, 117.5, 118.4);
  soul(S, t, -31, PI, { crouch: 0.4 * k, lean: 0.25 * k, nod: 0.3 * k, shut: true });
});
// cae a la tierra hecha candela
const FALL_A = [0, 121.2, -31], FALL_B = [13.6, 1.6, -5];
add(119.45, 'night', [9.5, 126, -14], FALL_A, [1.0, 10.5, 16], FALL_B, 50, (S, { t, u }) => {
  const e = u * 0.55 + smooth(u) * 0.45;
  const p = [lerp(FALL_A[0], FALL_B[0], e), lerp(FALL_A[1], FALL_B[1], e) - 1.6, lerp(FALL_A[2], FALL_B[2], e)];
  if (t < 121.4) { S.pr.cielo.visible = true; S.pr.cielo.tick(t, { open: 1, glow: 0.5 }); }
  flames(S, t, p, 1.2 + sm(t, 119.5, 121) * 0.5, { ground: e > 0.9 ? WATER_Y : -30, cry: 1.3 });
  S.cand.floor.visible = e > 0.92;
});

// ===== la candela en el playón =====
const roll = (z) => { const x = shoreX(z) - 0.5 + Math.sin(z * 0.7) * 0.5; return [x, Math.max(hAt(x, z), WATER_Y) + 0.2 + Math.abs(Math.sin(z * 2.1)) * 0.4, z]; };
add(126.65, 'night', [0.5, 10.5, 24], [13, 1.0, -6], [4.0, 6.2, 17], [13, 1.4, -3], 46, (S, { t }) => {
  const z = lerp(-24, 0, sm(t, 126.6, 132.4) * 0.5 + clamp((t - 126.6) / 5.8) * 0.5);
  flames(S, t, roll(z), 1.5, { ground: hAt(roll(z)[0], z) });
});
const HERE = [12.4, 0.15, 0];
add(132.15, 'night', [6.6, 3.0, 9.4], [12.4, 1.9, 0], [7.6, 2.6, 7.4], [12.4, 1.9, 0], 46, (S, { t }) => {
  flames(S, t, [HERE[0], HERE[1] + Math.sin(t * 2.6) * 0.12, HERE[2]], 1.15, { ground: hAt(12.4, 0), cry: 1.4 });
});
add(134.65, 'night', [4.4, 3.4, 12.4], [12.4, 1.9, 0], [5.4, 3.0, 11], [12.4, 1.9, 0], 46, (S, { t }) => {
  const k = sm(t, 135.6, 136.2), w = Math.sin((t - 135.6) * 4.6) * k;
  flames(S, t, [HERE[0], HERE[1], HERE[2] - w * 0.55], 1.1, { ground: hAt(12.4, 0), cry: 1.4, spread: 1 + k * 0.45 + Math.abs(w) * 0.45 });
});

// ===== persigue a los borrachos y a los hijos =====
add(140.15, 'night', [4.6, 3.4, 15.5], [-0.4, 1.3, 5.0], [4.0, 3.1, 14], [-0.2, 1.3, 5.6], 48, (S, { t }) => {
  const u = clamp((t - 140.0) / 2.2);
  const x = lerp(-1.2, 0.4, u) + Math.sin(t * 4.2) * 0.3, z = lerp(5.0, 8.6, u);
  const d = S.c.vec;
  put(d, t, x, 0, z, face(-1.2, 5, 0.4, 8.6) + Math.sin(t * 3) * 0.3, { walk: (t - 140) * 6.5, fear: t > 140.8 ? 0.8 : 0, lean: Math.sin(t * 4.2) * 0.12 + 0.1, sway: Math.sin(t * 4.2) * 0.18, armR: [-0.9, 0, 0.4], elbowR: -1.2 });
  hold(S.pr.bottles[0], d, 1, 0.06);
  flames(S, t, [lerp(-2.6, -0.9, u), 0.3, lerp(0.4, 4.6, u)], 0.95);
});
add(141.75, 'night', [7.0, 3.2, 14.6], [1.6, 1.3, 5.6], [6.2, 2.9, 13.2], [1.6, 1.35, 5.6], 48, (S, { t }) => {
  const shut = sm(t, 143.3, 143.9);
  put(S.c.vill[3], t, 2.6, 0, 6.6, face(2.6, 6.6, 0.8, 6.6), { brow: 1, mood: -1, talk: shut < 0.5 ? say(t, 141.8, 143.4) : 0, lean: 0.18 * (1 - shut), fear: shut > 0.6 ? 0.8 : 0, armR: shut < 0.5 ? [-1.5 - Math.sin(t * 11) * 0.12, 0, 0.08] : [-2.0, 0, 0.5], elbowR: -0.3, look: shut * 1.0 });
  put(S.c.vill[4], t, 0.8, 0, 6.6, face(0.8, 6.6, 2.6, 6.6), { mood: -1, brow: -1, nod: 0.25 - shut * 0.3, fear: shut * 0.7, armL: [-0.85, 0, 0.45], armR: [-0.85, 0, -0.45], elbowL: -1.6, elbowR: -1.6 });
  if (t > 142.9) flames(S, t, [3.0, 0.3, 1.4], 0.4 + 0.75 * sm(t, 142.9, 143.8), { power: sm(t, 142.9, 143.4) });
});
add(144.4, 'night', [4.6, 3.3, 10.4], [11.4, 1.7, 0.6], [7.4, 2.5, 6.0], [12.0, 2.0, -0.2], 48, (S, { t }) => {
  const [x, z] = [10.75, 2.85], k = sm(t, 145.0, 145.8);
  flames(S, t, [12.6, 0.2, -0.6], 1.2, { ground: hAt(12.6, -0.6), cry: 1.3 });
  put(S.c.tes, t, x, hAt(x, z), z, face(x, z, 12.6, -0.6), { crouch: 0.4 * k, lean: -0.14 * k, fear: k > 0.4 ? 1 : 0, armL: [-1.5 * k, 0, 0.3], armR: [-1.5 * k, 0, -0.3], elbowL: -1.2, elbowR: -1.2 });
});
// ===== la llama, le reza =====
add(150.6, 'night', [3.8, 4.0, 14.6], [13.0, 1.2, -0.6], [4.8, 3.6, 13.2], [13.0, 1.3, -0.6], 48, (S, { t }) => {
  const d = S.c.vill[5], [x, z] = [10.8, 4.6], w = Math.sin(t * 9);
  put(d, t, x, hAt(x, z), z, face(x, z, 17, -8), { talk: say(t, 150.7, 152), mood: 0.4, armR: [-2.6, 0, 0.35 + w * 0.3], elbowR: -0.4, armL: [-0.9, 0, -0.1], elbowL: -1.7 });
  const u = sm(t, 150.9, 152.5);
  flames(S, t, [lerp(19, 15, u), 0.1, lerp(-13, -5, u)], 1.2, { ground: WATER_Y });
});
add(152.45, 'night', [5.0, 3.2, 11.4], [12.6, 1.2, -1.0], [6.2, 2.7, 9.8], [12.0, 1.3, 0.2], 48, (S, { t }) => {
  const [x, z] = [11.0, 2.4];
  const d = sitFloor(S.c.vill[4], t, x, z, face(x, z, 18, -10), { mood: -1, brow: -1, shut: t < 154.0, fear: t > 154.0 ? 1 : 0, nod: t < 154 ? 0.3 : -0.1, talk: t < 154 ? say(t, 152.6, 154) : 0, armL: [-1.15, 0, 0.34], armR: [-1.15, 0, -0.34], elbowL: -1.3, elbowR: -1.3 });
  const u = sm(t, 153.1, 154.9);
  flames(S, t, [lerp(18, 12.4, u * u), 0.15, lerp(-13, 0.4, u * u)], 1.0 + u * 0.3, { ground: hAt(14, -3), path: (k) => [lerp(18, 12.4, k * k), 0.15, lerp(-13, 0.4, k * k)], u });
});
add(155.1, 'night', [6, 17, 38], [-2, 1.0, -7], [3, 12, 27], [-3, 1.0, -9], 48, (S, { t }) => {
  const u = 0.28 + sm(t, 155.1, 161.2) * 0.3;
  const p = path(u); flames(S, t, p, 1.6, { path, u, ground: hAt(p[0], p[2]) });
  [[1, [1.0, -3.0], [5.0, -8.6], 155.4, 157.4], [6, [-3.4, -5.0], [-6.6, 0.6], 155.6, 158.2], [2, [2.6, -1.0], [5.2, -8.4], 155.9, 158.4]].forEach(([i, a, b, t0, t1]) => { if (t < t1) walk(S.c.vill[i], t, a, b, t0, t1, { fear: 0.5, lean: 0.22 }); });
  S.casa.hinge.rotation.y = -1.9 * (1 - sm(t, 158.3, 158.9));
});

// ===== Nicanor =====
const HOME_N = [-12.2, 10.5], HOME_E = [-13.3, 9.4];
add(161.2, 'dusk', [-6.4, 4.2, 3.6], [-12.75, 1.2, 9.95], [-7.9, 3.0, 5.1], [-12.8, 1.3, 9.95], 46, (S, { t }) => {
  const up = sm(t, 164.1, 164.6), duck = sm(t, 164.4, 164.9);
  putH(S.c.nic, t, HOME_N, HOME_E, { brow: 1, mood: -1, talk: say(t, 162.0, 164.4), lean: 0.1 * up, armR: up > 0 ? [-2.7 * up, 0, 0.35 * up] : [-0.9, 0, 0.1], elbowR: up > 0 ? -0.5 : -1.0 });
  putH(S.c.elv, t, HOME_E, HOME_N, { mood: -1, brow: -1, fear: duck > 0.5 ? 0.7 : 0, lean: -0.14 * duck, crouch: 0.22 * duck, armL: [-2.0 * duck, 0, 0.5 * duck], armR: [-1.5 * duck, 0, -0.5 * duck], elbowL: -1.3, elbowR: -1.3 });
});
const walker = (S, t, z, pose) => { const x = 11.9; put(S.c.nic, t, x, hAt(x, z), z, pose.ry ?? PI, pose); return [x, z]; };
add(166.0, 'moonless', [4.6, 4.8, 0.0], [11.8, 1.2, 9], [6.0, 3.6, -1.6], [11.8, 1.2, 7.2], 46, (S, { t }) => {
  const z = lerp(13, 8.2, clamp((t - 165.9) / 2.6));
  walker(S, t, z, { walk: (13 - z) * 5, mood: 0.2, sway: Math.sin(t * 3) * 0.09, lean: 0.06 });
});
add(168.45, 'moonless', [9.4, 2.7, 0.4], [11.8, 1.6, 8.6], [8.2, 5.4, -4.2], [12.0, 1.8, 11], 48, (S, { t }) => {
  const z = lerp(8.2, 6.4, sm(t, 168.45, 169.4));
  const stop = t > 169.4, turn = sm(t, 170.2, 171.2);
  walker(S, t, z, { ...(stop ? {} : { walk: (13 - z) * 5 }), look: turn * 1.15, wide: t > 170.2, fear: t > 171.2 ? 1 : 0, mood: -0.4, ry: PI - sm(t, 172.5, 174) * 2.4 });
  if (t > 170.0) {
    const k = sm(t, 170.0, 171.6), u = sm(t, 171.6, 177.5);
    const fz = lerp(16.5, 11, u), fx = 12.4;
    flames(S, t, [fx, hAt(fx, fz) + 0.2, fz], 0.35 + k * 0.9 + u * 0.4, { power: k, cry: 1.4, ground: hAt(fx, fz) });
  }
});

export const FX = {
  key: /^No$|robaron|gritaron|vida|freno|ollas|plata|rebozo|^hija$|niña|lámpara|candela|techo|humo|Abuela|trabado|solos|ceniza|quemadura|luces|monte|cielo|enseñaras|quise|corregirlos|tierra|llamas|llorando|borrachos|madre|caras|llama|reza|doce|Nicanor|mamá|llanto|vieja/i,
  shakes: [[20.3, 0.5, 0.06], [26.45, 0.35, 0.06], [27.4, 0.35, 0.06], [28.25, 0.35, 0.06], [49.45, 0.4, 0.05], [53.3, 1.0, 0.13], [80.9, 1.4, 0.2], [117.6, 0.8, 0.05], [171.0, 0.8, 0.08]],
  flashes: [[20.3, '200,220,255'], [53.3, '255,160,60'], [80.9, '255,150,60'], [117.6, '255,240,200'], [171.2, '255,170,80']],
  sepia: [[3.4, 6.3], [36.55, 39.25]], endAt: 172.6, badge: 3.3, next: 'Sigue la parte 3',
};
