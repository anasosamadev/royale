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
      character: 'Soldier.glb',  // جندي Mixamo (Idle/Walk/Run)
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
      enemy: [0xffffff, 0x9fb08f, 0xb8a98f, 0x93a3b8, 0xb89a8a, 0x8f9a8f],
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
      const colDark = new THREE.Color(col).multiplyScalar(0.82).getHex();

      const plinth = A.box(w + 0.5, 0.35, d + 0.5, colDark); plinth.position.y = 0.17; g.add(plinth);
      const body = A.box(w, h, d, col); body.position.y = h / 2 + 0.3; g.add(body);
      const floors = Math.max(1, Math.floor(h / 2.7));
      for (let f = 1; f < floors; f++) {
        const band = A.box(w + 0.12, 0.12, d + 0.12, colDark);
        band.position.y = 0.3 + f * (h / floors); g.add(band);
      }
      if (h < 4.2 && Math.random() < 0.7) {
        const roofH = 1.2;
        const roofGeo = new THREE.CylinderGeometry(0.0001, Math.SQRT2, roofH, 4, 1, false);
        const roofMesh = new THREE.Mesh(roofGeo, A.mat(0x8a4a3a, { roughness: 0.95 }));
        roofMesh.rotation.y = Math.PI / 4;
        roofMesh.scale.set((w + 0.9) / 2, 1, (d + 0.9) / 2);
        roofMesh.position.y = h + 0.3 + roofH / 2;
        roofMesh.castShadow = true;
        g.add(roofMesh);
      } else {
        const roof = A.box(w + 0.4, 0.22, d + 0.4, A.colors.roof); roof.position.y = h + 0.3; g.add(roof);
      }
      const pw = 0.16, ph = 0.55;
      [d / 2 + 0.2, -d / 2 - 0.2].forEach((zz) => {
        const wall = A.box(w + 0.4, ph, pw, colDark); wall.position.set(0, h + 0.3 + ph / 2, zz); g.add(wall);
      });
      [w / 2 + 0.2, -w / 2 - 0.2].forEach((xx) => {
        const wall = A.box(pw, ph, d + 0.4, colDark); wall.position.set(xx, h + 0.3 + ph / 2, 0); g.add(wall);
      });
      if (Math.random() < 0.75) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 8), A.mat(0x6f7478, { metalness: 0.3 }));
        tank.position.set(w * 0.22, h + 0.95, -d * 0.18); tank.castShadow = true; g.add(tank);
      }

      const winMat = A.mat(A.colors.window, { roughness: 0.22, metalness: 0.35 });
      const cols = Math.max(1, Math.floor(w / 2.5));
      for (let f = 0; f < floors; f++) {
        for (let c = 0; c < cols; c++) {
          const wx = -w / 2 + (w / cols) * (c + 0.5);
          const wy = 0.3 + (f + 0.5) * (h / floors) + 0.15;
          if (wy > h + 0.1) continue;
          [1, -1].forEach((side) => {
            const wm = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), winMat);
            wm.position.set(wx, wy, side * (d / 2 + 0.04));
            if (side < 0) wm.rotation.y = Math.PI;
            g.add(wm);
          });
        }
      }
      const door = A.box(1.15, 2.1, 0.1, 0x4a3a2a); door.position.set(0, 1.35, d / 2 + 0.06); g.add(door);
      const awning = A.box(1.9, 0.1, 0.9, colDark); awning.position.set(0, 2.55, d / 2 + 0.45); g.add(awning);
      if (h > 5) {
        for (let f = 1; f < floors; f++) {
          const y = 0.3 + f * (h / floors);
          const bal = A.box(w * 0.55, 0.1, 0.9, colDark);
          bal.position.set(0, y, d / 2 + 0.45); g.add(bal);
          const rail = A.box(w * 0.55, 0.5, 0.06, 0x3c4348);
          rail.position.set(0, y + 0.3, d / 2 + 0.88); g.add(rail);
        }
      }
      g.userData = { placeholder: false, stylized: true, kind: 'building', w: w, h: h, d: d };
      return g;
    },

    makeCar(tilt) {
      const g = new THREE.Group();
      const bodyCol = [0x5a5f63, 0x4a4f52, 0x6b5a45, 0x3f4a4d][(Math.random() * 4) | 0];
      const body = A.box(1.9, 0.62, 4.1, bodyCol); body.position.y = 0.75; g.add(body);
      const cabin = A.box(1.7, 0.55, 1.9, 0x2b3134); cabin.position.set(0, 1.28, -0.15); g.add(cabin);
      const hood = A.box(1.85, 0.16, 1.1, bodyCol); hood.position.set(0, 1.06, 1.5); g.add(hood);
      const trunk = A.box(1.85, 0.2, 0.9, bodyCol); trunk.position.set(0, 1.06, -1.6); g.add(trunk);
      const wheelMat = A.mat(0x1a1c1e, { roughness: 0.95 });
      const wg = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 10);
      [[0.95, 1.35], [-0.95, 1.35], [0.95, -1.35], [-0.95, -1.35]].forEach((p, i) => {
        if (tilt && i % 2 === 0) return;
        const w = new THREE.Mesh(wg, wheelMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(p[0], 0.36, p[1]);
        w.castShadow = true; g.add(w);
      });
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.42), A.mat(0x10171a, { roughness: 0.3, metalness: 0.4 }));
      glass.position.set(0, 1.3, 0.81); g.add(glass);
      if (tilt) { g.rotation.z = 0.12; g.position.y = -0.1; }
      g.rotation.y = Math.random() * Math.PI * 2;
      g.userData = { placeholder: false, stylized: true, kind: 'car' };
      return g;
    },

    makeSandbags() {
      const g = new THREE.Group();
      const bagMat = A.mat(0x8d8459, { roughness: 1 });
      for (let r = 0; r < 3; r++) {
        for (let i = 0; i < 3; i++) {
          const bag = new THREE.Mesh(new THREE.SphereGeometry(0.2, 7, 5), bagMat);
          bag.scale.set(1.4, 0.6, 0.85);
          bag.position.set(-0.45 + i * 0.45 + (r % 2) * 0.2, 0.13 + r * 0.22, 0);
          bag.castShadow = true; bag.receiveShadow = true;
          g.add(bag);
        }
      }
      g.userData = { placeholder: false, stylized: true, kind: 'sandbags' };
      return g;
    },

    makeBarrier() {
      const g = new THREE.Group();
      const base = A.box(2.0, 0.5, 0.75, 0xa8a496); base.position.y = 0.25; g.add(base);
      const top = A.box(2.0, 0.55, 0.42, 0xb3af9f); top.position.y = 0.75; g.add(top);
      const stripe = A.box(2.02, 0.16, 0.44, 0xd68a3a); stripe.position.y = 0.82; g.add(stripe);
      g.userData = { placeholder: false, stylized: true, kind: 'barrier' };
      return g;
    },

    makePalm(scale) {
      scale = scale || 1;
      const g = new THREE.Group();
      const trunkMat = A.mat(0x8a6f4b, { roughness: 1 });
      let x = 0;
      for (let i = 0; i < 5; i++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.16 - i * 0.012, 0.19 - i * 0.012, 0.62, 6), trunkMat);
        seg.position.set(x, 0.31 + i * 0.6, 0);
        seg.rotation.z = -0.06 * i;
        seg.castShadow = true;
        x += 0.055 * i;
        g.add(seg);
      }
      const top = new THREE.Group();
      top.position.set(x, 3.15, 0);
      for (let i = 0; i < 7; i++) {
        const pivot = new THREE.Group();
        pivot.rotation.y = (i / 7) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.9, 4), A.mat(i % 2 ? 0x2f4d24 : 0x3a5c2b, { roughness: 1 }));
        frond.rotation.z = Math.PI / 2 - 0.3;
        frond.position.set(0.85, 0.12, 0);
        frond.castShadow = true;
        pivot.add(frond);
        top.add(pivot);
      }
      g.add(top);
      g.scale.setScalar(scale);
      g.userData = { placeholder: false, stylized: true, kind: 'tree' };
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

    // إكسسوارات فوق موديل الجندي: قفاز ملاكم، كابيوشن دب، طرحة، طبلة، بندانة
    addAccessory(root, kind, color) {
      const findBone = (re) => { let b = null; root.traverse((o) => { if (!b && o.isBone && re.test(o.name)) b = o; }); return b; };
      const mat = (c) => A.mat(c, { roughness: 0.85 });
      if (kind === 'gloves') {
        ['LeftHand', 'RightHand'].forEach((h) => {
          const bone = findBone(new RegExp(h, 'i'));
          if (!bone) return;
          const glove = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 7), mat(0x15171a));
          glove.scale.set(1, 1.15, 1.25);
          glove.castShadow = true;
          glove.position.set(0, 0.06, 0.02);
          bone.add(glove);
        });
      } else if (kind === 'bear') {
        const head = findBone(/Head/i) || findBone(/Neck/i);
        if (head) {
          const hood = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 9), mat(0xa9793f));
          hood.scale.set(1.05, 1.05, 1.0); hood.position.set(0, 0.13, 0); hood.castShadow = true; head.add(hood);
          [-1, 1].forEach((sx) => {
            const ear = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 7), mat(0xa9793f));
            ear.position.set(sx * 0.12, 0.27, 0); ear.castShadow = true; head.add(ear);
          });
          const snout = new THREE.Mesh(new THREE.SphereGeometry(0.06, 7, 6), mat(0xd8c39a));
          snout.position.set(0, 0.1, -0.16); head.add(snout);
        }
      } else if (kind === 'scarf') {
        const neck = findBone(/Neck/i) || findBone(/Spine2/i);
        if (neck) {
          const sc = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.055, 7, 12), mat(color || 0xcfc7b4));
          sc.rotation.x = Math.PI / 2; sc.castShadow = true; neck.add(sc);
          const tail = A.box(0.11, 0.34, 0.03, color || 0xcfc7b4);
          tail.position.set(0.06, -0.16, -0.1); neck.add(tail);
        }
      } else if (kind === 'drum') {
        const spine = findBone(/Spine2/i) || findBone(/Spine1/i);
        if (spine) {
          const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.16, 12), mat(0xb63b32));
          drum.rotation.x = Math.PI / 2;
          drum.position.set(0, 0.1, 0.22);
          drum.castShadow = true;
          spine.add(drum);
          const skin = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 12), mat(0xe6dcc4));
          skin.rotation.x = Math.PI / 2; skin.position.set(0, 0.1, 0.305); spine.add(skin);
        }
      } else if (kind === 'headband') {
        const head = findBone(/Head/i);
        if (head) {
          const band = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.028, 6, 14), mat(color || 0xd23a3a));
          band.rotation.x = Math.PI / 2; band.position.y = 0.14; band.castShadow = true; head.add(band);
        }
      }
    },

    // =====================================================================
    // تحميل مجسمات GLB (تشتغل تلقائيًا لو اتحط مسار في A.models)
    // =====================================================================
    _gltf: null,
    _scriptsLoaded: false,
    _loadScripts(urls, cb) {
      let left = urls.length;
      if (!left) return cb();
      urls.forEach((u) => {
        const sc = document.createElement('script');
        sc.src = u;
        sc.onload = () => { if (--left === 0) cb(); };
        sc.onerror = () => { if (--left === 0) cb(); };
        document.head.appendChild(sc);
      });
    },
    preload(cb) {
      const urls = [];
      const anyWeapon = Object.keys(A.models.weapon || {}).some((k) => !!A.models.weapon[k]);
      const anyProp = Object.keys(A.models.props || {}).some((k) => !!A.models.props[k]);
      if (A.models.character || anyWeapon || anyProp) {
        urls.push('GLTFLoader.js');
        urls.push('SkeletonUtils.js');
      }
      if (!urls.length) { A._real = A._real || {}; return cb(); }
      A._loadScripts(urls, () => {
        const Loader = window.THREE && THREE.GLTFLoader;
        A._real = A._real || {};
        if (!Loader) { console.warn('GLTFLoader not available'); return cb(); }
        const loader = new Loader();
        const jobs = [];
        if (A.models.character) {
          jobs.push((done) => loader.load(A.models.character, (gltf) => {
            A._real.character = gltf.scene;
            A._real.clips = gltf.animations || [];
            A._real.character.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
            done();
          }, undefined, (e) => { console.warn('GLB failed', A.models.character, e); done(); }));
        }
        Object.keys(A.models.weapon || {}).forEach((k) => {
          if (!A.models.weapon[k]) return;
          jobs.push((done) => loader.load(A.models.weapon[k], (g) => { (A._real.weapons = A._real.weapons || {})[k] = g.scene; done(); }, undefined, () => done()));
        });
        if (!jobs.length) return cb();
        let left = jobs.length;
        jobs.forEach((j) => j(() => { if (--left === 0) cb(); }));
      });
    },

    // واجهات اللعبة بتستخدم دي — بترجّع المجسم الحقيقي لو موجود، وإلا المكعب المؤقت
    character(opts) {
      opts = opts || {};
      if (A._real && A._real.character) {
        const Src = A._real.character;
        const clone = (window.THREE && THREE.SkeletonUtils && THREE.SkeletonUtils.clone)
          ? THREE.SkeletonUtils.clone(Src) : Src.clone(true);
        const tint = opts.color != null ? new THREE.Color(opts.color) : null;
        clone.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
          if (tint && o.material && o.material.name && o.material.name.indexOf('Visor') === -1) {
            o.material = o.material.clone();
            o.material.color = o.material.color.clone().multiply(tint);
          }
        });
        const mount = new THREE.Group();
        mount.position.set(0.3, 1.26, -0.42);
        mount.rotation.set(0, 0, 0);
        clone.add(mount);
        const muzzle = new THREE.Object3D();
        muzzle.position.set(0, 0.02, -0.85);
        mount.add(muzzle);
        if (opts.accessory) A.addAccessory(clone, opts.accessory, opts.accessoryColor);
        clone.userData = {
          placeholder: false, animated: true, real: true,
          clips: A._real.clips || [],
          weaponMount: mount, muzzle: muzzle, yawOffset: 0, height: 1.8
        };
        return clone;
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
      if (kind === 'tree') return Math.random() < 0.45 ? A.makePalm(scale) : A.makeTree(scale);
      if (kind === 'rock') return A.makeRock(scale);
      if (kind === 'crate') return A.makeCrate(scale);
      if (kind === 'car') return A.makeCar(Math.random() < 0.4);
      if (kind === 'barrier') return A.makeBarrier();
      if (kind === 'sandbags') return A.makeSandbags();
      if (kind === 'barrel') return A.makeBarrel();
      if (kind === 'building') return A.makeBuilding(w, h, d, tint);
      return A.makeWall(w, h, d, tint);
    }
  };

  return A;
})();
