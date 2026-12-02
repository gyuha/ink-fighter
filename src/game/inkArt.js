// Procedural Sumukhwa (Korean Ink-Wash) 3D Materials, Characters & Ruined Joseon Shrine Arena
import * as THREE from 'three';

let _toonGrad = null;
function getToonGradient() {
  if (_toonGrad) return _toonGrad;
  const data = new Uint8Array([
    36, 36, 42, 255,
    135, 134, 130, 255,
    244, 240, 232, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  _toonGrad = tex;
  return tex;
}

export function inkMat(color, opts = {}) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradient(),
    emissive: opts.emissive || 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    side: opts.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
  });
}

const OUTLINE_MAT = new THREE.MeshBasicMaterial({
  color: 0x07080b,
  side: THREE.BackSide,
});

export function addInkOutline(mesh, scale = 1.075) {
  const out = new THREE.Mesh(mesh.geometry, OUTLINE_MAT);
  out.scale.setScalar(scale);
  out.renderOrder = -1;
  mesh.add(out);
  return out;
}

export function createCourtyardTexture() {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Rice-paper / moonlight stone base
  ctx.fillStyle = '#d6d0c3';
  ctx.fillRect(0, 0, size, size);

  // Subtle ink wash clouds on ground
  for (let i = 0; i < 48; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 60 + Math.random() * 190;
    const g = ctx.createRadialGradient(x, y, 5, x, y, r);
    const alpha = 0.04 + Math.random() * 0.07;
    g.addColorStop(0, `rgba(18, 20, 26, ${alpha})`);
    g.addColorStop(1, 'rgba(18, 20, 26, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flagstone grid (박석) with organic ink strokes
  ctx.strokeStyle = 'rgba(18, 19, 24, 0.36)';
  ctx.lineWidth = 3;
  const step = 128;
  for (let y = 0; y < size; y += step) {
    const offset = ((y / step) % 2) * 64;
    for (let x = -64; x < size + 64; x += step) {
      const px = x + offset;
      ctx.strokeRect(px + 2, y + 2, step - 4, step - 4);
      // Slight tone variation per stone
      if ((x + y) % 256 === 0) {
        ctx.fillStyle = 'rgba(20, 22, 28, 0.05)';
        ctx.fillRect(px + 4, y + 4, step - 8, step - 8);
      }
    }
  }

  // Fine ink cracks & brush speckles
  ctx.strokeStyle = 'rgba(15, 16, 20, 0.42)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 55; i++) {
    let x = Math.random() * size;
    let y = Math.random() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += (Math.random() - 0.5) * 45;
      y += (Math.random() - 0.5) * 45;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Ink-wash brush splatters
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = `rgba(12, 13, 18, ${0.08 + Math.random() * 0.16})`;
    ctx.beginPath();
    ctx.arc(Math.random() * size, Math.random() * size, 1 + Math.random() * 4.5, 0, Math.PI * 2);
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

  ctx.strokeStyle = 'rgba(16, 18, 24, 0.52)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 194, 0, Math.PI * 2);
  ctx.stroke();

  // 8 trigram-like calligraphic bars around the ring
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i * Math.PI) / 4);
    ctx.fillStyle = 'rgba(16, 18, 24, 0.45)';
    for (let b = 0; b < 3; b++) {
      const y = -176 + b * 10;
      if ((i + b) % 2 === 0) {
        ctx.fillRect(-26, y, 52, 5);
      } else {
        ctx.fillRect(-26, y, 22, 5);
        ctx.fillRect(4, y, 22, 5);
      }
    }
    ctx.restore();
  }

  // Subtle vermilion center stamp ring
  ctx.strokeStyle = 'rgba(217, 56, 41, 0.28)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 98, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// =========================================================================
// JOSEON WARRIOR (조선 무사) — Gat + Dopo + Hwando / Woldo
// =========================================================================
export function createWarriorMesh(style = 'hwando') {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Flowing white/ivory dopo (도포) robe lower skirt
  const robeGeo = new THREE.CylinderGeometry(0.32, 0.58, 1.05, 8);
  const robe = new THREE.Mesh(robeGeo, inkMat(0xf0ebe0));
  robe.position.y = 0.54;
  robe.castShadow = true;
  addInkOutline(robe, 1.08);
  bodyPivot.add(robe);

  // Dark ink sash (세조대) & crimson waist knot
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.37, 0.16, 8), inkMat(0x14161c));
  sash.position.y = 0.94;
  bodyPivot.add(sash);

  const knot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), inkMat(0xd93829, { emissive: 0x551010, emissiveIntensity: 0.4 }));
  knot.position.set(0, 0.94, 0.34);
  bodyPivot.add(knot);

  // Torso / Jeogori & dark shoulder haori-like vest (쾌자)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.31, 0.62, 8), inkMat(0x1b1e26));
  torso.position.y = 1.26;
  torso.castShadow = true;
  addInkOutline(torso, 1.08);
  bodyPivot.add(torso);

  // Flowing scarf/cloak back panel
  const cloak = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.85, 0.08), inkMat(0x15171e));
  cloak.position.set(0, 1.02, -0.34);
  cloak.rotation.x = 0.22;
  addInkOutline(cloak, 1.09);
  bodyPivot.add(cloak);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), inkMat(0xf2ece1));
  head.position.y = 1.72;
  addInkOutline(head, 1.09);
  bodyPivot.add(head);

  // Glowing jade-cyan eyes under the gat brim
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.032, 0.04), eyeMat);
  eyeL.position.set(-0.08, 1.73, 0.21);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.08;
  bodyPivot.add(eyeL, eyeR);

  // Traditional Joseon Gat (갓) — wide flat brim + cylindrical crown
  const gatGroup = new THREE.Group();
  gatGroup.position.y = 1.88;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.04, 16), inkMat(0x111318));
  brim.castShadow = true;
  addInkOutline(brim, 1.05);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.32, 12), inkMat(0x171a22));
  crown.position.y = 0.17;
  addInkOutline(crown, 1.08);
  // Crimson gatkkeun (갓끈) ribbons
  const ribbonMat = inkMat(0xd93829, { emissive: 0x6b1212, emissiveIntensity: 0.35 });
  const ribbonL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.04), ribbonMat);
  ribbonL.position.set(-0.18, -0.22, 0.14);
  ribbonL.rotation.z = 0.12;
  const ribbonR = ribbonL.clone();
  ribbonR.position.x = 0.18;
  ribbonR.rotation.z = -0.12;
  gatGroup.add(brim, crown, ribbonL, ribbonR);
  bodyPivot.add(gatGroup);

  // Weapon Arm Pivot (rotates on slashes & spin)
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0, 1.22, 0);
  bodyPivot.add(weaponPivot);

  const arm = new THREE.Group();
  arm.position.set(0.46, 0, 0.15);
  weaponPivot.add(arm);

  // Hwando (환도) or Woldo (월도)
  const bladeLen = style === 'woldo' ? 2.25 : 1.55;
  const bladeWidth = style === 'woldo' ? 0.14 : 0.075;
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, style === 'woldo' ? 0.95 : 0.38, 6), inkMat(0x1a1c22));
  hilt.rotation.x = Math.PI / 2;
  hilt.position.z = style === 'woldo' ? 0.25 : 0.05;
  const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 8), inkMat(0xf59e0b, { emissive: 0x553200, emissiveIntensity: 0.35 }));
  guard.rotation.x = Math.PI / 2;
  guard.position.z = style === 'woldo' ? 0.72 : 0.25;
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, bladeWidth, bladeLen),
    inkMat(0xf8f6f0, { emissive: 0x2dd4bf, emissiveIntensity: 0.22 })
  );
  blade.position.z = (style === 'woldo' ? 0.72 : 0.25) + bladeLen / 2;
  addInkOutline(blade, 1.15);

  arm.add(hilt, guard, blade);

  // Parry shield ring (hidden unless parrying)
  const parryRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.18, 24),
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
// JOSEON ENEMIES & YOKAI (좀비, 강시, 처녀귀신, 불도깨비, 구미호, 저승사자)
// =========================================================================
export function createEnemyMesh(type, scale = 1) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  let shieldMesh = null;
  let weaponPivot = null;
  let auraMesh = null;

  if (type === 'zombie') {
    // 역병시 (Plague Zombie)
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.46, 1.15, 7), inkMat(0xcac4b5));
    robe.position.y = 0.6;
    robe.castShadow = true;
    addInkOutline(robe, 1.09);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 7), inkMat(0xb6b2a6));
    head.position.set(0, 1.36, 0.1);
    addInkOutline(head, 1.1);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf });
    const eL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.04), eyeMat);
    eL.position.set(-0.08, 1.38, 0.3);
    const eR = eL.clone();
    eR.position.x = 0.08;
    // Outstretched zombie arms
    const armMat = inkMat(0x282a30);
    const aL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.62), armMat);
    aL.position.set(-0.32, 1.05, 0.34);
    const aR = aL.clone();
    aR.position.x = 0.32;
    body.add(robe, head, eL, eR, aL, aR);
  } else if (type === 'gangshi') {
    // 철갑 강시 (Shielded Hopping Corpse with forehead talisman)
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.5, 1.32, 8), inkMat(0x232630));
    coat.position.y = 0.68;
    coat.castShadow = true;
    addInkOutline(coat, 1.08);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), inkMat(0xc8c3b8));
    head.position.y = 1.52;
    addInkOutline(head, 1.1);
    // Official hat (관모)
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.24, 8), inkMat(0x111318));
    hat.position.y = 1.78;
    addInkOutline(hat, 1.08);
    // Yellow-vermilion forehead talisman (부적)
    const talisman = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.36, 0.03),
      inkMat(0xf59e0b, { emissive: 0xd93829, emissiveIntensity: 0.45 })
    );
    talisman.position.set(0, 1.48, 0.27);
    // Heavy frontal iron-bound wooden shield
    shieldMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 1.24, 0.14),
      inkMat(0x45423d)
    );
    shieldMesh.position.set(0, 0.85, 0.58);
    shieldMesh.castShadow = true;
    addInkOutline(shieldMesh, 1.08);
    const bossStud = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.18, 8),
      inkMat(0xd93829, { emissive: 0x6b1212, emissiveIntensity: 0.4 })
    );
    bossStud.rotation.x = Math.PI / 2;
    bossStud.position.z = 0.03;
    shieldMesh.add(bossStud);
    body.add(coat, head, hat, talisman, shieldMesh);
  } else if (type === 'gwishin') {
    // 처녀귀신 (Floating White-Robed Maiden Specter)
    const shroud = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.45, 9), inkMat(0xf5f2ea, { emissive: 0x203540, emissiveIntensity: 0.2 }));
    shroud.position.y = 0.92;
    shroud.castShadow = true;
    addInkOutline(shroud, 1.08);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 9, 8), inkMat(0xfaf8f2));
    head.position.y = 1.64;
    addInkOutline(head, 1.1);
    // Long cascading ink hair
    const hair = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.36, 0.9, 8), inkMat(0x0c0d12));
    hair.position.set(0, 1.38, -0.07);
    addInkOutline(hair, 1.06);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const eL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.04), eyeMat);
    eL.position.set(-0.07, 1.65, 0.2);
    const eR = eL.clone();
    eR.position.x = 0.07;
    auraMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.62, 16),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    auraMesh.rotation.x = -Math.PI / 2;
    auraMesh.position.y = 0.08;
    body.add(shroud, head, hair, eL, eR, auraMesh);
  } else if (type === 'dokkaebi') {
    // 불도깨비 (Horned Crimson Dokkaebi with Spiked Club)
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), inkMat(0x2a272b));
    torso.scale.set(1.1, 1.25, 0.95);
    torso.position.y = 1.05;
    torso.castShadow = true;
    addInkOutline(torso, 1.08);
    const loin = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, 0.45, 8), inkMat(0xd93829));
    loin.position.y = 0.42;
    addInkOutline(loin, 1.08);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 9, 8), inkMat(0x3a353b));
    head.position.y = 1.88;
    addInkOutline(head, 1.09);
    // Two horns
    const hornGeo = new THREE.ConeGeometry(0.09, 0.42, 6);
    const hornMat = inkMat(0xf2ede2);
    const hL = new THREE.Mesh(hornGeo, hornMat);
    hL.position.set(-0.2, 2.2, 0.05);
    hL.rotation.z = 0.3;
    addInkOutline(hL, 1.12);
    const hR = hL.clone();
    hR.position.x = 0.2;
    hR.rotation.z = -0.3;
    // Glowing crimson eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe63946 });
    const eL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.05), eyeMat);
    eL.position.set(-0.12, 1.92, 0.31);
    const eR = eL.clone();
    eR.position.x = 0.12;
    // Spiked Club (도깨비 방망이)
    weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.74, 1.35, 0.15);
    const club = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.1, 1.6, 8), inkMat(0x18181f));
    club.position.y = 0.45;
    addInkOutline(club, 1.1);
    weaponPivot.add(club);
    body.add(torso, loin, head, hL, hR, eL, eR, weaponPivot);
  } else if (type === 'gumiho') {
    // 혈랑 구미호 (Agile Fox Spirit)
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 1.05, 8), inkMat(0xf2ede2));
    torso.position.y = 0.65;
    torso.castShadow = true;
    addInkOutline(torso, 1.09);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 6), inkMat(0xf5f0e6));
    head.rotation.x = Math.PI / 2;
    head.position.set(0, 1.34, 0.14);
    addInkOutline(head, 1.1);
    // Fox ears
    const earGeo = new THREE.ConeGeometry(0.08, 0.28, 5);
    const earMat = inkMat(0xd93829);
    const earL = new THREE.Mesh(earGeo, earMat);
    earL.position.set(-0.14, 1.56, 0.05);
    const earR = earL.clone();
    earR.position.x = 0.14;
    // Fanning tails (구미호 꼬리)
    for (let i = -2; i <= 2; i++) {
      const tail = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.95, 6),
        inkMat(i % 2 === 0 ? 0xf5f0e6 : 0xd93829)
      );
      tail.position.set(i * 0.18, 0.82, -0.45);
      tail.rotation.x = -0.8;
      tail.rotation.z = -i * 0.28;
      addInkOutline(tail, 1.1);
      body.add(tail);
    }
    body.add(torso, head, earL, earR);
  } else if (type === 'saja_boss') {
    // BOSS: 저승사자 대장 (Grim Reaper Sovereign)
    const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.15, 2.3, 10), inkMat(0x111218));
    mantle.position.y = 1.25;
    mantle.castShadow = true;
    addInkOutline(mantle, 1.07);

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.52, 0.85, 8), inkMat(0x1f222d));
    chest.position.y = 2.15;
    addInkOutline(chest, 1.07);

    // Crimson chest seal
    const seal = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.72, 0.08),
      inkMat(0xd93829, { emissive: 0xd93829, emissiveIntensity: 0.6 })
    );
    seal.position.set(0, 2.15, 0.58);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), inkMat(0xede8dc));
    head.position.y = 2.86;
    addInkOutline(head, 1.09);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe63946 });
    const eL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.06), eyeMat);
    eL.position.set(-0.14, 2.88, 0.34);
    const eR = eL.clone();
    eR.position.x = 0.14;

    // Giant Grim Reaper Gat (대갓)
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.44, 0.07, 18), inkMat(0x0c0d12));
    brim.position.y = 3.12;
    addInkOutline(brim, 1.04);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.44, 0.55, 12), inkMat(0x14161e));
    crown.position.y = 3.42;
    addInkOutline(crown, 1.07);

    // Giant Wolsando / Scythe
    weaponPivot = new THREE.Group();
    weaponPivot.position.set(0, 1.9, 0);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.6, 8), inkMat(0x181a22));
    staff.rotation.x = Math.PI / 2;
    staff.position.set(1.05, 0, 1.2);
    const scytheBlade = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.38, 1.9),
      inkMat(0xf5f0e6, { emissive: 0xe63946, emissiveIntensity: 0.45 })
    );
    scytheBlade.position.set(1.05, 0, 2.95);
    scytheBlade.rotation.y = 0.52;
    addInkOutline(scytheBlade, 1.1);
    weaponPivot.add(staff, scytheBlade);

    // Orbiting Underworld Ring
    auraMesh = new THREE.Mesh(
      new THREE.RingGeometry(1.45, 1.72, 32),
      new THREE.MeshBasicMaterial({ color: 0xe63946, side: THREE.DoubleSide, transparent: true, opacity: 0.48 })
    );
    auraMesh.rotation.x = -Math.PI / 2;
    auraMesh.position.y = 0.09;

    body.add(mantle, chest, seal, head, eL, eR, brim, crown, weaponPivot, auraMesh);
  }

  root.scale.setScalar(scale);
  return { root, body, shieldMesh, weaponPivot, auraMesh };
}

// =========================================================================
// RUINED JOSEON SHRINE COURTYARD (폐사당 아레나 + 바람 반응 수묵 잔디)
// =========================================================================
export function createArena(scene, arenaRadius = 24) {
  const group = new THREE.Group();
  scene.add(group);

  // Courtyard stone floor
  const floorTex = createCourtyardTexture();
  const floorMat = new THREE.MeshToonMaterial({
    map: floorTex,
    gradientMap: getToonGradient(),
    color: 0xd8d2c5,
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(arenaRadius + 4, 48), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Dark ink void surrounding the courtyard
  const outer = new THREE.Mesh(
    new THREE.RingGeometry(arenaRadius + 3.5, 85, 48),
    new THREE.MeshBasicMaterial({ color: 0x090a0e, side: THREE.DoubleSide })
  );
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = -0.04;
  group.add(outer);

  // Center weathered stone seal
  const seal = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 11),
    new THREE.MeshBasicMaterial({ map: createCenterSealTexture(), transparent: true, depthWrite: false })
  );
  seal.rotation.x = -Math.PI / 2;
  seal.position.y = 0.02;
  group.add(seal);

  // Arena perimeter boundary ink ring
  const borderRing = new THREE.Mesh(
    new THREE.RingGeometry(arenaRadius - 0.15, arenaRadius + 0.18, 64),
    new THREE.MeshBasicMaterial({ color: 0x111318, side: THREE.DoubleSide })
  );
  borderRing.rotation.x = -Math.PI / 2;
  borderRing.position.y = 0.03;
  group.add(borderRing);

  // North Ruined Shrine Gate (폐사당 일주문 / 기와 지붕)
  const gate = new THREE.Group();
  gate.position.set(0, 0, -(arenaRadius + 1.2));
  const pillarMat = inkMat(0x282423);
  const roofMat = inkMat(0x161820);
  for (const sx of [-4.2, 4.2]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 6.2, 10), pillarMat);
    p.position.set(sx, 3.1, 0);
    p.castShadow = true;
    addInkOutline(p, 1.07);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.55, 1.3), inkMat(0xbdb7aa));
    base.position.set(sx, 0.27, 0);
    addInkOutline(base, 1.06);
    gate.add(p, base);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.62, 0.72), inkMat(0xd93829));
  lintel.position.set(0, 5.5, 0);
  addInkOutline(lintel, 1.05);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.85, 2.8), roofMat);
  roof.position.set(0, 6.35, 0);
  addInkOutline(roof, 1.04);
  // Curved giwa eaves tips
  for (const sx of [-6.9, 6.9]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 2.9), roofMat);
    tip.position.set(sx, 6.65, 0);
    tip.rotation.z = sx > 0 ? 0.32 : -0.32;
    addInkOutline(tip, 1.06);
    gate.add(tip);
  }
  group.add(gate);

  // Stone Lanterns (석등) around the courtyard with flickering lights
  const lanternFlames = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const lx = Math.cos(ang) * (arenaRadius + 0.8);
    const lz = Math.sin(ang) * (arenaRadius + 0.8);
    const lantern = new THREE.Group();
    lantern.position.set(lx, 0, lz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 2.2, 6), inkMat(0x9a958b));
    post.position.y = 1.1;
    addInkOutline(post, 1.08);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.55, 6), inkMat(0x3a3c42));
    cap.position.y = 2.85;
    addInkOutline(cap, 1.08);
    const flame = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshBasicMaterial({ color: 0x2dd4bf })
    );
    flame.position.y = 2.35;
    lanternFlames.push(flame);
    lantern.add(post, cap, flame);
    group.add(lantern);
  }

  // Gnarled Ink Pine Trees (소나무) & Broken Wall Segments outside the arena
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 + 0.25;
    if (Math.abs(Math.sin(ang) + 1) < 0.14 && Math.abs(Math.cos(ang)) < 0.35) continue;
    const dist = arenaRadius + 3.2 + (i % 3) * 1.4;
    const tree = new THREE.Group();
    tree.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 4.4, 7), inkMat(0x1b1a1f));
    trunk.position.y = 2.1;
    trunk.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
    addInkOutline(trunk, 1.08);
    tree.add(trunk);
    for (let c = 0; c < 3; c++) {
      const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45 - c * 0.24, 0), inkMat(0x161920));
      canopy.scale.set(1.3, 0.55, 1.2);
      canopy.position.set((c - 1) * 0.9, 3.8 + c * 0.65, (c % 2) * 0.5);
      addInkOutline(canopy, 1.06);
      tree.add(canopy);
    }
    group.add(tree);
  }

  // Wind-Reactive Ink Grass (InstancedMesh with custom vertex shader!)
  const grassCount = 520;
  const bladeGeo = new THREE.PlaneGeometry(0.14, 0.72, 1, 3);
  bladeGeo.translate(0, 0.36, 0);

  const grassUniforms = {
    uTime: { value: 0 },
    uHero: { value: new THREE.Vector3(0, 0, 0) },
    uShock: { value: new THREE.Vector4(0, 0, -10, 0) }, // x, z, time, strength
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
        float sway = sin(uTime * 2.2 + worldBase.x * 0.35 + worldBase.z * 0.28) * 0.22;
        vec2 toBlade = worldBase.xz - uHero.xz;
        float dist = length(toBlade) + 0.001;
        vec2 push = (toBlade / dist) * smoothstep(2.6, 0.2, dist) * 0.65;
        // Shockwave push
        vec2 sDir = worldBase.xz - uShock.xy;
        float sDist = length(sDir) + 0.001;
        float sAge = max(0.0, uTime - uShock.z);
        float sWave = exp(-sAge * 4.5) * smoothstep(5.5, 0.3, sDist) * uShock.w;
        push += (sDir / sDist) * sWave * 0.9;

        pos.x += (sway + push.x) * vH * vH;
        pos.z += (sway * 0.6 + push.y) * vH * vH;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      varying float vH;
      void main() {
        vec3 baseCol = vec3(0.06, 0.07, 0.09);
        vec3 tipCol = vec3(0.22, 0.24, 0.27);
        gl_FragColor = vec4(mix(baseCol, tipCol, vH), 1.0);
      }
    `,
  });

  const grassMesh = new THREE.InstancedMesh(bladeGeo, grassMat, grassCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < grassCount; i++) {
    const a = Math.random() * Math.PI * 2;
    // Cluster grass near outer edges and patches
    const r = i < 360
      ? arenaRadius * (0.68 + Math.random() * 0.42)
      : arenaRadius * (0.2 + Math.random() * 0.55);
    dummy.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    dummy.rotation.y = Math.random() * Math.PI;
    const s = 0.7 + Math.random() * 0.85;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(i, dummy.matrix);
  }
  grassMesh.instanceMatrix.needsUpdate = true;
  group.add(grassMesh);

  // Giant Moon Backdrop (북쪽 하늘의 거대한 보름달)
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xf4efe4, fog: false });
  const moon = new THREE.Mesh(new THREE.CircleGeometry(9.5, 36), moonMat);
  moon.position.set(0, 14, -(arenaRadius + 28));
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
