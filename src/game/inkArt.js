// Authentic Sumukhwa (한국 수묵화) 3D Models, Curved Korean Weapons & Sansuhwa Shrine Arena
import * as THREE from 'three';
import {
  createHanjiTexture,
  createInkWashTexture,
  createTalismanTexture,
  createMoonTexture,
} from './sumukhwaPass.js';

let _toonGrad = null;
function getSumiGradient() {
  if (_toonGrad) return _toonGrad;
  // 4-step ink-wash gradation (농묵 -> 중묵 -> 담묵 -> 한지 여백)
  const data = new Uint8Array([
    32, 32, 36, 255,
    108, 106, 102, 255,
    186, 182, 172, 255,
    248, 244, 234, 255,
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  _toonGrad = tex;
  return tex;
}

export function inkMat(color, opts = {}) {
  const washKey = opts.darkWash ? 'dark' : 'mid';
  return new THREE.MeshToonMaterial({
    color,
    map: opts.map !== undefined ? opts.map : createInkWashTexture(washKey),
    gradientMap: getSumiGradient(),
    emissive: opts.emissive || 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    side: opts.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
  });
}

const OUTLINE_MAT = new THREE.MeshBasicMaterial({
  color: 0x0c0d11,
  side: THREE.BackSide,
});

export function addInkOutline(mesh, scale = 1.065) {
  const out = new THREE.Mesh(mesh.geometry, OUTLINE_MAT);
  out.scale.setScalar(scale);
  out.renderOrder = -1;
  mesh.add(out);
  return out;
}

// Helper: Curved Korean Sword Blade (환도 / 월도) via ExtrudeGeometry
function createCurvedBladeGeo(isWoldo = false) {
  const s = new THREE.Shape();
  if (!isWoldo) {
    // Graceful curved Joseon Hwando (환도)
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.06, 0.72, 0.24, 1.48);
    s.lineTo(0.14, 1.58);
    s.quadraticCurveTo(-0.02, 0.76, -0.05, 0);
    s.closePath();
  } else {
    // Broad crescent Woldo (월도) glaive blade
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.16, 0.65, 0.36, 1.25);
    s.quadraticCurveTo(0.24, 1.42, 0.04, 1.38);
    s.quadraticCurveTo(-0.06, 0.65, -0.08, 0);
    s.closePath();
  }
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.032,
    bevelEnabled: false,
    curveSegments: 10,
  });
  geo.center();
  // Orient blade along +Z, curved upward/sideways
  geo.rotateX(Math.PI / 2);
  geo.rotateZ(Math.PI / 2);
  return geo;
}

// Helper: Arched traditional Korean Gat (갓) brim via LatheGeometry
function createGatBrimGeo(radius = 0.72) {
  const pts = [
    new THREE.Vector2(0.18, 0.05),
    new THREE.Vector2(radius * 0.55, 0.045),
    new THREE.Vector2(radius * 0.85, 0.015),
    new THREE.Vector2(radius, -0.045),
  ];
  return new THREE.LatheGeometry(pts, 20);
}

// Helper: Curved brush-stroke tail/horn via TubeGeometry
function createCurvedTubeGeo(points, rStart = 0.08, rEnd = 0.012, segs = 10) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, segs, rStart, 6, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const center = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const ringIdx = Math.floor(i / 7);
    const t = Math.min(1, ringIdx / segs);
    curve.getPointAt(t, center);
    v.fromBufferAttribute(pos, i);
    const shrink = THREE.MathUtils.lerp(1, rEnd / rStart, t);
    v.sub(center).multiplyScalar(shrink).add(center);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createCourtyardTexture() {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Luminous warm Hanji stone base (밝은 한지 톤으로 수묵 대비 극대화)
  ctx.fillStyle = '#e7e0d0';
  ctx.fillRect(0, 0, size, size);

  // Soft layered ink-wash puddles (수묵 발묵)
  for (let i = 0; i < 65; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 45 + Math.random() * 170;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    const alpha = 0.03 + Math.random() * 0.075;
    g.addColorStop(0, `rgba(28, 30, 34, ${alpha})`);
    g.addColorStop(0.65, `rgba(28, 30, 34, ${alpha * 0.35})`);
    g.addColorStop(1, 'rgba(28, 30, 34, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hand-brushed irregular stone flagstone joints (거친 붓선 박석)
  ctx.lineCap = 'round';
  const step = 128;
  for (let y = 0; y < size; y += step) {
    const offset = ((y / step) % 2) * 64;
    for (let x = -64; x < size + 64; x += step) {
      const px = x + offset;
      ctx.strokeStyle = `rgba(24, 25, 30, ${0.22 + Math.random() * 0.16})`;
      ctx.lineWidth = 1.6 + Math.random() * 1.6;
      ctx.beginPath();
      ctx.moveTo(px + 3, y + 3);
      ctx.quadraticCurveTo(px + step * 0.5, y + (Math.random() - 0.5) * 4, px + step - 3, y + 3);
      ctx.lineTo(px + step - 3, y + step - 3);
      ctx.stroke();
    }
  }

  // Calligraphic dry-brush ink cracks & speckles
  for (let i = 0; i < 70; i++) {
    let x = Math.random() * size;
    let y = Math.random() * size;
    ctx.strokeStyle = `rgba(20, 22, 26, ${0.24 + Math.random() * 0.22})`;
    ctx.lineWidth = 1 + Math.random() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 3; s++) {
      x += (Math.random() - 0.5) * 44;
      y += (Math.random() - 0.5) * 44;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 200; i++) {
    ctx.fillStyle = `rgba(18, 20, 24, ${0.06 + Math.random() * 0.15})`;
    ctx.beginPath();
    ctx.arc(Math.random() * size, Math.random() * size, 1 + Math.random() * 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCenterSealTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;

  // Hand-brushed calligraphy Ensō-like outer ring (일필휘지 먹원)
  for (let k = 0; k < 5; k++) {
    ctx.strokeStyle = `rgba(20, 22, 26, ${0.18 + k * 0.09})`;
    ctx.lineWidth = 10 - k * 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, 220 + (k - 2) * 2.2, 0.15 + k * 0.05, Math.PI * 2 - 0.1);
    ctx.stroke();
  }

  // 8 trigrams (팔괘)
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i * Math.PI) / 4);
    ctx.fillStyle = 'rgba(22, 24, 28, 0.52)';
    for (let b = 0; b < 3; b++) {
      const y = -174 + b * 11;
      if ((i + b) % 2 === 0) {
        ctx.fillRect(-26, y, 52, 6);
      } else {
        ctx.fillRect(-26, y, 22, 6);
        ctx.fillRect(4, y, 22, 6);
      }
    }
    ctx.restore();
  }

  // Vermilion stamp inner circle (주홍 인장 원)
  ctx.strokeStyle = 'rgba(217, 56, 41, 0.34)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 96, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// =========================================================================
// JOSEON WARRIOR (조선 무사) — Sculpted Gat + Layered Dopo + Curved Hwando
// =========================================================================
export function createWarriorMesh(style = 'hwando') {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Inner white pleated dopo skirt (흰 도포 하의)
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.62, 1.05, 12), inkMat(0xf4efe4));
  skirt.position.y = 0.54;
  skirt.castShadow = true;
  addInkOutline(skirt, 1.07);
  bodyPivot.add(skirt);

  // Flowing split side panels of the outer coat (쾌자 자락)
  const panelMat = inkMat(0x1f222a, { darkWash: true, doubleSided: true });
  for (const sx of [-0.36, 0.36]) {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.88, 0.42), panelMat);
    flap.position.set(sx, 0.62, -0.04);
    flap.rotation.z = sx > 0 ? -0.14 : 0.14;
    addInkOutline(flap, 1.08);
    bodyPivot.add(flap);
  }

  // Flowing back cloak panel (도포 뒷자락)
  const cloak = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.96, 0.08), panelMat);
  cloak.position.set(0, 0.95, -0.35);
  cloak.rotation.x = 0.24;
  addInkOutline(cloak, 1.08);
  bodyPivot.add(cloak);

  // Upper torso (쾌자 조끼) + crisp white dongjeong collar (동정)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.31, 0.64, 10), inkMat(0x20232c, { darkWash: true }));
  torso.position.y = 1.28;
  torso.castShadow = true;
  addInkOutline(torso, 1.07);
  bodyPivot.add(torso);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 6, 12, Math.PI * 1.4), inkMat(0xfaf6ec));
  collar.rotation.x = Math.PI / 2 + 0.35;
  collar.rotation.z = -0.7;
  collar.position.set(0, 1.54, 0.08);
  bodyPivot.add(collar);

  // Wide traditional left sleeve (넓은 소매)
  const leftSleeve = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 8), inkMat(0xf4efe4));
  leftSleeve.position.set(-0.46, 1.18, 0.06);
  leftSleeve.rotation.z = -0.38;
  addInkOutline(leftSleeve, 1.08);
  bodyPivot.add(leftSleeve);

  // Vermilion Sejodae (세조대) waist cord + hanging tassel
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.37, 0.15, 10), inkMat(0x14161c));
  sash.position.y = 0.96;
  bodyPivot.add(sash);
  const crimsonMat = inkMat(0xd93829, { emissive: 0x6b1212, emissiveIntensity: 0.35, map: null });
  const knot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.16), crimsonMat);
  knot.position.set(0, 0.96, 0.35);
  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.34, 6), crimsonMat);
  tassel.position.set(0.06, 0.74, 0.38);
  bodyPivot.add(knot, tassel);

  // Head + jade-cyan glint eyes
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), inkMat(0xf4efe4));
  head.position.y = 1.74;
  addInkOutline(head, 1.08);
  bodyPivot.add(head);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.04), eyeMat);
  eyeL.position.set(-0.08, 1.75, 0.2);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.08;
  bodyPivot.add(eyeL, eyeR);

  // Authentic Arched Joseon Gat (갓)
  const gatGroup = new THREE.Group();
  gatGroup.position.y = 1.9;
  const brim = new THREE.Mesh(createGatBrimGeo(0.76), inkMat(0x14161c, { darkWash: true, doubleSided: true }));
  brim.castShadow = true;
  addInkOutline(brim, 1.045);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.36, 14), inkMat(0x1a1d24, { darkWash: true }));
  crown.position.y = 0.2;
  addInkOutline(crown, 1.07);
  // Flowing red gatkkeun (갓끈)
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.024, 6, 12, Math.PI), crimsonMat);
  strap.rotation.z = Math.PI;
  strap.position.set(0, -0.08, 0.08);
  gatGroup.add(brim, crown, strap);
  bodyPivot.add(gatGroup);

  // Weapon Arm Pivot + Curved Hwando / Woldo
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0, 1.24, 0);
  bodyPivot.add(weaponPivot);

  const arm = new THREE.Group();
  arm.position.set(0.48, 0, 0.14);
  weaponPivot.add(arm);

  const rightSleeve = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.5, 8), inkMat(0xf4efe4));
  rightSleeve.rotation.x = Math.PI / 2;
  rightSleeve.position.set(0, -0.02, 0.02);
  addInkOutline(rightSleeve, 1.08);
  arm.add(rightSleeve);

  const isWoldo = style === 'woldo';
  const hilt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.038, isWoldo ? 1.05 : 0.42, 8),
    inkMat(0x181a22)
  );
  hilt.rotation.x = Math.PI / 2;
  hilt.position.z = isWoldo ? 0.32 : 0.06;

  const guard = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.04, 10),
    inkMat(0xd99b26, { emissive: 0x4a2f00, emissiveIntensity: 0.3, map: null })
  );
  guard.rotation.x = Math.PI / 2;
  guard.position.z = isWoldo ? 0.84 : 0.27;

  const blade = new THREE.Mesh(
    createCurvedBladeGeo(isWoldo),
    inkMat(0xfaf8f2, { emissive: 0x2dd4bf, emissiveIntensity: 0.18, map: null })
  );
  blade.position.z = isWoldo ? 1.56 : 1.05;
  addInkOutline(blade, 1.12);

  // Pommel crimson tassel (검술)
  const pommelTassel = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.26, 6), crimsonMat);
  pommelTassel.rotation.x = -Math.PI / 2;
  pommelTassel.position.z = isWoldo ? -0.32 : -0.25;

  arm.add(hilt, guard, blade, pommelTassel);

  const parryRing = new THREE.Mesh(
    new THREE.RingGeometry(0.98, 1.24, 28),
    new THREE.MeshBasicMaterial({ color: 0x2dd4bf, side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
  );
  parryRing.rotation.x = -Math.PI / 2;
  parryRing.position.y = 0.08;
  root.add(parryRing);

  return {
    root,
    bodyPivot,
    cloak,
    gatGroup,
    weaponPivot,
    blade,
    parryRing,
  };
}

// =========================================================================
// JOSEON ZOMBIES & YOKAI — Expressive Sumukhwa Silhouettes
// =========================================================================
export function createEnemyMesh(type, scale = 1) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  let shieldMesh = null;
  let weaponPivot = null;
  let auraMesh = null;

  if (type === 'zombie') {
    // 역병시 (Hunched Tattered Hanbok Zombie)
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.44, 1.08, 9), inkMat(0xd6cfc0));
    torso.position.set(0, 0.58, 0);
    torso.rotation.x = 0.22;
    torso.castShadow = true;
    addInkOutline(torso, 1.08);
    body.add(torso);

    // Jagged tattered cloth strips hanging around waist
    const ragMat = inkMat(0x282b33, { darkWash: true, doubleSided: true });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const rag = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.56, 4), ragMat);
      rag.rotation.x = Math.PI;
      rag.position.set(Math.cos(a) * 0.34, 0.42, Math.sin(a) * 0.34);
      body.add(rag);
    }

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 9, 8), inkMat(0xc4bfb2));
    head.position.set(0, 1.32, 0.22);
    head.rotation.z = 0.18;
    addInkOutline(head, 1.09);

    // Matted black hair cap
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), inkMat(0x14161c));
    hair.position.set(0, 1.35, 0.2);
    body.add(hair);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf });
    const eL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.04), eyeMat);
    eL.position.set(-0.08, 1.32, 0.43);
    const eR = eL.clone();
    eR.position.x = 0.08;

    // Gaunt outstretched clawed arms
    const armMat = inkMat(0x2c2e36, { darkWash: true });
    for (const sx of [-0.34, 0.34]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.045, 0.72, 6), armMat);
      arm.rotation.x = Math.PI / 2 - 0.15;
      arm.position.set(sx, 1.06, 0.42);
      addInkOutline(arm, 1.12);
      body.add(arm);
    }
    body.add(head, eL, eR);
  } else if (type === 'gangshi') {
    // 철갑 강시 (Burial-Robed Gangshi with Painted Talisman & Studded Timber Shield)
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.54, 1.34, 10), inkMat(0x222530, { darkWash: true }));
    coat.position.y = 0.68;
    coat.castShadow = true;
    addInkOutline(coat, 1.07);

    // Flared burial sleeves
    for (const sx of [-0.46, 0.46]) {
      const slv = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 7), inkMat(0x1b1e26, { darkWash: true }));
      slv.rotation.x = Math.PI / 2;
      slv.position.set(sx, 1.08, 0.26);
      addInkOutline(slv, 1.08);
      body.add(slv);
    }

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), inkMat(0xcac4b8));
    head.position.y = 1.54;
    addInkOutline(head, 1.09);

    // Official Joseon/Qing corpse hat (관모)
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.06, 12), inkMat(0x12141a));
    hatBrim.position.y = 1.72;
    const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.26, 10), inkMat(0x171922));
    hatTop.position.y = 1.86;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), inkMat(0xd93829, { map: null }));
    finial.position.y = 2.02;
    addInkOutline(hatTop, 1.08);

    // Hand-painted Talisman (부적) over forehead
    const talisman = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 0.44),
      new THREE.MeshBasicMaterial({ map: createTalismanTexture(), side: THREE.DoubleSide })
    );
    talisman.position.set(0, 1.52, 0.29);

    // Heavy Timber-Plank Iron-Studded Shield
    shieldMesh = new THREE.Group();
    shieldMesh.position.set(0, 0.88, 0.62);
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.28, 0.14), inkMat(0x4b463f, { darkWash: true }));
    board.castShadow = true;
    addInkOutline(board, 1.07);
    const ironBandTop = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.12, 0.17), inkMat(0x16181f));
    ironBandTop.position.y = 0.42;
    const ironBandBot = ironBandTop.clone();
    ironBandBot.position.y = -0.42;
    const emblem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.18, 8),
      inkMat(0xd93829, { emissive: 0x5c1111, emissiveIntensity: 0.35, map: null })
    );
    emblem.rotation.x = Math.PI / 2;
    emblem.position.z = 0.04;
    shieldMesh.add(board, ironBandTop, ironBandBot, emblem);

    body.add(coat, head, hatBrim, hatTop, finial, talisman, shieldMesh);
  } else if (type === 'gwishin') {
    // 처녀귀신 (Floating White Sobok Specter with Cascading Ink Hair)
    const shroud = new THREE.Mesh(
      new THREE.ConeGeometry(0.52, 1.5, 12),
      inkMat(0xf7f3ea, { emissive: 0x1d3442, emissiveIntensity: 0.22 })
    );
    shroud.position.y = 0.96;
    shroud.castShadow = true;
    addInkOutline(shroud, 1.07);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), inkMat(0xfbf8f2));
    head.position.y = 1.68;
    addInkOutline(head, 1.08);

    // 5 curved ink-black hair strands cascading down
    const hairMat = inkMat(0x0c0d12, { darkWash: true });
    for (let i = -2; i <= 2; i++) {
      const strand = new THREE.Mesh(
        createCurvedTubeGeo(
          [
            new THREE.Vector3(i * 0.07, 1.84, -0.02),
            new THREE.Vector3(i * 0.14, 1.42, -0.22),
            new THREE.Vector3(i * 0.19, 0.82, -0.34),
          ],
          0.075,
          0.018,
          8
        ),
        hairMat
      );
      body.add(strand);
    }

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const eL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.04), eyeMat);
    eL.position.set(-0.07, 1.69, 0.2);
    const eR = eL.clone();
    eR.position.x = 0.07;

    auraMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.48, 0.65, 20),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    auraMesh.rotation.x = -Math.PI / 2;
    auraMesh.position.y = 0.08;
    body.add(shroud, head, eL, eR, auraMesh);
  } else if (type === 'dokkaebi') {
    // 불도깨비 (Hulking Horned Dokkaebi with Spiked Club)
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 1), inkMat(0x2c282e, { darkWash: true }));
    torso.scale.set(1.12, 1.24, 0.92);
    torso.position.y = 1.08;
    torso.castShadow = true;
    addInkOutline(torso, 1.07);

    const loin = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.68, 0.48, 10), inkMat(0xd93829, { map: null }));
    loin.position.y = 0.44;
    addInkOutline(loin, 1.07);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), inkMat(0x3a343b, { darkWash: true }));
    head.position.y = 1.9;
    addInkOutline(head, 1.08);

    // Curved ox-like Dokkaebi horns
    const hornMat = inkMat(0xf2ece0);
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(
        createCurvedTubeGeo(
          [
            new THREE.Vector3(sx * 0.16, 2.12, 0.04),
            new THREE.Vector3(sx * 0.34, 2.38, 0.12),
            new THREE.Vector3(sx * 0.28, 2.66, 0.22),
          ],
          0.085,
          0.015,
          8
        ),
        hornMat
      );
      addInkOutline(horn, 1.12);
      body.add(horn);
    }

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe63946 });
    const eL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.05), eyeMat);
    eL.position.set(-0.13, 1.94, 0.32);
    const eR = eL.clone();
    eR.position.x = 0.13;

    // Spiked Dokkaebi Club (철퇴 방망이)
    weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.78, 1.38, 0.16);
    const club = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.1, 1.7, 9), inkMat(0x181920, { darkWash: true }));
    club.position.y = 0.5;
    addInkOutline(club, 1.08);
    // Iron spikes around club head
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 5), inkMat(0xe63946, { map: null }));
      spike.position.set(Math.cos(ang) * 0.24, 0.95 + (s % 2) * 0.22, Math.sin(ang) * 0.24);
      spike.rotation.z = -Math.cos(ang) * (Math.PI / 2);
      spike.rotation.x = Math.sin(ang) * (Math.PI / 2);
      weaponPivot.add(spike);
    }
    weaponPivot.add(club);
    body.add(torso, loin, head, eL, eR, weaponPivot);
  } else if (type === 'gumiho') {
    // 혈랑 구미호 (Fox Spirit with 7 Sweeping Calligraphic Tails)
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 1.08, 10), inkMat(0xf5f0e5));
    torso.position.y = 0.66;
    torso.castShadow = true;
    addInkOutline(torso, 1.08);

    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.18, 10), inkMat(0xd93829, { map: null }));
    sash.position.y = 0.85;
    body.add(sash);

    const head = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.46, 8), inkMat(0xf7f2e8));
    head.rotation.x = Math.PI / 2;
    head.position.set(0, 1.36, 0.14);
    addInkOutline(head, 1.09);

    const earGeo = new THREE.ConeGeometry(0.075, 0.32, 6);
    const earMat = inkMat(0xd93829, { map: null });
    const earL = new THREE.Mesh(earGeo, earMat);
    earL.position.set(-0.14, 1.58, 0.04);
    const earR = earL.clone();
    earR.position.x = 0.14;

    // 7 curved brushstroke tails (구미호 수묵 꼬리)
    for (let i = -3; i <= 3; i++) {
      const spread = i * 0.24;
      const tailMat = inkMat(Math.abs(i) % 2 === 0 ? 0xf7f2e8 : 0xd93829, { map: null });
      const tail = new THREE.Mesh(
        createCurvedTubeGeo(
          [
            new THREE.Vector3(0, 0.65, -0.22),
            new THREE.Vector3(spread * 0.9, 1.05 + Math.abs(i) * 0.06, -0.72),
            new THREE.Vector3(spread * 1.45, 1.48 - Math.abs(i) * 0.08, -1.05),
          ],
          0.11,
          0.02,
          9
        ),
        tailMat
      );
      addInkOutline(tail, 1.1);
      body.add(tail);
    }
    body.add(torso, head, earL, earR);
  } else if (type === 'saja_boss') {
    // BOSS: 저승사자 대장 (Grim Reaper Sovereign with Giant Arched Gat & Crescent Wolsando)
    const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 1.24, 2.38, 12), inkMat(0x13151c, { darkWash: true }));
    mantle.position.y = 1.26;
    mantle.castShadow = true;
    addInkOutline(mantle, 1.06);

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.54, 0.88, 10), inkMat(0x212430, { darkWash: true }));
    chest.position.y = 2.18;
    addInkOutline(chest, 1.06);

    // Painted talisman chest seal
    const seal = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.84),
      new THREE.MeshBasicMaterial({ map: createTalismanTexture(), side: THREE.DoubleSide })
    );
    seal.position.set(0, 2.18, 0.64);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), inkMat(0xf0eadc));
    head.position.y = 2.88;
    addInkOutline(head, 1.08);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe63946 });
    const eL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.05, 0.06), eyeMat);
    eL.position.set(-0.14, 2.9, 0.34);
    const eR = eL.clone();
    eR.position.x = 0.14;

    // Giant Arched Grim Reaper Gat (대갓)
    const brim = new THREE.Mesh(createGatBrimGeo(1.5), inkMat(0x0e1016, { darkWash: true, doubleSided: true }));
    brim.position.y = 3.16;
    addInkOutline(brim, 1.04);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 0.62, 14), inkMat(0x161922, { darkWash: true }));
    crown.position.y = 3.5;
    addInkOutline(crown, 1.07);

    // Giant Curved Crescent Wolsando Glaive (거대 월산도)
    weaponPivot = new THREE.Group();
    weaponPivot.position.set(0, 1.95, 0);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 3.8, 8), inkMat(0x181a22));
    staff.rotation.x = Math.PI / 2;
    staff.position.set(1.1, 0, 1.25);
    const scytheBlade = new THREE.Mesh(
      createCurvedBladeGeo(true),
      inkMat(0xf7f2e8, { emissive: 0xe63946, emissiveIntensity: 0.42, map: null })
    );
    scytheBlade.scale.setScalar(1.65);
    scytheBlade.position.set(1.1, 0, 3.15);
    addInkOutline(scytheBlade, 1.09);
    weaponPivot.add(staff, scytheBlade);

    auraMesh = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 1.82, 32),
      new THREE.MeshBasicMaterial({ color: 0xe63946, side: THREE.DoubleSide, transparent: true, opacity: 0.52 })
    );
    auraMesh.rotation.x = -Math.PI / 2;
    auraMesh.position.y = 0.09;

    body.add(mantle, chest, seal, head, eL, eR, brim, crown, weaponPivot, auraMesh);
  }

  root.scale.setScalar(scale);
  return { root, body, shieldMesh, weaponPivot, auraMesh };
}

// =========================================================================
// RUINED JOSEON SHRINE COURTYARD + SANSUHWA INK MOUNTAINS (수묵 산수화 아레나)
// =========================================================================
export function createArena(scene, arenaRadius = 24) {
  const group = new THREE.Group();
  scene.add(group);

  // Courtyard warm Hanji stone floor
  const floorTex = createCourtyardTexture();
  const floorMat = new THREE.MeshToonMaterial({
    map: floorTex,
    gradientMap: getSumiGradient(),
    color: 0xece5d6,
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(arenaRadius + 4.5, 56), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Misty Hanji ink-wash outer expanse fading into distant mountains
  const outer = new THREE.Mesh(
    new THREE.RingGeometry(arenaRadius + 3.8, 120, 56),
    new THREE.MeshBasicMaterial({ color: 0xcbc4b5, side: THREE.DoubleSide })
  );
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = -0.04;
  group.add(outer);

  // Center brush-painted Bagua seal
  const seal = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 11.5),
    new THREE.MeshBasicMaterial({ map: createCenterSealTexture(), transparent: true, depthWrite: false })
  );
  seal.rotation.x = -Math.PI / 2;
  seal.position.y = 0.02;
  group.add(seal);

  // Arena perimeter calligraphy ink ring
  const borderRing = new THREE.Mesh(
    new THREE.RingGeometry(arenaRadius - 0.16, arenaRadius + 0.22, 64),
    new THREE.MeshBasicMaterial({ color: 0x14161c, side: THREE.DoubleSide })
  );
  borderRing.rotation.x = -Math.PI / 2;
  borderRing.position.y = 0.03;
  group.add(borderRing);

  // North Ruined Shrine Gate with Authentic Curved Giwa Roof (기와 처마 곡선 일주문)
  const gate = new THREE.Group();
  gate.position.set(0, 0, -(arenaRadius + 1.2));
  const pillarMat = inkMat(0x2a2523, { darkWash: true });
  const roofMat = inkMat(0x171921, { darkWash: true, doubleSided: true });
  for (const sx of [-4.4, 4.4]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 6.4, 12), pillarMat);
    p.position.set(sx, 3.2, 0);
    p.castShadow = true;
    addInkOutline(p, 1.07);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.85, 0.6, 8), inkMat(0xcac3b5));
    base.position.set(sx, 0.3, 0);
    addInkOutline(base, 1.06);
    gate.add(p, base);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.64, 0.72), inkMat(0xb83226, { map: null }));
  lintel.position.set(0, 5.55, 0);
  addInkOutline(lintel, 1.05);

  // Curved Upturned Korean Giwa Roof Silhouette (처마 곡선)
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-7.6, 0.55);
  roofShape.quadraticCurveTo(-5.8, -0.15, 0, -0.05);
  roofShape.quadraticCurveTo(5.8, -0.15, 7.6, 0.55);
  roofShape.lineTo(6.3, 1.45);
  roofShape.quadraticCurveTo(0, 2.25, -6.3, 1.45);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 2.8, bevelEnabled: false, curveSegments: 12 });
  roofGeo.center();
  const curvedRoof = new THREE.Mesh(roofGeo, roofMat);
  curvedRoof.position.set(0, 6.65, 0);
  addInkOutline(curvedRoof, 1.035);
  gate.add(curvedRoof);

  // Hanging torn talismans from the gate lintel
  for (const tx of [-2.4, 0, 2.4]) {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 1.05),
      new THREE.MeshBasicMaterial({ map: createTalismanTexture(), side: THREE.DoubleSide })
    );
    strip.position.set(tx, 4.75, 0.4);
    strip.rotation.z = (tx === 0 ? 0.05 : tx > 0 ? -0.1 : 0.12);
    gate.add(strip);
  }
  group.add(gate);

  // Stone Lanterns (석등) with Jade Dokkaebi Flame
  const lanternFlames = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const lx = Math.cos(ang) * (arenaRadius + 0.9);
    const lz = Math.sin(ang) * (arenaRadius + 0.9);
    const lantern = new THREE.Group();
    lantern.position.set(lx, 0, lz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.62, 0.42, 6), inkMat(0xb8b1a4));
    base.position.y = 0.21;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.9, 6), inkMat(0xcac3b5));
    post.position.y = 1.3;
    addInkOutline(post, 1.08);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.84, 0.62, 6), inkMat(0x32353d, { darkWash: true }));
    cap.position.y = 2.95;
    addInkOutline(cap, 1.07);
    const flame = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 0),
      new THREE.MeshBasicMaterial({ color: 0x2dd4bf })
    );
    flame.position.y = 2.4;
    lanternFlames.push(flame);
    lantern.add(base, post, cap, flame);
    group.add(lantern);
  }

  // Sculpted Gnarled Korean Ink Pine Trees (수묵 소나무)
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 + 0.25;
    if (Math.abs(Math.sin(ang) + 1) < 0.16 && Math.abs(Math.cos(ang)) < 0.38) continue;
    const dist = arenaRadius + 3.4 + (i % 3) * 1.5;
    const tree = new THREE.Group();
    tree.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
    tree.rotation.y = ang + Math.PI / 2;

    const bend = i % 2 === 0 ? 1 : -1;
    const trunk = new THREE.Mesh(
      createCurvedTubeGeo(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(bend * 0.65, 2.0, 0.2),
          new THREE.Vector3(bend * 1.45, 3.9, -0.15),
          new THREE.Vector3(bend * 0.85, 5.1, 0.1),
        ],
        0.38,
        0.14,
        10
      ),
      inkMat(0x1b1d23, { darkWash: true })
    );
    addInkOutline(trunk, 1.07);
    tree.add(trunk);

    // Classic flat layered Sumukhwa pine needle pads
    const padCoords = [
      [bend * 1.7, 3.8, 0.1, 1.9],
      [bend * 0.4, 4.6, -0.3, 1.65],
      [bend * 1.1, 5.35, 0.25, 1.45],
    ];
    for (const [px, py, pz, r] of padCoords) {
      const pad = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), inkMat(0x1a1e24, { darkWash: true }));
      pad.scale.set(1.35, 0.34, 1.15);
      pad.position.set(px, py, pz);
      addInkOutline(pad, 1.06);
      tree.add(pad);
    }
    group.add(tree);
  }

  // Distant Layered Sansuhwa Ink Mountains (원경 수묵 산수화 농담 실루엣!)
  const mountainGroup = new THREE.Group();
  const layers = [
    { radius: 56, color: 0x4b4e54, peaks: 18, minH: 10, maxH: 22, y: -1 },
    { radius: 74, color: 0x8d8b84, peaks: 22, minH: 16, maxH: 34, y: -1 },
  ];
  for (const lay of layers) {
    const mMat = new THREE.MeshBasicMaterial({ color: lay.color, side: THREE.DoubleSide });
    for (let i = 0; i < lay.peaks; i++) {
      const a = (i / lay.peaks) * Math.PI * 2;
      const h = lay.minH + ((i * 37) % 100) / 100 * (lay.maxH - lay.minH);
      const w = 13 + ((i * 53) % 100) / 100 * 11;
      const peak = new THREE.Mesh(new THREE.ConeGeometry(w, h, 5), mMat);
      peak.position.set(Math.cos(a) * lay.radius, lay.y + h * 0.42, Math.sin(a) * lay.radius);
      peak.rotation.y = a;
      mountainGroup.add(peak);
    }
  }
  group.add(mountainGroup);

  // Tapered Calligraphic Orchid/Reed Blades (난초/갈대 붓터치 잔디!)
  const grassCount = 520;
  const bladeGeo = new THREE.PlaneGeometry(0.14, 0.85, 1, 4);
  bladeGeo.translate(0, 0.425, 0);
  // Taper the vertices cleanly to a sharp calligraphic brush tip!
  const bPos = bladeGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const y = bPos.getY(i);
    const t = y / 0.85;
    bPos.setX(i, bPos.getX(i) * (1 - t * 0.92));
    bPos.setZ(i, Math.pow(t, 2) * 0.18); // gentle natural arch
  }
  bladeGeo.computeVertexNormals();

  const grassUniforms = {
    uTime: { value: 0 },
    uHero: { value: new THREE.Vector3(0, 0, 0) },
    uShock: { value: new THREE.Vector4(0, 0, -10, 0) },
  };

  const grassMat = new THREE.ShaderMaterial({
    uniforms: grassUniforms,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      uniform vec3 uHero;
      uniform vec4 uShock;
      varying float vH;
      void main() {
        vH = uv.y;
        vec3 pos = position;
        vec4 worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sway = sin(uTime * 2.1 + worldBase.x * 0.35 + worldBase.z * 0.28) * 0.24;
        vec2 toBlade = worldBase.xz - uHero.xz;
        float dist = length(toBlade) + 0.001;
        vec2 push = (toBlade / dist) * smoothstep(2.6, 0.2, dist) * 0.7;
        vec2 sDir = worldBase.xz - uShock.xy;
        float sDist = length(sDir) + 0.001;
        float sAge = max(0.0, uTime - uShock.z);
        float sWave = exp(-sAge * 4.5) * smoothstep(5.5, 0.3, sDist) * uShock.w;
        push += (sDir / sDist) * sWave * 0.95;

        pos.x += (sway + push.x) * vH * vH;
        pos.z += (sway * 0.6 + push.y) * vH * vH;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      varying float vH;
      void main() {
        vec3 baseCol = vec3(0.07, 0.08, 0.1);
        vec3 tipCol = vec3(0.24, 0.25, 0.28);
        gl_FragColor = vec4(mix(baseCol, tipCol, vH), 1.0);
      }
    `,
  });

  const grassMesh = new THREE.InstancedMesh(bladeGeo, grassMat, grassCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < grassCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = i < 380
      ? arenaRadius * (0.72 + Math.random() * 0.36)
      : arenaRadius * (0.28 + Math.random() * 0.45);
    dummy.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    dummy.rotation.y = Math.random() * Math.PI * 2;
    const s = 0.72 + Math.random() * 0.9;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(i, dummy.matrix);
  }
  grassMesh.instanceMatrix.needsUpdate = true;
  group.add(grassMesh);

  // Hand-Brushed Textured Full Moon (수묵 보름달)
  const moonMat = new THREE.MeshBasicMaterial({
    map: createMoonTexture(),
    color: 0xf6f0e2,
    transparent: true,
    fog: false,
    depthWrite: false,
  });
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), moonMat);
  moon.position.set(0, 14.5, -(arenaRadius + 30));
  group.add(moon);

  return {
    group,
    grassUniforms,
    lanternFlames,
    moonMat,
    update(time, heroPos) {
      grassUniforms.uTime.value = time;
      grassUniforms.uHero.value.copy(heroPos);
      for (let i = 0; i < lanternFlames.length; i++) {
        const f = lanternFlames[i];
        f.rotation.y = time * 1.8 + i;
        const s = 0.88 + Math.sin(time * 6 + i * 2.1) * 0.14;
        f.scale.setScalar(s);
      }
    },
    triggerShock(x, z, time, strength = 1) {
      grassUniforms.uShock.value.set(x, z, time, strength);
    },
  };
}
