import * as THREE from 'three';

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const seg = (t, a, b) => smooth((t - a) / (b - a));

export function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  return t;
}

const matCache = new Map();
export function lam(color, extra) {
  if (extra) return new THREE.MeshLambertMaterial({ color, ...extra });
  if (!matCache.has(color)) matCache.set(color, new THREE.MeshLambertMaterial({ color }));
  return matCache.get(color);
}

export function mesh(geo, mat, p, parent, o = {}) {
  const m = new THREE.Mesh(geo, mat);
  if (p) m.position.set(p[0], p[1], p[2]);
  if (o.r) m.rotation.set(o.r[0], o.r[1], o.r[2]);
  if (o.s) m.scale.set(o.s[0], o.s[1], o.s[2]);
  m.castShadow = o.cast !== false;
  m.receiveShadow = o.receive !== false;
  if (parent) parent.add(m);
  return m;
}
export function group(parent, p) {
  const g = new THREE.Group();
  if (p) g.position.set(p[0], p[1], p[2]);
  if (parent) parent.add(g);
  return g;
}
const geoCache = new Map();
const cached = (k, f) => { if (!geoCache.has(k)) geoCache.set(k, f()); return geoCache.get(k); };
export const sph = (r, ws = 24, hs = 18) => cached(`s${r},${ws},${hs}`, () => new THREE.SphereGeometry(r, ws, hs));
export const cyl = (rt, rb, h, s = 18, open = false) => cached(`c${rt},${rb},${h},${s},${open}`, () => new THREE.CylinderGeometry(rt, rb, h, s, 1, open));
export const box = (x, y, z) => cached(`b${x},${y},${z}`, () => new THREE.BoxGeometry(x, y, z));
export const tor = (r, t, arc = Math.PI * 2, s = 32) => cached(`t${r},${t},${arc},${s}`, () => new THREE.TorusGeometry(r, t, 8, s, arc));

export function grain(ctx, w, h, n, colors, r = 2, rnd = rng(5)) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[(rnd() * colors.length) | 0];
    ctx.fillRect(rnd() * w, rnd() * h, r * (0.5 + rnd()), r * (0.5 + rnd()));
  }
}

export const dotTex = () => cached('dot', () => canvasTex(64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
}));

export const puffTex = () => cached('puff', () => canvasTex(128, 128, (g) => {
  const r = rng(9);
  for (let i = 0; i < 26; i++) {
    const x = 34 + r() * 60, y = 44 + r() * 40, s = 14 + r() * 24;
    const gr = g.createRadialGradient(x, y, 0, x, y, s);
    gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2);
  }
}));

export function sprite(map, color, opacity, scale, parent, additive = false) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, opacity, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
  s.scale.setScalar(scale);
  if (parent) parent.add(s);
  return s;
}

// Conjunto de motas (polvo, luciérnagas, burbujas, chispas) que flotan dentro de una caja
export function motes({ n, box: b, size, color, opacity = 1, additive = true, seed = 3 }) {
  const r = rng(seed), base = [], geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) base.push([b[0] + r() * (b[3] - b[0]), b[1] + r() * (b[4] - b[1]), b[2] + r() * (b[5] - b[2]), r() * 6.28, 0.4 + r()]);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ size, map: dotTex(), color, opacity, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  const p = new THREE.Points(geo, mat); p.frustumCulled = false;
  p.tick = (t, { rise = 0, drift = 0.3, fall = 0 } = {}) => {
    for (let i = 0; i < n; i++) {
      const [x, y, z, ph, sp] = base[i];
      const H = b[4] - b[1], W = b[3] - b[0];
      let yy = y + (rise - fall) * t * sp + Math.sin(t * sp + ph) * drift * 0.6;
      yy = b[1] + ((((yy - b[1]) % H) + H) % H);
      let xx = x + Math.sin(t * 0.5 * sp + ph) * drift + t * drift * 0.35;
      xx = b[0] + ((((xx - b[0]) % W) + W) % W);
      pos[i * 3] = xx; pos[i * 3 + 1] = yy; pos[i * 3 + 2] = z + Math.cos(t * 0.4 * sp + ph) * drift;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return p;
}
