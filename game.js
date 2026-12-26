/* ============================================================================
   game.js — محرك اللعبة (هيكل كامل: حركة/تحكم/خريطة/زون/بوتس/HUD)
   المجسمات كلها من assets.js — مؤقتة لحد ما مجسمات أنس توصل.
   ========================================================================== */
(function () {
'use strict';

const V3 = THREE.Vector3;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const TAU = Math.PI * 2;

/* ------------------------------- إعدادات ------------------------------- */
const CFG = {
  mapSize: 240,          // الخريطة من -120 لـ 120
  botCount: 12,
  playerSpeed: 4.9,
  sprintMul: 1.55,
  adsMul: 0.55,
  playerRadius: 0.45,
  eyeHeight: 1.62,
  gravity: 18,
  jumpVel: 6.2,
  botSpeed: 4.2,
  botRadius: 0.45,
  pickupRange: 2.3,
  zonePhases: [
    { r: 120, wait: 26, shrink: 30, dps: 0.9 },
    { r: 82,  wait: 22, shrink: 26, dps: 1.6 },
    { r: 54,  wait: 18, shrink: 22, dps: 2.6 },
    { r: 34,  wait: 16, shrink: 18, dps: 4.0 },
    { r: 19,  wait: 13, shrink: 15, dps: 6.0 },
    { r: 8,   wait: 10, shrink: 12, dps: 8.5 },
    { r: 0.1, wait: 8,  shrink: 10, dps: 11.0 }
  ]
};

const WEAPONS = {
  rifle:   { name: 'بندقية هجومية', dmg: 17, rpm: 600, mag: 30, spread: 0.030, adsSpread: 0.011, range: 210, auto: true,  ammo: 'medium', pellets: 1, reload: 2.1, sound: 'rifle' },
  smg:     { name: 'رشاش',          dmg: 12, rpm: 820, mag: 32, spread: 0.040, adsSpread: 0.018, range: 120, auto: true,  ammo: 'light',  pellets: 1, reload: 1.8, sound: 'smg' },
  shotgun: { name: 'شوزن',          dmg: 11, rpm: 85,  mag: 6,  spread: 0.080, adsSpread: 0.055, range: 48,  auto: false, ammo: 'shells', pellets: 8, reload: 2.7, sound: 'shotgun' },
  pistol:  { name: 'مسدس',          dmg: 24, rpm: 300, mag: 12, spread: 0.024, adsSpread: 0.010, range: 110, auto: false, ammo: 'light',  pellets: 1, reload: 1.6, sound: 'pistol' }
};
const AMMO_MAX = { light: 240, medium: 210, shells: 60 };
const CHARS = [
  { id: 'boxer', name: 'الملاكم', img: 'c1.jpg', tint: 0xd2d7de, acc: 'gloves', accColor: 0x15171a },
  { id: 'bear', name: 'الدب', img: 'c2.jpg', tint: 0xe0bb8a, acc: 'bear', accColor: 0xa9793f },
  { id: 'leather', name: 'الطرحة', img: 'c3.jpg', tint: 0xcbb497, acc: 'scarf', accColor: 0xcfc7b4 },
  { id: 'ahlyred', name: 'أهلاوي أحمر', img: 'c4.jpg', tint: 0xf0746a, acc: 'drum', accColor: 0xb63b32 },
  { id: 'ahlywhite', name: 'أهلاوي أبيض', img: 'c5.jpg', tint: 0xf2efe8, acc: 'headband', accColor: 0xd23a3a }
];
let chosenChar = CHARS[0];

const BOT_NAMES = ['أحمد', 'محمود', 'كريم', 'يوسف', 'عمر', 'زياد', 'طارق', 'حسن', 'مصطفى', 'رامي', 'شادي', 'بلال', 'سيف', 'نور', 'خالد'];
const BOT_TAGS = ['_X', '_99', 'Pro', '_EG', 'Sn1per', '_01', 'King', '_YT', 'GG', '_7'];

/* ------------------------------- عناصر DOM ------------------------------- */
const $ = (id) => document.getElementById(id);
const dom = {
  canvas: $('game'), hud: $('hud'), menu: $('menu'), end: $('end'), endCard: $('endCard'),
  loading: $('loading'), loadTxt: $('loadTxt'), rotate: $('rotate'),
  alive: $('aliveTxt'), zoneTxt: $('zoneTxt'), zoneStat: $('zoneStat'), kills: $('killTxt'),
  hpFill: $('hpFill'), hpTxt: $('hpTxt'), armorFill: $('armorFill'), armorTxt: $('armorTxt'),
  weaponName: $('weaponName'), magTxt: $('magTxt'), resTxt: $('resTxt'), weaponBox: $('weaponBox'),
  killFeed: $('killFeed'), minimap: $('minimap'), prompt: $('prompt'),
  hitmarker: $('hitmarker'), dmgFlash: $('dmgFlash'), zoneOverlay: $('zoneOverlay'), scope: $('scope'),
  announce: $('announce'), crosshair: $('crosshair'), touch: $('touch'),
  stickBase: $('stickBase'), stickKnob: $('stickKnob'), stickZone: $('stickZone'), lookZone: $('lookZone'),
  btnFire: $('btnFire'), btnReload: $('btnReload'), btnHeal: $('btnHeal'), btnPick: $('btnPick'), btnAim: $('btnAim'),
  btnSound: $('btnSound'), btnPause: $('btnPause'), startBtn: $('startBtn'), againBtn: $('againBtn'), menuBtn: $('menuBtn'),
  endTitle: $('endTitle'), endRank: $('endRank'), endSub: $('endSub'),
  endKills: $('endKills'), endDmg: $('endDmg'), endTime: $('endTime'),
  keysDesktop: $('keysDesktop'), keysTouch: $('keysTouch'),
  select: $('select'), playBtn: $('playBtn')
};
const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

// قفل المؤشر للماوس (لو المتصفح رفضه، نرجع للسحب بالماوس)
let lockFailed = false;
function tryPointerLock() {
  if (isTouch || document.pointerLockElement === dom.canvas) return;
  try {
    const p = dom.canvas.requestPointerLock && dom.canvas.requestPointerLock();
    if (p && p.catch) p.catch(() => { lockFailed = true; });
  } catch (e) { lockFailed = true; }
}

/* ------------------------------- المشهد ------------------------------- */
let renderer, scene, camera, hemi, sun;
let groundTex;
const G = {
  phase: 'menu',          // menu | play | dead | won
  time: 0, matchTime: 0,
  colliders: [],          // {minX,maxX,minZ,maxZ,h}
  actors: [],             // اللاعب + البوتس
  player: null,
  loot: [],
  tracers: [], effects: [], pings: [],
  zone: null,
  kills: 0, damageDealt: 0, aliveCount: 0,
  paused: false, sound: true,
  buildingsMini: [],
  frame: 0
};

function initThree() {
  renderer = new THREE.WebGLRenderer({ canvas: dom.canvas, antialias: !isTouch, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = !isTouch;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xa8b0ac).convertSRGBToLinear();
  scene.fog = new THREE.Fog(new THREE.Color(0xc0b49a).convertSRGBToLinear(), 45, 175);

  camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 900);
  camera.position.set(0, 6, 12);

  hemi = new THREE.HemisphereLight(0xbcd4e6, 0x5b5236, 0.5);
  scene.add(hemi);
  sun = new THREE.DirectionalLight(0xffd9a4, 1.45);
  sun.position.set(70, 62, 46);
  sun.target.position.set(0, 0, 0);
  scene.add(sun.target);
  if (!isTouch) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const d = 90;
    sun.shadow.camera.left = -d; sun.shadow.camera.right = d;
    sun.shadow.camera.top = d; sun.shadow.camera.bottom = -d;
    sun.shadow.camera.far = 320;
    sun.shadow.bias = -0.0008;
  }
  scene.add(sun);
  scene.add(new THREE.AmbientLight(0xffffff, 0.12));

  // سماء متدرجة
  const skyGeo = new THREE.SphereGeometry(520, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color(0x3f6f9c).convertSRGBToLinear() }, bottom: { value: new THREE.Color(0xc9c3ae).convertSRGBToLinear() } },
    vertexShader: 'varying float h; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); h = normalize(wp.xyz).y; gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying float h; void main(){ float t = clamp(h*1.25+0.15,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, t),1.0); }'
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  window.addEventListener('resize', onResize);
  onResize();
}

function onResize() {
  if (!renderer) return;
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  checkOrientation();
}

function checkOrientation() {
  const portrait = window.innerHeight > window.innerWidth;
  if (isTouch && portrait && (G.phase === 'play' || G.phase === 'dead' || G.phase === 'won')) {
    dom.rotate.classList.remove('hidden');
  } else dom.rotate.classList.add('hidden');
}

/* ------------------------------- الأرضية ------------------------------- */
function makeGroundTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#6b6446'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const t = Math.random();
    g.fillStyle = t > 0.72 ? 'rgba(138,126,86,.45)' : t > 0.4 ? 'rgba(96,96,62,.42)' : 'rgba(70,72,46,.40)';
    g.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  for (let i = 0; i < 60; i++) {
    g.fillStyle = 'rgba(160,150,110,.08)';
    g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 18, 0, TAU); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(70, 70);
  tex.anisotropy = 4;
  return tex;
}

/* ------------------------------- العالم ------------------------------- */
function addCollider(obj, w, h, d, cx, cz) {
  const c = { minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, h: h };
  G.colliders.push(c);
  return c;
}

function blocked(x, z, r) {
  for (let i = 0; i < G.colliders.length; i++) {
    const c = G.colliders[i];
    if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r) return true;
  }
  return false;
}

function buildWorld() {
  const half = CFG.mapSize / 2;
  groundTex = makeGroundTexture();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700, 1, 1),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1, metalness: 0 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // بحر حوالين الجزيرة (منظر)
  const seaMat = new THREE.MeshStandardMaterial({ color: 0x2c5c74, roughness: 0.35, metalness: 0.25 });
  seaMat.color.convertSRGBToLinear();
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(2200, 2200), seaMat);
  sea.rotation.x = -Math.PI / 2; sea.position.y = -0.35; scene.add(sea);

  // شريط رملي على الحافة
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xcbbf95, roughness: 1 });
  sandMat.color.convertSRGBToLinear();
  const sand = new THREE.Mesh(new THREE.RingGeometry(0, 1, 4), sandMat);
  sand.rotation.x = -Math.PI / 2; sand.position.y = 0.005;
  sand.scale.set(half * 1.02, half * 1.02, 1);
  sand.geometry = new THREE.RingGeometry(half * 0.98, half * 1.35, 48);
  scene.add(sand);

  // شوارع
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x54544f, roughness: 1 });
  roadMat.color.convertSRGBToLinear();
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c0, roughness: 0.9 });
  lineMat.color.convertSRGBToLinear();
  for (let i = -1; i <= 1; i++) {
    const r1 = new THREE.Mesh(new THREE.PlaneGeometry(CFG.mapSize, 9), roadMat);
    r1.rotation.x = -Math.PI / 2; r1.position.set(0, 0.012, i * 62); scene.add(r1);
    const r2 = new THREE.Mesh(new THREE.PlaneGeometry(9, CFG.mapSize), roadMat);
    r2.rotation.x = -Math.PI / 2; r2.position.set(i * 62, 0.012, 0); scene.add(r2);
    for (let k = -CFG.mapSize / 2; k < CFG.mapSize / 2; k += 9) {
      const d1 = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.32), lineMat);
      d1.rotation.x = -Math.PI / 2; d1.position.set(k + 2, 0.016, i * 62); scene.add(d1);
      const d2 = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 4), lineMat);
      d2.rotation.x = -Math.PI / 2; d2.position.set(i * 62, 0.016, k + 2); scene.add(d2);
    }
  }

  // مباني/كومباوندز
  const tints = [0xa2947f, 0x8f8270, 0xb0a28c, 0x8b7f6d];
  const spots = [
    [-78, -78], [-20, -84], [46, -76], [86, -50], [72, 6], [84, 66],
    [30, 78], [-16, 52], [-70, 60], [-88, 4], [-44, -18], [18, -30],
    [52, 40], [-6, 96], [96, 96], [-96, -20]
  ];
  spots.forEach((s, i) => {
    const w = rnd(8, 15), d = rnd(8, 14), h = rnd(3.2, 7.5);
    const x = s[0] + rnd(-4, 4), z = s[1] + rnd(-4, 4);
    const b = ASSETS.prop('building', 1, w, h, d, pick(tints));
    b.position.set(x, 0, z);
    b.rotation.y = (Math.random() < 0.5 ? 0 : Math.PI / 2);
    const rw = b.rotation.y ? d : w, rd = b.rotation.y ? w : d;
    scene.add(b);
    addCollider(b, rw, h, rd, x, z);
    G.buildingsMini.push({ x: x, z: z, w: rw, d: rd });
    // سور/حواجز حوالين بعض المباني
    if (i % 3 === 0) {
      const wl = rnd(6, 11);
      const wx = x + (Math.random() < 0.5 ? 1 : -1) * (rw / 2 + 5);
      const wall = ASSETS.prop('wall', 1, wl, 1.5, 0.5, 0x9c8f7b);
      wall.position.set(wx, 0, z + rnd(-4, 4));
      scene.add(wall);
      addCollider(wall, wl, 1.5, 0.5, wall.position.x, wall.position.z);
    }
  });

  // صناديق وبراميل
  for (let i = 0; i < 34; i++) {
    const x = rnd(-half + 8, half - 8), z = rnd(-half + 8, half - 8);
    if (blocked(x, z, 1.6)) continue;
    const isBarrel = Math.random() < 0.4;
    const o = ASSETS.prop(isBarrel ? 'barrel' : 'crate', 1);
    o.position.set(x, 0, z);
    if (isBarrel) { scene.add(o); addCollider(o, 0.8, 1.0, 0.8, x, z); }
    else { o.rotation.y = rnd(0, TAU); scene.add(o); addCollider(o, 1.1, 1.1, 1.1, x, z); }
  }

  // عربيات محطمة على الطرق
  for (let i = 0; i < 16; i++) {
    const onX = Math.random() < 0.5;
    const lane = [-62, 0, 62][(Math.random() * 3) | 0];
    const along = rnd(-CFG.mapSize / 2 + 10, CFG.mapSize / 2 - 10);
    const x = onX ? lane + rnd(-3.2, 3.2) : along;
    const z = onX ? along : lane + rnd(-3.2, 3.2);
    if (blocked(x, z, 2.6)) continue;
    const car = ASSETS.prop('car');
    car.position.set(x, 0, z);
    scene.add(car);
    addCollider(car, 2.1, 1.5, 4.2, x, z);
  }
  // حواجز خرسانية
  for (let i = 0; i < 22; i++) {
    const x = rnd(-half + 8, half - 8), z = rnd(-half + 8, half - 8);
    if (blocked(x, z, 2)) continue;
    const b = ASSETS.prop('barrier');
    b.position.set(x, 0, z);
    b.rotation.y = Math.random() < 0.5 ? 0 : Math.PI / 2;
    scene.add(b);
    const rw = b.rotation.y ? 0.75 : 2.0, rd = b.rotation.y ? 2.0 : 0.75;
    addCollider(b, rw, 1.05, rd, x, z);
  }

  // أكياس رمل كتغطية
  for (let i = 0; i < 18; i++) {
    const x = rnd(-half + 10, half - 10), z = rnd(-half + 10, half - 10);
    if (blocked(x, z, 2.2)) continue;
    const sb = ASSETS.prop('sandbags');
    sb.position.set(x, 0, z);
    sb.rotation.y = Math.random() < 0.5 ? 0 : Math.PI / 2;
    scene.add(sb);
    const rw = sb.rotation.y ? 0.9 : 2.1, rd = sb.rotation.y ? 2.1 : 0.9;
    addCollider(sb, rw, 0.9, rd, x, z);
  }

  // أشجار وصخور
  for (let i = 0; i < 86; i++) {
    const x = rnd(-half - 6, half + 6), z = rnd(-half - 6, half + 6);
    if (Math.abs(x) > half + 4 || Math.abs(z) > half + 4) continue;
    if (blocked(x, z, 1.8)) continue;
    const s = rnd(0.8, 1.45);
    const t = ASSETS.prop('tree', s);
    t.position.set(x, 0, z);
    t.rotation.y = rnd(0, TAU);
    scene.add(t);
    addCollider(t, 0.6, 2, 0.6, x, z);
  }
  for (let i = 0; i < 30; i++) {
    const x = rnd(-half, half), z = rnd(-half, half);
    if (blocked(x, z, 2)) continue;
    const s = rnd(0.7, 1.5);
    const r = ASSETS.prop('rock', s);
    r.position.set(x, 0, z); r.rotation.y = rnd(0, TAU);
    scene.add(r);
    addCollider(r, 1.4 * s, 1.1 * s, 1.4 * s, x, z);
  }

  // غبار خفيف في الجو
  const dustGeo = new THREE.BufferGeometry();
  const dustCount = 420;
  const dpos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dpos[i * 3] = rnd(-half, half);
    dpos[i * 3 + 1] = rnd(0.4, 14);
    dpos[i * 3 + 2] = rnd(-half, half);
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dustMat = new THREE.PointsMaterial({ color: 0xd9c8a4, size: 0.22, transparent: true, opacity: 0.2, depthWrite: false });
  dustMat.color.convertSRGBToLinear();
  G.dust = new THREE.Points(dustGeo, dustMat);
  scene.add(G.dust);

  // منطقة الزون
  G.zone = {
    cx: 0, cz: 0, r: CFG.mapSize * 0.52,
    nextCx: 0, nextCz: 0, nextR: 0,
    phase: 0, state: 'wait', timer: CFG.zonePhases[0].wait, dps: 0
  };
  const zGeo = new THREE.CylinderGeometry(1, 1, 60, 64, 1, true);
  const zMat = new THREE.MeshBasicMaterial({ color: 0x63d6ee, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false });
  const wallMesh = new THREE.Mesh(zGeo, zMat);
  wallMesh.position.y = 30;
  scene.add(wallMesh);
  G.zone.mesh = wallMesh;
  G.zone.mat = zMat;
  computeNextZone();
}

/* ------------------------------- اللوت ------------------------------- */
function spawnLoot() {
  const half = CFG.mapSize / 2;
  const kinds = ['weapon', 'weapon', 'weapon', 'ammo', 'ammo', 'ammo', 'med', 'med', 'armor'];
  const guns = ['rifle', 'smg', 'shotgun', 'pistol', 'rifle', 'smg'];
  for (let i = 0; i < 64; i++) {
    let x, z, tries = 0;
    do { x = rnd(-half + 6, half - 6); z = rnd(-half + 6, half - 6); tries++; }
    while (blocked(x, z, 1.2) && tries < 40);
    const kind = pick(kinds);
    const sub = kind === 'weapon' ? pick(guns) : null;
    const mesh = ASSETS.makePickup(kind, sub);
    mesh.position.set(x, 0, z);
    scene.add(mesh);
    G.loot.push({ mesh: mesh, kind: kind, sub: sub, x: x, z: z, taken: false, amount: kind === 'ammo' ? 30 : 0 });
  }
}

/* ------------------------------- الأصوات ------------------------------- */
const Sound = {
  ctx: null, master: null, noiseBuf: null, on: true,
  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 0.6;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
  },
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  _noise(dur, vol, filterType, freq, q) {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.playbackRate.value = 1 + Math.random() * 0.2;
    const f = this.ctx.createBiquadFilter();
    f.type = filterType || 'bandpass'; f.frequency.value = freq || 900; f.Q.value = q || 0.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t); src.stop(t + dur + 0.02);
  },
  _tone(freq, dur, vol, type, slideTo) {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  },
  shot(kind, dist) {
    if (!this.on || !this.ctx) return;
    const att = dist == null ? 1 : clamp(1 - dist / 130, 0.06, 1);
    if (kind === 'shotgun') { this._noise(0.28, 0.85 * att, 'lowpass', 1400, 0.7); this._tone(90, 0.18, 0.35 * att, 'sine', 40); }
    else if (kind === 'pistol') { this._noise(0.12, 0.55 * att, 'bandpass', 1700, 0.9); this._tone(150, 0.08, 0.22 * att, 'square', 70); }
    else if (kind === 'smg') { this._noise(0.1, 0.5 * att, 'bandpass', 2100, 1.1); this._tone(190, 0.06, 0.18 * att, 'square', 90); }
    else { this._noise(0.16, 0.7 * att, 'bandpass', 1500, 0.8); this._tone(120, 0.1, 0.28 * att, 'sawtooth', 55); }
  },
  hit() { this._tone(1400, 0.07, 0.16, 'square', 900); },
  hurt() { this._noise(0.2, 0.5, 'lowpass', 600, 0.6); this._tone(120, 0.2, 0.2, 'sine', 60); },
  kill() { this._tone(880, 0.1, 0.2, 'triangle'); setTimeout(() => this._tone(1320, 0.16, 0.18, 'triangle'), 90); },
  pickup() { this._tone(660, 0.07, 0.14, 'triangle', 990); },
  reload() { this._noise(0.06, 0.25, 'highpass', 2200, 0.6); setTimeout(() => this._noise(0.08, 0.22, 'highpass', 1600, 0.6), 140); },
  empty() { this._tone(220, 0.05, 0.12, 'square', 160); },
  zone() { this._tone(180, 0.9, 0.14, 'sine', 120); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this._tone(f, 0.35, 0.18, 'triangle'), i * 130)); },
  lose() { [392, 330, 262].forEach((f, i) => setTimeout(() => this._tone(f, 0.5, 0.16, 'sine'), i * 180)); }
};

/* ------------------------------- اللاعبون ------------------------------- */
function makeActor(opts) {
  const a = {
    isPlayer: !!opts.isPlayer,
    name: opts.name || 'بوت',
    color: opts.color != null ? opts.color : ASSETS.colors.player,
    pos: new V3(opts.x || 0, 0, opts.z || 0),
    vel: new V3(),
    yaw: rnd(0, TAU),
    hp: 100, armor: opts.armor || 0,
    alive: true,
    weapon: opts.weapon || null,
    mag: 0, reserve: { light: 0, medium: 0, shells: 0 },
    kills: 0, damage: 0,
    reloading: 0, fireCd: 0, spread: 0,
    moving: false, sprinting: false, aiming: false, grounded: true, vy: 0,
    // بوت
    skill: opts.skill || 0.5, state: 'roam', target: null, think: 0,
    dest: null, strafeDir: 1, reactT: 0, burstT: 0, burstCd: 0,
    lastHitBy: null, hitFlash: 0, medCount: 0, animT: 0, burstCd: 0, burstT: 0, triggerHeld: false
  };
  a.mesh = ASSETS.character({ color: a.color, accessory: opts.accessory, accessoryColor: opts.accessoryColor });
  a.mesh.position.copy(a.pos);
  scene.add(a.mesh);
  a.gunMesh = ASSETS.weapon(a.weapon || 'pistol');
  a.gunMesh.visible = !!a.weapon;
  a.gunMesh.scale.setScalar(1.45);
  if (a.mesh.userData.weaponMount) a.mesh.userData.weaponMount.add(a.gunMesh);
  else a.mesh.add(a.gunMesh);

  const ud = a.mesh.userData;
  if (ud && ud.animated && ud.clips && ud.clips.length) {
    a.mixer = new THREE.AnimationMixer(a.mesh);
    a.actions = {};
    ud.clips.forEach((clip) => {
      const act = a.mixer.clipAction(clip);
      a.actions[clip.name.toLowerCase()] = act;
    });
    a.currentAction = null;
    playAction(a, 'idle');
  }
  if (a.isPlayer) {
    a.weapon = 'pistol';
    a.mag = WEAPONS.pistol.mag;
    a.reserve.light = 48;
    a.medCount = 1;
    a.gunMesh.visible = true;
  }
  return a;
}

function spawnActors() {
  const half = CFG.mapSize / 2;
  let px, pz, ptries = 0;
  do {
    px = rnd(-half + 18, half - 18); pz = rnd(-half + 18, half - 18); ptries++;
  } while (blocked(px, pz, 2.4) && ptries < 90);
  const player = makeActor({
    isPlayer: true, name: 'أنت', x: px, z: pz,
    color: chosenChar.tint, accessory: chosenChar.acc, accessoryColor: chosenChar.accColor
  });
  G.player = player;
  G.actors = [player];

  for (let i = 0; i < CFG.botCount; i++) {
    let x, z, tries = 0;
    do {
      x = rnd(-half + 12, half - 12); z = rnd(-half + 12, half - 12); tries++;
    } while ((Math.hypot(x - px, z - pz) < 45 || blocked(x, z, 1.2)) && tries < 60);
    const skill = rnd(0.32, 0.92);
    const wpn = pick(['rifle', 'smg', 'shotgun', 'rifle', 'smg', 'pistol']);
    const others = CHARS.filter((c) => c !== chosenChar);
    const ch = others[i % others.length];
    const b = makeActor({
      name: pick(BOT_NAMES) + pick(BOT_TAGS),
      x: x, z: z, color: ch.tint, accessory: ch.acc, accessoryColor: ch.accColor,
      weapon: wpn, skill: skill, armor: Math.random() < 0.45 ? 50 : 0
    });
    b.mag = WEAPONS[wpn].mag;
    const t = WEAPONS[wpn].ammo;
    b.reserve[t] = t === 'shells' ? 18 : 90;
    G.actors.push(b);
  }
  G.aliveCount = G.actors.length;
}

/* ------------------------------- التحكم ------------------------------- */
const keys = {};
const input = {
  move: { x: 0, y: 0 },       // -1..1 (x = يمين، y = أمام)
  look: { x: 0, y: 0 },       // دلتا النظر
  firing: false, aiming: false,
  jump: false, sprint: false,
  touchLook: false
};
let camYaw = 0, camPitch = 0.16, camDist = 5.0;
const CAM_PITCH_MIN = -0.5, CAM_PITCH_MAX = 1.05;

function setupInput() {
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].indexOf(k) >= 0) e.preventDefault();
    if (G.phase !== 'play') return;
    if (k === 'r') startReload(G.player);
    if (k === 'e') tryPickup(G.player);
    if (k === 'q') useMed(G.player);
    if (k === ' ') input.jump = true;
  });
  window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

  // ماوس
  let lookDrag = false;
  dom.canvas.addEventListener('mousedown', (e) => {
    if (G.phase !== 'play') return;
    tryPointerLock();
    lookDrag = true;
    if (e.button === 0) input.firing = true;
    if (e.button === 2) input.aiming = true;
  });
  window.addEventListener('mouseup', (e) => {
    lookDrag = false;
    if (e.button === 0) input.firing = false;
    if (e.button === 2) input.aiming = false;
  });
  dom.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === dom.canvas || (lookDrag && lockFailed)) {
      camYaw -= e.movementX * 0.0022;
      camPitch = clamp(camPitch + e.movementY * 0.0018, CAM_PITCH_MIN, CAM_PITCH_MAX);
    }
  });
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement !== dom.canvas) { input.firing = false; }
  });

  // لمس: عصا الحركة
  let stickId = null, stickCX = 0, stickCY = 0, stickR = 46;
  const stickStart = (e) => {
    const t = e.changedTouches ? e.changedTouches[0] : e;
    stickId = t.identifier != null ? t.identifier : 'mouse';
    const rect = dom.stickBase.getBoundingClientRect();
    stickCX = rect.left + rect.width / 2; stickCY = rect.top + rect.height / 2;
    stickR = rect.width * 0.42;
    stickMove(e);
  };
  const stickMove = (e) => {
    if (stickId === null) return;
    const list = e.changedTouches || [e];
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      const id = t.identifier != null ? t.identifier : 'mouse';
      if (id !== stickId) continue;
      let dx = t.clientX - stickCX, dy = t.clientY - stickCY;
      const len = Math.hypot(dx, dy) || 1;
      const cl = Math.min(len, stickR);
      const nx = (dx / len) * cl, ny = (dy / len) * cl;
      dom.stickKnob.style.transform = 'translate(' + nx + 'px,' + ny + 'px)';
      input.move.x = clamp(dx / stickR, -1, 1);
      input.move.y = clamp(-dy / stickR, -1, 1);
      input.sprint = Math.hypot(input.move.x, input.move.y) > 0.85;
    }
  };
  const stickEnd = (e) => {
    const list = e.changedTouches || [e];
    for (let i = 0; i < list.length; i++) {
      const id = list[i].identifier != null ? list[i].identifier : 'mouse';
      if (id !== stickId) continue;
      stickId = null;
      input.move.x = 0; input.move.y = 0; input.sprint = false;
      dom.stickKnob.style.transform = 'translate(0,0)';
    }
  };
  if (isTouch) {
    dom.stickZone.addEventListener('touchstart', (e) => { e.preventDefault(); stickStart(e); }, { passive: false });
    dom.stickZone.addEventListener('touchmove', (e) => { e.preventDefault(); stickMove(e); }, { passive: false });
    dom.stickZone.addEventListener('touchend', (e) => { e.preventDefault(); stickEnd(e); }, { passive: false });
    dom.stickZone.addEventListener('touchcancel', (e) => { stickEnd(e); }, { passive: false });

    // لمس: النظر
    let lookId = null, lastX = 0, lastY = 0, accX = 0, accY = 0;
    dom.lookZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      lookId = t.identifier; lastX = t.clientX; lastY = t.clientY;
    }, { passive: false });
    dom.lookZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const list = e.changedTouches;
      for (let i = 0; i < list.length; i++) {
        const t = list[i];
        if (t.identifier !== lookId) continue;
        accX += (t.clientX - lastX); accY += (t.clientY - lastY);
        lastX = t.clientX; lastY = t.clientY;
      }
    }, { passive: false });
    dom.lookZone.addEventListener('touchend', (e) => {
      const list = e.changedTouches;
      for (let i = 0; i < list.length; i++) if (list[i].identifier === lookId) lookId = null;
    }, { passive: false });

    // تحويل التراكم لحركة كاميرا كل فريم
    G.touchLookAcc = () => {
      if (!accX && !accY) return;
      camYaw -= accX * 0.006;
      camPitch = clamp(camPitch + accY * 0.005, CAM_PITCH_MIN, CAM_PITCH_MAX);
      accX = 0; accY = 0;
    };

    const holdBtn = (el, down, up) => {
      el.addEventListener('touchstart', (e) => { e.preventDefault(); el.classList.add('on'); down(); }, { passive: false });
      el.addEventListener('touchend', (e) => { e.preventDefault(); el.classList.remove('on'); if (up) up(); }, { passive: false });
      el.addEventListener('touchcancel', () => { el.classList.remove('on'); if (up) up(); });
    };
    holdBtn(dom.btnFire, () => { input.firing = true; }, () => { input.firing = false; });
    holdBtn(dom.btnAim, () => { input.aiming = !input.aiming; dom.btnAim.classList.toggle('on', input.aiming); });
    holdBtn(dom.btnReload, () => { if (G.phase === 'play') startReload(G.player); });
    holdBtn(dom.btnHeal, () => { if (G.phase === 'play') useMed(G.player); });
    holdBtn(dom.btnPick, () => { if (G.phase === 'play') tryPickup(G.player); });
    holdBtn(dom.btnSound, () => { toggleSound(); });
    holdBtn(dom.btnPause, () => { togglePause(); });
    // منع أي لمس افتراضي على الصفحة
    document.addEventListener('touchmove', (e) => { if (e.target === dom.canvas) e.preventDefault(); }, { passive: false });
  }
}

function toggleSound() {
  Sound.on = !Sound.on;
  if (Sound.master) Sound.master.gain.value = Sound.on ? 0.55 : 0;
  dom.btnSound.textContent = Sound.on ? '🔊' : '🔇';
}

function togglePause() {
  if (G.phase !== 'play') return;
  G.paused = !G.paused;
  dom.btnPause.textContent = G.paused ? '▶' : 'II';
  announce(G.paused ? 'متوقف مؤقتًا' : 'كمّل', '');
}

/* ------------------------------- الرمي والإصابات ------------------------------- */
function segHitsBox2D(x1, z1, x2, z2, c) {
  // تقاطع قطعة مستقيمة مع مستطيل (2D)
  let t0 = 0, t1 = 1;
  const dx = x2 - x1, dz = z2 - z1;
  const p = [-dx, dx, -dz, dz];
  const q = [x1 - c.minX, c.maxX - x1, z1 - c.minZ, c.maxZ - z1];
  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-9) { if (q[i] < 0) return false; continue; }
    const r = q[i] / p[i];
    if (p[i] < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return true;
}

function hasLOS(a, b) {
  for (let i = 0; i < G.colliders.length; i++) {
    const c = G.colliders[i];
    if (c.h < 1.3) continue;
    if (segHitsBox2D(a.x, a.z, b.x, b.z, c)) return false;
  }
  return true;
}

function rayBoxes(origin, dir, maxDist) {
  let best = maxDist;
  for (let i = 0; i < G.colliders.length; i++) {
    const c = G.colliders[i];
    let tmin = 0, tmax = best;
    const mins = [c.minX, 0, c.minZ], maxs = [c.maxX, c.h, c.maxZ];
    const o = [origin.x, origin.y, origin.z], d = [dir.x, dir.y, dir.z];
    let ok = true;
    for (let k = 0; k < 3; k++) {
      if (Math.abs(d[k]) < 1e-8) { if (o[k] < mins[k] || o[k] > maxs[k]) { ok = false; break; } continue; }
      let t1 = (mins[k] - o[k]) / d[k], t2 = (maxs[k] - o[k]) / d[k];
      if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) { ok = false; break; }
    }
    if (ok && tmin > 0.05 && tmin < best) best = tmin;
  }
  // الأرض
  if (dir.y < -1e-6) {
    const tg = -origin.y / dir.y;
    if (tg > 0.05 && tg < best) best = tg;
  }
  return best;
}

function raySphere(origin, dir, center, radius) {
  const ox = origin.x - center.x, oy = origin.y - center.y, oz = origin.z - center.z;
  const b = ox * dir.x + oy * dir.y + oz * dir.z;
  const c = ox * ox + oy * oy + oz * oz - radius * radius;
  const disc = b * b - c;
  if (disc < 0) return -1;
  const sq = Math.sqrt(disc);
  let t = -b - sq;
  if (t < 0) t = -b + sq;
  return t;
}

function traceShot(origin, dir, range, shooter) {
  const wallT = rayBoxes(origin, dir, range);
  let hitActor = null, hitT = wallT, headshot = false;
  for (let i = 0; i < G.actors.length; i++) {
    const a = G.actors[i];
    if (!a.alive || a === shooter) continue;
    const body = new V3(a.pos.x, a.pos.y + 1.1, a.pos.z);
    const head = new V3(a.pos.x, a.pos.y + 1.72, a.pos.z);
    let t = raySphere(origin, dir, body, 0.58);
    let hs = false;
    const th = raySphere(origin, dir, head, 0.26);
    if (th > 0 && (t < 0 || th < t)) { t = th; hs = true; }
    if (t > 0.2 && t < hitT) { hitT = t; hitActor = a; headshot = hs; }
  }
  const point = origin.clone().add(dir.clone().multiplyScalar(Math.min(hitT, range)));
  return { point: point, actor: hitActor, dist: Math.min(hitT, range), headshot: headshot };
}

function applyDamage(victim, amount, attacker, headshot) {
  if (!victim.alive) return;
  let dmg = amount;
  if (headshot) dmg *= 1.9;
  if (victim.armor > 0) {
    const absorbed = dmg * 0.38;
    victim.armor = Math.max(0, victim.armor - absorbed * 0.9);
    dmg -= absorbed;
  }
  const applied = Math.min(dmg, Math.max(0, victim.hp));
  victim.hp -= dmg;
  victim.hitFlash = 0.12;
  if (attacker === G.player) {
    G.damageDealt += applied;
    flashHitmarker();
    Sound.hit();
  }
  if (victim === G.player) {
    flashDamage();
    Sound.hurt();
  }
  if (victim.hp <= 0) killActor(victim, attacker);
}

function killActor(victim, attacker) {
  if (!victim.alive) return;
  victim.alive = false;
  victim.hp = 0;
  G.aliveCount--;
  victim.mesh.rotation.z = Math.PI / 2.1;
  victim.mesh.position.y = 0.35;
  if (attacker && attacker !== victim) attacker.kills++;
  if (attacker === G.player) { G.kills++; Sound.kill(); }
  addKillFeed(attacker ? attacker.name : 'الزون', victim.name, attacker && attacker.weapon ? WEAPONS[attacker.weapon].name : 'الزون', victim === G.player);
  if (victim === G.player) { endMatch(false); return; }
  if (attacker === G.player && G.aliveCount === 1) { endMatch(true); }
  else if (G.aliveCount === 1 && G.player.alive) { endMatch(true); }
}

/* ------------------------------- تأثيرات ------------------------------- */
const tracerGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 5);
const tracerMat = new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.9, depthWrite: false });
function addTracer(from, to) {
  const m = new THREE.Mesh(tracerGeo, tracerMat.clone());
  const dir = to.clone().sub(from);
  const len = dir.length();
  m.position.copy(from.clone().add(to).multiplyScalar(0.5));
  m.scale.set(1, len, 1);
  m.quaternion.setFromUnitVectors(new V3(0, 1, 0), dir.normalize());
  scene.add(m);
  G.tracers.push({ mesh: m, life: 0.075 });
}
function addImpact(point) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5),
    new THREE.MeshBasicMaterial({ color: 0xd8c9a0, transparent: true, opacity: 0.85 }));
  m.position.copy(point);
  scene.add(m);
  G.effects.push({ mesh: m, life: 0.28, grow: 2.2 });
}
function updateEffects(dt) {
  for (let i = G.tracers.length - 1; i >= 0; i--) {
    const t = G.tracers[i]; t.life -= dt;
    t.mesh.material.opacity = Math.max(0, t.life / 0.075) * 0.9;
    if (t.life <= 0) { scene.remove(t.mesh); t.mesh.material.dispose(); G.tracers.splice(i, 1); }
  }
  for (let i = G.effects.length - 1; i >= 0; i--) {
    const e = G.effects[i]; e.life -= dt;
    e.mesh.scale.multiplyScalar(1 + e.grow * dt);
    e.mesh.material.opacity = Math.max(0, e.life / 0.28) * 0.85;
    if (e.life <= 0) { scene.remove(e.mesh); G.effects.splice(i, 1); }
  }
}

/* ------------------------------- الأسلحة ------------------------------- */
function weaponOf(a) { return a.weapon ? WEAPONS[a.weapon] : null; }

function startReload(a) {
  const w = weaponOf(a);
  if (!w || a.reloading > 0 || a.mag >= w.mag) return;
  if (a.reserve[w.ammo] <= 0) return;
  a.reloading = w.reload;
  if (a === G.player) { Sound.reload(); dom.weaponBox.classList.add('reloading'); }
}
function finishReload(a) {
  const w = weaponOf(a);
  if (!w) return;
  const need = w.mag - a.mag;
  const take = Math.min(need, a.reserve[w.ammo]);
  a.mag += take;
  a.reserve[w.ammo] -= take;
  if (a === G.player) dom.weaponBox.classList.remove('reloading');
}
function useMed(a) {
  if (a.hp >= 100 || a.medCount <= 0) return;
  a.medCount--;
  a.hp = Math.min(100, a.hp + 45);
  if (a === G.player) { Sound.pickup(); announce('دوا', '+45 دم'); }
}
function giveWeapon(a, kind) {
  a.weapon = kind;
  const w = WEAPONS[kind];
  a.mag = w.mag;
  if (a.reserve[w.ammo] < w.mag * 2) a.reserve[w.ammo] += w.mag * 2;
  if (a.gunMesh) { a.mesh.userData.weaponMount.remove(a.gunMesh); }
  a.gunMesh = ASSETS.weapon(kind);
  a.gunMesh.visible = true;
  a.gunMesh.scale.setScalar(1.45);
  const mount = a.mesh.userData && a.mesh.userData.weaponMount;
  if (mount) mount.add(a.gunMesh); else a.mesh.add(a.gunMesh);
  if (a === G.player) { updateWeaponHUD(); Sound.pickup(); announce(w.name, 'سلاح جديد'); }
}

function tryPickup(a) {
  let best = null, bestD = CFG.pickupRange;
  for (let i = 0; i < G.loot.length; i++) {
    const l = G.loot[i];
    if (l.taken) continue;
    const d = Math.hypot(l.x - a.pos.x, l.z - a.pos.z);
    if (d < bestD) { bestD = d; best = l; }
  }
  if (!best) return false;
  best.taken = true;
  scene.remove(best.mesh);
  if (best.kind === 'weapon') giveWeapon(a, best.sub);
  else if (best.kind === 'ammo') {
    const t = a.weapon ? WEAPONS[a.weapon].ammo : 'light';
    a.reserve[t] = Math.min(AMMO_MAX[t], a.reserve[t] + 30);
    if (a === G.player) { Sound.pickup(); announce('ذخيرة', '+30'); updateWeaponHUD(); }
  } else if (best.kind === 'med') {
    a.medCount = (a.medCount || 0) + 1;
    if (a === G.player) { Sound.pickup(); announce('دوا', 'معاك ' + a.medCount); }
  } else if (best.kind === 'armor') {
    a.armor = Math.min(100, a.armor + 60);
    if (a === G.player) { Sound.pickup(); announce('درع', '+' + Math.round(a.armor)); }
  }
  return true;
}

function nearestLoot(a, maxD) {
  let best = null, bestD = maxD || 18;
  for (let i = 0; i < G.loot.length; i++) {
    const l = G.loot[i];
    if (l.taken) continue;
    const d = Math.hypot(l.x - a.pos.x, l.z - a.pos.z);
    if (d < bestD) { bestD = d; best = l; }
  }
  return best;
}

/* ------------------------------- الزون ------------------------------- */
function computeNextZone() {
  const z = G.zone;
  const ph = CFG.zonePhases[z.phase];
  const nextPh = CFG.zonePhases[Math.min(z.phase + 1, CFG.zonePhases.length - 1)];
  z.nextR = nextPh.r;
  const maxOff = Math.max(0, z.r - z.nextR) * 0.75;
  const ang = rnd(0, TAU), off = rnd(0, maxOff);
  z.nextCx = clamp(z.cx + Math.cos(ang) * off, -CFG.mapSize / 2 + z.nextR, CFG.mapSize / 2 - z.nextR);
  z.nextCz = clamp(z.cz + Math.sin(ang) * off, -CFG.mapSize / 2 + z.nextR, CFG.mapSize / 2 - z.nextR);
}

let zoneTick = 0;
function updateZone(dt) {
  const z = G.zone;
  const ph = CFG.zonePhases[z.phase];
  if (!ph) return;
  if (z.state === 'wait') {
    z.timer -= dt;
    if (z.timer <= 0) {
      z.state = 'shrink';
      z.timer = ph.shrink;
      z.from = { cx: z.cx, cz: z.cz, r: z.r };
      z.to = { cx: z.nextCx, cz: z.nextCz, r: z.nextR };
      announce('الزون بيقفل', 'اتحرك لجوه');
      Sound.zone();
    }
  } else {
    z.timer -= dt;
    const t = clamp(1 - z.timer / ph.shrink, 0, 1);
    z.cx = lerp(z.from.cx, z.to.cx, t);
    z.cz = lerp(z.from.cz, z.to.cz, t);
    z.r = lerp(z.from.r, z.to.r, t);
    if (z.timer <= 0) {
      z.state = 'wait';
      z.phase++;
      const np = CFG.zonePhases[z.phase];
      z.timer = np ? np.wait : 9999;
      computeNextZone();
    }
  }
  z.dps = ph.dps;
  z.mesh.position.set(z.cx, 30, z.cz);
  z.mesh.scale.set(z.r, 1, z.r);
  z.mat.opacity = 0.11 + (z.state === 'shrink' ? 0.06 : 0);
  // ضرر خارج الزون
  zoneTick -= dt;
  if (zoneTick <= 0) {
    zoneTick = 0.5;
    for (let i = 0; i < G.actors.length; i++) {
      const a = G.actors[i];
      if (!a.alive) continue;
      const d = Math.hypot(a.pos.x - z.cx, a.pos.z - z.cz);
      if (d > z.r) {
        a.hp -= z.dps * 0.5;
        if (a === G.player) { flashDamage(0.5); }
        if (a.hp <= 0) killActor(a, null);
      }
    }
  }
}

/* ------------------------------- حركة اللاعب ------------------------------- */
const fwd = new V3(), right = new V3(), moveDir = new V3();

function moveActor(a, dx, dz, dt) {
  const r = a.isPlayer ? CFG.playerRadius : CFG.botRadius;
  let nx = a.pos.x + dx, nz = a.pos.z + dz;
  if (!blocked(nx, a.pos.z, r)) a.pos.x = nx;
  if (!blocked(a.pos.x, nz, r)) a.pos.z = nz;
  const half = CFG.mapSize / 2 + 4;
  a.pos.x = clamp(a.pos.x, -half, half);
  a.pos.z = clamp(a.pos.z, -half, half);
}

function updatePlayer(dt) {
  const p = G.player;
  if (!p.alive) return;

  p.fireCd -= dt;
  if (p.reloading > 0) { p.reloading -= dt; if (p.reloading <= 0) finishReload(p); }

  let mx = 0, mz = 0;
  if (isTouch) { mx = input.move.x; mz = input.move.y; }
  else {
    mx = (keys['d'] ? 1 : 0) - (keys['a'] ? 1 : 0);
    mz = (keys['w'] ? 1 : 0) - (keys['s'] ? 1 : 0);
    input.sprint = !!keys['shift'];
  }
  const mag = Math.hypot(mx, mz);
  if (mag > 1) { mx /= mag; mz /= mag; }
  p.moving = mag > 0.08;
  p.sprinting = p.moving && input.sprint && !input.aiming;
  p.aiming = input.aiming;

  fwd.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
  right.set(Math.cos(camYaw), 0, -Math.sin(camYaw));
  moveDir.set(0, 0, 0).addScaledVector(fwd, mz).addScaledVector(right, mx);
  if (moveDir.lengthSq() > 0) moveDir.normalize();

  let speed = CFG.playerSpeed;
  if (p.sprinting) speed *= CFG.sprintMul;
  if (p.aiming) speed *= CFG.adsMul;
  if (p.reloading > 0) speed *= 0.85;

  moveActor(p, moveDir.x * speed * dt, moveDir.z * speed * dt, dt);

  // نط
  if (input.jump && p.grounded) { p.vy = CFG.jumpVel; p.grounded = false; }
  input.jump = false;
  if (!p.grounded) {
    p.vy -= CFG.gravity * dt;
    p.pos.y += p.vy * dt;
    if (p.pos.y <= 0) { p.pos.y = 0; p.vy = 0; p.grounded = true; }
  }

  p.yaw = camYaw;
  p.mesh.position.set(p.pos.x, p.pos.y, p.pos.z);
  p.mesh.rotation.y = p.yaw + (p.mesh.userData.yawOffset || 0);
  animateActor(p, dt);

  // ضرب
  if (input.firing) {
    const w = weaponOf(p);
    if (w) {
      const semi = !w.auto;
      if (!semi || !p.triggerHeld) {
        if (p.fireCd <= 0 && p.reloading <= 0) {
          if (p.mag > 0) { fireWeapon(p, true); p.triggerHeld = true; }
          else { Sound.empty(); p.fireCd = 0.35; p.triggerHeld = true; startReload(p); }
        }
      }
    }
  } else p.triggerHeld = false;
}

function playAction(a, name, fade) {
  if (!a.actions) return;
  const act = a.actions[name];
  if (!act || act === a.currentAction) return;
  const prev = a.currentAction;
  act.reset();
  act.enabled = true;
  act.setEffectiveWeight(1);
  act.play();
  if (prev) act.crossFadeFrom(prev, fade == null ? 0.18 : fade, false);
  a.currentAction = act;
}

function animateActor(a, dt) {
  const ud = a.mesh.userData;
  if (ud && ud.animated && a.mixer) {
    let want = 'idle';
    if (a.moving) want = a.sprinting ? 'run' : 'walk';
    if (!a.actions[want]) want = a.actions.run ? 'run' : (a.actions.walk ? 'walk' : 'idle');
    playAction(a, want);
    if (want === 'run') a.mixer.timeScale = a.sprinting ? 1.25 : 0.95;
    else a.mixer.timeScale = 1.0;
    a.mixer.update(dt);
    return;
  }
  if (!ud || !ud.legL) return;
  a.animT = (a.animT || 0) + dt * (a.moving ? (a.sprinting ? 13 : 8.5) : 0);
  const sw = a.moving ? Math.sin(a.animT) * 0.55 : 0;
  ud.legL.rotation.x = sw;
  ud.legR.rotation.x = -sw;
  ud.armL.rotation.x = -sw * 0.5;
  ud.hips.position.y = 0.86 + (a.moving ? Math.abs(Math.sin(a.animT)) * 0.045 : 0);
  if (a.hitFlash > 0) {
    a.hitFlash -= dt;
    a.mesh.traverse((o) => { if (o.isMesh && o.material && o.material.emissive) { o.material.emissive.setHex(a.hitFlash > 0 ? 0x552222 : 0x000000); } });
  }
}

/* ------------------------------- إطلاق النار ------------------------------- */
const tmpV = new V3(), tmpV2 = new V3();
let aimAssistTarget = null;

function getAimDirection(from, spread) {
  // اتجاه النظر الحقيقي = من الكاميرا ناحية المشهد
  const dir = new V3(-Math.sin(camYaw) * Math.cos(camPitch), -Math.sin(camPitch), -Math.cos(camYaw) * Math.cos(camPitch));
  if (spread > 0) {
    dir.x += rnd(-spread, spread);
    dir.y += rnd(-spread, spread) * 0.7;
    dir.z += rnd(-spread, spread);
    dir.normalize();
  }
  return dir;
}

function fireWeapon(a, isPlayer) {
  const w = weaponOf(a);
  if (!w || a.reloading > 0) return;
  if (a.mag <= 0) return;
  a.mag--;
  a.fireCd = 60 / w.rpm;

  let origin, baseDir;
  if (isPlayer) {
    origin = camera.position.clone();
    const spread = (input.aiming ? w.adsSpread : w.spread) * (a.sprinting ? 1.9 : 1) * (a.grounded ? 1 : 1.5);
    baseDir = getAimDirection(origin, 0);
    // مساعدة تصويب خفيفة على اللمس
    if (isTouch) {
      const assist = findAimAssist(origin, baseDir, w.range);
      if (assist) baseDir = assist;
    }
    for (let i = 0; i < w.pellets; i++) {
      const dir = baseDir.clone();
      const sp = spread * (i === 0 ? 1 : 1.15);
      dir.x += rnd(-sp, sp); dir.y += rnd(-sp, sp) * 0.75; dir.z += rnd(-sp, sp);
      dir.normalize();
      const hit = traceShot(origin, dir, w.range, a);
      if (hit.actor) applyDamage(hit.actor, w.dmg / (w.pellets > 1 ? 1 : 1), a, hit.headshot);
      else addImpact(hit.point);
      const muzzle = getMuzzleWorld(a);
      addTracer(muzzle, hit.point);
    }
    a.spread = spread;
    Sound.shot(w.sound);
    kickCamera(w);
  } else {
    origin = new V3(a.pos.x, a.pos.y + 1.45, a.pos.z);
    const target = a.target;
    const aimPoint = new V3(target.pos.x, target.pos.y + 1.15, target.pos.z);
    baseDir = aimPoint.clone().sub(origin).normalize();
    const distToTarget = Math.hypot(target.pos.x - a.pos.x, target.pos.z - a.pos.z);
    const err = (1 - a.skill) * 0.05 + 0.012 + distToTarget * 0.0007;
    for (let i = 0; i < w.pellets; i++) {
      const dir = baseDir.clone();
      dir.x += rnd(-err, err); dir.y += rnd(-err, err) * 0.7; dir.z += rnd(-err, err);
      dir.normalize();
      const hit = traceShot(origin, dir, w.range, a);
      if (hit.actor) applyDamage(hit.actor, w.dmg, a, hit.headshot);
      else addImpact(hit.point);
      addTracer(getMuzzleWorld(a), hit.point);
    }
    const dToPlayer = a.pos.distanceTo(G.player.pos);
    Sound.shot(w.sound, dToPlayer);
    if (dToPlayer < 90) G.pings.push({ x: a.pos.x, z: a.pos.z, t: 2.4 });
  }
  if (a.mag <= 0) startReload(a);
  if (isPlayer) updateWeaponHUD();
}

function findAimAssist(origin, dir, range) {
  let best = null, bestDot = 0.982;
  for (let i = 0; i < G.actors.length; i++) {
    const a = G.actors[i];
    if (!a.alive || a === G.player) continue;
    const to = new V3(a.pos.x, a.pos.y + 1.15, a.pos.z).sub(origin);
    const d = to.length();
    if (d > range) continue;
    to.normalize();
    const dot = to.dot(dir);
    if (dot > bestDot) { bestDot = dot; best = a; }
  }
  if (!best) return null;
  const to = new V3(best.pos.x, best.pos.y + 1.15, best.pos.z).sub(origin).normalize();
  return dir.clone().lerp(to, 0.55).normalize();
}

function getMuzzleWorld(a) {
  const m = a.mesh.userData.muzzle;
  if (!m) return a.pos.clone().setY(1.4);
  const v = new V3();
  m.getWorldPosition(v);
  return v;
}

let camKick = 0, camKickV = 0;
function kickCamera(w) { camKickV += w.dmg > 60 ? 0.05 : 0.018; }

/* ------------------------------- ذكاء البوتس ------------------------------- */
function updateBot(b, dt) {
  if (!b.alive) return;
  b.fireCd -= dt;
  b.think -= dt;
  if (b.reloading > 0) { b.reloading -= dt; if (b.reloading <= 0) finishReload(b); }

  // اختيار هدف
  if (b.think <= 0) {
    b.think = 0.3 + Math.random() * 0.35;
    let best = null, bestD = 68;
    for (let i = 0; i < G.actors.length; i++) {
      const o = G.actors[i];
      if (!o.alive || o === b) continue;
      const d = Math.hypot(o.pos.x - b.pos.x, o.pos.z - b.pos.z);
      if (d < bestD && hasLOS(b.pos, o.pos)) { bestD = d; best = o; }
    }
    b.target = best;
    if (best) b.reactT = Math.max(0, b.reactT - 0.3);
    else b.reactT = 0.55 + (1 - b.skill) * 0.9;
  }

  const tgt = b.target && b.target.alive ? b.target : null;
  const w = weaponOf(b);

  if (b.hp < 30 && tgt) b.state = 'flee';
  else if (tgt) b.state = 'fight';
  else b.state = 'roam';

  // حركة
  let tx = null, tz = null, spd = CFG.botSpeed;
  if (b.state === 'fight') {
    const d = Math.hypot(tgt.pos.x - b.pos.x, tgt.pos.z - b.pos.z);
    const want = w ? Math.min(w.range * 0.55, 40) : 20;
    const dx = (tgt.pos.x - b.pos.x) / (d || 1), dz = (tgt.pos.z - b.pos.z) / (d || 1);
    if (d > want + 6) { tx = tgt.pos.x; tz = tgt.pos.z; spd = CFG.botSpeed * 1.1; }
    else if (d < want - 10) { tx = b.pos.x - dx * 10; tz = b.pos.z - dz * 10; }
    else { tx = b.pos.x - dz * b.strafeDir * 8; tz = b.pos.z + dx * b.strafeDir * 8; }
    if (Math.random() < 0.012) b.strafeDir *= -1;
  } else if (b.state === 'flee') {
    const d = Math.hypot(tgt.pos.x - b.pos.x, tgt.pos.z - b.pos.z) || 1;
    tx = b.pos.x - (tgt.pos.x - b.pos.x) / d * 14;
    tz = b.pos.z - (tgt.pos.z - b.pos.z) / d * 14;
    spd = CFG.botSpeed * 1.18;
    if (b.medCount > 0 && b.hp < 55 && d > 30) useMed(b);
  } else {
    // تمشية ناحية اللوت أو ناحية الزون
    if (!b.dest || Math.hypot(b.dest.x - b.pos.x, b.dest.z - b.pos.z) < 3) {
      const loot = nearestLoot(b, 26);
      if (loot) b.dest = { x: loot.x, z: loot.z };
      else {
        const z = G.zone, ang = rnd(0, TAU), rad = Math.random() * z.r * 0.8;
        b.dest = { x: clamp(z.cx + Math.cos(ang) * rad, -CFG.mapSize / 2 + 6, CFG.mapSize / 2 - 6),
                   z: clamp(z.cz + Math.sin(ang) * rad, -CFG.mapSize / 2 + 6, CFG.mapSize / 2 - 6) };
      }
    }
    // لو برة الزون، ارجع لجوه
    const dz2 = Math.hypot(b.pos.x - G.zone.cx, b.pos.z - G.zone.cz);
    if (dz2 > G.zone.r * 0.92) {
      const ang = Math.atan2(b.pos.z - G.zone.cz, b.pos.x - G.zone.cx);
      b.dest = { x: G.zone.cx + Math.cos(ang) * G.zone.r * 0.6, z: G.zone.cz + Math.sin(ang) * G.zone.r * 0.6 };
      spd = CFG.botSpeed * 1.25;
    }
    if (b.dest) { tx = b.dest.x; tz = b.dest.z; }
    if (nearestLoot(b, 3.2)) tryPickup(b);
  }

  if (tx != null) {
    let dx = tx - b.pos.x, dz = tz - b.pos.z;
    const dl = Math.hypot(dx, dz) || 1;
    dx /= dl; dz /= dl;
    // تجنب العوائق
    if (blocked(b.pos.x + dx * 1.6, b.pos.z + dz * 1.6, CFG.botRadius)) {
      // مسار جانبي حوالين العائق
      const ang = Math.atan2(dz, dx) + (b.strafeDir > 0 ? 1.15 : -1.15);
      dx = Math.cos(ang); dz = Math.sin(ang);
    }
    moveActor(b, dx * spd * dt, dz * spd * dt, dt);
    b.moving = true;
    b.yaw = Math.atan2(dx, dz);
  } else { b.moving = false; b.yaw = tgt ? Math.atan2(tgt.pos.x - b.pos.x, tgt.pos.z - b.pos.z) : b.yaw; }

  if (tgt) {
    const aimYaw = Math.atan2(tgt.pos.x - b.pos.x, tgt.pos.z - b.pos.z);
    b.yaw = aimYaw;
    const dist = Math.hypot(tgt.pos.x - b.pos.x, tgt.pos.z - b.pos.z);
    const inRange = w && dist < w.range * 0.9;
    if (w && inRange && b.fireCd <= 0 && b.reloading <= 0 && b.reactT <= 0) {
      if (b.mag > 0) {
        // رشقات
        if (b.burstCd <= 0) { b.burstT = w.auto ? rnd(0.3, 0.9) : 0.12; b.burstCd = w.auto ? rnd(0.5, 1.3) : rnd(0.35, 0.8); }
        fireWeapon(b, false);
        b.burstT -= 60 / w.rpm;
        if (b.burstT <= 0) { b.burstCd = rnd(0.35, 1.1) * (2 - b.skill); b.fireCd = b.burstCd; }
      } else startReload(b);
    }
  }
  b.mesh.position.set(b.pos.x, b.pos.y, b.pos.z);
  b.mesh.rotation.y = b.yaw + Math.PI + (b.mesh.userData.yawOffset || 0);
  animateActor(b, dt);
}

/* ------------------------------- الكاميرا ------------------------------- */
function updateCamera(dt) {
  const p = G.player;
  const aiming = input.aiming && p.alive;
  const targetDist = aiming ? 2.4 : 4.7;
  camDist = lerp(camDist, targetDist, Math.min(1, dt * 9));

  const tx = p.pos.x, ty = p.pos.y + 1.5, tz = p.pos.z;
  const dir = new V3(-Math.sin(camYaw) * Math.cos(camPitch), -Math.sin(camPitch), -Math.cos(camYaw) * Math.cos(camPitch));
  let dist = camDist;
  // تقصير الكاميرا لو فيه حاجة ورا اللاعب
  for (let k = 0; k < 3; k++) {
    const cx = tx - dir.x * dist, cz = tz - dir.z * dist;
    if (!blocked(cx, cz, 0.35)) break;
    dist *= 0.6;
  }
  camKickV *= Math.pow(0.0015, dt);
  camKick = lerp(camKick, camKickV, Math.min(1, dt * 12));

  // إزاحة كتف: الكاميرا على يمين اللاعب شوية عشان الجسم ميحجبش التصويب
  const sh = aiming ? 0.5 : 0.78;
  const rx = Math.cos(camYaw) * sh, rz = -Math.sin(camYaw) * sh;
  camera.position.set(tx - dir.x * dist + rx, ty - dir.y * dist + 0.4 + camKick, tz - dir.z * dist + rz);
  const lookAt = new V3(tx + dir.x * 30 + rx, ty + dir.y * 30 + 0.12, tz + dir.z * 30 + rz);
  camera.lookAt(lookAt);

  // الشمس بتتحرك مع اللاعب عشان الظل يبان في كل الخريطة
  sun.position.set(p.pos.x + 55, 95, p.pos.z + 38);
  sun.target.position.set(p.pos.x, 0, p.pos.z);
  sun.target.updateMatrixWorld();
  const targetFov = aiming ? 52 : 74;
  camera.fov = lerp(camera.fov, targetFov, Math.min(1, dt * 8));
  camera.updateProjectionMatrix();

  // جسم اللاعب يبان في التصويب
  p.mesh.visible = true;
  dom.scope.style.opacity = aiming && !isTouch ? '1' : '0';
}

/* ------------------------------- HUD ------------------------------- */
let announceT = 0;
function announce(big, small) {
  dom.announce.querySelector('.big').textContent = big || '';
  dom.announce.querySelector('.small').textContent = small || '';
  dom.announce.style.opacity = '1';
  announceT = 2.2;
}
function addKillFeed(killer, victim, weaponName, victimIsPlayer) {
  const el = document.createElement('div');
  el.className = 'kf' + (killer === 'أنت' ? ' me' : '') + (victimIsPlayer ? ' died' : '');
  el.innerHTML = '<b>' + killer + '</b> <span class="w">— ' + weaponName + ' →</span> <b>' + victim + '</b>';
  dom.killFeed.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .4s'; }, 5200);
  setTimeout(() => { el.remove(); }, 5700);
  while (dom.killFeed.children.length > 5) dom.killFeed.firstChild.remove();
}
function flashHitmarker() {
  dom.hitmarker.classList.remove('on');
  void dom.hitmarker.offsetWidth;
  dom.hitmarker.classList.add('on');
}
let dmgFlashT = 0;
function flashDamage(mult) {
  dom.dmgFlash.style.opacity = String(Math.min(1, 0.85 * (mult || 1)));
  dmgFlashT = 0.35;
}
function updateWeaponHUD() {
  const p = G.player, w = weaponOf(p);
  if (!w) { dom.weaponName.textContent = 'إيد فاضية'; dom.magTxt.textContent = '0'; dom.resTxt.textContent = '0'; return; }
  dom.weaponName.textContent = w.name;
  dom.magTxt.textContent = String(p.mag);
  dom.resTxt.textContent = String(p.reserve[w.ammo]);
}
function updateHUD(dt) {
  const p = G.player;
  const hpPct = clamp(p.hp, 0, 100);
  dom.hpFill.style.width = hpPct + '%';
  dom.hpFill.classList.toggle('low', hpPct < 35);
  dom.hpTxt.textContent = String(Math.max(0, Math.round(hpPct)));
  dom.armorFill.style.width = clamp(p.armor, 0, 100) + '%';
  dom.armorTxt.textContent = String(Math.round(clamp(p.armor, 0, 100)));
  dom.alive.textContent = String(Math.max(0, G.aliveCount));
  dom.kills.textContent = String(G.kills);

  const z = G.zone;
  const ph = CFG.zonePhases[z.phase];
  const tsec = Math.max(0, Math.ceil(z.timer));
  const mm = Math.floor(tsec / 60), ss = String(tsec % 60).padStart(2, '0');
  if (z.state === 'wait') dom.zoneTxt.innerHTML = mm + ':' + ss;
  else dom.zoneTxt.innerHTML = '<span style="color:#ff9b6a">' + mm + ':' + ss + '</span>';
  dom.zoneStat.classList.toggle('warn', z.state === 'shrink' || (z.state === 'wait' && z.timer < 6));
  dom.zoneStat.classList.toggle('danger', z.state === 'wait' && z.timer < 3);

  const distToZone = Math.hypot(p.pos.x - z.cx, p.pos.z - z.cz);
  dom.zoneOverlay.style.opacity = distToZone > z.r ? '1' : '0';

  // مؤشر الالتقاط
  let near = null, nd = CFG.pickupRange;
  for (let i = 0; i < G.loot.length; i++) {
    const l = G.loot[i];
    if (l.taken) continue;
    const d = Math.hypot(l.x - p.pos.x, l.z - p.pos.z);
    if (d < nd) { nd = d; near = l; }
  }
  if (near) {
    const label = near.kind === 'weapon' ? WEAPONS[near.sub].name : near.kind === 'ammo' ? 'ذخيرة' : near.kind === 'med' ? 'دوا' : 'درع';
    dom.prompt.textContent = (isTouch ? 'التقاط: ' : 'E — التقاط: ') + label;
    dom.prompt.style.opacity = '1';
  } else dom.prompt.style.opacity = '0';

  if (dmgFlashT > 0) { dmgFlashT -= dt; if (dmgFlashT <= 0) dom.dmgFlash.style.opacity = '0'; }
  if (announceT > 0) { announceT -= dt; if (announceT <= 0) dom.announce.style.opacity = '0'; }
  if (G.player.medCount) dom.btnHeal.textContent = 'دوا ' + G.player.medCount;
}

/* ------------------------------- الخريطة الصغيرة ------------------------------- */
const miniCtx = dom.minimap.getContext('2d');
function drawMinimap() {
  const S = dom.minimap.width, half = CFG.mapSize / 2, span = CFG.mapSize * 1.06;
  const sc = S / span;
  const toX = (x) => (x + span / 2) * sc, toY = (z) => (z + span / 2) * sc;
  miniCtx.clearRect(0, 0, S, S);
  miniCtx.fillStyle = '#26361f';
  miniCtx.fillRect(0, 0, S, S);

  // مباني
  miniCtx.fillStyle = 'rgba(180,172,150,.55)';
  for (let i = 0; i < G.buildingsMini.length; i++) {
    const b = G.buildingsMini[i];
    miniCtx.fillRect(toX(b.x - b.w / 2), toY(b.z - b.d / 2), b.w * sc, b.d * sc);
  }

  const z = G.zone;
  // الزون الحالي
  miniCtx.strokeStyle = 'rgba(95,208,230,.95)';
  miniCtx.lineWidth = 1.6;
  miniCtx.beginPath(); miniCtx.arc(toX(z.cx), toY(z.cz), z.r * sc, 0, TAU); miniCtx.stroke();
  // الزون الجاي
  if (z.phase < CFG.zonePhases.length - 1) {
    miniCtx.strokeStyle = 'rgba(255,255,255,.6)';
    miniCtx.setLineDash([3, 3]); miniCtx.lineWidth = 1;
    miniCtx.beginPath(); miniCtx.arc(toX(z.nextCx), toY(z.nextCz), z.nextR * sc, 0, TAU); miniCtx.stroke();
    miniCtx.setLineDash([]);
  }

  // صوت ضرب قريب
  for (let i = G.pings.length - 1; i >= 0; i--) {
    const p = G.pings[i];
    miniCtx.fillStyle = 'rgba(230,80,60,' + clamp(p.t / 2.4, 0, 1) * 0.9 + ')';
    miniCtx.beginPath(); miniCtx.arc(toX(p.x), toY(p.z), 2.4, 0, TAU); miniCtx.fill();
  }

  // اللاعب
  const px = toX(G.player.pos.x), py = toY(G.player.pos.z);
  miniCtx.save();
  miniCtx.translate(px, py);
  miniCtx.rotate(-camYaw);
  miniCtx.fillStyle = '#e8c87a';
  miniCtx.beginPath();
  miniCtx.moveTo(0, -5.5); miniCtx.lineTo(3.6, 4); miniCtx.lineTo(0, 2.2); miniCtx.lineTo(-3.6, 4);
  miniCtx.closePath(); miniCtx.fill();
  miniCtx.restore();
}

/* ------------------------------- دورة اللعب ------------------------------- */
function resetWorldState() {
  // شيل اللاعبين واللوت القديم
  for (let i = 0; i < G.actors.length; i++) {
    if (G.actors[i].mesh) scene.remove(G.actors[i].mesh);
  }
  for (let i = 0; i < G.loot.length; i++) if (G.loot[i].mesh) scene.remove(G.loot[i].mesh);
  for (let i = G.tracers.length - 1; i >= 0; i--) scene.remove(G.tracers[i].mesh);
  for (let i = G.effects.length - 1; i >= 0; i--) scene.remove(G.effects[i].mesh);
  G.actors = []; G.loot = []; G.tracers = []; G.effects = []; G.pings = [];
  G.kills = 0; G.damageDealt = 0; G.time = 0;
  dom.killFeed.innerHTML = '';
  dom.dmgFlash.style.opacity = '0';
  dom.zoneOverlay.style.opacity = '0';
  spawnLoot();
  spawnActors();
  const z = G.zone;
  z.cx = 0; z.cz = 0; z.r = CFG.mapSize * 0.52;
  z.phase = 0; z.state = 'wait'; z.timer = CFG.zonePhases[0].wait; z.dps = CFG.zonePhases[0].dps;
  computeNextZone();
  z.mesh.position.set(0, 30, 0); z.mesh.scale.set(z.r, 1, z.r);
  camYaw = Math.random() * TAU; camPitch = 0.14; camDist = 4.9;
  input.firing = false; input.aiming = false;
  updateWeaponHUD();
  drawMinimap();
}

function buildCharGrid() {
  const grid = $('charGrid');
  if (!grid) return;
  grid.innerHTML = '';
  CHARS.forEach((c, i) => {
    const el = document.createElement('div');
    el.className = 'charCard' + (i === 0 ? ' sel' : '');
    el.innerHTML = '<img src="' + c.img + '" alt="' + c.name + '"><div class="nm">' + c.name + '</div>';
    el.addEventListener('click', () => {
      chosenChar = c;
      Array.prototype.forEach.call(grid.children, (n) => n.classList.remove('sel'));
      el.classList.add('sel');
    });
    grid.appendChild(el);
  });
}

function startMatch() {
  Sound.init(); Sound.resume();
  dom.menu.classList.add('hidden');
  dom.select.classList.add('hidden');
  dom.end.classList.add('hidden');
  dom.hud.classList.remove('hidden');
  if (isTouch) dom.touch.classList.remove('hidden');
  dom.loading.classList.remove('hidden');
  dom.loadTxt.textContent = 'بننزّل الجزيرة…';
  setTimeout(() => {
    resetWorldState();
    G.phase = 'play';
    G.paused = false;
    dom.loading.classList.add('hidden');
    checkOrientation();
    announce('انزل!', '١٣ لاعب — آخر واحد واقف');
    tryPointerLock();
  }, 260);
}

function endMatch(win) {
  if (G.phase !== 'play') return;
  G.phase = win ? 'won' : 'dead';
  if (document.pointerLockElement) document.exitPointerLock();
  const rank = win ? 1 : G.aliveCount + 1;
  dom.endCard.classList.toggle('win', win);
  dom.endCard.classList.toggle('lose', !win);
  dom.endTitle.textContent = win ? 'فوز' : 'خسرت';
  dom.endRank.textContent = '#' + rank;
  dom.endSub.textContent = win ? 'إنت آخر واحد واقف في الجزيرة' : 'وقعت في المركز ' + rank + ' من ١٣';
  dom.endKills.textContent = String(G.kills);
  dom.endDmg.textContent = String(Math.round(G.damageDealt));
  const mm = Math.floor(G.time / 60), ss = String(Math.floor(G.time % 60)).padStart(2, '0');
  dom.endTime.textContent = mm + ':' + ss;
  if (win) Sound.win(); else Sound.lose();
  setTimeout(() => {
    dom.end.classList.remove('hidden');
    dom.touch.classList.add('hidden');
  }, win ? 900 : 1100);
}

function backToMenu() {
  G.phase = 'menu';
  dom.end.classList.add('hidden');
  dom.hud.classList.add('hidden');
  dom.touch.classList.add('hidden');
  dom.menu.classList.remove('hidden');
}

/* ------------------------------- الحلقة ------------------------------- */
let lastT = 0, miniTimer = 0;
function loop(now) {
  requestAnimationFrame(loop);

  if (location.search.indexOf('showcase') >= 0) showcase();
  const dt = Math.min(0.045, Math.max(0.0005, (now - lastT) / 1000 || 0.016));
  lastT = now;
  G.frame++;

  if (G.phase === 'showcase') { renderer.render(scene, camera); return; }

  if (G.phase === 'menu') {
    // كاميرا سينمائية على الجزيرة في القائمة
    const t = now * 0.00008;
    camera.position.set(Math.cos(t) * 120, 55, Math.sin(t) * 120);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    return;
  }

  if (G.paused) { renderer.render(scene, camera); return; }

  if (isTouch && G.touchLookAcc) G.touchLookAcc();

  if (G.phase === 'play') {
    G.time += dt;
    updatePlayer(dt);
    for (let i = 0; i < G.actors.length; i++) {
      const a = G.actors[i];
      if (!a.isPlayer) updateBot(a, dt);
    }
    updateZone(dt);
    updateCamera(dt);
    updateHUD(dt);
    miniTimer -= dt;
    if (miniTimer <= 0) { miniTimer = 0.12; drawMinimap(); }
    // تنظيف pings
    for (let i = G.pings.length - 1; i >= 0; i--) { G.pings[i].t -= dt; if (G.pings[i].t <= 0) G.pings.splice(i, 1); }
  } else {
    // بعد النهاية: كاميرا بتلف حوالين مكان الموت
    const t = now * 0.0004;
    const p = G.player.pos;
    camera.position.set(p.x + Math.cos(t) * 9, 5.5, p.z + Math.sin(t) * 9);
    camera.lookAt(p.x, 1.2, p.z);
    updateHUD(dt);
  }

  updateEffects(dt);
  // اللوت بيلف شوية
  for (let i = 0; i < G.loot.length; i++) {
    const l = G.loot[i];
    if (l.taken || !l.mesh) continue;
    l.mesh.rotation.y += dt * 0.9;
    if (l.mesh.userData.ring) l.mesh.userData.ring.material.opacity = 0.25 + Math.sin(now * 0.003 + i) * 0.12;
  }
  renderer.render(scene, camera);
}


function showcase() {
  dom.menu.classList.add('hidden');
  dom.hud.classList.add('hidden');
  dom.loading.classList.add('hidden');
  G.phase = 'showcase';
  scene.fog = null;
  const colors = [
    { color: 0x3f5a3a, accent: 0x2b3226, pants: 0x4a4436, helmet: 0x39442f },
    { color: 0x6b4a2a, accent: 0x3a2f22, pants: 0x3b3a34, helmet: 0x554433 },
    { color: 0x2f4f6b, accent: 0x22303c, pants: 0x2c3440, helmet: 0x2b3a46 },
    { color: 0x6b2f34, accent: 0x3a2226, pants: 0x3d2f2c, helmet: 0x4a2a2c }
  ];
  const guns = ['rifle', 'smg', 'shotgun', 'pistol'];
  const xs = [-2.5, -0.85, 0.85, 2.5];
  const wantRun = location.search.indexOf('run') >= 0;
  const mixers = [];
  for (let i = 0; i < 4; i++) {
    const g = ASSETS.character(colors[i]);
    g.position.set(xs[i], 0, 6);
    g.rotation.y = 0;
    scene.add(g);
    const gun = ASSETS.weapon(guns[i]);
    if (g.userData.weaponMount) g.userData.weaponMount.add(gun); else g.add(gun);
    if (g.userData.clips && g.userData.clips.length) {
      const mixer = new THREE.AnimationMixer(g);
      const clips = g.userData.clips;
      const clip = wantRun
        ? (clips.find(c => /run/i.test(c.name)) || clips[0])
        : (clips.find(c => /idle/i.test(c.name)) || clips[0]);
      const act = mixer.clipAction(clip);
      act.play();
      mixers.push(mixer);
    }
  }
  const tick = () => { mixers.forEach(m => m.update(0.016)); };
  const ang = location.search.indexOf('side') >= 0 ? 0.55 : 0;
  camera.position.set(Math.sin(ang) * 6.6, 1.35, 6 - Math.cos(ang) * 6.6);
  camera.lookAt(0, 1.0, 6);
  camera.fov = 46; camera.updateProjectionMatrix();
  const renderShow = () => { requestAnimationFrame(renderShow); tick(); renderer.render(scene, camera); };
  renderShow();
}

/* ------------------------------- إقلاع ------------------------------- */
function boot() {
  initThree();
  dom.loading.classList.remove('hidden');
  dom.loadTxt.textContent = 'بنحمّل المجسمات…';
  ASSETS.preload(() => {
    dom.loading.classList.add('hidden');
    startWorld();
  });
}

function startWorld() {
  buildWorld();
  setupInput();
  if (isTouch) document.documentElement.classList.add('is-touch');
  dom.keysDesktop.classList.toggle('hidden', isTouch);
  dom.keysTouch.classList.toggle('hidden', !isTouch);
  if (isTouch) {
    dom.btnSound.classList.remove('hidden');
    dom.btnPause.classList.remove('hidden');
  }
  buildCharGrid();
  dom.startBtn.addEventListener('click', () => {
    dom.menu.classList.add('hidden');
    dom.select.classList.remove('hidden');
  });
  dom.playBtn.addEventListener('click', () => {
    dom.select.classList.add('hidden');
    tryPointerLock();
    startMatch();
  });
  dom.againBtn.addEventListener('click', () => { dom.end.classList.add('hidden'); startMatch(); });
  dom.menuBtn.addEventListener('click', () => backToMenu());
  window.addEventListener('resize', checkOrientation);
  checkOrientation();
  requestAnimationFrame(loop);

  // تشغيل تجريبي في القائمة عشان المشهد يبان
  G.phase = 'menu';
  window.__GAME = G; window.__CFG = CFG;
  if (location.search.indexOf('debug') >= 0) window.__debug = { killActor: killActor, endMatch: endMatch, applyDamage: applyDamage };
}

// لو حصل خطأ غير متوقع، نعرضه في الكونسول بدل شاشة سودة
window.addEventListener('error', (e) => { console.error('GAME ERROR', e.message); });

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

})();
