/* ============================================================================
   assets.js  —  كل مجسمات اللعبة (models) في مكان واحد
   ----------------------------------------------------------------------------
   دلوقتي كل حاجة مكعبات مؤقتة (placeholders). لما مجسمات أنس توصل:
   1) حطّ الملفات جنب index.html (مثال: /models/character.glb).
   2) اكتب المسار في ASSETS.models تحت (character / weapons / props).
   3) اللعبة هتحمّل GLB تلقائيًا وتستخدمه بدل المكعب — مفيش أي تعديل في game.js.
   ========================================================================== */
window.ASSETS = (function () {
  'use strict';

  const A = {
    // ==== نقطة التبديل الوحيدة: مسارات المجسمات الحقيقية (GLB) ====
    models: {
      character: null,        // مثال: 'models/character.glb'
      weapon: {
        rifle: null, smg: null, shotgun: null, pistol: null
      },
      props: {
        tree: null, rock: null, crate: null, building: null
      }
    },

    // ==== الألوان (تتبدل من هنا) ====
    colors: {
      skin: 0xc99a6b,
      enemy: [0x8a3a2f, 0x2f4f7a, 0x4a5d33, 0x6b4a2a, 0x3d3d46, 0x5a2f4a],
      player: 0x2f6f5a,
      weapon: 0x2b2f36,
      weaponAccent: 0x4a5158,
      wood: 0x6b5133,
      leaves: 0x294423,
      leaves2: 0x33512b,
      rock: 0x8a8b8a,
      crate: 0x8a6a3c,
      wallA: 0xb9ac96,
      wallB: 0x9d8f7c,
      roof: 0x5c5f66,
      window: 0x1c2833,
      ammo: 0xb08d3a,
      med: 0xe8e5df,
      armor: 0x35506b
    },

    cache: {},

    // =====================================================================
    // أدوات
    // =====================================================================
    mat(color, opts) {
      const m = new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.86, metalness: 0.05 }, opts || {}));
      if (m.color) m.color.convertSRGBToLinear();
      return m;
    },
    box(w, h, d, color, opts) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), A.mat(color, opts));
      m.castShadow = true; m.receiveShadow = true;
      return m;
    },

    // =====================================================================
    // الشخصية — low-poly جندي (رأس/خوذة/درع/إيد/رجل/بوت)
    // opts: { color, accent, pants, skin, helmet }
    // =====================================================================
    makeCharacter(opts) {
      opts = opts || {};
      const shirt = opts.color != null ? opts.color : A.colors.player;
      const accent = opts.accent != null ? opts.accent : 0x2a2f36;
      const pants = opts.pants != null ? opts.pants : 0x33383f;
      const skin = opts.skin != null ? opts.skin : A.colors.skin;
      const g = new THREE.Group();
      const hips = new THREE.Group(); hips.position.y = 0.92; g.add(hips);

      // صدر + بطن (شكل مدبب بسيط)
      const chest = A.box(0.44, 0.34, 0.25, shirt); chest.position.y = 0.42; hips.add(chest);
      const waist = A.box(0.38, 0.2, 0.22, shirt); waist.position.y = 0.17; hips.add(waist);

      // درع واقي
      const vest = A.box(0.48, 0.4, 0.3, accent, { roughness: 0.95 }); vest.position.y = 0.38; hips.add(vest);
      const pouchL = A.box(0.12, 0.14, 0.08, 0x1b1f24); pouchL.position.set(-0.12, 0.28, -0.16); hips.add(pouchL);
      const pouchR = pouchL.clone(); pouchR.position.x = 0.12; hips.add(pouchR);
      const collar = A.box(0.34, 0.08, 0.28, accent); collar.position.y = 0.6; hips.add(collar);

      // رقبة + رأس + خوذة
      const neck = A.box(0.14, 0.08, 0.14, skin); neck.position.y = 0.66; hips.add(neck);
      const head = A.box(0.23, 0.25, 0.23, skin); head.position.y = 0.81; hips.add(head);
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
        A.mat(opts.helmet != null ? opts.helmet : 0x3d4a3a, { roughness: 0.85 }));
      helmet.position.y = 0.86; helmet.scale.set(1, 0.92, 1.05); helmet.castShadow = true; hips.add(helmet);
      const brim = A.box(0.25, 0.03, 0.08, 0x2f3a2c); brim.position.set(0, 0.845, -0.13); hips.add(brim);
      const visor = A.box(0.2, 0.07, 0.04, 0x15181c, { roughness: 0.4 }); visor.position.set(0, 0.8, -0.12); hips.add(visor);

      // كتفين
      const padL = A.box(0.12, 0.1, 0.22, accent); padL.position.set(-0.29, 0.55, 0); hips.add(padL);
      const padR = padL.clone(); padR.position.x = 0.29; hips.add(padR);

      // إيدين: كتف → ساعد → إيد
      const mkArm = (side) => {
        const arm = new THREE.Group();
        arm.position.set(side * 0.27, 0.5, 0);
        const upper = A.box(0.13, 0.3, 0.14, shirt); upper.position.y = -0.15; arm.add(upper);
        const fore = A.box(0.115, 0.26, 0.12, shirt); fore.position.y = -0.42; arm.add(fore);
        const glove = A.box(0.12, 0.11, 0.13, 0x1b1f24); glove.position.y = -0.58; arm.add(glove);
        arm.rotation.z = side * 0.08;
        hips.add(arm);
        return arm;
      };
      const armL = mkArm(-1), armR = mkArm(1);

      // رجلين: فخذ → سمانة → بوت
      const mkLeg = (side) => {
        const leg = new THREE.Group();
        leg.position.set(side * 0.13, 0.02, 0);
        const thigh = A.box(0.16, 0.4, 0.18, pants); thigh.position.y = -0.2; leg.add(thigh);
        const shin = A.box(0.14, 0.4, 0.16, pants); shin.position.y = -0.6; leg.add(shin);
        const boot = A.box(0.16, 0.12, 0.24, 0x1d2025); boot.position.set(0, -0.86, -0.03); leg.add(boot);
        hips.add(leg);
        return leg;
      };
      const legL = mkLeg(-1), legR = mkLeg(1);

      // شنطة ظهر
      const pack = A.box(0.32, 0.32, 0.16, 0x39422f); pack.position.set(0, 0.4, 0.19); hips.add(pack);
      const packTop = A.box(0.3, 0.1, 0.14, 0x2f3627); packTop.position.set(0, 0.58, 0.19); hips.add(packTop);

      // مكان السلاح + نقطة الطلق
      const weaponMount = new THREE.Group();
      weaponMount.position.set(0.2, 0.42, -0.14);
      hips.add(weaponMount);
      const muzzle = new THREE.Object3D();
      muzzle.position.set(0, 0.03, -0.85);
      weaponMount.add(muzzle);

      g.userData = {
        placeholder: false, stylized: true,
        hips: hips, torso: chest, head: head,
        armL: armL, armR: armR, legL: legL, legR: legR,
        weaponMount: weaponMount, muzzle: muzzle, height: 1.8
      };
      return g;
    },

    // =====================================================================
    // الأسلحة — أشكال low-poly مميزة
    // =====================================================================
    makeWeapon(kind) {
      const metal = 0x2a2e34, dark = 0x1b1e22, wood = A.colors.wood, accent = 0x4a5158;
      const g = new THREE.Group();
      const part = (w, h, d, col, x, y, z) => {
        const m = A.box(w, h, d, col == null ? metal : col);
        m.position.set(x || 0, y || 0, z || 0);
        g.add(m); return m;
      };
      if (kind === 'rifle') {
        part(0.07, 0.09, 0.52, metal, 0, 0, -0.18);        // جسم
        part(0.045, 0.045, 0.42, accent, 0, 0.02, -0.62);  // ماسورة
        part(0.06, 0.06, 0.26, dark, 0, -0.005, -0.44);    // handguard
        part(0.055, 0.16, 0.1, dark, 0, -0.11, -0.16);     // مخزن
        part(0.05, 0.1, 0.06, dark, 0, -0.09, 0.04);       // مسكة
        part(0.06, 0.09, 0.28, dark, 0, -0.01, 0.2);       // أخمص
        part(0.04, 0.05, 0.16, accent, 0, 0.075, -0.1);    // ريل
        part(0.03, 0.06, 0.09, 0x111417, 0, 0.115, -0.14);// منظار صغير
      } else if (kind === 'smg') {
        part(0.06, 0.08, 0.34, metal, 0, 0, -0.1);
        part(0.035, 0.035, 0.2, accent, 0, 0.015, -0.35);
        part(0.05, 0.2, 0.07, dark, 0, -0.13, -0.08);
        part(0.045, 0.09, 0.05, dark, 0, -0.08, 0.06);
        part(0.05, 0.06, 0.16, dark, 0, 0.01, 0.16);
        part(0.03, 0.05, 0.1, accent, 0, 0.06, -0.05);
      } else if (kind === 'shotgun') {
        part(0.065, 0.08, 0.62, metal, 0, 0, -0.24);
        part(0.045, 0.045, 0.6, accent, 0, 0.045, -0.26);  // ماسورة
        part(0.05, 0.05, 0.42, 0x3a3f45, 0, -0.045, -0.24);// أنبوبة
        part(0.075, 0.07, 0.16, wood, 0, -0.03, -0.3);     // قبضة المضخة
        part(0.06, 0.1, 0.3, wood, 0, -0.02, 0.24);        // أخمص خشب
      } else { // pistol
        part(0.055, 0.075, 0.26, metal, 0, 0.02, -0.1);
        part(0.045, 0.05, 0.14, accent, 0, 0.015, -0.26);
        part(0.05, 0.16, 0.08, dark, 0, -0.1, 0.02);
        part(0.03, 0.03, 0.06, 0x111417, 0, 0.07, -0.06);
      }
      g.userData = { placeholder: false, stylized: true, kind: kind };
      return g;
    },

    // =====================================================================
    // عناصر الخريطة
    // =====================================================================
    makeTree(scale) {
      scale = scale || 1;
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.22 * scale, 2.1 * scale, 6), A.mat(A.colors.wood));
      trunk.position.y = 1.05 * scale; trunk.castShadow = true; g.add(trunk);
      for (let i = 0; i < 3; i++) {
        const r = (1.5 - i * 0.38) * scale;
        const cone = new THREE.Mesh(new THREE.ConeGeometry(r, 1.5 * scale, 7),
          A.mat(i % 2 ? A.colors.leaves : A.colors.leaves2, { roughness: 1 }));
        cone.position.y = (2.1 + i * 0.75) * scale; cone.castShadow = true; g.add(cone);
      }
      g.userData = { placeholder: true, kind: 'tree' };
      return g;
    },

    makeRock(scale) {
      scale = scale || 1;
      const geo = new THREE.IcosahedronGeometry(0.75 * scale, 0);
      const m = new THREE.Mesh(geo, A.mat(A.colors.rock, { flatShading: true, roughness: 1 }));
      m.scale.set(1, 0.72, 1.1);
      m.position.y = 0.4 * scale;
      m.castShadow = true; m.receiveShadow = true;
      const g = new THREE.Group(); g.add(m);
      g.userData = { placeholder: true, kind: 'rock' };
      return g;
    },

    makeCrate(scale) {
      scale = scale || 1;
      const g = new THREE.Group();
      const b = A.box(1.1 * scale, 1.1 * scale, 1.1 * scale, A.colors.crate);
      b.position.y = 0.55 * scale; g.add(b);
      const band = A.box(1.14 * scale, 0.1 * scale, 1.14 * scale, 0x5d4526);
      band.position.y = 0.55 * scale; g.add(band);
      g.userData = { placeholder: true, kind: 'crate' };
      return g;
    },

    makeBarrel() {
      const g = new THREE.Group();
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.0, 10), A.mat(0x5c6b3f, { metalness: 0.4, roughness: 0.6 }));
      m.position.y = 0.5; m.castShadow = true; g.add(m);
      g.userData = { placeholder: true, kind: 'barrel' };
      return g;
    },

    makeBuilding(w, h, d, tint) {
      const g = new THREE.Group();
      const col = tint != null ? tint : A.colors.wallA;
      const body = A.box(w, h, d, col);
      body.position.y = h / 2; g.add(body);

      const roof = A.box(w + 0.35, 0.22, d + 0.35, A.colors.roof);
      roof.position.y = h + 0.05; g.add(roof);

      // شبابيك على الواجهتين الطويلة
      const winMat = A.mat(A.colors.window, { roughness: 0.25, metalness: 0.3 });
      const rows = Math.max(1, Math.floor(h / 2.4));
      const cols = Math.max(1, Math.floor(w / 2.6));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const wx = -w / 2 + (w / cols) * (c + 0.5);
          const wy = 1.35 + r * 2.2;
          if (wy > h - 0.7) continue;
          const wm = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.95), winMat);
          wm.position.set(wx, wy, d / 2 + 0.011); g.add(wm);
          const wm2 = wm.clone(); wm2.position.z = -d / 2 - 0.011; wm2.rotation.y = Math.PI; g.add(wm2);
        }
      }
      g.userData = { placeholder: true, kind: 'building', w: w, h: h, d: d };
      return g;
    },

    makeWall(w, h, d, tint) {
      const m = A.box(w, h, d, tint != null ? tint : A.colors.wallB);
      m.position.y = h / 2;
      const g = new THREE.Group(); g.add(m);
      g.userData = { placeholder: true, kind: 'wall' };
      return g;
    },

    // =====================================================================
    // عناصر اللعب (loot)
    // =====================================================================
    makePickup(kind, sub) {
      const g = new THREE.Group();
      if (kind === 'weapon') {
        const w = A.makeWeapon(sub || 'rifle');
        w.rotation.y = Math.PI / 2;
        w.position.y = 0.12;
        w.scale.setScalar(1.15);
        g.add(w);
      } else if (kind === 'ammo') {
        const b = A.box(0.42, 0.3, 0.3, 0x4a4234);
        b.position.y = 0.15; g.add(b);
        const band = A.box(0.44, 0.08, 0.32, A.colors.ammo);
        band.position.y = 0.19; g.add(band);
      } else if (kind === 'med') {
        const b = A.box(0.42, 0.32, 0.3, A.colors.med);
        b.position.y = 0.16; g.add(b);
        const c1 = A.box(0.24, 0.07, 0.32, 0xd23c2f); c1.position.y = 0.16; g.add(c1);
        const c2 = A.box(0.07, 0.24, 0.32, 0xd23c2f); c2.position.y = 0.16; g.add(c2);
      } else { // armor
        const b = A.box(0.44, 0.4, 0.2, A.colors.armor);
        b.position.y = 0.2; g.add(b);
        const t = A.box(0.46, 0.08, 0.22, 0x5f86ab); t.position.y = 0.33; g.add(t);
      }
      // دايرة إضاءة خفيفة تحت العنصر
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.46, 20),
        new THREE.MeshBasicMaterial({ color: 0xe8c87a, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02;
      g.add(ring);
      g.userData = { placeholder: true, kind: 'pickup', loot: kind, sub: sub, ring: ring };
      return g;
    },

    // =====================================================================
    // تحميل مجسمات GLB (تشتغل تلقائيًا لو اتحط مسار في A.models)
    // =====================================================================
    _gltf: null,
    _loadGltfLoader(cb) {
      if (A._gltf) return cb(A._gltf);
      if (window.THREE && THREE.GLTFLoader) { A._gltf = THREE.GLTFLoader; return cb(A._gltf); }
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js';
      s.onload = () => { A._gltf = window.THREE.GLTFLoader; cb(A._gltf); };
      s.onerror = () => cb(null);
      document.head.appendChild(s);
    },
    _loadOne(url, cb) {
      if (!url) return cb(null);
      A._loadGltfLoader((Loader) => {
        if (!Loader) return cb(null);
        new Loader().load(url, (gltf) => cb(gltf.scene), undefined, (e) => { console.warn('GLB failed', url, e); cb(null); });
      });
    },
    preload(cb) {
      const jobs = [];
      const set = (url, apply) => jobs.push((done) => A._loadOne(url, (obj) => { if (obj) apply(obj); done(); }));
      set(A.models.character, (obj) => { A._real = A._real || {}; A._real.character = obj; });
      Object.keys(A.models.weapon || {}).forEach((k) => {
        set(A.models.weapon[k], (obj) => { A._real = A._real || {}; (A._real.weapons = A._real.weapons || {})[k] = obj; });
      });
      Object.keys(A.models.props || {}).forEach((k) => {
        set(A.models.props[k], (obj) => { A._real = A._real || {}; (A._real.props = A._real.props || {})[k] = obj; });
      });
      if (!jobs.length) return cb();
      let left = jobs.length;
      jobs.forEach((j) => j(() => { if (--left === 0) cb(); }));
    },

    // واجهات اللعبة بتستخدم دي — بترجّع المجسم الحقيقي لو موجود، وإلا المكعب المؤقت
    character(opts) {
      if (A._real && A._real.character) {
        const g = A._real.character.clone(true);
        const s = (opts && opts.color) ? new THREE.Color(opts.color) : null;
        if (s) g.traverse((o) => { if (o.isMesh && o.material && o.material.color && !o.userData.keepColor) { o.material = o.material.clone(); o.material.color.copy(s); } });
        g.userData = Object.assign({ placeholder: false }, g.userData);
        return g;
      }
      return A.makeCharacter(opts);
    },
    weapon(kind) {
      if (A._real && A._real.weapons && A._real.weapons[kind]) {
        const g = A._real.weapons[kind].clone(true);
        g.userData = { placeholder: false, kind: kind };
        return g;
      }
      return A.makeWeapon(kind);
    },
    prop(kind, scale, w, h, d, tint) {
      const real = A._real && A._real.props && A._real.props[kind];
      if (real) { const g = real.clone(true); if (scale) g.scale.setScalar(scale); return g; }
      if (kind === 'tree') return A.makeTree(scale);
      if (kind === 'rock') return A.makeRock(scale);
      if (kind === 'crate') return A.makeCrate(scale);
      if (kind === 'barrel') return A.makeBarrel();
      if (kind === 'building') return A.makeBuilding(w, h, d, tint);
      return A.makeWall(w, h, d, tint);
    }
  };

  return A;
})();
