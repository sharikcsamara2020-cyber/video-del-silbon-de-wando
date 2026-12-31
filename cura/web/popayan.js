// Popayán, la Ciudad Blanca: manzanas coloniales, parque con catedral y Torre del Reloj,
// puente del Humilladero, morro, volcán Puracé y miles de ventanas encendidas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, lam, mesh, group, sph, cyl, box, tor, rng, grain, sprite, motes, dotTex, puffTex } from './util.js';
import { makeSky, makeRidge, makeWater, makeFlora, groundTex } from './nature.js';
import { PRE, mistLayer, bake } from './llano.js';

const glow = (c) => new THREE.MeshBasicMaterial({ color: c });
const cone = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s);

// ============ texturas ============
const cobbleTex = (rx, ry) => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#5d564e'; g.fillRect(0, 0, w, h);
  const r = rng(5), cols = ['#938a80', '#a09688', '#837a70', '#aaa092', '#8d8072'];
  for (let j = 0; j < 16; j++) for (let i = 0; i < 14; i++) {
    const x = i * 36.6 + (j % 2) * 18 + (r() - 0.5) * 14, y = j * 32 + 16 + (r() - 0.5) * 10, a = 13 + r() * 7, b = 11 + r() * 5;
    for (const dx of [-w, 0, w]) {
      g.fillStyle = cols[(i * 7 + j * 3) % 5]; g.beginPath(); g.ellipse(x + dx, y, a, b, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,245,225,.32)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x + dx - 2, y - 2, a * 0.6, b * 0.5, 0, 3.4, 5.4); g.stroke();
    }
  }
  grain(g, w, h, 2500, ['rgba(30,20,10,.22)', 'rgba(255,240,210,.12)'], 3, r);
}, rx, ry);

// teja de barro: hileras de canales con sombra
const tileTex = (seed = 19) => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#7a2a16'; g.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) {
    const x = i * 21.4, y = j * 32, c = ['#c4572e', '#b04826', '#d06c3e', '#9e3c22', '#bd6038'][(r() * 5) | 0];
    const gr = g.createLinearGradient(x, 0, x + 21, 0); gr.addColorStop(0, '#5a1e10'); gr.addColorStop(0.5, c); gr.addColorStop(1, '#5a1e10');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x + 1, y); g.lineTo(x + 20, y); g.lineTo(x + 20, y + 26); g.quadraticCurveTo(x + 10, y + 36, x + 1, y + 26); g.fill();
  }
  grain(g, w, h, 900, ['rgba(60,90,30,.25)', 'rgba(20,10,0,.25)'], 3, r);
}, 3, 1);

const brickTex = (rx, ry) => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#c9b59a'; g.fillRect(0, 0, w, h);
  const r = rng(33);
  for (let j = 0; j < 14; j++) for (let i = 0; i < 9; i++) {
    g.fillStyle = ['#a8522e', '#b9603a', '#934326', '#c06c42'][(r() * 4) | 0];
    g.fillRect(i * 30 + (j % 2) * 15 - 15, j * 18.4 + 1.5, 27, 15.5);
  }
  grain(g, w, h, 1500, ['rgba(20,10,0,.2)', 'rgba(255,240,220,.12)'], 3, r);
}, rx, ry);

// fachada pintada: paredes encaladas, portón, ventanas con reja, balcón; aparte, el mapa de lo que brilla
function facade(floors, seed) {
  const W = 512, H = floors === 2 ? 384 : 224;
  const wins = [], r = rng(seed * 13 + floors);
  const make = (lightOnly) => canvasTex(W, H, (g) => {
    const rr = rng(seed * 31 + 7);
    g.fillStyle = lightOnly ? '#000' : '#f6f2e8'; g.fillRect(0, 0, W, H);
    if (!lightOnly) {
      grain(g, W, H, 1400, ['rgba(90,70,40,.08)', 'rgba(255,255,255,.12)'], 4, rr);
      const gr = g.createLinearGradient(0, H, 0, H - 70); gr.addColorStop(0, 'rgba(90,70,45,.35)'); gr.addColorStop(1, 'rgba(90,70,45,0)'); g.fillStyle = gr; g.fillRect(0, H - 70, W, 70);
      g.fillStyle = '#d9d2c2'; g.fillRect(0, H - 34, W, 34); g.fillStyle = '#b8b0a0'; g.fillRect(0, H - 36, W, 3);
      g.fillStyle = '#e4ddce'; g.fillRect(0, 0, W, 14);
    }
    const gy = H - 6, door = (x) => {
      if (lightOnly) return;
      g.fillStyle = '#c9c0ae'; g.fillRect(x - 42, gy - 150, 84, 150); g.beginPath(); g.arc(x, gy - 150, 42, Math.PI, 0); g.fill();
      g.fillStyle = seed % 2 ? '#3f2a18' : '#22402e'; g.fillRect(x - 33, gy - 146, 66, 146); g.beginPath(); g.arc(x, gy - 146, 33, Math.PI, 0); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, gy - 178); g.lineTo(x, gy); g.stroke();
      g.fillStyle = '#d9b050'; g.beginPath(); g.arc(x + 9, gy - 70, 4, 0, 7); g.fill();
    };
    const win = (x, y, ww, hh, lit, i) => {
      if (lightOnly) { if (!lit) return; const gr = g.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, '#ffdc8a'); gr.addColorStop(1, '#e8862a'); g.fillStyle = gr; g.fillRect(x - ww / 2, y, ww, hh); }
      else { g.fillStyle = '#cbc2b0'; g.fillRect(x - ww / 2 - 9, y - 9, ww + 18, hh + 18); g.fillStyle = lit ? '#e8a040' : '#2a2622'; g.fillRect(x - ww / 2, y, ww, hh); }
      g.strokeStyle = lightOnly ? '#000' : '#3a2616'; g.lineWidth = 5;
      for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x - ww / 2 + (ww * k) / 4, y); g.lineTo(x - ww / 2 + (ww * k) / 4, y + hh); g.stroke(); }
      g.beginPath(); g.moveTo(x - ww / 2, y + hh * 0.36); g.lineTo(x + ww / 2, y + hh * 0.36); g.stroke();
      if (!lightOnly) { g.fillStyle = '#8a6a48'; g.fillRect(x - ww / 2 - 12, y + hh + 6, ww + 24, 9); }
    };
    const lit = wins.length ? wins : null;
    const slots = floors === 2 ? [[92, 62], [256, 62], [420, 62]] : [];
    door(seed % 3 === 0 ? 256 : seed % 3 === 1 ? 108 : 404);
    const low = seed % 3 === 0 ? [92, 420] : seed % 3 === 1 ? [268, 420] : [92, 244];
    low.forEach((x, i) => win(x, gy - 132, 78, 92, lit[i], i));
    slots.forEach(([x, y], i) => {
      win(x, y, 70, 104, lit[2 + i], i);
      if (!lightOnly) { g.strokeStyle = '#4a3018'; g.lineWidth = 6; g.strokeRect(x - 58, y + 96, 116, 54); for (let k = -50; k <= 50; k += 14) { g.beginPath(); g.moveTo(x + k, y + 98); g.lineTo(x + k, y + 148); g.stroke(); } g.fillStyle = '#6a4a2a'; g.fillRect(x - 64, y + 148, 128, 10); }
    });
  });
  for (let i = 0; i < 5; i++) wins.push(r() < 0.55);
  return new THREE.MeshLambertMaterial({ map: make(false), emissive: 0xffffff, emissiveMap: make(true), emissiveIntensity: 1.0 });
}

// techo a dos aguas de ancho 1, fondo 1 y alto 1 (se estira por casa)
function roofGeo() {
  const pos = [], uv = [];
  const quad = (a, b, c, d) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); };
  quad([-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, 0], [-0.5, 1, 0]);
  quad([0.5, 0, -0.5], [-0.5, 0, -0.5], [-0.5, 1, 0], [0.5, 1, 0]);
  for (const s of [-1, 1]) { pos.push(s * 0.5, 0, s * 0.5, s * 0.5, 0, -s * 0.5, s * 0.5, 1, 0); uv.push(0, 0, 1, 0, 0.5, 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// ============ luz ============
function rig(scene) {
  scene.fog = new THREE.Fog(0x426eae, 60, 420);
  const sky = makeSky(); scene.add(sky.mesh);
  const ridges = [makeRidge(520, 40, 34, 3), makeRidge(440, 20, 24, 14), makeRidge(370, 6, 16, 25)];
  ridges.forEach((m) => scene.add(m));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 220 });
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1.6), rim = new THREE.DirectionalLight(0xffffff, 0.8);
  scene.add(sun, sun.target, hemi, rim);
  return {
    apply(name, water) {
      const cur = PRE[name], u = sky.u;
      [u.top, u.mid, u.hor, u.sunCol, u.cloudCol].forEach((q, i) => q.value.set(cur.sky[i]));
      u.sunDir.value.set(cur.dir[0], cur.dir[1] * 0.8, cur.dir[2]).normalize(); u.disc.value = cur.disc; u.stars.value = cur.stars;
      sun.color.set(cur.sunC); sun.intensity = cur.sunI;
      hemi.color.set(cur.hemi[0]); hemi.groundColor.set(cur.hemi[1]); hemi.intensity = cur.hemi[2];
      rim.color.set(cur.rim[0]); rim.intensity = cur.rim[1]; rim.position.set(cur.dir[0] * 10, 6, cur.dir[2] * 10);
      scene.fog.color.set(cur.fog[0]); scene.fog.near = 60; scene.fog.far = 430;
      if (water) { const w = water.u; w.deep.value.set(cur.deep); w.hor.value.set(cur.water[0]); w.top.value.set(cur.water[1]); w.sunCol.value.set(cur.water[2]); w.sunDir.value.copy(u.sunDir.value); w.fogColor.value.set(cur.fog[0]); w.fogNear.value = 60; w.fogFar.value = 430; }
      ridges.forEach((m, i) => m.material.color.set(cur.ridge[i]));
    },
    aim(f) { sun.target.position.set(f[0], 0, f[2]); sun.position.set(f[0] - 30, 52, f[2] + 38); },
  };
}

// ============ la ciudad ============
const PITCH = 19, BLOCK = 14; // una manzana cada 19 m: 14 de casas y 5 de calle
const CHURCH_BLOCKS = [[-2, -3], [2, -2], [-2, 1], [1, -5]];
export const PLAZA = { x0: -16.5, x1: 16.5, z0: -16.5, z1: 16.5 };
const RIVER_X = 68;

function cityBlocks(scene) {
  const r = rng(404), walls = [], roofs = [], caps = [], fac = [[], [], [], [], [], []], lamps = [], patios = [], walks = [];
  const mats = [facade(1, 1), facade(1, 2), facade(1, 3), facade(2, 4), facade(2, 5), facade(2, 6)];
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const mat4 = (x, y, z, a, sx, sy, sz) => new THREE.Matrix4().compose(p.set(x, y, z), q.setFromAxisAngle(up, a), s.set(sx, sy, sz));
  const house = (x, z, a, w, d, two, tint) => {
    const h = two ? 4.6 : 2.9;
    walls.push({ m: mat4(x, h / 2, z, a, w, h, d), c: tint });
    roofs.push({ m: mat4(x, h, z, a, w + 0.25, 1.15 + r() * 0.35, d + 0.8), c: [1, 0.94, 0.88, 1.06][(r() * 4) | 0] });
    caps.push({ m: mat4(x, h + 0.02, z, a, w + 0.3, 0.14, d + 0.85) });
    const fx = Math.sin(a) * (d / 2 + 0.012), fz = Math.cos(a) * (d / 2 + 0.012);
    fac[(two ? 3 : 0) + ((r() * 3) | 0)].push({ m: mat4(x + fx, h / 2, z + fz, a, w, h, 1), c: tint });
  };
  const at = (g) => (g ? Math.sign(g) * (29 + (Math.abs(g) - 1) * PITCH) : 0);
  for (let gx = -6; gx <= 6; gx++) for (let gz = -7; gz <= 4; gz++) {
    const cx = at(gx), cz = at(gz), bw = gx ? BLOCK : 33, bd = gz ? BLOCK : 33;
    if (gx === 0 && gz === 0) continue;                            // el parque
    if (Math.abs(cx - RIVER_X) < 14) continue;                     // el río
    if (Math.hypot(cx + 62, cz - 46) < 27) continue;               // el morro
    walks.push([cx, cz, bw, bd]);
    if (CHURCH_BLOCKS.some(([a, b]) => a === gx && b === gz)) continue;
    patios.push([cx, cz]);
    // cuatro costados de la manzana, casas pegadas como en el centro histórico
    for (const [a, ox, oz, tx, tz] of [[0, 0, 1, 1, 0], [Math.PI, 0, -1, -1, 0], [Math.PI / 2, 1, 0, 0, -1], [-Math.PI / 2, -1, 0, 0, 1]]) {
      const len = ox === 0 ? bw : bd - 6.4;
      let used = 0;
      while (used < len - 0.5) {
        let w = 3.6 + r() * 2.6; if (len - used - w < 3) w = len - used;
        const off = -len / 2 + used + w / 2, d = 3.2;
        const hx = cx + ox * (bw / 2 - d / 2) + tx * off, hz = cz + oz * (bd / 2 - d / 2) + tz * off;
        const two = r() < 0.42, tint = [1, 1, 0.98, 0.94][(r() * 4) | 0];
        if (!(gx === 0 && gz === -1 && Math.abs(hx) < 11)) house(hx, hz, a, w - 0.05, d, two, tint);   // hueco para la catedral
        used += w;
      }
    }
    for (const [dx, dz] of [[1, 1], [-1, -1]]) lamps.push([cx + dx * (bw / 2 + 0.8), cz + dz * (bd / 2 + 0.8)]);
  }
  const inst = (geo, mat, list, shadow) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length), c = new THREE.Color();
    list.forEach((it, i) => { im.setMatrixAt(i, it.m); if (it.c) im.setColorAt(i, c.setScalar(it.c)); });
    im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
    return im;
  };
  inst(box(1, 1, 1), lam(0xf4efe4), walls, true);
  inst(roofGeo(), lam(0xffffff, { map: tileTex(), side: THREE.DoubleSide }), roofs, true);
  inst(box(1, 1, 1), lam(0x6a2a18), caps, false);
  const plane = new THREE.PlaneGeometry(1, 1);
  fac.forEach((list, i) => list.length && inst(plane, mats[i], list, false));
  // andenes y solares con matas
  const walkM = lam(0xb8ae9c), patio = lam(0x3f5a30);
  for (const [x, z, bw, bd] of walks) {
    mesh(box(bw + 1.5, 0.12, bd + 1.5), walkM, [x, 0.02, z], scene, { cast: false });
    mesh(box(bw - 6.6, 0.1, bd - 6.6), patio, [x, 0.1, z], scene, { cast: false });
  }
  return { mats, lamps, patios, count: walls.length };
}

// faroles: poste, caja encendida y un halo (todos los halos en una sola nube de puntos)
function lampPosts(scene, list) {
  const iron = lam(0x23242c), n = list.length;
  const posts = new THREE.InstancedMesh(cyl(0.05, 0.08, 3.0, 6), iron, n), bulbs = new THREE.InstancedMesh(box(0.26, 0.34, 0.26), glow(0xffd486), n);
  const M = new THREE.Matrix4(), pos = new Float32Array(n * 3);
  list.forEach(([x, z], i) => { posts.setMatrixAt(i, M.makeTranslation(x, 1.5, z)); bulbs.setMatrixAt(i, M.makeTranslation(x, 3.15, z)); pos.set([x, 3.15, z], i * 3); });
  posts.frustumCulled = bulbs.frustumCulled = false; scene.add(posts, bulbs);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const halo = new THREE.Points(g, new THREE.PointsMaterial({ map: dotTex(), color: 0xffa640, size: 2.6, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.frustumCulled = false; scene.add(halo);
  // charco de luz en el piso
  const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: dotTex(), color: 0xff9a30, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }), n);
  list.forEach(([x, z], i) => pool.setMatrixAt(i, M.makeTranslation(x, 0.14, z)));
  pool.frustumCulled = false; scene.add(pool);
}

// ============ monumentos ============
function cathedral(still, scene, mats) {
  const g = group(still, [0, 0, -28]);
  const white = lam(0xf6f1e6), trim = lam(0xd8ccb4), dark = lam(0x3a2414), tile = lam(0xffffff, { map: tileTex(23), side: THREE.DoubleSide });
  mesh(box(13, 8, 11), white, [0, 4, -2], g);
  mesh(box(13.6, 0.4, 11.6), trim, [0, 8.1, -2], g);
  mesh(box(10, 9.4, 0.8), white, [0, 4.7, 3.7], g);
  for (const x of [-4.6, -2.3, 2.3, 4.6]) { mesh(cyl(0.34, 0.4, 7.4, 16), trim, [x, 4.3, 4.4], g); mesh(box(0.95, 0.35, 0.95), trim, [x, 8.15, 4.4], g); mesh(box(0.9, 0.5, 0.9), trim, [x, 0.45, 4.4], g); }
  mesh(box(10.8, 0.7, 1.5), trim, [0, 8.6, 4.1], g);
  const ped = new THREE.Shape([new THREE.Vector2(-5.4, 0), new THREE.Vector2(5.4, 0), new THREE.Vector2(0, 2.6)]);
  mesh(new THREE.ExtrudeGeometry(ped, { depth: 0.8, bevelEnabled: false }), white, [0, 8.95, 3.6], g);
  mesh(box(0.2, 1.6, 0.2), dark, [0, 12.3, 4], g); mesh(box(0.95, 0.2, 0.2), dark, [0, 12.55, 4], g);
  for (const [x, w, h] of [[0, 2.5, 4.2], [-3.45, 1.4, 3.0], [3.45, 1.4, 3.0]]) {
    mesh(box(w + 0.4, h, 0.14), trim, [x, h / 2, 4.14], g); mesh(new THREE.CircleGeometry((w + 0.4) / 2, 24, 0, Math.PI), trim, [x, h, 4.22], g);
    mesh(box(w, h - 0.1, 0.12), dark, [x, h / 2, 4.22], g); mesh(new THREE.CircleGeometry(w / 2, 24, 0, Math.PI), dark, [x, h - 0.1, 4.29], g);
  }
  const lit = glow(0xffb45a);
  mesh(new THREE.CircleGeometry(0.75, 28), lit, [0, 6.6, 4.13], g, { cast: false }); mesh(tor(0.8, 0.13), trim, [0, 6.6, 4.18], g);
  for (let i = 0; i < 4; i++) mesh(box(1.5, 0.06, 0.04), dark, [0, 6.6, 4.2], g, { r: [0, 0, (i * Math.PI) / 4] });
  // cúpula con tambor, ventanas encendidas y linterna
  mesh(cyl(4.0, 4.0, 3.0, 32), white, [0, 9.8, -3], g);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; mesh(box(0.7, 1.5, 0.1), lit, [Math.sin(a) * 4.01, 9.8, -3 + Math.cos(a) * 4.01], g, { r: [0, a, 0], cast: false }); mesh(box(0.28, 3.0, 0.28), trim, [Math.sin(a + 0.26) * 4.1, 9.8, -3 + Math.cos(a + 0.26) * 4.1], g); }
  mesh(tor(4.1, 0.24, Math.PI * 2, 40), trim, [0, 11.35, -3], g, { r: [Math.PI / 2, 0, 0] });
  const dome = lam(0xb8c4d0, { color: 0xb8c4d0 });
  mesh(new THREE.SphereGeometry(3.9, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), dome, [0, 11.4, -3], g, { s: [1, 1.12, 1] });
  for (let i = 0; i < 12; i++) mesh(new THREE.TorusGeometry(3.93, 0.09, 6, 24, Math.PI / 2), trim, [0, 11.4, -3], g, { r: [0, (i / 12) * Math.PI * 2, 0], s: [1, 1.12, 1] });
  mesh(cyl(0.8, 0.9, 1.4, 16), white, [0, 16.3, -3], g); mesh(sph(0.82, 16, 10), dome, [0, 17.0, -3], g);
  mesh(box(0.14, 1.3, 0.14), dark, [0, 18.4, -3], g); mesh(box(0.7, 0.14, 0.14), dark, [0, 18.55, -3], g);
  for (let i = 0; i < 3; i++) mesh(box(15 - i * 0.9, 0.18, 1.0), trim, [0, 0.09 + i * 0.17, 6.3 - i * 0.7], g);
}

function clockTower(still, scene) {
  const x = -12.6, z = -14.6, g = group(still, [x, 0, z]);
  const brick = lam(0xffffff, { map: brickTex(2, 5) }), trim = lam(0xe0d4bc), dark = lam(0x32200f);
  mesh(box(4.2, 13, 4.2), brick, [0, 6.5, 0], g);
  for (const y of [0.3, 4.4, 9.2, 13.1]) mesh(box(4.6, 0.36, 4.6), trim, [0, y, 0], g);
  mesh(box(1.5, 2.6, 0.12), dark, [0, 1.3, 2.13], g); mesh(new THREE.CircleGeometry(0.75, 20, 0, Math.PI), dark, [0, 2.6, 2.19], g);
  mesh(box(0.9, 1.3, 0.1), glow(0xffb45a), [0, 6.6, 2.12], g, { cast: false }); mesh(box(0.08, 1.3, 0.04), dark, [0, 6.6, 2.19], g);
  mesh(box(3.4, 2.8, 3.4), brick, [0, 14.6, 0], g);
  for (const [ax, az, a] of [[0, 1, 0], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) mesh(box(1.1, 1.8, 0.1), dark, [ax * 1.72, 14.5, az * 1.72], g, { r: [0, a, 0] });
  mesh(box(3.8, 0.3, 3.8), trim, [0, 16.1, 0], g);
  mesh(cone(2.6, 2.2, 4), lam(0xffffff, { map: tileTex(31) }), [0, 17.3, 0], g, { r: [0, Math.PI / 4, 0] });
  mesh(box(0.12, 1.2, 0.12), dark, [0, 18.9, 0], g); mesh(box(0.6, 0.12, 0.12), dark, [0, 19.1, 0], g);
  const face = canvasTex(256, 256, (c, w) => {
    c.fillStyle = '#fff6dc'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill(); c.strokeStyle = '#3a2410'; c.lineWidth = 9; c.stroke();
    c.fillStyle = '#2a1a0a'; c.font = '700 28px Figtree'; c.textAlign = 'center'; c.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { const a = (i / 12) * 6.283; c.fillText(n, 128 + Math.sin(a) * 94, 128 - Math.cos(a) * 94); });
    c.lineCap = 'round'; c.lineWidth = 9; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + 56, 128); c.stroke(); // las tres en punto
    c.lineWidth = 6; c.beginPath(); c.moveTo(128, 128); c.lineTo(128, 46); c.stroke();
  });
  for (const [ax, az, a] of [[0, 1, 0], [1, 0, Math.PI / 2]]) {
    mesh(new THREE.CircleGeometry(1.35, 36), new THREE.MeshBasicMaterial({ map: face, color: 0xffefc8 }), [ax * 2.13, 11.2, az * 2.13], g, { r: [0, a, 0], cast: false });
    mesh(tor(1.4, 0.12), trim, [ax * 2.14, 11.2, az * 2.14], g, { r: [0, a, 0] });
  }
  const h = sprite(dotTex(), 0xffd890, 0.28, 7, scene, true); h.position.set(x, 11.2, z + 2.4);
}

function church(still, x, z, a, k = 1) {
  const g = group(still, [x, 0, z]); g.rotation.y = a; g.scale.setScalar(k);
  const white = lam(0xf4efe2), trim = lam(0xd6c8ac), dark = lam(0x3a2414), tile = lam(0xffffff, { map: tileTex(41), side: THREE.DoubleSide });
  mesh(box(8, 6.4, 11), white, [0, 3.2, -1], g);
  for (const s of [-1, 1]) mesh(box(4.8, 0.2, 11.6), tile, [s * 2.1, 7.3, -1], g, { r: [0, 0, -s * 0.46] });
  mesh(box(8.4, 7.6, 0.6), white, [0, 3.8, 4.6], g); mesh(box(5, 1.4, 0.6), white, [0, 8.3, 4.6], g); mesh(new THREE.CircleGeometry(1.5, 24, 0, Math.PI), white, [0, 9.0, 4.92], g);
  for (const y of [7.6, 9.0]) mesh(box(y > 8 ? 5.4 : 8.8, 0.22, 0.8), trim, [0, y, 4.7], g);
  mesh(box(2, 3.4, 0.12), dark, [0, 1.7, 4.93], g); mesh(new THREE.CircleGeometry(1, 20, 0, Math.PI), dark, [0, 3.4, 4.98], g);
  mesh(new THREE.CircleGeometry(0.55, 22), glow(0xffb45a), [0, 5.6, 4.93], g, { cast: false }); mesh(tor(0.6, 0.1), trim, [0, 5.6, 4.96], g);
  mesh(box(3, 12, 3), white, [-5.4, 6, 3], g); mesh(box(3.3, 0.3, 3.3), trim, [-5.4, 12.1, 3], g); mesh(box(3.3, 0.24, 3.3), trim, [-5.4, 8.6, 3], g);
  for (const s of [-1, 1]) mesh(box(0.6, 1.3, 0.1), dark, [-5.4 + s * 0.6, 10.2, 4.52], g);
  mesh(new THREE.SphereGeometry(1.6, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xb04a2c), [-5.4, 12.25, 3], g);
  mesh(box(0.12, 1.2, 0.12), dark, [-5.4, 14.3, 3], g); mesh(box(0.56, 0.12, 0.12), dark, [-5.4, 14.45, 3], g);
  mesh(box(0.16, 1.4, 0.16), dark, [0, 10.9, 4.6], g); mesh(box(0.8, 0.16, 0.16), dark, [0, 11.1, 4.6], g);
}

function park(scene, still, fl) {
  const r = rng(77), stone = lam(0xb8b0a0), grass = lam(0xffffff, { map: groundTex('#4f6e34', ['#3a5426', '#6c8c42', '#2c421c'], 4, 4, 9) });
  mesh(box(31, 0.14, 31), lam(0xffffff, { map: cobbleTex(8, 8) }), [0, 0.02, 0], scene, { cast: false });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    mesh(box(10.6, 0.12, 10.6), grass, [sx * 8.3, 0.1, sz * 8.3], scene, { cast: false });
    for (const [dx, dz, w, d] of [[0, 5.45, 11.2, 0.35], [0, -5.45, 11.2, 0.35], [5.45, 0, 0.35, 11.2], [-5.45, 0, 0.35, 11.2]]) mesh(box(w, 0.3, d), stone, [sx * 8.3 + dx, 0.15, sz * 8.3 + dz], still);
    if (!(sx < 0 && sz < 0)) fl.palm(sx * 11.4, sz * 11.4, 1.25);
    if (!(sx < 0 && sz < 0)) fl.tree(sx * 6.4, sz * 6.8, 0.95, 0x3f7a34);
    for (let i = 0; i < 22; i++) fl.bush(sx * (4 + r() * 8.6), sz * (4 + r() * 8.6), 0.25 + r() * 0.3);
    fl.grass(sx * 3.4, sz * 3.4, sx * 13.2, sz * 13.2, 240, 0.16);
  }
  // estatua central y fuente
  mesh(cyl(2.4, 2.6, 0.5, 32), stone, [0, 0.25, 0], still); mesh(cyl(2.15, 2.15, 0.1, 32), lam(0x2a5a88, { color: 0x2a5a88, emissive: 0x0a1c34 }), [0, 0.52, 0], scene, { cast: false });
  mesh(box(1.1, 2.4, 1.1), stone, [0, 1.7, 0], still); mesh(box(1.5, 0.3, 1.5), stone, [0, 3.0, 0], still);
  const bronze = lam(0x4a6a58);
  mesh(cyl(0.2, 0.34, 1.1, 12), bronze, [0, 3.7, 0], still); mesh(sph(0.2, 12, 10), bronze, [0, 4.5, 0], still); mesh(box(0.7, 0.12, 0.14), bronze, [0.2, 4.0, 0], still, { r: [0, 0, 0.5] });
  for (const [x, z, a] of [[2.9, 6, -Math.PI / 2], [-2.9, 6, Math.PI / 2], [2.9, -6, -Math.PI / 2], [-6, 2.9, Math.PI], [6, 2.9, Math.PI]]) {
    const b = group(still, [x, 0, z]); b.rotation.y = a; const wd = lam(0x5a3a20);
    mesh(box(2, 0.1, 0.5), wd, [0, 0.55, 0], b); mesh(box(2, 0.42, 0.08), wd, [0, 0.94, -0.24], b); for (const s of [-1, 1]) mesh(box(0.1, 0.55, 0.46), lam(0x23242c), [s * 0.88, 0.28, 0], b);
  }
  return [[-3.2, 3.2], [3.2, 3.2], [-3.2, -3.2], [3.2, -3.2], [-14.6, 14.6], [14.6, 14.6], [14.6, -14.6], [-3.2, 13.6], [3.2, 13.6], [-14.6, 0], [14.6, 0]];
}

function bridge(scene, still, fl) {
  const water = makeWater(16, 420); water.mesh.position.set(RIVER_X, 0.06, -60); scene.add(water.mesh);
  const brick = lam(0xffffff, { map: brickTex(6, 1) }), trim = lam(0xcdbb9c), r = rng(58);
  // puente del Humilladero: doce arcos de ladrillo
  const z = -12;
  for (let i = 0; i < 9; i++) {
    const x = RIVER_X - 13 + i * 3.25;
    mesh(new THREE.TorusGeometry(1.32, 0.34, 8, 20, Math.PI), brick, [x, 1.0, z - 1.6], still);
    mesh(new THREE.TorusGeometry(1.32, 0.34, 8, 20, Math.PI), brick, [x, 1.0, z + 1.6], still);
    mesh(box(0.66, 1.5, 3.6), brick, [x - 1.62, 0.6, z], still);
  }
  mesh(box(30, 0.55, 4), brick, [RIVER_X, 2.85, z], still);
  for (const s of [-1, 1]) { mesh(box(30, 0.6, 0.3), brick, [RIVER_X, 3.4, z + s * 1.9], still); mesh(box(30, 0.14, 0.44), trim, [RIVER_X, 3.76, z + s * 1.9], still); }
  for (const s of [-1, 1]) mesh(box(30, 0.5, 0.6), brick, [RIVER_X, 2.45, z + s * 1.75], still);
  for (let i = 0; i < 150; i++) { const s = i % 2 ? 1 : -1; fl.bush(RIVER_X + s * (8.4 + r() * 2), -190 + r() * 260, 0.5 + r() * 0.8); }
  for (let i = 0; i < 50; i++) { const s = i % 2 ? 1 : -1; fl.tree(RIVER_X + s * (10 + r() * 2), -180 + r() * 240, 0.8 + r() * 0.8); }
  return water;
}

function hills(scene, still, fl) {
  const r = rng(91);
  const green = lam(0xffffff, { map: groundTex('#4a6834', ['#384f26', '#668640', '#2c421c'], 14, 10, 33) });
  // morro de Tulcán, con el jinete en la cima
  const mx = -62, mz = 46;
  mesh(new THREE.ConeGeometry(26, 17, 48, 6, true), green, [mx, 8.3, mz], scene, { cast: false });
  mesh(cyl(2.2, 3.4, 1.6, 20), lam(0x8a8478), [mx, 16.6, mz], still);
  const br = lam(0x2c3c34);
  mesh(sph(0.9, 14, 10), br, [mx, 19.0, mz], still, { s: [1.7, 0.9, 0.8] });
  for (const [dx, dz] of [[-1, -0.4], [-1, 0.4], [1, -0.4], [1, 0.4]]) mesh(cyl(0.14, 0.14, 1.5, 8), br, [mx + dx, 18.1, mz + dz], still);
  mesh(cyl(0.22, 0.4, 1.4, 8), br, [mx + 1.5, 19.7, mz], still, { r: [0, 0, -0.6] }); mesh(sph(0.34, 10, 8), br, [mx + 2.0, 20.4, mz], still, { s: [1.5, 0.8, 0.8] });
  mesh(cyl(0.3, 0.42, 1.3, 10), br, [mx, 20.2, mz], still); mesh(sph(0.34, 10, 8), br, [mx, 21.1, mz], still);
  for (let i = 0; i < 90; i++) { const a = r() * 6.28, q = 6 + r() * 18; fl.bush(mx + Math.cos(a) * q, mz + Math.sin(a) * q, 0.4 + r() * 0.7, undefined, 17 * (1 - q / 26) - 0.5); }
  // cerros que rodean la ciudad
  for (const [x, z, R, sy] of [[-175, -120, 74, 0.42], [178, -130, 80, 0.46], [-170, 40, 62, 0.4], [182, 30, 66, 0.4], [-80, -215, 70, 0.34], [96, -225, 76, 0.36]]) {
    mesh(new THREE.SphereGeometry(R, 40, 22), green, [x, -R * sy * 0.2, z], scene, { s: [1, sy, 1], cast: false });
    for (let i = 0; i < 30; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.85 * R; fl.tree(x + Math.cos(a) * q, z + Math.sin(a) * q, 1.4 + r() * 1.2, undefined, R * sy * (Math.sqrt(1 - (q / R) ** 2) - 0.2) - 1); }
  }
  // volcán Puracé con su fumarola
  const rock = new THREE.MeshLambertMaterial({ color: 0x34487c, emissive: 0x1c2c58, fog: false }), snow = new THREE.MeshLambertMaterial({ color: 0xdce6ff, emissive: 0x3c4c7c, fog: false });
  mesh(new THREE.CylinderGeometry(13, 150, 96, 56, 1, true), rock, [-34, 44, -395], scene, { cast: false });
  mesh(new THREE.CylinderGeometry(13.2, 37, 17, 56, 1, true), snow, [-34, 83.6, -395], scene, { cast: false });
  for (let i = 0; i < 14; i++) { const s = sprite(puffTex(), 0xc4d4f4, 0.5 - i * 0.02, 18 + i * 4.2, scene); s.material.fog = false; s.position.set(-34 + i * i * 0.45, 96 + i * 5.4, -395); }
}

export function popayanScene() {
  const scene = new THREE.Scene();
  const L = rig(scene), still = new THREE.Group(), fl = makeFlora(scene), r = rng(12);
  mesh(new THREE.PlaneGeometry(900, 900), lam(0xffffff, { map: groundTex('#3f5a2e', ['#2e4420', '#587838', '#243418'], 80, 80, 31) }), [0, -0.12, -100], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  // calles empedradas
  mesh(new THREE.PlaneGeometry(282, 262), lam(0xffffff, { map: cobbleTex(70, 65) }), [0, -0.05, -28], scene, { r: [-Math.PI / 2, 0, 0], cast: false });
  const city = cityBlocks(scene);
  const parkLamps = park(scene, still, fl);
  lampPosts(scene, [...city.lamps, ...parkLamps]);
  cathedral(still, scene, city.mats);
  clockTower(still, scene);
  church(still, -47, -67, 0.0, 1.0); church(still, 49, -48, 0.0, 0.92); church(still, -48, 30, Math.PI / 2, 0.85); church(still, 30, -105, 0, 1.05);
  const water = bridge(scene, still, fl);
  hills(scene, still, fl);
  for (const [x, z] of city.patios) if (r() < 0.75) fl.tree(x + (r() - 0.5) * 3, z + (r() - 0.5) * 3, 0.7 + r() * 0.5);
  for (let i = 0; i < 320; i++) { const x = (r() - 0.5) * 330, z = -270 + r() * 380; if (Math.abs(x) < 142 && z > -162 && z < 104) continue; fl.tree(x, z, 1 + r() * 1.2); }
  fl.build();
  bake(scene, still);
  const air = motes({ n: 420, box: [-22, 0.2, -22, 22, 9, 30], size: 0.08, color: 0xdce8ff, opacity: 0.65, additive: false, seed: 7 }); scene.add(air);
  const bugs = motes({ n: 120, box: [-15, 0.4, -15, 15, 3.4, 15], size: 0.11, color: 0xfff07a, opacity: 0.85, seed: 5 }); scene.add(bugs);
  const mist = mistLayer(scene, 46, [220, -170, 40], 1.2, 9);
  return {
    scene, houses: city.count,
    preset(k) { L.apply(k, water); mist.set(PRE[k].mist[0], PRE[k].mist[1] * 0.8); },
    tick(t, focus) { L.aim(focus); air.tick(t, { rise: 0.04, drift: 1.8 }); bugs.tick(t, { drift: 0.7 }); mist.tick(t); },
  };
}
