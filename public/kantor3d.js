/**
 * Kantor 3D MAKSPRO: ruang kantor modern dengan karyawan AI berseragam MAKSPRO.
 * Karakter sengaja TANPA WAJAH (kepala polos, tanpa mata/hidung/mulut) — jangan pernah menambahkan fitur wajah.
 * Gerakan mengikuti status kerja nyata dari aplikasi (api.status()): idle / kerja / rapat / bicara / pantau.
 * Dimuat hanya saat menu Kantor 3D dibuka (import dinamis dari index.html).
 */
import * as THREE from './vendor/three/three.module.min.js';
import { OrbitControls } from './vendor/three/OrbitControls.js';

const GREEN = 0x0e7a5e, GREEN_D = 0x0a5f4a, WHITE = 0xffffff;
const SKIN = [0xe0ac86, 0xc68e66, 0xa8754f, 0xd9a27c, 0xb98059, 0xedc19f];
const HAIR = [0x2b2120, 0x3b2a22, 0x1d1a18, 0x4a3426, 0x2f2622, 0x151313];
const STYLE = { mastermind: 'short', rnd: 'short', makspro: 'short', cees: 'hijab', cooc: 'long', plano: 'bun' };
const HAS_TAG = { idle: false, kerja: true, rapat: true, bicara: true, pantau: true };
const TXT = { kerja: '⌨️ Mengerjakan…', bicara: '💬 Berbicara', rapat: '🤝 Rapat', pantau: '🧩 Mengatur tim', idle: '☕ Santai' };

const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75, metalness: 0.02 }, o));
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const FONT = '"Plus Jakarta Sans",system-ui,sans-serif';

/* ---------- seragam MAKSPRO ---------- */
const backTex = canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#0e7a5e'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff'; g.font = '800 46px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MAKSPRO', w / 2, h / 2 + 2);
});
const chestTex = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#ffffff'; rr(g, 6, 6, w - 12, h - 12, 22); g.fill();
  g.fillStyle = '#0e7a5e'; g.font = '900 78px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('M', w / 2, h / 2 + 4);
});

function capsule(r, len, mat, parent, y) { // tergantung dari titik putar (pivot) ke bawah
  const m = mesh(new THREE.CapsuleGeometry(r, len, 4, 10), mat, 0, y != null ? y : -(len / 2 + r * 0.6), 0, parent);
  return m;
}

/** karakter tanpa wajah dengan seragam MAKSPRO */
function makePerson(i, id, accent) {
  const skin = M(SKIN[i % SKIN.length], { roughness: 0.85 });
  const hairM = M(HAIR[i % HAIR.length], { roughness: 0.9 });
  const shirt = M(GREEN, { roughness: 0.8 });
  const white = M(WHITE, { roughness: 0.6 });
  const pants = M(0x2e3438, { roughness: 0.85 });
  const shoe = M(0x1b1e20, { roughness: 0.6 });

  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = 0.95; root.add(hips);
  mesh(new THREE.CylinderGeometry(0.2, 0.19, 0.16, 16), pants, 0, 0.02, 0, hips).scale.z = 0.78;
  const torso = mesh(new THREE.CapsuleGeometry(0.2, 0.36, 6, 16), shirt, 0, 0.33, 0, hips); torso.scale.set(1.05, 1, 0.72);
  // kerah & kancing putih polo MAKSPRO
  const collar = mesh(new THREE.TorusGeometry(0.1, 0.035, 8, 20), white, 0, 0.64, 0, hips); collar.rotation.x = Math.PI / 2; collar.scale.y = 0.8;
  mesh(new THREE.BoxGeometry(0.06, 0.07, 0.02), white, 0, 0.585, 0.142, hips); // plaket kerah polo
  // logo dada & tulisan MAKSPRO di punggung
  const chest = mesh(new THREE.PlaneGeometry(0.085, 0.085), new THREE.MeshStandardMaterial({ map: chestTex, transparent: true }), 0.085, 0.47, 0.152, hips); chest.castShadow = false;
  const back = mesh(new THREE.PlaneGeometry(0.3, 0.15), new THREE.MeshStandardMaterial({ map: backTex }), 0, 0.42, -0.149, hips); back.rotation.y = Math.PI; back.castShadow = false;
  // leher & kepala POLOS (tanpa wajah)
  mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.08, 12), skin, 0, 0.7, 0, hips);
  const headG = new THREE.Group(); headG.position.y = 0.86; hips.add(headG);
  const head = mesh(new THREE.SphereGeometry(0.15, 24, 18), skin, 0, 0, 0, headG); head.scale.set(0.95, 1.08, 1);
  const st = STYLE[id] || ['short', 'long', 'bun'][i % 3];
  if (st === 'hijab') {
    const hj = M(accent || 0x7fb7a4, { roughness: 0.9 });
    hj.side = THREE.DoubleSide;
    // bagian atas menutup penuh; sisi samping-belakang dengan bukaan di depan (wajah tetap polos, tanpa fitur)
    mesh(new THREE.SphereGeometry(0.168, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.3), hj, 0, 0.005, -0.005, headG).scale.set(1, 1.08, 1.02);
    const open = 1.7; // lebar bukaan depan (radian), berpusat di +Z
    mesh(new THREE.SphereGeometry(0.168, 24, 12, Math.PI / 2 + open / 2, Math.PI * 2 - open, Math.PI * 0.3, Math.PI * 0.42), hj, 0, 0.005, -0.005, headG).scale.set(1, 1.08, 1.02);
    mesh(new THREE.ConeGeometry(0.205, 0.22, 24, 1, true), hj, 0, -0.15, -0.01, headG); // menutup leher sampai bahu
  } else {
    const cap = mesh(new THREE.SphereGeometry(0.157, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.46), hairM, 0, 0.012, -0.012, headG); cap.scale.set(1, 1.1, 1.04);
    mesh(new THREE.SphereGeometry(0.157, 16, 12, Math.PI * 1.05, Math.PI * 0.9, 0.2, Math.PI * 0.5), hairM, 0, -0.005, -0.008, headG); // rambut belakang
    if (st === 'long') { const tail = mesh(new THREE.CapsuleGeometry(0.1, 0.22, 4, 10), hairM, 0, -0.16, -0.08, headG); tail.scale.z = 0.6; }
    if (st === 'bun') mesh(new THREE.SphereGeometry(0.065, 12, 10), hairM, 0, 0.12, -0.1, headG);
  }
  // lengan: lengan baju hijau + list putih, lengan bawah kulit
  const arm = (side) => {
    const sh = new THREE.Group(); sh.position.set(0.25 * side, 0.58, 0); hips.add(sh);
    capsule(0.062, 0.18, shirt, sh);
    const cuff = mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.025, 12), white, 0, -0.2, 0, sh); cuff.castShadow = false;
    const el = new THREE.Group(); el.position.y = -0.29; sh.add(el);
    capsule(0.048, 0.17, skin, el);
    mesh(new THREE.SphereGeometry(0.055, 10, 8), skin, 0, -0.27, 0.005, el);
    return { sh, el };
  };
  const leg = (side) => {
    const hp = new THREE.Group(); hp.position.set(0.1 * side, -0.02, 0); hips.add(hp);
    capsule(0.08, 0.3, pants, hp);
    const kn = new THREE.Group(); kn.position.y = -0.44; hp.add(kn);
    capsule(0.068, 0.3, pants, kn);
    mesh(new THREE.BoxGeometry(0.11, 0.07, 0.22), shoe, 0, -0.47, 0.045, kn);
    return { hp, kn };
  };
  const L = arm(1), R = arm(-1), LL = leg(1), RL = leg(-1);
  root.traverse((o) => { if (o.isMesh) o.userData.id = id; });
  return { root, hips, headG, torso, aL: L, aR: R, lL: LL, lR: RL };
}

/* ---------- label nama & gelembung status ---------- */
function labelSprite(text, bg, fg, w = 512, h = 128, size = 54) {
  const tex = canvasTex(w, h, (g) => {
    g.font = '800 ' + size + 'px ' + FONT;
    const tw = Math.min(w - 20, g.measureText(text).width + 56);
    g.fillStyle = bg; rr(g, (w - tw) / 2, 14, tw, h - 28, (h - 28) / 2); g.fill();
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2);
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  sp.scale.set(1.7, 0.425, 1); sp.renderOrder = 10;
  return sp;
}

export function mount(container, api) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdfe9e5);
  scene.fog = new THREE.Fog(0xdfe9e5, 28, 46);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 3; controls.maxDistance = 34; controls.maxPolarAngle = Math.PI * 0.44; controls.minPolarAngle = Math.PI * 0.12;
  controls.enablePan = true; controls.screenSpacePanning = false;

  /* cahaya */
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfd8d4, 1.35));
  const sun = new THREE.DirectionalLight(0xfff4e6, 2.1);
  sun.position.set(9, 15, 7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02;
  scene.add(sun);

  /* ---------- ruang kantor modern (memanjang ke belakang, pas untuk HP tegak) ---------- */
  const X0 = -5, X1 = 5, Z0 = -7, Z1 = 8;             // batas lantai
  const floorTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d9cbb6'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) for (let c = -1; c < 2; c++) {
      const y = r * 64, x = c * 256 + (r % 2) * 128;
      g.fillStyle = ['#d6c6ae', '#dccfba', '#d2c2a9', '#ded2bf'][((r + c) % 4 + 4) % 4]; g.fillRect(x, y, 256, 64);
      g.strokeStyle = 'rgba(120,96,70,.18)'; g.lineWidth = 2; g.strokeRect(x, y, 256, 64);
    }
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(2.5, 3.75);
  const floor = mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), M(0xffffff, { map: floorTex, roughness: 0.7 }), (X0 + X1) / 2, 0, (Z0 + Z1) / 2, scene);
  floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
  const wallM = M(0xf4f6f5, { roughness: 0.95 });
  mesh(new THREE.BoxGeometry(X1 - X0 + 0.2, 3.4, 0.2), wallM, 0, 1.7, Z0 - 0.1, scene).castShadow = false;
  mesh(new THREE.BoxGeometry(0.2, 3.4, Z1 - Z0), wallM, X0 - 0.1, 1.7, (Z0 + Z1) / 2, scene).castShadow = false;
  mesh(new THREE.BoxGeometry(X1 - X0, 0.14, 0.04), M(GREEN), 0, 0.07, Z0 + 0.02, scene);            // aksen hijau MAKSPRO
  mesh(new THREE.BoxGeometry(0.04, 0.14, Z1 - Z0), M(GREEN), X0 + 0.02, 0.07, (Z0 + Z1) / 2, scene);
  // jendela kaca kiri-kanan papan tugas
  const glass = M(0xbfe3f2, { emissive: 0x9fd2ea, emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.1 });
  const frameM = M(0x3b4247, { roughness: 0.5, metalness: 0.4 });
  for (const x of [-3.35, 3.35]) {
    mesh(new THREE.BoxGeometry(2.4, 2.0, 0.04), glass, x, 1.85, Z0 + 0.02, scene).castShadow = false;
    for (const dx of [-1.22, 0, 1.22]) mesh(new THREE.BoxGeometry(0.06, 2.06, 0.08), frameM, x + dx, 1.85, Z0 + 0.05, scene);
    for (const dy of [0.85, 2.85]) mesh(new THREE.BoxGeometry(2.5, 0.06, 0.08), frameM, x, dy, Z0 + 0.05, scene);
  }
  // panel logo MAKSPRO di dinding kiri
  const logoTex = new THREE.TextureLoader().load(api.logo || '/icons/512.png'); logoTex.colorSpace = THREE.SRGBColorSpace;
  mesh(new THREE.BoxGeometry(0.06, 1.6, 1.6), M(WHITE), X0 + 0.03, 1.95, -2.3, scene);
  const logo = mesh(new THREE.PlaneGeometry(1.45, 1.45), new THREE.MeshStandardMaterial({ map: logoTex }), X0 + 0.07, 1.95, -2.3, scene); logo.rotation.y = Math.PI / 2; logo.castShadow = false;
  const nameTex = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#0e7a5e'; g.font = '800 64px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KANTOR AI', w / 2, h / 2); });
  const nm = mesh(new THREE.PlaneGeometry(1.9, 0.48), new THREE.MeshBasicMaterial({ map: nameTex, transparent: true }), X0 + 0.07, 0.95, -2.3, scene); nm.rotation.y = Math.PI / 2; nm.castShadow = false;

  // papan tugas digital (diisi status kerja) di tengah dinding belakang
  const boardC = document.createElement('canvas'); boardC.width = 768; boardC.height = 432;
  const boardTex = new THREE.CanvasTexture(boardC); boardTex.colorSpace = THREE.SRGBColorSpace;
  mesh(new THREE.BoxGeometry(3.1, 1.8, 0.08), M(0x22282c, { roughness: 0.4 }), 0, 1.9, Z0 + 0.06, scene);
  mesh(new THREE.PlaneGeometry(2.96, 1.66), new THREE.MeshBasicMaterial({ map: boardTex }), 0, 1.9, Z0 + 0.11, scene).castShadow = false;
  let boardKey = '';
  function drawBoard(team, stat) {
    const rows = team.map((s) => { const st = stat[s.id] || {}; return [s.ikon + ' ' + s.nama, st.s || 'idle', st.t || '']; });
    const key = JSON.stringify(rows); if (key === boardKey) return; boardKey = key;
    const g = boardC.getContext('2d'), w = boardC.width, h = boardC.height;
    g.fillStyle = '#0f1d19'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#34d399'; g.font = '800 34px ' + FONT; g.textBaseline = 'top'; g.fillText('PAPAN TUGAS', 28, 22);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '600 22px ' + FONT; g.fillText(new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }), 28, 64);
    rows.slice(0, 8).forEach((r, k) => {
      const y = 108 + k * 40, on = r[1] !== 'idle';
      g.fillStyle = on ? '#34d399' : 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(38, y + 14, 8, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.font = '700 25px ' + FONT; g.fillText(r[0], 58, y);
      g.fillStyle = on ? '#a7f3d0' : 'rgba(255,255,255,.5)'; g.font = '600 22px ' + FONT;
      const t = (TXT[r[1]] || r[1]) + (r[2] ? ' · ' + r[2] : ''); g.fillText(t.length > 38 ? t.slice(0, 37) + '…' : t, 300, y + 2);
    });
    boardTex.needsUpdate = true;
  }

  // tanaman
  const potM = M(0xf2efe9, { roughness: 0.6 }), leafM = M(0x3f8f5f, { roughness: 0.9 }), leafM2 = M(0x2f7a4f, { roughness: 0.9 });
  function plant(x, z, sc = 1) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(sc); scene.add(g);
    mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.5, 16), potM, 0, 0.25, 0, g);
    for (let k = 0; k < 7; k++) { const a = k * 0.9, r = 0.18 + (k % 3) * 0.06; mesh(new THREE.SphereGeometry(0.24 - (k % 2) * 0.05, 10, 8), k % 2 ? leafM : leafM2, Math.cos(a) * r, 0.75 + (k % 3) * 0.2, Math.sin(a) * r, g); }
  }
  plant(-4.4, -6.4, 1.15); plant(4.4, -6.4, 1.1); plant(4.4, 7.3, 0.95); plant(-4.4, 7.3, 0.95);

  // sudut kopi di dinding kiri
  const wood = M(0xb98a5a, { roughness: 0.6 }), dark = M(0x2d3135, { roughness: 0.5, metalness: 0.2 });
  mesh(new THREE.BoxGeometry(0.7, 0.95, 2.2), M(WHITE, { roughness: 0.5 }), X0 + 0.38, 0.475, 2.4, scene);
  mesh(new THREE.BoxGeometry(0.75, 0.05, 2.3), wood, X0 + 0.38, 0.97, 2.4, scene);
  mesh(new THREE.BoxGeometry(0.4, 0.45, 0.35), dark, X0 + 0.33, 1.22, 1.85, scene);
  for (const z of [2.5, 2.75, 3.0]) mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.1, 10), M(WHITE), X0 + 0.42, 1.05, z, scene);

  /* ---------- meja kerja: 2 lajur, karyawan menghadap papan tugas (-Z) ---------- */
  const deskTop = M(0xf7f7f5, { roughness: 0.4 }), deskLeg = M(0x3a4044, { roughness: 0.4, metalness: 0.5 });
  const chairM = M(0x2b3134, { roughness: 0.7 }), chairAcc = M(GREEN, { roughness: 0.7 });
  const SLOTS = [];
  for (const z of [-3.3, -0.5, 2.3]) for (const x of [-2.4, 2.4]) SLOTS.push({ x, z });
  const screens = {};
  function chair(x, z, rotY, parent = scene) { // rotY 0 = sandaran di +Z
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
    mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 8), deskLeg, 0, 0.23, 0, g);
    mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 5), deskLeg, 0, 0.03, 0, g);
    mesh(new THREE.BoxGeometry(0.52, 0.08, 0.5), chairM, 0, 0.47, 0, g);
    mesh(new THREE.BoxGeometry(0.5, 0.6, 0.07), chairM, 0, 0.82, 0.26, g);
    mesh(new THREE.BoxGeometry(0.5, 0.06, 0.075), chairAcc, 0, 1.1, 0.26, g);
    return g;
  }
  function desk(slot) {
    const g = new THREE.Group(); g.position.set(slot.x, 0, slot.z); scene.add(g);
    mesh(new THREE.BoxGeometry(1.8, 0.05, 1.0), deskTop, 0, 0.76, -0.85, g);
    for (const dx of [-0.86, 0.86]) mesh(new THREE.BoxGeometry(0.04, 0.72, 0.9), deskLeg, dx, 0.37, -0.85, g);
    const mon = new THREE.Group(); mon.position.set(0, 0.79, -1.1); g.add(mon);
    mesh(new THREE.BoxGeometry(0.24, 0.02, 0.18), dark, 0, 0.01, 0, mon);
    mesh(new THREE.BoxGeometry(0.05, 0.3, 0.04), dark, 0, 0.16, 0, mon);
    mesh(new THREE.BoxGeometry(0.72, 0.42, 0.05), dark, 0, 0.45, 0.02, mon);
    const scrM = new THREE.MeshStandardMaterial({ color: 0x0f1d19, emissive: 0x13352b, emissiveIntensity: 1, roughness: 0.3 });
    mesh(new THREE.PlaneGeometry(0.66, 0.36), scrM, 0, 0.45, 0.047, mon).castShadow = false;
    mesh(new THREE.BoxGeometry(0.5, 0.02, 0.2), M(0xe9ecec), 0, 0.795, -0.58, g);       // keyboard
    mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 10), M(WHITE), 0.62, 0.83, -0.6, g); // cangkir
    mesh(new THREE.BoxGeometry(0.3, 0.12, 0.22), M(0x9ccfbd), -0.62, 0.84, -0.95, g);    // map dokumen
    chair(0, 0.05, 0, g);
    return { g, scrM };
  }

  /* ---------- meja rapat di depan ---------- */
  const MEET = { x: 0, z: 5.7 }, SEAT_R = 1.95, AROUND_R = 2.85;
  mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.06, 40), M(0xf5f2ec, { roughness: 0.35 }), MEET.x, 0.76, MEET.z, scene);
  mesh(new THREE.CylinderGeometry(0.12, 0.35, 0.74, 16), deskLeg, MEET.x, 0.37, MEET.z, scene);
  const rug = mesh(new THREE.CircleGeometry(2.75, 48), M(0xcfe5dc, { roughness: 1 }), MEET.x, 0.005, MEET.z, scene); rug.rotation.x = -Math.PI / 2; rug.castShadow = false;
  const SEATS = [];
  for (let k = 0; k < 8; k++) {
    const a = -Math.PI / 2 + Math.PI / 8 + k / 8 * Math.PI * 2, x = MEET.x + Math.cos(a) * SEAT_R, z = MEET.z + Math.sin(a) * SEAT_R;
    const face = Math.atan2(MEET.x - x, MEET.z - z);
    chair(x, z, face + Math.PI);
    SEATS.push({ x, z, face, a });
  }
  const BOARD_SPOT = { x: 0.9, z: Z0 + 1.35, face: 0 }; // Master Mind berdiri di depan papan tugas, menghadap tim

  /* ---------- karyawan ---------- */
  const people = {};
  const ringGeo = new THREE.RingGeometry(0.34, 0.46, 32);
  function syncTeam() {
    const team = api.team();
    let di = 0;
    team.forEach((s, i) => {
      if (people[s.id]) return;
      const accent = new THREE.Color(s.warna || '#7fb7a4').offsetHSL(0, 0.15, -0.25).getHex();
      const p = makePerson(i, s.id, accent);
      const isBoss = s.id === 'mastermind';
      let home;
      if (isBoss) home = { x: BOARD_SPOT.x, z: BOARD_SPOT.z, face: BOARD_SPOT.face, stand: true };
      else { const sl = SLOTS[di % SLOTS.length]; const dk = desk(sl); screens[s.id] = dk.scrM; home = { x: sl.x, z: sl.z, face: Math.PI }; di++; }
      p.root.position.set(home.x, 0, home.z); p.root.rotation.y = home.face;
      scene.add(p.root);
      const ring = mesh(ringGeo, new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0, depthWrite: false }), 0, 0.012, 0, p.root);
      ring.rotation.x = -Math.PI / 2; ring.castShadow = ring.receiveShadow = false;
      const tag = labelSprite(s.ikon + ' ' + s.nama, 'rgba(255,255,255,.94)', '#13201c'); tag.position.y = 2.05; p.root.add(tag);
      const hit = mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.9, 8), new THREE.MeshBasicMaterial({ visible: false }), 0, 0.95, 0, p.root); hit.userData.id = s.id; hit.castShadow = false;
      people[s.id] = { order: i, wait: 0, s, p, home, ring, tag, hit, bubble: null, bubbleKey: '', path: [], pos: new THREE.Vector2(home.x, home.z), face: home.face, where: 'home', seat: -1, phase: Math.random() * 10 };
    });
  }

  function setBubble(o, state, text) {
    const key = state + '|' + (text || '');
    if (o.bubbleKey === key) return; o.bubbleKey = key;
    if (o.bubble) { o.p.root.remove(o.bubble); o.bubble.material.map.dispose(); o.bubble.material.dispose(); o.bubble = null; }
    if (!HAS_TAG[state]) return;
    const t = (TXT[state] || state) + (text && state !== 'rapat' ? ' ' + text : '');
    o.bubble = labelSprite(t.length > 30 ? t.slice(0, 29) + '…' : t, state === 'bicara' ? '#0e7a5e' : '#13201c', '#ffffff', 640, 128, 48);
    o.bubble.scale.set(2.2, 0.44, 1); o.bubble.position.y = 2.5; o.p.root.add(o.bubble);
  }

  const V2 = (x, z) => new THREE.Vector2(x, z);
  const angOf = (p) => Math.atan2(p.y - MEET.z, p.x - MEET.x);
  function around(from, to) { // titik-titik di lingkaran luar meja rapat agar tidak menembus meja
    const pts = []; let d = to - from; d = Math.atan2(Math.sin(d), Math.cos(d));
    const n = Math.ceil(Math.abs(d) / (Math.PI / 4));
    for (let k = 1; k <= n; k++) { const a = from + d * k / n; pts.push(V2(MEET.x + Math.cos(a) * AROUND_R, MEET.z + Math.sin(a) * AROUND_R)); }
    return pts;
  }
  const ENTRY = -Math.PI / 2; // pintu masuk area rapat (sisi yang menghadap meja kerja)
  function goTo(o, x, z, face, where, seat) {
    if (o.where === where && o.seat === seat) return;
    const from = o.where;
    o.where = where; o.seat = seat;
    const cur = o.pos.clone(), pts = [];
    const inMeet = cur.distanceTo(V2(MEET.x, MEET.z)) < AROUND_R + 0.3;
    if (inMeet) { // keluar dulu dari kursi rapat
      const a = angOf(cur); pts.push(V2(MEET.x + Math.cos(a) * AROUND_R, MEET.z + Math.sin(a) * AROUND_R));
      if (where === 'meet') pts.push(...around(a, SEATS[seat].a)); else pts.push(...around(a, ENTRY));
    } else if (!o.home.stand || from !== 'home') pts.push(V2(0, cur.y + (from === 'home' ? 0.15 : 0))); // ke lorong tengah
    if (where === 'meet') {
      if (!inMeet) { pts.push(V2(0, MEET.z - AROUND_R)); pts.push(...around(ENTRY, SEATS[seat].a)); }
      pts.push(V2(x, z));
    } else {
      pts.push(V2(0, z + 0.15)); pts.push(V2(x, z));
    }
    o.path = pts; o.targetFace = face;
    o.wait = (where === 'meet' ? seat : (o.order || 0)) * 0.55; // berangkat bergantian supaya tidak bertumpuk
  }

  /* ---------- animasi pose ---------- */
  const lerp = THREE.MathUtils.lerp;
  function pose(o, mode, t, dt) {
    const P = o.p, k = Math.min(1, dt * 8);
    const set = (obj, prop, v) => { obj.rotation[prop] = lerp(obj.rotation[prop], v, k); };
    let hipsY = 0.95, tl = 0, tr = 0, kl = 0, kr = 0, slx = 0, srx = 0, slz = 0.08, srz = -0.08, elx = 0, erx = 0, lean = 0, headX = 0, headY = 0;
    const ph = t * 1 + o.phase;
    if (mode === 'walk') {
      const w = Math.sin(t * 9 + o.phase);
      tl = w * 0.55; tr = -w * 0.55; kl = Math.max(0, -w) * 0.7; kr = Math.max(0, w) * 0.7; slx = -w * 0.45; srx = w * 0.45; elx = -0.3; erx = -0.3; hipsY = 0.95 + Math.abs(w) * 0.03;
    } else if (mode === 'sit' || mode === 'type' || mode === 'sitTalk' || mode === 'sitListen') {
      hipsY = 0.6; tl = tr = -1.45; kl = kr = 1.45;
      if (mode === 'type') { slx = srx = -0.55; elx = -1.05 + Math.sin(t * 16 + o.phase) * 0.08; erx = -1.05 + Math.sin(t * 16 + o.phase + 2) * 0.08; lean = 0.12; headX = 0.12; slz = 0.18; srz = -0.18; }
      else if (mode === 'sitTalk') { slx = -0.5 + Math.sin(t * 3) * 0.25; elx = -1.0 + Math.sin(t * 4.3) * 0.3; srx = -0.3; erx = -0.6; lean = 0.08; headY = Math.sin(t * 1.3) * 0.25; }
      else if (mode === 'sitListen') { slx = srx = -0.35; elx = erx = -0.9; slz = 0.25; srz = -0.25; lean = 0.06; headY = Math.sin(ph * 0.4) * 0.15; }
      else { // santai: bersandar, sesekali minum kopi
        lean = -0.12; slx = -0.2; srx = -0.2; elx = -0.5; erx = -0.5; headX = -0.05;
        const sip = (Math.sin(ph * 0.35) > 0.93);
        if (sip) { srx = -1.2; erx = -1.9; headX = -0.15; }
      }
    } else if (mode === 'point') { // Master Mind mengatur papan tugas
      srx = -1.55 + Math.sin(t * 2.2) * 0.15; erx = -0.2; slx = -0.15; elx = -0.6; slz = 0.15; headX = -0.08; headY = Math.sin(t * 0.8) * 0.2;
    } else if (mode === 'standTalk') {
      slx = -0.7 + Math.sin(t * 3) * 0.3; elx = -0.9 + Math.sin(t * 4) * 0.35; srx = -0.5 + Math.sin(t * 2.6 + 1) * 0.3; erx = -0.8; headY = Math.sin(t * 1.2) * 0.3;
    } else { // berdiri santai
      slx = srx = 0.05 + Math.sin(ph) * 0.03; elx = erx = -0.15; slz = 0.1; srz = -0.1; headY = Math.sin(ph * 0.3) * 0.3;
    }
    P.hips.position.y = lerp(P.hips.position.y, hipsY + Math.sin(t * 2 + o.phase) * 0.006, k);
    set(P.hips, 'x', lean);
    set(P.lL.hp, 'x', tl); set(P.lR.hp, 'x', tr); set(P.lL.kn, 'x', kl); set(P.lR.kn, 'x', kr);
    set(P.aL.sh, 'x', slx); set(P.aR.sh, 'x', srx); set(P.aL.sh, 'z', slz); set(P.aR.sh, 'z', srz);
    set(P.aL.el, 'x', elx); set(P.aR.el, 'x', erx);
    set(P.headG, 'x', headX); set(P.headG, 'y', headY);
  }

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  let raf = 0, running = false, t = 0;
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05); t += dt;
    const team = api.team(), stat = api.status();
    syncTeam();
    drawBoard(team, stat);
    // kursi rapat dibagi sesuai urutan tim
    let seatN = 0;
    team.forEach((s) => {
      const o = people[s.id]; if (!o) return;
      const st = (stat[s.id] || {}).s || 'idle', text = (stat[s.id] || {}).t || '';
      const meet = st === 'rapat' || st === 'bicara';
      if (meet) { const sIdx = seatN++ % SEATS.length, se = SEATS[sIdx]; goTo(o, se.x, se.z, se.face, 'meet', sIdx); }
      else goTo(o, o.home.x, o.home.z, o.home.face, 'home', -1);
      setBubble(o, st, text);
      // berjalan mengikuti jalur
      let mode;
      if (o.wait > 0) o.wait -= dt;
      if (o.path.length && o.wait <= 0) {
        const tgt = o.path[0], d = tgt.clone().sub(o.pos), len = d.length(), step = 2.4 * dt;
        if (len <= step) { o.pos.copy(tgt); o.path.shift(); } else { o.pos.add(d.multiplyScalar(step / len)); }
        if (len > 0.001) o.face = Math.atan2(tgt.x - o.p.root.position.x, tgt.y - o.p.root.position.z);
        mode = 'walk';
      } else if (o.path.length) { // menunggu giliran berangkat: tetap di tempat
        mode = o.home.stand ? 'stand' : 'sit';
      } else {
        o.face = o.targetFace != null ? o.targetFace : o.home.face;
        if (o.where === 'meet') mode = st === 'bicara' ? 'sitTalk' : 'sitListen';
        else if (o.home.stand) mode = st === 'pantau' || st === 'kerja' ? 'point' : 'stand';
        else mode = st === 'kerja' ? 'type' : 'sit';
      }
      o.p.root.position.x = o.pos.x; o.p.root.position.z = o.pos.y;
      // putar badan dengan halus
      let dr = o.face - o.p.root.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr));
      o.p.root.rotation.y += dr * Math.min(1, dt * 10);
      pose(o, mode, t, dt);
      // cincin status & layar monitor
      const active = st !== 'idle';
      o.ring.material.opacity = lerp(o.ring.material.opacity, active ? (st === 'bicara' ? 0.85 : 0.5) + Math.sin(t * 4) * 0.12 : 0, Math.min(1, dt * 6));
      o.ring.material.color.setHex(st === 'bicara' ? 0x10b981 : st === 'pantau' ? 0x7c3aed : GREEN);
      const scr = screens[s.id];
      if (scr) { scr.emissive.setHex(st === 'kerja' ? 0x1f8f6a : 0x13352b); scr.emissiveIntensity = st === 'kerja' ? 1.1 + Math.sin(t * 6) * 0.25 : 0.7; }
    });
    controls.update();
    renderer.render(scene, camera);
  }

  function resize() {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = w / h; camera.fov = w < h ? 52 : 38; camera.updateProjectionMatrix();
  }
  function home() {
    // HP tegak: lihat dari depan agak tinggi; layar lebar: sudut diagonal
    const a = camera.aspect || 1;
    controls.target.set(0, 0.4, a < 1 ? 0.2 : 0.4);
    const dir = a < 1 ? new THREE.Vector3(0.18, 0.9, 0.55) : new THREE.Vector3(0.55, 0.75, 0.62);
    const dist = a < 1 ? Math.min(30, 5.3 / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * a)) : 17;
    camera.position.copy(controls.target).add(dir.normalize().multiplyScalar(dist));
    controls.update();
  }

  /* ketuk karyawan -> buka ruang kerjanya */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let down = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) { down = null; return; }
    down = null;
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hits = ray.intersectObjects(Object.values(people).map((o) => o.hit), false);
    if (hits.length) api.open(hits[0].object.userData.id);
  });
  addEventListener('resize', () => { if (running) resize(); });

  let first = true;
  return {
    show() {
      if (running) return; running = true; resize(); if (first) { home(); first = false; }
      clock.getDelta(); frame();
    },
    hide() { running = false; cancelAnimationFrame(raf); },
    reset() { home(); },
    /** arahkan kamera ke karyawan dari depan (dipakai uji tampilan tanpa wajah) */
    look(id, dist = 1.6, side = 0) {
      const o = people[id]; if (!o) return;
      const f = o.p.root.rotation.y + side, c = o.p.root.position, y = o.p.hips.position.y + 0.8;
      controls.target.set(c.x, y, c.z);
      camera.position.set(c.x + Math.sin(f) * dist, y + 0.15, c.z + Math.cos(f) * dist); controls.update();
    },
    /** posisi layar (piksel) seorang karyawan, untuk uji */
    screenPos(id) {
      const o = people[id]; if (!o) return null;
      const v = new THREE.Vector3(); o.hit.getWorldPosition(v); v.project(camera);
      const r = renderer.domElement.getBoundingClientRect();
      return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
    },
  };
}
