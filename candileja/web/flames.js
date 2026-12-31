// La Candileja: tres llamas vivas (una con cara de vieja llorando, dos riéndose), brasas y resplandor
import * as THREE from 'three';
import { group, mesh, rng, sprite, motes, dotTex, clamp } from './util.js';
import { uTime } from './nature.js';

const VS = 'varying vec2 vuv; void main(){ vuv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }';
const FS = `uniform float time, seed, face, power, cry; varying vec2 vuv;
  float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float nz(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x), mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ return nz(p)*0.55 + nz(p*2.03+7.1)*0.3 + nz(p*4.1+3.3)*0.15; }
  float oval(vec2 p, vec2 c, vec2 r){ return 1.0 - smoothstep(0.78, 1.12, length((p-c)/r)); }
  void main(){
    float y = vuv.y, t = time + seed*3.7;
    float x = vuv.x*2.0 - 1.0;
    float n1 = fbm(vec2(x*2.0 + seed, y*3.2 - t*2.7)), n2 = fbm(vec2(x*4.6 - seed, y*6.5 - t*4.4));
    float xx = x + (n1-0.5)*0.95*y + (n2-0.5)*0.3*(0.35+y);
    float top = y + (n2-0.5)*0.55*y + (n1-0.5)*0.3*y;
    float w = 0.74*sqrt(clamp(y*3.4, 0.0, 1.0))*(1.0 - smoothstep(0.32, 0.98, top));
    float d = abs(xx)/max(w, 0.001);
    float a = (1.0 - smoothstep(0.5, 1.05, d)) * smoothstep(0.0, 0.07, y);
    float heat = clamp(1.15 - d*0.85 - y*0.75 + (n2-0.5)*0.35, 0.0, 1.0);
    vec3 col = mix(vec3(0.62,0.04,0.0), vec3(1.0,0.36,0.02), smoothstep(0.02,0.4,heat));
    col = mix(col, vec3(1.0,0.72,0.12), smoothstep(0.35,0.68,heat));
    col = mix(col, vec3(1.0,0.96,0.72), smoothstep(0.7,0.98,heat));
    if (face > 0.5) {
      vec2 p = vec2(x + (n1-0.5)*0.09, y + (n2-0.5)*0.025);
      float k = 0.0, side = sign(p.x);
      if (face < 1.5) {
        float tilt = p.y + abs(p.x)*0.16*cry;
        k = max(oval(vec2(abs(p.x), tilt), vec2(0.2, 0.43), vec2(0.105, 0.05)), oval(vec2(p.x, p.y + p.x*p.x*1.1*cry), vec2(0.0, 0.225), vec2(0.17, 0.065 + 0.028*sin(t*7.0))));
        k = max(k, oval(vec2(abs(p.x) - (y-0.3)*0.05, p.y), vec2(0.23, 0.31), vec2(0.022, 0.085))*0.75);
      } else {
        float arc = oval(vec2(abs(p.x), p.y), vec2(0.21, 0.43), vec2(0.12, 0.062)) * (1.0 - oval(vec2(abs(p.x), p.y), vec2(0.21, 0.4), vec2(0.12, 0.062)));
        float mo = oval(p, vec2(0.0, 0.27), vec2(0.27, 0.1 + 0.025*sin(t*15.0))) * step(p.y - p.x*p.x*1.2, 0.27);
        k = max(arc*1.6, mo);
      }
      col = mix(col, vec3(0.2,0.0,0.0), clamp(k,0.0,1.0)*0.94);
    }
    a *= power;
    gl_FragColor = vec4(col*a*1.08, a*0.88);
  }`;

export function flameQuad(w, h, seed, face = 0, parent) {
  const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h * 0.46, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { time: uTime, seed: { value: seed }, face: { value: face }, power: { value: 1 }, cry: { value: 1 } },
    vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 5; m.frustumCulled = false;
  if (parent) parent.add(m);
  return m;
}

const glowTex = (() => {
  let t; return () => {
    if (t) return t;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.45, 'rgba(255,255,255,.34)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return (t = new THREE.CanvasTexture(c));
  };
})();
export function groundGlow(parent, r = 6) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xff6a1a, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 3;
  if (parent) parent.add(m);
  return m;
}

// las tres llamas juntas
export function makeCandileja(scene) {
  const g = group(scene);
  const main = flameQuad(2.7, 4.1, 0.4, 1, g);
  const left = flameQuad(1.95, 2.9, 2.2, 2, g); left.position.set(-1.12, -0.05, 0.12);
  const right = flameQuad(1.95, 2.9, 5.1, 2, g); right.position.set(1.12, -0.05, 0.14);
  const back = [flameQuad(1.6, 2.4, 7.7, 0, g), flameQuad(1.5, 2.1, 9.3, 0, g)];
  back[0].position.set(-0.6, 0.2, -0.3); back[1].position.set(0.7, 0.15, -0.25);
  const halo = sprite(dotTex(), 0xff7a20, 0.34, 8.5, g, true); halo.position.set(0, 1.4, -0.4); halo.material.fog = false;
  const sparks = motes({ n: 90, box: [-1.8, 0.2, -0.8, 1.8, 5.6, 0.8], size: 0.11, color: 0xffa040, seed: 12 }); g.add(sparks);
  const floor = groundGlow(scene, 7);
  const trail = Array.from({ length: 10 }, (_, i) => { const s = sprite(dotTex(), i % 2 ? 0xff5a10 : 0xffa030, 0, 1, scene, true); return s; });
  const all = [main, left, right, ...back];
  return {
    g, floor, trail,
    hide() { g.visible = false; floor.visible = false; trail.forEach((s) => (s.visible = false)); },
    // path: función u->[x,y,z] para dejar estela
    set(t, p, s = 1, { power = 1, faces = true, ground = p[1], path, u = 0, cry = 1, spread = 1 } = {}) {
      g.visible = true; floor.visible = true;
      g.position.set(p[0], p[1], p[2]); g.scale.setScalar(s);
      left.position.x = -1.12 * spread; right.position.x = 1.12 * spread;
      const f = (k) => 1 + Math.sin(t * (8.3 + k) + k * 2) * 0.07 + Math.sin(t * 17 + k) * 0.04;
      all.forEach((m, k) => { m.material.uniforms.power.value = power; m.scale.set(1 / Math.sqrt(f(k)), f(k), 1); });
      [main, left, right].forEach((m, k) => (m.material.uniforms.face.value = faces ? (k ? 2 : 1) : 0));
      main.material.uniforms.cry.value = cry;
      halo.material.opacity = 0.34 * power * f(1); sparks.tick(t, { rise: 1.5, drift: 0.35 });
      floor.position.set(p[0], ground + 0.12, p[2]); floor.scale.setScalar(s * f(3)); floor.material.opacity = 0.55 * power;
      trail.forEach((q, i) => {
        q.visible = !!path && u - (i + 1) * 0.025 > 0;
        if (!q.visible) return;
        const b = path(u - (i + 1) * 0.025);
        q.position.set(b[0] + Math.sin(i * 7 + t * 5) * 0.3, b[1] + 0.9 * s, b[2]); q.scale.setScalar(s * (2.4 - i * 0.18) * f(i)); q.material.opacity = power * (0.55 - i * 0.05);
      });
    },
    face(cam) { if (g.visible) g.rotation.y = Math.atan2(cam.position.x - g.position.x, cam.position.z - g.position.z); },
  };
}
