// Cielo, montañas, agua y vegetación
import * as THREE from 'three';
import { canvasTex, lam, mesh, group, sph, cyl, rng, grain } from './util.js';

export const uTime = { value: 0 };

export function makeSky() {
  const clouds = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const r = rng(11);
    for (let k = 0; k < 90; k++) {
      const cx = r() * w, cy = h * 0.12 + r() * h * 0.78, len = 60 + r() * 190;
      for (let i = 0; i < 38; i++) {
        const x = cx + (r() - 0.5) * len, y = cy + (r() - 0.5) * len * 0.14, s = 8 + r() * 26;
        for (const dx of [-w, 0, w]) {
          const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, s);
          gr.addColorStop(0, 'rgba(255,255,255,.11)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr; g.fillRect(x + dx - s, y - s, s * 2, s * 2);
        }
      }
    }
  });
  clouds.colorSpace = THREE.NoColorSpace;
  const u = {
    top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() },
    sunCol: { value: new THREE.Color() }, cloudCol: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 0.2, -1) },
    disc: { value: 0.022 }, stars: { value: 0 }, clouds: { value: clouds }, time: uTime,
  };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 top, mid, hor, sunCol, cloudCol, sunDir; uniform float disc, stars, time; uniform sampler2D clouds; varying vec3 vd;
      float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
      void main(){
        vec3 d = normalize(vd); float h = max(d.y, 0.0);
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.16, h)); c = mix(c, top, smoothstep(0.14, 0.5, h));
        vec2 uv = vec2(atan(d.z, d.x)/6.2832 + time*0.0015, clamp(h*1.9 + 0.02, 0.0, 1.0));
        float cl = texture2D(clouds, uv).r;
        float s = max(dot(d, normalize(sunDir)), 0.0);
        vec3 cc = cloudCol + sunCol * pow(s, 6.0) * 0.5;
        c = mix(c, cc, clamp(cl*1.5, 0.0, 0.85) * smoothstep(0.0, 0.05, h));
        c += sunCol * (pow(s, 40.0)*0.35 + smoothstep(1.0 - disc*disc*0.5, 1.0 - disc*disc*0.34, s)*1.0);
        if (stars > 0.0) { vec3 g = d*190.0, q = floor(g); float st = step(0.993, hash(q)) * smoothstep(0.42, 0.12, length(fract(g) - 0.5)); c += vec3(st) * stars * (0.55+0.45*sin(time*3.0+hash(q+1.0)*30.0)) * smoothstep(0.08,0.25,h) * (1.0-cl); }
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 32), mat);
  m.frustumCulled = false; m.renderOrder = -10;
  return { mesh: m, u };
}

export function makeRidge(radius, base, amp, seed) {
  const r = rng(seed), N = 220, pos = [], idx = [];
  const ph = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const h = base + amp * (0.55 * Math.abs(Math.sin(a * 7 + ph[0])) + 0.3 * Math.sin(a * 17 + ph[1]) + 0.12 * Math.sin(a * 43 + ph[2])) + (r() - 0.5) * amp * 0.08;
    pos.push(Math.cos(a) * radius, -5, Math.sin(a) * radius, Math.cos(a) * radius, h, Math.sin(a) * radius);
    if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x446688, fog: false, side: THREE.DoubleSide }));
  m.frustumCulled = false;
  return m;
}

function normalMap() {
  const N = 256, data = new Uint8Array(N * N * 4), r = rng(4);
  const waves = [];
  for (let i = 0; i < 24; i++) { const kx = Math.round((r() - 0.5) * 16), ky = Math.round((r() - 0.5) * 22); if (kx || ky) waves.push([kx, ky, r() * 6.28, 1 / (1 + Math.hypot(kx, ky))]); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let dx = 0, dy = 0;
    for (const [kx, ky, p, a] of waves) { const c = Math.cos((kx * x + ky * y) / N * 6.2832 + p) * a; dx += c * kx; dy += c * ky; }
    const i = (y * N + x) * 4;
    data[i] = Math.max(0, Math.min(255, 128 + dx * 22)); data[i + 1] = Math.max(0, Math.min(255, 128 + dy * 22)); data[i + 2] = 255; data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

export function makeWater(w, d) {
  const u = {
    nmap: { value: normalMap() }, time: uTime,
    deep: { value: new THREE.Color(0x16423c) }, hor: { value: new THREE.Color() }, top: { value: new THREE.Color() },
    sunCol: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() },
    fogColor: { value: new THREE.Color() }, fogNear: { value: 40 }, fogFar: { value: 250 }, boil: { value: 0 }, boilPos: { value: new THREE.Vector2() },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: 'varying vec3 wp; void main(){ vec4 p = modelMatrix * vec4(position,1.); wp = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform sampler2D nmap; uniform float time, fogNear, fogFar, boil; uniform vec2 boilPos; uniform vec3 deep, hor, top, sunCol, sunDir, fogColor; varying vec3 wp;
      void main(){
        vec2 a = texture2D(nmap, wp.xz*0.055 + time*vec2(0.022,0.006)).xy*2.0-1.0;
        vec2 b = texture2D(nmap, wp.xz*0.17 + time*vec2(-0.018,0.021)).xy*2.0-1.0;
        float bd = boil * smoothstep(5.0, 0.5, distance(wp.xz, boilPos));
        vec2 c = texture2D(nmap, wp.xz*0.6 + time*vec2(0.21,-0.17)).xy*2.0-1.0;
        vec3 n = normalize(vec3((a.x*0.55+b.x*0.45) + c.x*bd*2.2, 2.6, (a.y*0.55+b.y*0.45) + c.y*bd*2.2));
        vec3 V = normalize(cameraPosition - wp); vec3 R = reflect(-V, n); R.y = abs(R.y);
        float fr = 0.06 + 0.94*pow(1.0 - max(dot(n,V),0.0), 3.0);
        vec3 sky = mix(hor, top, smoothstep(0.02, 0.55, R.y));
        vec3 col = mix(deep, sky, clamp(fr*1.25 + 0.08, 0.0, 0.92));
        float s = max(dot(R, normalize(sunDir)), 0.0);
        col += sunCol * (pow(s, 260.0)*2.2 + pow(s, 40.0)*0.22);
        col += sky * pow(max(a.x*b.y*3.0, 0.0), 2.0) * 0.35;
        col += vec3(0.75,0.85,0.8) * bd * smoothstep(0.35, 0.9, c.x*c.y*4.0+0.3) * 0.5;
        col = mix(col, fogColor, smoothstep(fogNear, fogFar, distance(cameraPosition, wp)));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2;
  return { mesh: m, u };
}

function sway(mat, amp, key) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = uTime;
    s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      float ph = instanceMatrix[3][0]*0.37 + instanceMatrix[3][2]*0.23;
      transformed.x += (sin(uTime*1.7 + ph + position.y*2.0) + 0.5*sin(uTime*3.1 + ph*3.0 + position.x*4.0)) * ${amp.toFixed(3)} * (abs(position.y) + 0.25);
      transformed.z += cos(uTime*1.3 + ph + position.x*3.0) * ${(amp * 0.5).toFixed(3)} * (abs(position.y) + 0.25);
      #endif`);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

const leafTex = () => canvasTex(64, 64, (g) => {
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(2, 32); g.quadraticCurveTo(24, 4, 62, 32); g.quadraticCurveTo(24, 60, 2, 32); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 2; g.beginPath(); g.moveTo(4, 32); g.lineTo(58, 32); g.stroke();
  for (let i = 14; i < 50; i += 9) { g.beginPath(); g.moveTo(i, 32); g.lineTo(i + 9, 22); g.moveTo(i, 32); g.lineTo(i + 9, 42); g.stroke(); }
});

function clusterGeo(n, size, seed) {
  const r = rng(seed), pos = [], nor = [], uv = [], idx = [], col = [];
  const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const th = r() * 6.28, ph = Math.acos(2 * r() - 1), rad = 0.45 + 0.55 * Math.sqrt(r());
    const cx = Math.sin(ph) * Math.cos(th) * rad, cy = Math.cos(ph) * rad * 0.75, cz = Math.sin(ph) * Math.sin(th) * rad;
    e.set((r() - 0.5) * 2, r() * 6.28, (r() - 0.5) * 2); q.setFromEuler(e);
    const s = size * (0.7 + r() * 0.6), shade = 0.62 + 0.38 * ((cy + 0.75) / 1.5) + (r() - 0.5) * 0.2;
    const base = pos.length / 3;
    for (const [x, y, u1, v1] of [[-1, -0.55, 0, 0], [1, -0.55, 1, 0], [1, 0.55, 1, 1], [-1, 0.55, 0, 1]]) {
      v.set(x * s, y * s, 0).applyQuaternion(q);
      pos.push(cx + v.x, cy + v.y, cz + v.z); uv.push(u1, v1); col.push(shade, shade, shade);
      const L = Math.hypot(cx, cy + 0.4, cz) || 1; nor.push(cx / L, (cy + 0.4) / L, cz / L);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

function frondGeo() {
  const pos = [], col = [], idx = [];
  const spine = (t) => [t * 3.4, Math.sin(t * 2.2) * 0.75 - t * t * 1.15, 0];
  const push = (p, c) => { pos.push(...p); col.push(c, c, c); return pos.length / 3 - 1; };
  for (let i = 1; i < 26; i++) {
    const t = i / 26, a = spine(t), b = spine(t + 0.028), len = 0.95 * Math.sin(t * 2.7 + 0.35);
    for (const s of [-1, 1]) {
      const tip = [a[0] + 0.38, a[1] - len * 0.38, s * len];
      idx.push(push(a, 0.75), push(b, 0.85), push(tip, 1.05));
    }
  }
  for (let i = 0; i < 12; i++) { const a = spine(i / 12), b = spine((i + 1) / 12); idx.push(push([a[0], a[1] + 0.035, 0], 1.2), push([b[0], b[1] + 0.02, 0], 1.2), push([a[0], a[1] - 0.035, 0], 1.0)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function tuftGeo(blades, h, w, seed) {
  const r = rng(seed), pos = [], col = [], nor = [], idx = [];
  for (let i = 0; i < blades; i++) {
    const a = r() * 6.28, rad = r() * 0.16, x = Math.cos(a) * rad, z = Math.sin(a) * rad, H = h * (0.6 + r() * 0.6), lean = (r() - 0.5) * 0.5 * h, k = pos.length / 3;
    pos.push(x - w, 0, z, x + w, 0, z, x + lean, H, z + (r() - 0.5) * 0.3 * h);
    col.push(0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1.15, 1.15, 1.15);
    nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    idx.push(k, k + 1, k + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

function instanced(geo, mat, list, parent, shadows = true) {
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  list.forEach((it, i) => {
    p.set(...it.p); e.set(...(it.r || [0, 0, 0]), 'YXZ'); q.setFromEuler(e); s.setScalar(it.s || 1);
    if (it.sy) s.y *= it.sy;
    M.compose(p, q, s); im.setMatrixAt(i, M); im.setColorAt(i, c.set(it.c));
  });
  im.castShadow = shadows; im.receiveShadow = true; im.frustumCulled = false;
  parent.add(im);
  return im;
}

// Bosque: se van anotando árboles, palmas, pasto y al final se construyen como instancias
export function makeFlora(parent) {
  const r = rng(21), clusters = [], fronds = [], grass = [], reeds = [];
  const bark = lam(0x5a3d27), palmBark = lam(0x8a6f4e), palmRing = lam(0x6e563b);
  const greens = [0x4f8a2e, 0x63993a, 0x3d7a33, 0x7da23c, 0x2f6b34];
  const limb = (a, b, r0, r1, mat) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const m = mesh(new THREE.CylinderGeometry(r1, r0, d.length(), 8), mat, null, parent);
    m.position.copy(A).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  };
  const api = {
    tree(x, z, s = 1, color, y = 0) {
      const c = color ?? greens[(r() * greens.length) | 0];
      const top = [x + (r() - 0.5) * 0.6 * s, y + 3.1 * s, z + (r() - 0.5) * 0.6 * s];
      limb([x, y - 0.1, z], top, 0.24 * s, 0.13 * s, bark);
      clusters.push({ p: [top[0], top[1] + 0.9 * s, top[2]], s: 1.55 * s, c });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * 6.28 + r(), e = [top[0] + Math.cos(a) * 1.35 * s, top[1] + (0.1 + r() * 0.8) * s, top[2] + Math.sin(a) * 1.35 * s];
        limb([top[0], top[1] - 0.6 * s, top[2]], e, 0.1 * s, 0.04 * s, bark);
        clusters.push({ p: e, s: (0.9 + r() * 0.4) * s, c, r: [0, r() * 6, 0] });
      }
    },
    palm(x, z, s = 1, y = 0) {
      let p = [x, y - 0.1, z];
      const lx = (r() - 0.5) * 0.3, lz = (r() - 0.5) * 0.3;
      for (let i = 0; i < 9; i++) {
        const n = [p[0] + lx * s * (i / 4), p[1] + 0.62 * s, p[2] + lz * s * (i / 4)];
        limb(p, n, (0.2 - i * 0.008) * s, (0.165 - i * 0.008) * s, i % 2 ? palmBark : palmRing);
        p = n;
      }
      for (let i = 0; i < 11; i++) fronds.push({ p, s: s * (0.8 + r() * 0.3), r: [0, (i / 11) * 6.28 + r() * 0.3, (i % 3) * 0.28 - 0.1], c: i % 4 === 3 ? 0x8a9a35 : 0x4e8c2c });
      for (let i = 0; i < 4; i++) mesh(sph(0.16, 10, 8), lam(0x6d5a22), [p[0] + Math.cos(i * 1.7) * 0.18, p[1] - 0.2, p[2] + Math.sin(i * 1.7) * 0.18], parent);
    },
    ceiba(x, z, s = 1) {
      limb([x, -0.2, z], [x, 7 * s, z], 1.05 * s, 0.6 * s, lam(0x8b7a62));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.28;
        limb([x + Math.cos(a) * 2.1 * s, -0.2, z + Math.sin(a) * 2.1 * s], [x + Math.cos(a) * 0.55 * s, 2.6 * s, z + Math.sin(a) * 0.55 * s], 0.3 * s, 0.14 * s, lam(0x84735b));
      }
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 6.28, R = (2.6 + r() * 2) * s, e = [x + Math.cos(a) * R, (8.2 + r() * 1.6) * s, z + Math.sin(a) * R];
        limb([x, 6.4 * s, z], e, 0.3 * s, 0.08 * s, lam(0x8b7a62));
        for (let k = 0; k < 3; k++) clusters.push({ p: [e[0] + (r() - 0.5) * 2.4 * s, e[1] + r() * s, e[2] + (r() - 0.5) * 2.4 * s], s: 1.9 * s, c: 0x477f32, r: [0, r() * 6, 0] });
      }
    },
    bush(x, z, s = 0.6, color, y = 0) { clusters.push({ p: [x, y + 0.45 * s, z], s, c: color ?? greens[(r() * 5) | 0], r: [0, r() * 6, 0] }); },
    grass(x0, z0, x1, z1, n, y = 0, color = 0x6f9a35) {
      const c = new THREE.Color(color);
      for (let i = 0; i < n; i++) grass.push({ p: [x0 + r() * (x1 - x0), y, z0 + r() * (z1 - z0)], s: 0.7 + r() * 0.8, r: [0, r() * 6, 0], c: c.clone().offsetHSL((r() - 0.5) * 0.06, 0, (r() - 0.5) * 0.08) });
    },
    reed(x, z, s = 1, y = -0.35, c) { reeds.push({ p: [x, y, z], s, r: [0, r() * 6, 0], c: c ?? (r() < 0.5 ? 0x8fa04a : 0x6c8a3a) }); },
    build() {
      const leaf = sway(new THREE.MeshLambertMaterial({ map: leafTex(), alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true }), 0.018, 'leaf');
      // follaje cercano con todo el detalle y sombra; el lejano, más liviano
      const near = clusters.filter((c) => Math.hypot(c.p[0], c.p[2] + 4) < 24), far = clusters.filter((c) => Math.hypot(c.p[0], c.p[2] + 4) >= 24);
      instanced(clusterGeo(230, 0.17, 7), leaf, near, parent);
      instanced(clusterGeo(100, 0.26, 8), leaf, far, parent, false);
      instanced(frondGeo(), sway(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true }), 0.012, 'frond'), fronds, parent);
      instanced(tuftGeo(8, 0.3, 0.026, 3), sway(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true, emissive: 0x1e280c }), 0.16, 'grass'), grass, parent, false);
      instanced(tuftGeo(10, 1.25, 0.03, 5), sway(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true }), 0.06, 'reed'), reeds, parent);
    },
  };
  return api;
}

export function groundTex(base, specks, rx, ry, seed = 2) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(seed);
    for (let i = 0; i < 160; i++) {
      const x = r() * w, y = r() * h, s = 12 + r() * 50, gr = g.createRadialGradient(x, y, 0, x, y, s);
      gr.addColorStop(0, r() < 0.5 ? 'rgba(40,25,5,.22)' : 'rgba(255,235,170,.14)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2);
    }
    grain(g, w, h, 9000, specks, 2.6, r);
  }, rx, ry);
}
