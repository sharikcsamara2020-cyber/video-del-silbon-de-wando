// Muestra de la ciudad: tres vistas (lejos, la plaza y de cerca)
import * as THREE from 'three';
import { popayanScene } from './popayan.js';
import { uTime } from './nature.js';
import { makeDoll, cloth } from './doll.js';
import { villagerDolls } from './llano.js';
import { lam, mesh, group, cyl, box, tor, sph, sprite, dotTex, puffTex } from './util.js';

const W = 1080, H = 1920, RS = +(new URLSearchParams(location.search).get('rs') || 0.75);
await Promise.all(['500 60px Figtree', '700 60px Figtree'].map((f) => document.fonts.load(f)));
const glc = document.createElement('canvas');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W * RS, H * RS, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const ctx = document.getElementById('out').getContext('2d');
const camera = new THREE.PerspectiveCamera(45, W / H, 0.3, 1600);
const city = popayanScene(); city.preset('night');

// el cura sin cabeza: sotana hasta los pies, cuello blanco, estola morada y farol
function curaDoll() {
  const black = cloth('#17151f', '#2c2938', 'plain');
  const d = makeDoll({ skin: '#8fa0a8', shirt: black, pants: black, hairStyle: 'none', shoe: '#0c0a10', buttons: false, seed: 66, scale: 1.12 });
  d.head.visible = false; d.legs.forEach((l) => (l.up.visible = false));
  const m = lam(0x1b1924, { color: 0x1b1924, side: THREE.DoubleSide, emissive: 0x0a0a14 });
  mesh(new THREE.CylinderGeometry(0.2, 0.52, 1.14, 28, 1, true), m, [0, -0.53, 0], d.hips, { s: [1, 1, 0.86] });
  mesh(cyl(0.085, 0.11, 0.12, 18), lam(0xf4f0e6), [0, 0.6, 0], d.torso);
  mesh(cyl(0.07, 0.07, 0.03, 18), new THREE.MeshBasicMaterial({ color: 0x2a0608 }), [0, 0.668, 0], d.torso);
  const stole = lam(0x6a2a8a, { color: 0x6a2a8a, emissive: 0x1a0828 });
  for (const s of [-1, 1]) { mesh(box(0.09, 0.98, 0.025), stole, [s * 0.1, 0.08, 0.215], d.torso, { r: [-0.02, 0, -s * 0.03] }); mesh(box(0.07, 0.018, 0.03), lam(0xd9a63c), [s * 0.1, -0.36, 0.23], d.torso); }
  mesh(box(0.03, 0.17, 0.02), lam(0xd9a63c), [0, 0.3, 0.245], d.torso); mesh(box(0.11, 0.03, 0.02), lam(0xd9a63c), [0, 0.33, 0.245], d.torso);
  const smoke = []; for (let i = 0; i < 6; i++) { const s = sprite(puffTex(), 0xbfe0ff, 0.3 - i * 0.042, 0.36 + i * 0.14, d.torso, true); s.position.set(Math.sin(i * 2.1) * 0.08, 0.78 + i * 0.15, 0); smoke.push(s); }
  const lamp = group(d.arms[1].el, [0, -0.55, 0.04]), iron = lam(0x8a6a2a, { color: 0x8a6a2a, emissive: 0x3a2400 });
  mesh(tor(0.055, 0.011), iron, [0, 0.19, 0], lamp);
  mesh(new THREE.CylinderGeometry(0.065, 0.052, 0.15, 6), new THREE.MeshBasicMaterial({ color: 0xffdf8a, fog: false }), [0, -0.02, 0], lamp, { cast: false });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283; mesh(cyl(0.008, 0.008, 0.17, 5), iron, [Math.cos(a) * 0.068, -0.02, Math.sin(a) * 0.068], lamp); }
  mesh(new THREE.ConeGeometry(0.11, 0.085, 6), iron, [0, 0.105, 0], lamp);
  mesh(cyl(0.085, 0.062, 0.04, 6), iron, [0, -0.115, 0], lamp);
  const h = sprite(dotTex(), 0xffb050, 0.6, 1.25, lamp, true);
  const light = new THREE.PointLight(0xffa850, 7, 9, 1.6); light.position.set(0, 0, 0.3); lamp.add(light);
  return d;
}
const cura = curaDoll(); city.scene.add(cura.root);
const folk = villagerDolls(); folk.forEach((d) => city.scene.add(d.root));
const place = (d, t, x, z, ry, p, y = 0.12) => { d.root.visible = true; d.root.position.set(x, y, z); d.root.rotation.set(0, ry, 0); d.pose(t, p || {}); };

const VIEWS = [
  { p: [30, 52, 104], to: [-6, 12, -46], fov: 46, focus: [0, 0, -10], label: 'De lejos: toda la ciudad' },
  { p: [6.5, 12.5, 22.5], to: [-4.8, 6.2, -18], fov: 52, focus: [0, 0, -6], label: 'La plaza' },
  { p: [-18.2, 2.7, 24.5], to: [-18.9, 2.5, 8], fov: 50, focus: [-19, 0, 10], label: 'De cerca' },
  { p: [76, 10.5, 27], to: [65.5, 4.6, -12], fov: 50, focus: [66, 0, -8], label: 'El Puente del Humilladero' },
];


// ===== recorrido en movimiento: de lejos, a la plaza y hasta la calle (?vuelo=1) =====
const FLY = new URLSearchParams(location.search).has('vuelo');
const KEYS = [ // segundo, cámara, mira
  [0.0, [30, 52, 104], [-6, 12, -46]], [2.2, [23, 40, 80], [-6, 10, -40]], [4.8, [6.5, 14.5, 27], [-4.8, 6, -18]],
  [6.4, [-11, 15.2, 23.5], [-11, 4.5, -3]], [7.6, [-18, 7.6, 23.5], [-18.7, 3, 4]], [9.4, [-18.6, 3.5, 25.2], [-18.9, 2.5, 8]], [11.0, [-18.4, 2.7, 24.2], [-19, 2.4, 8]],
];
function path(t, k) { // Hermite con arranque y frenada suaves
  let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1], h = b[0] - a[0], u = Math.min(1, Math.max(0, (t - a[0]) / h)), u2 = u * u, u3 = u2 * u;
  const tan = (j, c) => (j <= 0 || j >= KEYS.length - 1 ? 0 : (KEYS[j + 1][k][c] - KEYS[j - 1][k][c]) / (KEYS[j + 1][0] - KEYS[j - 1][0]));
  return [0, 1, 2].map((c) => (2 * u3 - 3 * u2 + 1) * a[k][c] + (u3 - 2 * u2 + u) * h * tan(i, c) + (-2 * u3 + 3 * u2) * b[k][c] + (u3 - u2) * h * tan(i + 1, c));
}
const ease = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
function flyFrame(t) {
  const p = path(t, 1), to = path(t, 2), m = ease(2, 7.5, t);
  uTime.value = t; city.tick(t, [-19 * m, 0, -10 + 20 * m]);
  camera.position.set(...p); camera.fov = 46 + 4 * m; camera.updateProjectionMatrix(); camera.lookAt(...to);
  folk.forEach((d) => (d.root.visible = false));
  place(cura, t, -19.1, 7.6 + t * 0.74, 0.04, { walk: 2.2, stride: 0.34, armR: [-0.75, 0, 0.12], elbowR: -0.7 });
  place(folk[0], t, -17.6, 9.2 - ease(6, 11, t) * 3, 2.9, { walk: 3.2, stride: 0.55, fear: 1, gasp: true, lean: 0.25, armL: [-0.8, 0, -0.2], armR: [0.6, 0, 0.2] });
  place(folk[1], t, -21.2, 12.8, 1.2, { fear: 1, gasp: true, armL: [-1.2, 0, 0.35], armR: [-1.2, 0, -0.35], elbowL: -1.7, elbowR: -1.7 });
  place(folk[3], t, -17.0, 4.0, -0.5, { fear: 1, gasp: true });
  paint();
  const o = ease(0.3, 1.1, t) * (1 - ease(3.4, 4.2, t));
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 18; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.globalAlpha = o; ctx.font = '700 86px Figtree'; ctx.fillText('EL CURA SIN CABEZA', W / 2, 250); ctx.font = '500 52px Figtree'; ctx.fillText('Popayán, la Ciudad Blanca', W / 2, 330);
  ctx.globalAlpha = 0.72; ctx.textAlign = 'right'; ctx.font = '700 40px Figtree'; ctx.fillText('@lexisanchez', W - 44, 1590);
  ctx.globalAlpha = 1 - ease(0, 0.5, t) + ease(10.5, 11, t); ctx.shadowBlur = 0; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
function paint() {
  renderer.render(city.scene, camera);
  ctx.clearRect(0, 0, W, H); ctx.drawImage(glc, 0, 0, W, H);
  const gr = ctx.createRadialGradient(W / 2, H * 0.52, H * 0.3, W / 2, H * 0.52, H * 0.68);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.28)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
}

window.info = { fps: FLY ? 24 : 1 };
window.renderFrame = (i) => {
  if (FLY) return flyFrame(i / 24);
  const v = VIEWS[i], t = 3.3 + i;
  uTime.value = t; city.tick(t, v.focus);
  camera.position.set(...v.p); camera.fov = v.fov; camera.updateProjectionMatrix(); camera.lookAt(...v.to);
  folk.forEach((d) => (d.root.visible = false));
  // el cura baja por la calle de la plaza con su farol
  const [cx, cz, cy, cr] = [[0.6, 9.5, 0.12, 0.08], [-2.6, 4.8, 0.12, 0.25], [-19.1, 15.6, 0.12, 0.08], [65.2, -11.6, 3.13, 0.9]][i];
  place(cura, t, cx, cz, cr, { walk: 2.2, stride: 0.34, armR: [-0.75, 0, 0.12], elbowR: -0.7 }, cy);
  // la gente del pueblo huye o se asoma
  if (i === 3) {
    place(folk[0], t, 71.5, -12.4, -1.7, { fear: 1, gasp: true, armL: [-1.2, 0, 0.35], armR: [-1.2, 0, -0.35], elbowL: -1.7, elbowR: -1.7 }, 3.13);
  } else if (i < 2) {
    place(folk[0], t, -4.4, 5.6, 2.6, { walk: 1.1, stride: 0.55, fear: 1, gasp: true, lean: 0.25 });
    place(folk[1], t, -6.4, 5.2, 1.3, { fear: 1, gasp: true });
  } else {
    place(folk[0], t, -17.6, 9.2, 2.9, { walk: 1.1, stride: 0.55, fear: 1, gasp: true, lean: 0.25, armL: [-0.8, 0, -0.2], armR: [0.6, 0, 0.2] });
    place(folk[1], t, -21.2, 12.8, 1.2, { fear: 1, gasp: true, armL: [-1.2, 0, 0.35], armR: [-1.2, 0, -0.35], elbowL: -1.7, elbowR: -1.7 });
    place(folk[3], t, -17.0, 4.0, -0.5, { fear: 1, gasp: true });
  }
  paint();
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 12; ctx.fillStyle = '#fff';
  ctx.textAlign = 'center'; ctx.font = '700 62px Figtree'; ctx.fillText(v.label, W / 2, 170);
  ctx.globalAlpha = 0.72; ctx.textAlign = 'right'; ctx.font = '700 40px Figtree'; ctx.fillText('@lexisanchez', W - 44, 1590);
  ctx.restore();
  window.stats = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, houses: city.houses };
};
window.ready = true;
