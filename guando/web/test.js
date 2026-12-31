import * as THREE from 'three';
import { makeDoll, cloth } from './doll.js';
import { makeRealHorse, mount } from './horse.js';
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('out'), antialias: true, preserveDrawingBuffer: true });
r.setSize(1600, 1400, false); r.setScissorTest(true);
const s = new THREE.Scene(); s.background = new THREE.Color(0x8aa0b8);
s.add(new THREE.HemisphereLight(0xffffff, 0x555048, 1.9)); const d = new THREE.DirectionalLight(0xffffff, 1.8); d.position.set(3, 6, 5); s.add(d);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshLambertMaterial({ color: 0x776a58 })); floor.rotation.x = -Math.PI / 2; s.add(floor);
const man = makeDoll({ shirt: cloth('#2e8a52', '#d8f0c8', 'plaid'), seed: 9 });
const woman = makeDoll({ shirt: cloth('#e8588a', '#ffe0f0', 'dots'), skirt: cloth('#f2b21c', '#fff0b0', 'plaid'), hairStyle: 'braids', seed: 4 });
const old = makeDoll({ hairStyle: 'none', mustache: true, wrinkles: true, hair: '#f2eee6', browColor: '#f2eee6', seed: 43 });
const horse = makeRealHorse({}); const rider = makeDoll({ seed: 5 });
[man, woman, old, rider].forEach((x) => s.add(x.root)); s.add(horse);
const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const view = (x, y, w, h, pos, tgt, fov) => { r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); cam.fov = fov; cam.aspect = w / h; cam.updateProjectionMatrix(); cam.position.set(...pos); cam.lookAt(...tgt); r.render(s, cam); };
const hide = () => { [man, woman, old, rider].forEach((x) => (x.root.visible = false)); horse.visible = false; };
// fila 1: caras y cuerpo
hide(); man.at(0, 0, 0, 0.35); man.pose(1, { talk: 0.6 }); view(0, 700, 400, 700, [0, 1.6, 5.4], [0, 1.3, 0], 30);
hide(); woman.at(0, 0, 0, -0.35); woman.pose(1.2, { mood: 1 }); view(400, 700, 400, 700, [0, 1.6, 5.4], [0, 1.3, 0], 30);
hide(); old.at(0, 0, 0, 0.1); old.pose(2, { fear: 1, armR: [-1.4, 0, 0], elbowR: -0.6 }); view(800, 700, 400, 700, [0, 2.1, 2.6], [0, 1.9, 0], 30);
hide(); man.at(0, 0, 0, 0); man.pose(5, { crouch: 0.4, armL: [-1.2, 0, 0], armR: [-1.2, 0, 0] }); view(1200, 700, 400, 700, [4, 1.8, 3], [0, 1.1, 0], 34);
// fila 2: ciclo del paso, hombre y caballo de lado
for (let i = 0; i < 4; i++) { hide(); man.at(0, 0, 0, Math.PI / 2); man.pose(1, { walk: (i / 8) * Math.PI * 2 + 0.01 }); view(i * 200, 350, 200, 350, [0, 1.3, 6], [0, 1.2, 0], 25); }
for (let i = 0; i < 4; i++) { hide(); mount(rider, horse, 1, 0, 0, Math.PI / 2, { dist: (i / 4) * 0.33 + 0.05, moving: true }); view(800 + (i % 2) * 400, 350 - Math.floor(i / 2) * 350, 400, 350, [0, 1.8, 8.6], [0.1, 1.5, 0], 24); }
for (let i = 0; i < 4; i++) { hide(); man.at(0, 0, 0, 0); man.pose(1, { walk: (i / 8) * Math.PI * 2 + 0.01 }); view(i * 200, 0, 200, 350, [0, 1.3, 6], [0, 1.2, 0], 25); }
window.ready = true;
