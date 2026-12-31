// Caballo de cuerpo continuo, con paso de cuatro tiempos y los cascos apoyados
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lam, mesh, group, sph, cyl, box, tor, rng, clamp, smooth } from './util.js';

const TAU = Math.PI * 2, V = (a) => new THREE.Vector3(...a);

// tubo de secciones elípticas: [z, y, ancho, alto]
function loft(sec, n = 22) {
  const pos = [], idx = [], X = new THREE.Vector3(1, 0, 0);
  const P = sec.map(([z, y]) => new THREE.Vector3(0, y, z));
  sec.forEach(([, , rx, ry], i) => {
    const t = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize(), up = t.cross(X).normalize();
    for (let k = 0; k < n; k++) { const a = (k / n) * TAU; pos.push(Math.cos(a) * rx, P[i].y + up.y * Math.sin(a) * ry, P[i].z + up.z * Math.sin(a) * ry); }
  });
  for (let i = 0; i < sec.length - 1; i++) for (let k = 0; k < n; k++) {
    const a = i * n + k, b = i * n + ((k + 1) % n), c = a + n, d = b + n;
    idx.push(a, b, c, c, b, d);
  }
  for (const [i, flip] of [[0, true], [sec.length - 1, false]]) {
    const c = pos.length / 3; pos.push(0, P[i].y, P[i].z);
    for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + ((k + 1) % n); if (flip) idx.push(c, b, a); else idx.push(c, a, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// mechones de crin o cola
function strands(list) {
  const up = new THREE.Vector3(0, 1, 0), cone = new THREE.ConeGeometry(1, 1, 5);
  return mergeGeometries(list.map(([p, dir, len, r]) => {
    const d = V(dir).normalize(), g = cone.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(V(p).addScaledVector(d, len / 2), new THREE.Quaternion().setFromUnitVectors(up, d), new THREE.Vector3(r, len, r)));
    return g;
  }));
}

export function makeRealHorse({ coat = 0x7a3e1c, mane = 0x1c100a, blaze = true, saddled = true, blanket = 0x8a2a24, socks = 0xe8dcc8, seed = 3 } = {}) {
  const g = new THREE.Group(), body = group(g), r = rng(seed);
  const m = lam(coat, { color: coat }), hair = lam(mane), hoof = lam(0x2a1e16), white = lam(socks), leather = lam(0x4a2a14), dark = lam(0x100a08);
  mesh(loft([[-0.86, 1.46, 0.05, 0.08], [-0.78, 1.45, 0.2, 0.25], [-0.6, 1.43, 0.3, 0.34], [-0.36, 1.39, 0.31, 0.345], [-0.05, 1.34, 0.3, 0.345], [0.22, 1.37, 0.3, 0.355], [0.42, 1.43, 0.285, 0.355], [0.6, 1.38, 0.25, 0.31], [0.72, 1.33, 0.14, 0.2], [0.76, 1.32, 0.05, 0.08]]), m, [0, 0, 0], body);
  for (const s of [-1, 1]) { mesh(sph(0.19, 20, 14), m, [s * 0.15, 1.36, -0.56], body, { s: [0.95, 1.35, 1.25] }); mesh(sph(0.17, 20, 14), m, [s * 0.14, 1.31, 0.48], body, { s: [0.85, 1.35, 1.0] }); }

  // cuello y cabeza, que cabecean desde la cruz
  const PV = [0, 1.5, 0.46], neck = group(body, PV), off = group(neck, [0, -PV[1], -PV[2]]);
  mesh(loft([[0.34, 1.46, 0.21, 0.27], [0.56, 1.64, 0.165, 0.25], [0.74, 1.85, 0.125, 0.2], [0.89, 2.04, 0.1, 0.155], [1.0, 2.17, 0.095, 0.125]]), m, [0, 0, 0], off);
  mesh(loft([[0.93, 2.2, 0.06, 0.07], [1.02, 2.21, 0.115, 0.135], [1.16, 2.11, 0.122, 0.15], [1.3, 1.96, 0.088, 0.108], [1.42, 1.8, 0.074, 0.092], [1.49, 1.72, 0.066, 0.075], [1.52, 1.69, 0.03, 0.035]]), m, [0, 0, 0], off);
  mesh(sph(0.078, 16, 12), lam(0x3a2418), [0, 1.73, 1.47], off, { s: [1, 0.85, 1] });
  if (blaze) mesh(loft([[1.08, 2.262, 0.028, 0.012], [1.2, 2.175, 0.042, 0.012], [1.36, 1.984, 0.024, 0.012], [1.46, 1.83, 0.03, 0.012]]), white, [0, 0, 0], off);
  const ears = [-1, 1].map((s) => {
    const e = group(off, [s * 0.072, 2.3, 1.0]);
    mesh(new THREE.ConeGeometry(0.045, 0.17, 10), m, [0, 0.075, 0], e, { s: [1, 1, 0.6] });
    mesh(new THREE.ConeGeometry(0.024, 0.11, 8), dark, [0, 0.065, 0.022], e, { s: [1, 1, 0.35], cast: false });
    return e;
  });
  for (const s of [-1, 1]) {
    mesh(sph(0.034, 14, 10), dark, [s * 0.112, 2.115, 1.17], off, { s: [0.6, 1, 1.15] });
    mesh(sph(0.009, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), [s * 0.133, 2.128, 1.185], off, { cast: false });
    mesh(tor(0.038, 0.011), m, [s * 0.112, 2.118, 1.17], off, { r: [0, Math.PI / 2, 0], cast: false });
    mesh(sph(0.02, 8, 6), dark, [s * 0.05, 1.74, 1.515], off, { s: [0.8, 1, 0.5], cast: false });
  }
  mesh(box(0.1, 0.012, 0.09), dark, [0, 1.665, 1.485], off, { r: [0.75, 0, 0], cast: false });
  const manes = [];
  for (let i = 0; i < 46; i++) { const u = i / 45, z = 0.34 + u * 0.66, y = 1.72 + u * 0.57 - Math.sin(u * Math.PI) * 0.015; manes.push([[0.02, y, z], [0.55 + r() * 0.5, -0.75, -0.45 - r() * 0.3], 0.22 + r() * 0.17, 0.028]); }
  for (let i = 0; i < 9; i++) manes.push([[(r() - 0.5) * 0.09, 2.31, 1.02], [(r() - 0.5) * 0.5, -0.35, 1], 0.15 + r() * 0.1, 0.022]);
  mesh(strands(manes), hair, [0, 0, 0], off);

  const tail = group(body, [0, 1.55, -0.82]), tl = [];
  for (let i = 0; i < 60; i++) tl.push([[(r() - 0.5) * 0.09, -r() * 0.22, -r() * 0.16], [(r() - 0.5) * 0.3, -1, -0.32 - r() * 0.25 + (i % 5) * 0.02], 0.5 + r() * 0.48, 0.028]);
  mesh(strands(tl), hair, [0, 0, 0], tail);
  mesh(cyl(0.07, 0.045, 0.3, 10), m, [0, -0.08, -0.08], tail, { r: [0.8, 0, 0] });

  if (saddled) {
    const bl = lam(blanket);
    mesh(loft([[-0.3, 1.4, 0.325, 0.355], [-0.05, 1.355, 0.318, 0.36], [0.24, 1.385, 0.318, 0.37], [0.4, 1.43, 0.3, 0.372]]), bl, [0, 0.012, 0], body);
    mesh(sph(0.2, 22, 14), leather, [0, 1.775, 0.05], body, { s: [1.1, 0.42, 1.55] });
    mesh(tor(0.14, 0.04, Math.PI, 18), leather, [0, 1.78, 0.3], body);
    mesh(tor(0.16, 0.045, Math.PI, 18), leather, [0, 1.79, -0.22], body);
    mesh(cyl(0.028, 0.035, 0.11, 10), leather, [0, 1.94, 0.3], body);
    mesh(tor(0.335, 0.028, TAU, 40), leather, [0, 1.37, 0.1], body, { s: [0.95, 1.07, 1] });
    for (const s of [-1, 1]) {
      mesh(box(0.03, 0.52, 0.07), leather, [s * 0.335, 1.45, 0.14], body);
      mesh(tor(0.075, 0.017), lam(0xc8a040), [s * 0.345, 1.13, 0.14], body, { r: [0, Math.PI / 2, 0] });
    }
  }
  // cabezada y riendas
  for (const [z, y, rr, a] of [[1.36, 1.89, 0.097, 0.9], [1.08, 2.17, 0.136, 0.75]]) mesh(tor(rr, 0.013, TAU, 30), leather, [0, y, z], off, { r: [a, 0, 0], s: [0.93, 1.05, 1] });
  for (const s of [-1, 1]) mesh(cyl(0.011, 0.011, 0.44, 6), leather, [s * 0.11, 2.03, 1.22], off, { r: [2.26, 0, 0] });
  const reins = [-1, 1].map((s) => { const c = mesh(cyl(0.01, 0.01, 1, 6), leather, [0, 0, 0], g); c.userData.s = s; return c; });

  // patas: dos huesos con estiramiento leve para que el casco llegue siempre al suelo
  const leg = (x, z, front) => {
    const Jy = front ? 1.13 : 1.22, A = front ? 0.53 : 0.63, B = front ? 0.53 : 0.6;
    const up = group(g, [x, Jy, z]);
    const um = mesh(cyl(front ? 0.115 : 0.135, 0.062, 1, 16), m, [0, -A / 2, 0], up); um.scale.y = A;
    mesh(sph(front ? 0.12 : 0.14, 16, 12), m, [0, 0.02, 0], up, { s: [0.85, 1.4, 1.05] });
    const kn = group(up, [0, -A, 0]);
    mesh(sph(0.068, 14, 10), m, [0, 0, 0], kn, { s: [1, 1.15, 1.05] });
    const lm = mesh(cyl(0.052, 0.042, 1, 14), m, [0, -B / 2, 0], kn); lm.scale.y = B - 0.08;
    const ft = group(kn, [0, -B, 0]);
    mesh(sph(0.056, 12, 10), socks ? white : m, [0, 0.085, 0], ft);
    mesh(cyl(0.048, 0.058, 0.09, 14), socks ? white : m, [0, 0.035, 0.012], ft, { r: [-0.3, 0, 0] });
    mesh(cyl(0.062, 0.088, 0.1, 18), hoof, [0, -0.028, 0.035], ft);
    return { up, um, kn, lm, ft, Jy, A, B, z, front };
  };
  // orden del paso: trasera izquierda, delantera izquierda, trasera derecha, delantera derecha
  const legs = [[leg(-0.19, -0.6, false), 0], [leg(-0.17, 0.52, true), 0.25], [leg(0.19, -0.6, false), 0.5], [leg(0.17, 0.52, true), 0.75]];
  const solve = (L, z, y, pitch) => {
    const dy = y - L.Jy, raw = Math.hypot(z, dy), k = Math.max(1, raw / (L.A + L.B - 0.006)), A = L.A * k, B = L.B * k, rr = clamp(raw, 0.3, A + B - 0.004);
    const a = Math.acos(clamp((A * A + rr * rr - B * B) / (2 * A * rr), -1, 1)), b = Math.PI - Math.acos(clamp((A * A + B * B - rr * rr) / (2 * A * B), -1, 1));
    const bend = L.front ? 1 : -1, th = Math.atan2(z, -dy) + a * bend;
    L.up.rotation.x = -th; L.kn.rotation.x = b * bend; L.ft.rotation.x = th - b * bend + pitch;
    L.um.scale.y = A; L.um.position.y = -A / 2; L.kn.position.y = -A; L.lm.scale.y = B - 0.08; L.lm.position.y = -B / 2 + 0.02; L.ft.position.y = -B;
  };
  const D = 1.3, ST = 0.65, half = (D * ST) / 2;
  g.tick = (t, { dist = 0, moving = false, neigh = 0, hands = null } = {}) => {
    const u0 = (((dist / D) % 1) + 1) % 1;
    body.position.y = moving ? Math.cos(u0 * TAU * 2) * 0.02 : Math.sin(t * 1.6) * 0.004;
    body.rotation.z = moving ? Math.sin(u0 * TAU) * 0.018 : 0;
    for (const [L, off_] of legs) {
      if (!moving) { solve(L, L.front ? 0.03 : -0.02, 0.078, 0); continue; }
      const u = (u0 + off_) % 1;
      let z, y = 0.078, pitch = 0;
      if (u < ST) { z = half * (1 - (2 * u) / ST); pitch = 0.45 * smooth((u - ST + 0.14) / 0.14); y += 0.045 * (pitch / 0.45); }
      else { const s = (u - ST) / (1 - ST); z = -half + 2 * half * smooth(s); y += (L.front ? 0.24 : 0.17) * Math.sin(Math.PI * s) + 0.045 * (1 - s); pitch = (L.front ? 1.0 : 0.7) * Math.sin(Math.PI * Math.min(1, s * 1.25)) + 0.45 * (1 - s) * (1 - s); }
      solve(L, z, y, pitch);
    }
    neck.rotation.x = (moving ? Math.sin(u0 * TAU * 2 + 0.6) * 0.065 : Math.sin(t * 0.7 + seed) * 0.05 + Math.max(0, Math.sin(t * 0.33 + seed)) ** 6 * 0.35) - neigh * 0.45;
    neck.rotation.y = moving ? 0 : Math.sin(t * 0.45 + seed) * 0.12;
    ears.forEach((e, i) => e.rotation.set(Math.sin(t * 2.3 + i * 2 + seed) * 0.12 - neigh * 0.5, 0, (i ? -1 : 1) * 0.16));
    tail.rotation.set(Math.sin(t * 1.3) * 0.08, 0, Math.sin(t * 2.1 + seed) * 0.16 * (moving ? 1 : 0.6));
    // las riendas van de la boca a la montura (o a las manos del jinete)
    g.updateMatrixWorld(true);
    reins.forEach((c) => {
      const s = c.userData.s, a = g.worldToLocal(off.localToWorld(V([s * 0.085, 1.76, 1.42])));
      const b = hands ? g.worldToLocal(hands[s > 0 ? 1 : 0].clone()) : V([s * 0.06, 1.87 + body.position.y, 0.34]);
      const d = b.clone().sub(a), len = d.length(); c.position.copy(a).addScaledVector(d, 0.5); c.scale.y = len; c.quaternion.setFromUnitVectors(V([0, 1, 0]), d.normalize());
    });
  };
  g.saddleY = () => body.position.y + 1.86;
  g.tick(0);
  return g;
}

// sienta al muñeco en la montura, con las piernas a los lados y las riendas en las manos
export function mount(d, h, t, x, z, ry, { dist = 0, moving = false, neigh = 0, pose = {} } = {}) {
  h.visible = true; h.position.set(x, 0, z); h.rotation.set(0, ry, 0);
  d.at(x + Math.sin(ry) * 0.04, h.saddleY() - 0.62, z + Math.cos(ry) * 0.04, ry);
  d.pose(t, { sit: true, armL: [-0.55, 0, 0.12], armR: [-0.55, 0, -0.12], elbowL: -1.05, elbowR: -1.05, lean: 0.02 + (moving ? Math.sin((dist / 1.3) * TAU * 2) * 0.025 : 0), ...pose });
  d.legs.forEach((l, i) => { const s = i ? 1 : -1; l.up.rotation.set(-0.95, 0, s * 0.62); l.kn.rotation.set(1.05, 0, -s * 0.42); l.foot.rotation.set(-0.1, 0, -s * 0.1); });
  d.root.updateMatrixWorld(true);
  h.tick(t, { dist, moving, neigh, hands: d.arms.map((a) => a.hand.getWorldPosition(new THREE.Vector3())) });
}
