// Planos de "La Candileja", parte 3: Nicanor, la vela de doña Elvira y el perdón.
// Los tiempos salen de la narración (data/p3.json): cada plano empieza en una palabra.
import * as THREE from 'three';
import { lerp, clamp, smooth } from './util.js';
import { hAt, shoreX, riverX, riverHW, WATER_Y } from './caserio.js';
import { face, hand, hold, put, sm, lampAt, say, walk, sitFloor, sitSeat, tears, path, flames } from './shots1.js';
import { extras3 } from './extras.js';

const PI = Math.PI;
const TL = await (await fetch('/data/p3.json')).json();
const norm = (w) => w.toLowerCase().replace(/[^a-záéíóúüñ]/g, '');
// W(tramo, 'palabra', n): instante en que empieza a decirse
const W = (i, w, n = 0) => {
  const l = TL.words[i].filter((x) => norm(x.w) === norm(w));
  if (!l[n]) throw new Error(`no está "${w}" en el tramo ${i}`);
  return l[n].s;
};
const SEG = (i) => TL.segs[i - 1].start, FIN = (i) => TL.segs[i - 1].end;
const talking = (t, i, a, b) => { const x = W(i, a), y = b ? W(i, b) : FIN(i); return say(t, x, y); };

export const shots = [];
const NIGHT = (l) => l === 'night' || l === 'moonless' || l === 'storm';
const add = (t0, light, camA, tgtA, camB, tgtB, fov, act) => shots.push([t0, 'caserio', light, camA, tgtA, camB, tgtB, fov, (S, a) => {
  extras3(S);
  S.casa.g.visible = false; S.pr.ruina.visible = true; S.pr.ruina.tick(a.t, 0);
  S.casa.glow.color.set(0x241a12);
  act(S, { ...a, e: a.u * 0.55 + smooth(a.u) * 0.45 });
}]);
const show = (o, x, y, z, ry = 0, rx = 0, rz = 0) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const mid = (d) => hand(d, 0).add(hand(d, 1)).multiplyScalar(0.5);
const putH = (d, t, p, to, pose) => put(d, t, p[0], hAt(p[0], p[1]), p[1], face(p[0], p[1], to[0], to[1]), pose);
const beach = (z, off = 2.2) => [shoreX(z) - off, z];
const gy = (p) => hAt(p[0], p[1]);
const candel = (S, t, p, s, opt = {}) => flames(S, t, [p[0], p[1], p[2]], s, { cry: 1.3, ground: Math.max(hAt(p[0], p[2]), WATER_Y), ...opt });
const nic = (S) => S.c.nic, elv = (S) => S.c.elv;
const bottle = (S, d) => hold(S.pr.bottles[0], d, 1, 0.06);

// ----- la casa de doña Elvira -----
const PUERTA = [-13.35, 9.45], SILLA = [-13.45, 8.55], FUERA = [-11.7, 10.0], LEJOS = [-10.9, 11.6];
const candle = (S, t, x, z, k = 1) => {
  const c = S.pr.candle; show(c, x, 0.66, z); c.scale.set(1.5, Math.max(0.12, 1.5 * k), 1.5);
  c.flame.scale.set(1, (0.9 + Math.sin(t * 17) * 0.12) / Math.max(0.12, k), 1);
  lampAt(S, x + 0.7, 1.45, z + 0.7, 5 + Math.sin(t * 19) * 0.7, 0xffb060);
};
const mesita = (S, x, z) => show(S.pr.mesa, x, 0, z, 0.3);

// ===== 1. el gancho: va a querer rezar =====
const REZO = beach(1.0, 2.6);
const kneel = (d, t, p, to, pose = {}) => { const s = d.root.scale.y; d.at(p[0], hAt(p[0], p[1]) - 0.05 * s, p[1], face(p[0], p[1], to[0], to[1])); d.pose(t, { ...pose, sit: true, armL: [-0.95, 0, 0.42], armR: [-0.95, 0, -0.42], elbowL: -1.6, elbowR: -1.6 }); d.legs.forEach((l, i) => { l.up.rotation.set(0.05, 0, (i ? 1 : -1) * 0.05); l.kn.rotation.set(1.65, 0, 0); l.foot.rotation.set(0.4, 0, 0); }); if (d.skirtM) { d.skirtM.scale.set(1.1, 0.62, 1.25); d.skirtM.position.set(0, -0.21, 0.04); } return d; };
add(0, 'moonless', [0.5, 11, 17], [13, 1.0, 0], [5.0, 4.2, 9.5], [13.4, 1.6, 0], 46, (S, { t, e }) => {
  kneel(nic(S), t, REZO, [24, -2], { fear: 1, shut: t > W(1, 'rezar'), talk: say(t, W(1, 'rezar'), FIN(1)), nod: -0.1 });
  const k = sm(t, 0, FIN(1) - 0.5);
  candel(S, t, [lerp(27, 14.2, k), 0.2, lerp(-9, 0.2, k)], 1.0 + k * 0.6);
});
add(W(1, 'Todo'), 'night', [3, 15, 32], [-4, 1.0, -4], [2, 12, 26], [-4, 1.0, -5], 48, (S, { t }) => {
  [[0, [1.0, -3.0]], [1, [3.4, 1.4]], [3, [-3.0, 1.6]], [5, [-4.0, 7.0]], [6, [6.6, 4.4]]].forEach(([i, p]) => kneel(S.c.vill[i], t, p, [13, 0], { shut: true, mood: -1 }));
  const p = path(0.45 + sm(t, W(1, 'Todo'), W(1, 'Y')) * 0.14); candel(S, t, p, 1.7);
});
add(W(1, 'Y'), 'moonless', [6.6, 2.4, 6.2], [12.6, 1.7, 0.4], [7.6, 2.1, 4.8], [13.0, 2.2, 0.2], 48, (S, { t }) => {
  kneel(nic(S), t, REZO, [15, -0.5], { fear: 1, wide: t > W(1, 'error'), talk: say(t, W(1, 'Y'), W(1, 'error')), lean: -0.2 * sm(t, W(1, 'error'), W(1, 'cometer')) });
  candel(S, t, [lerp(15.2, 13.8, sm(t, W(1, 'Y'), FIN(1))), 0.25, -0.6], 1.45);
});

// ===== 2. quién era Nicanor =====
add(SEG(2), 'dusk', [-3.5, 6.0, 3.5], [4.2, 1.1, -8.0], [0.0, 4.0, -1.0], [4.4, 1.2, -8.0], 46, (S, { t, e }) => {
  const d = nic(S), p = [4.2, -7.6];
  const drink = Math.max(0, Math.sin((t - SEG(2)) * 2.1)) ** 0.6;
  putH(d, t, p, [0, -1], { grin: true, brow: 0.3, sway: Math.sin(t * 2.6) * 0.1, lean: -0.12 * drink, nod: -0.25 * drink, armR: [-0.6 - 1.5 * drink, 0, 0.1], elbowR: -1.4 - 0.6 * drink });
  bottle(S, d);
  putH(S.c.vill[1], t, [5.9, -8.4], p, { mood: -0.6, brow: -0.6 });
  putH(S.c.vill[6], t, [2.6, -8.6], p, { mood: -0.3 });
});
add(W(2, 'madre'), 'night', [-7.0, 3.8, 5.0], [-13.4, 1.1, 9.1], [-9.0, 2.7, 7.0], [-13.5, 1.15, 8.9], 46, (S, { t }) => {
  show(S.pr.silla, SILLA[0], 0, SILLA[1], 1.35);
  sitSeat(elv(S), t, SILLA[0] + 0.05, SILLA[1], 1.25, { mood: -0.4, brow: -0.7, nod: 0.05, look: Math.sin(t * 0.9) * 0.6, armL: [-0.75, 0, 0.2], armR: [-0.75, 0, -0.2], elbowL: -0.8, elbowR: -0.8 }, 0.02);
  mesita(S, -13.0, 9.5); candle(S, t, -13.0, 9.5);
});

// ===== 3. la plata del mercado =====
const pair = (S, t, { nPose = {}, ePose = {}, n = FUERA, ev = PUERTA } = {}) => {
  putH(nic(S), t, n, ev, { brow: 1, mood: -1, ...nPose });
  putH(elv(S), t, ev, n, { mood: -1, brow: -1, ...ePose });
};
const bag = (S, d, k = 0) => { const h = hand(d, k); show(S.pr.bolsa, h.x, h.y - 0.08, h.z); };
const porch = (S, t) => { mesita(S, -13.0, 8.35); candle(S, t, -13.0, 8.35); };
add(SEG(3), 'night', [-8.0, 3.4, 5.2], [-12.5, 1.2, 9.7], [-8.8, 2.8, 6.2], [-12.6, 1.25, 9.7], 46, (S, { t }) => {
  pair(S, t, { nPose: { talk: say(t, SEG(3), W(3, 'Ella')), armR: [-1.45, 0, 0.1], elbowR: -0.3, sway: Math.sin(t * 2.4) * 0.1 }, ePose: { armL: [-0.8, 0, 0.3], armR: [-0.8, 0, -0.3], elbowL: -1.4, elbowR: -1.4 } });
  bag(S, elv(S), 0); porch(S, t);
});
add(W(3, 'Ella'), 'night', [-7.6, 2.8, 4.8], [-12.5, 1.25, 9.75], [-8.4, 2.5, 5.6], [-12.6, 1.25, 9.7], 46, (S, { t }) => {
  const no = t > W(3, 'no') - 0.1;
  pair(S, t, { nPose: { wide: no, talk: 0 }, ePose: { brow: -0.4, look: no ? Math.sin((t - W(3, 'no')) * 9) * 0.45 : 0, talk: say(t, W(3, 'no'), W(3, 'no') + 0.5), armL: [-0.8, 0, 0.45], armR: [-0.8, 0, -0.45], elbowL: -1.7, elbowR: -1.7 } });
  bag(S, elv(S), 0); porch(S, t);
});
add(W(3, 'Él'), 'night', [-6.8, 3.3, 4.6], [-12.4, 1.1, 9.8], [-6.6, 3.4, 4.4], [-11.9, 1.1, 10.3], 46, (S, { t }) => {
  const push = sm(t, W(3, 'empujó') - 0.12, W(3, 'empujó') + 0.25), got = t > W(3, 'arrebató') + 0.15;
  const ev = [PUERTA[0] - push * 0.55, PUERTA[1] - push * 0.25], run = sm(t, W(3, 'salió'), W(3, 'portazo') + 0.6);
  const n = [lerp(FUERA[0] - push * 0.5, LEJOS[0], run), lerp(FUERA[1], LEJOS[1], run)];
  putH(nic(S), t, n, run > 0.05 ? LEJOS.map((v, i) => v + (i ? 3 : 4)) : ev, { brow: 1, mood: -1, lean: 0.18 * (1 - run), armR: got ? [-0.5, 0, 0.3] : [-1.55, 0, 0.1], armL: [-1.5 * (1 - run), 0, 0], elbowL: -0.2, elbowR: -0.3, ...(run > 0.01 && run < 1 ? { walk: run * 26 } : {}) });
  putH(elv(S), t, ev, n, { mood: -1, brow: -1, fear: 0.8 * push, gasp: push > 0.5, lean: -0.26 * push, armL: [-1.6 * push, 0, 0.5 * push], armR: [-0.7, 0, -0.5 * push], elbowL: -1.1 });
  bag(S, got ? nic(S) : elv(S), got ? 1 : 0); porch(S, t);
});

// ===== 4. sola, con la vela =====
add(SEG(4), 'night', [-9.2, 2.8, 6.0], [-13.5, 1.1, 9.0], [-10.4, 2.2, 7.0], [-13.6, 1.15, 8.9], 46, (S, { t }) => {
  const d = elv(S);
  putH(d, t, [-13.6, 9.3], [-10, 11], { mood: -1, brow: -1, nod: 0.35, lean: 0.08, armL: [-0.55, 0, -0.25], elbowL: -1.5, armR: [-1.0, 0, 0.55], elbowR: -1.9 });
  tears(S, t, d);
  show(S.pr.silla, SILLA[0], 0, SILLA[1], 1.35); mesita(S, -13.0, 8.35); candle(S, t, -13.0, 8.35);
});
add(W(4, 'prendió'), 'night', [-10.2, 2.3, 6.4], [-13.3, 0.95, 8.6], [-9.6, 2.9, 5.4], [-13.4, 1.05, 8.7], 46, (S, { t }) => {
  const sit = t > W(4, 'sentó');
  show(S.pr.silla, SILLA[0], 0, SILLA[1], 1.35); mesita(S, -13.0, 9.35);
  candle(S, t, -13.0, 9.35);
  if (sit) sitSeat(elv(S), t, SILLA[0] + 0.05, SILLA[1], 1.25, { mood: -0.6, brow: -1, nod: 0.12, armL: [-0.7, 0, 0.2], armR: [-0.7, 0, -0.2], elbowL: -0.9, elbowR: -0.9 }, 0.02);
  else putH(elv(S), t, [-13.45, 9.25], [-13.0, 9.35], { mood: -0.6, brow: -1, lean: 0.16, armR: [-1.15, 0, -0.1], elbowR: -0.4, armL: [-0.3, 0, 0.1] });
});

// ===== 5. borracho por el playón =====
const stagger = (S, t, z0, z1, a, b, pose = {}) => {
  const k = clamp((t - a) / (b - a)), z = lerp(z0, z1, k), [x] = beach(z), sx = x + Math.sin(t * 2.3) * 0.3;
  const d = nic(S);
  put(d, t, sx, hAt(sx, z), z, (z1 < z0 ? PI : 0) + Math.sin(t * 2.3 + 1) * 0.25, { walk: Math.abs(z - z0) * 5, sway: Math.sin(t * 2.3) * 0.2, lean: 0.12, mood: 0.6, brow: 0.2, armR: [-0.55, 0, 0.45], elbowR: -1.0, ...pose });
  bottle(S, d); return [sx, z];
};
add(SEG(5), 'moonless', [2.6, 7.0, 17], [12.9, 1.0, 5.4], [3.0, 4.6, 10], [11.4, 1.1, 1.4], 46, (S, { t }) => {
  stagger(S, t, 7.0, 1.0, SEG(5), W(5, 'Entonces'));
});
const AQUI0 = () => beach(0.4);
const LOMA = [31.6, 4.9, -7];
const lejos = (S, t, x, y, z, k = 1) => { const g = S.pr.lejos; show(g, x, y, z); g.scale.setScalar(k); g.tick(t); };
const loma = (S) => { S.pr.loma.visible = true; };
add(W(5, 'Entonces'), 'moonless', [5.4, 2.5, 4.6], [11.0, 1.5, 0.6], [6.4, 2.2, 3.4], [11.0, 1.6, 0.5], 46, (S, { t }) => {
  const d = nic(S), p = AQUI0(); loma(S);
  putH(d, t, p, [2, 6], { brow: -0.3, wide: true, sway: Math.sin(t * 2) * 0.08, nod: -0.15, armR: [-0.4, 0, 0.3] }); bottle(S, d);
});
add(W(5, 'allá'), 'moonless', [-1.0, 5.0, 4.5], [31.6, 3.4, -7], [6.0, 4.2, 2.2], [31.6, 3.8, -7], 46, (S, { t }) => {
  const d = nic(S), p = AQUI0(); loma(S);
  putH(d, t, p, [LOMA[0], LOMA[2]], { sway: Math.sin(t * 2) * 0.08, armR: [-0.4, 0, 0.3] }); bottle(S, d);
  const k = sm(t, W(5, 'una') - 0.2, W(5, 'lucecita'));
  if (k > 0.02) lejos(S, t, LOMA[0], LOMA[1], LOMA[2], 0.3 + k);
});

// ===== 6. ¡alúmbreme, compadre! =====
const AQUI = beach(0.6, 2.4), OTRA = (z) => riverX(z) + riverHW(z) + 1.0;
add(SEG(6), 'moonless', [6.0, 3.0, 8.6], [11.2, 1.3, 0.6], [6.8, 2.6, 7.2], [11.2, 1.4, 0.6], 46, (S, { t }) => {
  const d = nic(S), shout = t > W(6, 'Alúmbreme') - 0.1;
  putH(d, t, AQUI, [5, 8], { grin: true, brow: 0.3, sway: Math.sin(t * 2.2) * 0.1, talk: shout ? talking(t, 6, 'Alúmbreme', 'La') : 0, armL: shout ? [-2.7, 0, -0.35 + Math.sin(t * 9) * 0.3] : [-0.3, 0, -0.2], elbowL: -0.4, armR: [-0.4, 0, 0.3] });
  bottle(S, d); loma(S); lejos(S, t, LOMA[0], LOMA[1], LOMA[2], 1.1);
});
add(W(6, 'La'), 'moonless', [1.5, 4.6, 6.0], [31.6, 3.6, -6.0], [5.0, 3.9, 4.4], [31.6, 3.8, -6.0], 48, (S, { t }) => {
  const d = nic(S);
  putH(d, t, AQUI, [32, -6], { brow: -0.4, wide: t > W(6, 'quieta') }); bottle(S, d);
  loma(S); lejos(S, t, LOMA[0], LOMA[1], LOMA[2], 1.1);
});
add(W(6, 'Y'), 'moonless', [1.0, 6.0, 13], [20, 2.4, -1.0], [4.0, 4.0, 8.4], [13.6, 2.0, 0], 50, (S, { t }) => {
  const d = nic(S), jump = sm(t, W(6, 'salto') - 0.1, W(6, 'río') + 0.3);
  putH(d, t, AQUI, [20, 0], { fear: jump > 0.2 ? 1 : 0.2, wide: true, gasp: jump > 0.6, lean: -0.24 * jump, armL: [-1.7 * jump, 0, 0.4 * jump], armR: [-1.7 * jump, 0, -0.4 * jump], elbowL: -0.9, elbowR: -0.9 });
  show(S.pr.bottles[0], AQUI[0] + 0.6, gy(AQUI) + 0.06, AQUI[1] + 0.5, 0.4, 0, PI / 2);
  loma(S);
  if (jump <= 0) lejos(S, t, LOMA[0], LOMA[1], LOMA[2], 1.1);
  else candel(S, t, [lerp(LOMA[0], 14.6, jump), lerp(LOMA[1] - 1, 0.3, jump) + Math.sin(jump * PI) * 3.5, lerp(LOMA[2], -0.2, jump)], 0.7 + jump * 0.8);
});

// ===== 7. las tres caras =====
const FRENTE = [14.6, 0.25, -0.4];
const afraid = (S, t, pose = {}) => { const d = nic(S); putH(d, t, AQUI, [FRENTE[0], FRENTE[2]], { fear: 1, mood: -1, brow: -1, ...pose }); return d; };
add(SEG(7), 'moonless', [3.6, 3.6, 9.4], [13.0, 2.2, 0], [5.0, 3.0, 7.6], [13.2, 2.4, 0], 50, (S, { t }) => {
  afraid(S, t, { lean: -0.1, armL: [-0.8, 0, 0.3], armR: [-0.8, 0, -0.3] });
  candel(S, t, FRENTE, 1.5 + sm(t, W(7, 'alta'), W(7, 'hombre')) * 0.25);
});
add(W(7, 'dos'), 'moonless', [3.6, 3.3, 7.6], [13.0, 2.3, -0.1], [4.8, 3.0, 6.4], [13.4, 2.5, -0.2], 50, (S, { t }) => {
  afraid(S, t, { lean: -0.1 });
  candel(S, t, FRENTE, 1.6, { spread: 1.15 });
});
// ===== 8. el calor =====
add(SEG(8), 'moonless', [7.2, 2.2, 6.0], [11.6, 1.35, 0.4], [7.8, 2.0, 5.2], [11.6, 1.4, 0.4], 48, (S, { t }) => {
  const d = nic(S);
  put(d, t, AQUI[0], gy(AQUI), AQUI[1], face(AQUI[0], AQUI[1], 8, 4.6), { fear: 0.6, shut: true, brow: -1, gasp: true, lean: -0.14, nod: 0.12, armL: [-2.15, 0, 0.55], armR: [-2.15, 0, -0.55], elbowL: -1.7, elbowR: -1.7 });
  candel(S, t, [13.6, 0.25, -0.6], 1.45);
});
add(W(8, 'Las'), 'moonless', [3.8, 3.4, 8.8], [13.0, 2.2, 0], [5.2, 3.0, 7.4], [13.4, 2.3, 0], 50, (S, { t }) => {
  afraid(S, t, { lean: -0.16, armL: [-1.3, 0, 0.35], armR: [-1.3, 0, -0.35] });
  const m1 = t > W(8, 'Más') && t < W(8, 'Y') ? 1 : 0;
  const plead = sm(t, W(8, 'Y'), W(8, 'Y') + 0.6);
  candel(S, t, FRENTE, 1.5 + m1 * (0.2 + Math.abs(Math.sin(t * 7)) * 0.18), { spread: 1 + m1 * 0.35 + plead * 0.1, cry: 1.3 + plead * 0.4 });
});

// ===== 9. corrió =====
const RUN0 = SEG(9), RUN1 = W(9, 'cayó');
const runZ = (t) => lerp(6.4, -5.6, clamp((t - RUN0) / (RUN1 - RUN0)));
const runner = (S, t) => {
  const z = runZ(t), [x] = beach(z, 2.3), d = nic(S);
  const [x2] = beach(z - 0.5, 2.3);
  const running = t < RUN1;
  if (running) put(d, t, x, hAt(x, z), z, face(x, z, x2, z - 0.5), { walk: (6.4 - z) * 4.2, fear: 1, gasp: true, lean: 0.3, stride: 0.55, armL: [Math.sin(t * 11) * 1.1 - 0.4, 0, -0.15], armR: [-Math.sin(t * 11) * 1.1 - 0.4, 0, 0.15], elbowL: -1.3, elbowR: -1.3, look: t > W(9, 'corría') ? -0.8 : 0 });
  return [x, z, d];
};
add(RUN0, 'moonless', [-3.4, 5.4, 8.6], [12.4, 1.4, 6.4], [-4.6, 5.2, -0.6], [10.4, 1.4, -1.4], 54, (S, { t }) => {
  const [x, z] = runner(S, t);
  const zf = z + 1.0, [xf] = beach(zf, -1.6);
  candel(S, t, [xf, 0.25 + Math.abs(Math.sin(t * 5)) * 0.4, zf], 1.15);
});
const CAE = beach(-5.6, 2.3);
const onHead = (S, t, d) => { d.root.updateMatrixWorld(true); const p = new THREE.Vector3(0, 0.45, 0); d.head.localToWorld(p); const f = S.pr.sombreroFuego; show(f, p.x, p.y, p.z); f.tick(t); };
add(W(9, 'Se'), 'moonless', [3.2, 2.8, -2.4], [8.9, 1.25, -5.0], [3.8, 2.4, -3.2], [8.9, 1.1, -5.6], 46, (S, { t }) => {
  const fall = sm(t, W(9, 'cayó'), W(9, 'rodillas') + 0.25), pray = sm(t, W(9, 'empezó'), W(9, 'rezar'));
  const d = nic(S), lit = t > W(9, 'prendió');
  if (fall <= 0) { const z = lerp(-4.2, -5.6, sm(t, W(9, 'Se'), W(9, 'cayó'))); const [x] = beach(z, 2.3); put(d, t, x, hAt(x, z), z, PI - 0.3, { walk: (z + 4.2) * -4.5, fear: 1, gasp: true, lean: 0.2, armL: lit ? [-2.8, 0, -0.3] : [-0.5, 0, 0], armR: lit ? [-2.8, 0, 0.3] : [-0.5, 0, 0], elbowL: -1.3, elbowR: -1.3 }); }
  else if (pray < 0.05) { kneel(d, t, CAE, [13, -3], { fear: 1, gasp: true, nod: 0.2 }); d.root.position.y = gy(CAE) + lerp(0.42, -0.05, fall) * d.root.scale.y; }
  else kneel(d, t, CAE, [13, -3], { fear: 0.6, shut: true, talk: say(t, W(9, 'rezar'), FIN(9) + 0.8), nod: -0.08 });
  if (lit) onHead(S, t, d);
  candel(S, t, [beach(-2.6, 0.2)[0], 0.25, -2.6], 1.2);
});

// ===== 10. se le acercó más =====
add(SEG(10), 'moonless', [3.2, 4.6, 4.8], [10.3, 1.9, -5.0], [4.6, 3.8, 3.0], [10.3, 1.8, -5.1], 48, (S, { t }) => {
  const k = sm(t, W(10, 'acercó') - 0.2, W(10, 'más') + 0.6);
  kneel(nic(S), t, CAE, [13, -3], { fear: 1, shut: true, talk: say(t, SEG(10), W(10, 'Porque')), lean: -0.16 * k });
  onHead(S, t, nic(S));
  candel(S, t, [lerp(beach(-3, 0.2)[0], CAE[0] + 2.4, k), 0.25, lerp(-2.6, -4.8, k)], 1.0 + k * 0.15);
});
const TUMBA = [-22, -34];
add(W(10, 'la'), 'night', [-17.5, 3.6, -27], [-22, 0.9, -34], [-18.8, 2.8, -29.4], [-22, 0.9, -34], 46, (S, { t }) => {
  const [gx, gz] = TUMBA, y = hAt(gx, gz);
  show(S.pr.tomb, gx + 0.2, y, gz - 0.75, -PI / 2 + 0.2);
  const d = S.c.tran; d.rebozo.visible = true;
  kneel(d, t, [gx, gz], [gx - 0.2, gz - 2], { mood: -1, brow: -1, shut: true, nod: 0.3 });
  candle(S, t, gx + 0.9, gz - 0.2); S.pr.candle.position.y = y + 0.02;
});
add(W(10, 'y'), 'moonless', [5.4, 2.8, 2.4], [10.2, 1.9, -5.2], [6.2, 2.4, 0.9], [10.2, 2.0, -5.2], 50, (S, { t }) => {
  const k = sm(t, W(10, 'encima') - 0.3, W(10, 'escuchar'));
  kneel(nic(S), t, CAE, [13, -4.6], { fear: 1, wide: t > W(10, 'encima'), lean: -0.2 - 0.12 * k, nod: -0.2 });
  onHead(S, t, nic(S));
  candel(S, t, [CAE[0] + 2.4 - k * 0.55, 0.25, -4.9], 1.15 + k * 0.2, { cry: 1.6 });
});

// ===== 11. don Isidro desde la otra orilla =====
const ISI = () => [OTRA(-1), -1];
const isidro = (S, t) => {
  const d = S.c.isi, p = ISI(), sh = t > W(11, '¡No') - 0.2;
  putH(d, t, p, CAE, { brow: sh ? 0.8 : -0.4, mood: -1, talk: sh ? talking(t, 11, '¡No') : 0, lean: sh ? 0.16 : 0.04, armL: sh ? [-2.3 - Math.sin(t * 8) * 0.4, 0, -0.45] : [-0.2, 0, -0.1], armR: sh ? [-1.4, 0, 0.3 + Math.sin(t * 8) * 0.3] : [-0.2, 0, 0.1], elbowL: -0.4, elbowR: -0.5 });
  return d;
};
const prayer = (S, t, pose = {}) => { kneel(nic(S), t, CAE, [13, -4.8], { fear: 1, ...pose }); onHead(S, t, nic(S)); candel(S, t, [CAE[0] + 2.4, 0.25, -5.0], 1.1, { cry: 1.5 }); };
add(SEG(11), 'moonless', [37.8, 3.9, -0.1], [20, 1.3, -3.8], [36.8, 3.4, -0.3], [20, 1.4, -3.9], 46, (S, { t }) => {
  prayer(S, t, { shut: true }); isidro(S, t);
  lampAt(S, ISI()[0] - 0.6, 2.4, -3.6, 7, 0xbcd0ff);
});
add(W(11, '¡Échele'), 'moonless', [26.4, 2.6, -2.8], [31.1, 1.3, -1.0], [27.2, 2.4, -2.4], [31.1, 1.4, -1.0], 46, (S, { t }) => {
  isidro(S, t); candel(S, t, [CAE[0] + 2.4, 0.25, -5.0], 1.1);
  lampAt(S, ISI()[0] - 2.2, 2.4, -3.4, 9, 0xffb080);
});

// ===== 12. la cara del medio =====
add(SEG(12), 'moonless', [3.0, 3.3, -1.6], [10.5, 2.0, -5.1], [4.2, 2.9, -2.4], [10.5, 2.1, -5.1], 48, (S, { t }) => {
  const up = sm(t, W(12, 'miró') - 0.2, W(12, 'medio'));
  prayer(S, t, { fear: 1 - up * 0.8, nod: 0.2 - up * 0.5, mood: -1, brow: -1 });
});
add(W(12, 'tanto'), 'night', [-9.8, 2.4, 6.6], [-13.4, 1.25, 9.3], [-10.8, 2.1, 7.4], [-13.5, 1.3, 9.3], 44, (S, { t }) => {
  const d = elv(S);
  putH(d, t, [-13.5, 9.35], [-10, 7], { mood: -1, brow: -1, nod: 0.1, armL: [-0.85, 0, 0.42], armR: [-0.85, 0, -0.42], elbowL: -1.6, elbowR: -1.6 });
  tears(S, t, d); mesita(S, -13.0, 8.35); candle(S, t, -13.0, 8.35);
});
add(W(12, 'que', 0), 'moonless', [4.6, 2.7, -0.8], [10.0, 1.8, -5.3], [5.4, 2.4, -1.8], [10.0, 1.8, -5.3], 48, (S, { t }) => {
  prayer(S, t, { fear: 0.2, mood: -1, brow: -1, talk: 0 });
  if (t > W(12, 'capaz')) tears(S, t, nic(S));
});

// ===== 13. perdóneme, abuela =====
const sorry = (S, t, k = 0) => {
  const d = nic(S);
  const off = sm(t, W(13, 'quitó') - 0.1, W(13, 'sombrero') + 0.2);
  kneel(d, t, CAE, [13, -4.8], { mood: -1, brow: -1, talk: talking(t, 13, '—Perdóneme', 'Las'), nod: 0.08 });
  if (off > 0.5) {
    d.hat.visible = false;
    const h = hand(d, 1); show(S.pr.sombrero, h.x, h.y - 0.1, h.z, d.root.rotation.y, 0.5);
  }
  tears(S, t, d);
  return d;
};
add(SEG(13), 'moonless', [3.6, 3.0, 1.2], [9.9, 1.5, -5.4], [4.6, 2.6, 0.2], [9.8, 1.5, -5.4], 46, (S, { t }) => {
  sorry(S, t);
  candel(S, t, [CAE[0] + 2.6, 0.25, -5.0], 1.1);
});
add(W(13, 'Las'), 'moonless', [2.6, 3.9, 2.8], [10.4, 2.0, -5.2], [3.6, 3.5, 1.9], [10.5, 2.0, -5.2], 50, (S, { t }) => {
  sorry(S, t);
  const calm = t > W(13, 'dejaron');
  candel(S, t, [CAE[0] + 2.6, 0.25, -5.0], 1.2 - 0.1 * sm(t, W(13, 'dejaron'), FIN(13)));
  if (calm) S.cand.g.children.slice(1, 3).forEach((m) => (m.material.uniforms.face.value = 1));
  if (calm) S.cand.g.children.slice(1, 3).forEach((m) => (m.material.uniforms.cry.value = 0.15));
});

// ===== 14. se devolvió por el río =====
add(SEG(14), 'moonless', [3.0, 3.8, 2.0], [11.4, 1.9, -5.3], [2.0, 5.0, 3.8], [13.0, 1.8, -5.6], 50, (S, { t }) => {
  const d = sorry(S, t);
  const go = sm(t, W(14, 'Después'), W(14, 'río') + 0.4);
  candel(S, t, [lerp(CAE[0] + 2.6, 27, go), 0.25 + Math.sin(go * PI) * 0.8, lerp(-5.0, -9, go)], 1.1 - go * 0.3, { power: 1 - 0.3 * go });
  S.cand.g.children.slice(1, 3).forEach((m) => { m.material.uniforms.face.value = 1; m.material.uniforms.cry.value = 0.15; });
});
const umbral = (S, t, { hug = 0 } = {}) => {
  const d = nic(S);
  d.hat.visible = false;
  kneel(d, t, [-12.5, 9.6], [-14.5, 9.4], { mood: -1, brow: -1, talk: talking(t, 14, 'pidiéndole'), nod: 0.15 });
  show(S.pr.sombrero, -12.2, 0.02, 10.2, 0.6);
  tears(S, t, d);
};
add(W(14, 'Nicanor'), 'dawn', [-5.0, 4.6, 3.6], [-12.9, 1.0, 9.5], [-8.6, 2.8, 6.2], [-13.0, 1.0, 9.4], 46, (S, { t }) => {
  umbral(S, t);
  show(S.pr.silla, -13.45, 0, 9.3, 1.45);
  sitSeat(elv(S), t, -13.4, 9.3, 1.45, { shut: true, mood: 0.2, nod: 0.35, tilt: 0.25, armL: [-0.55, 0, 0.2], armR: [-0.55, 0, -0.2], elbowL: -0.9, elbowR: -0.9 }, 0.02);
  mesita(S, -13.25, 8.5); candle(S, t, -13.25, 8.5, 0.14);
});
// ===== 15. dormida con la vela =====
add(SEG(15), 'dawn', [-8.4, 2.8, 5.4], [-13.0, 0.95, 9.35], [-9.4, 2.3, 6.3], [-13.0, 0.95, 9.35], 44, (S, { t }) => {
  show(S.pr.silla, -13.45, 0, 9.3, 1.45);
  sitSeat(elv(S), t, -13.4, 9.3, 1.45, { shut: true, mood: 0.3, nod: 0.35, tilt: 0.25, armL: [-0.55, 0, 0.2], armR: [-0.55, 0, -0.2], elbowL: -0.9, elbowR: -0.9 }, 0.02);
  mesita(S, -13.0, 8.45); candle(S, t, -13.0, 8.45, 0.13);
  umbral(S, t);
});

// ===== 16. ¿a quién le debe un perdón? =====
add(SEG(16), 'day', [-7.0, 3.4, 5.0], [-12.8, 1.15, 9.5], [-8.6, 2.8, 6.2], [-12.9, 1.2, 9.5], 46, (S, { t }) => {
  const d = nic(S), m = elv(S);
  d.hat.visible = true;
  putH(d, t, [-12.35, 9.75], [-13.4, 9.25], { mood: 0.8, brow: -0.4, armL: [-1.25, 0, 0.1], armR: [-1.25, 0, -0.1], elbowL: -0.5, elbowR: -0.5 });
  putH(m, t, [-13.25, 9.3], [-12.35, 9.75], { mood: 1, brow: -0.3, armL: [-1.2, 0, 0.1], armR: [-1.2, 0, -0.1], elbowL: -0.6, elbowR: -0.6 });
  show(S.pr.bottles[0], -11.6, 0.05, 10.3, 0.9, 0, PI / 2);
});
const luces = (S, t, z) => { const g = S.pr.luces; g.visible = true; g.list.forEach((q, i) => { const zz = z + (i - 1) * 2.4, [x] = beach(zz, 0.4); q.position.set(x, 1.5 + (i ? 0 : 0.35) + Math.sin(t * 3 + i * 2) * 0.2, zz); q.scale.setScalar(2.2); q.userData.h.material.opacity = 0.85 + Math.sin(t * 9 + i) * 0.14; }); };
add(W(16, 'Si'), 'night', [0, 13, 20], [11, 1.2, -7], [3, 9, 12], [11.5, 1.3, -7], 48, (S, { t }) => {
  luces(S, t, lerp(-14, -4, sm(t, W(16, 'Si'), W(16, 'antes'))));
});
add(W(16, 'antes'), 'moonless', [4.0, 3.4, 10.5], [12.2, 1.7, -0.5], [6.4, 2.5, 6.6], [12.6, 2.1, -0.4], 50, (S, { t }) => {
  const k = sm(t, W(16, 'antes'), W(16, 'perdón') + 1.0);
  candel(S, t, [lerp(15.5, 12.6, k), 0.25, lerp(-6, 0, k)], 0.8 + k * 0.75);
});

export const FX = {
  key: /rezar|peor|error|Nicanor|vela|plata|no\.|empujó|portazo|sola|playón|luna|lucecita|compadre|salto|río|tres|caras|risa|anciana|calor|Más|corrió|sombrero|rodillas|abuela|rece|groserías|Insúltela|medio|mamá|Perdóneme|reírse|perdón|dormida|tomar|luces/i,
  shakes: [[W(3, 'empujó'), 0.4, 0.07], [W(3, 'portazo'), 0.5, 0.09], [W(6, 'salto') + 0.6, 1.0, 0.16], [W(8, 'Más'), 0.7, 0.07], [W(9, 'cayó') + 0.2, 0.4, 0.08], [W(10, 'encima'), 0.9, 0.08]],
  flashes: [[W(3, 'portazo'), '200,210,255'], [W(6, 'salto') + 0.55, '255,160,60'], [W(10, 'encima') + 0.2, '255,150,60']],
  sepia: [[W(10, 'la'), W(10, 'y')], [W(12, 'tanto'), W(12, 'que', 0)]], endAt: FIN(16) + 1.0, badge: 3.3, next: 'Fin',
};
