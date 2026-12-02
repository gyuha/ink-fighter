// Calligraphic Ink Slash Arcs, Ink Bursts, Telegraphs, Spirit Orbs & Floating Combat Text
import * as THREE from 'three';
import { createBrushSlashTexture, createTalismanTexture } from './sumukhwaPass.js';

function createArcRibbonGeo(innerR, outerR, arc, segs = 24) {
  const geo = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const ang = -arc / 2 + u * arc;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    positions.push(c * innerR, 0, s * innerR);
    uvs.push(u, 0);
    positions.push(c * outerR, 0, s * outerR);
    uvs.push(u, 1);
    if (i < segs) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

export class FxManager {
  constructor(scene, camera, overlayEl) {
    this.scene = scene;
    this.camera = camera;
    this.overlayEl = overlayEl;

    this.slashes = [];
    this.particles = [];
    this.rings = [];
    this.decals = [];
    this.orbs = [];
    this.projectiles = [];
    this.afterimages = [];
    this.popups = [];

    this._particleGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    this._orbGeo = new THREE.OctahedronGeometry(0.24, 0);
    this._decalGeo = new THREE.CircleGeometry(0.65, 10);
    this._decalGeo.rotateX(-Math.PI / 2);
  }

  clear() {
    const clearList = (arr) => {
      for (const item of arr) {
        if (item.mesh) this.scene.remove(item.mesh);
      }
      arr.length = 0;
    };
    clearList(this.slashes);
    clearList(this.particles);
    clearList(this.rings);
    clearList(this.decals);
    clearList(this.orbs);
    clearList(this.projectiles);
    clearList(this.afterimages);
    for (const p of this.popups) p.el.remove();
    this.popups.length = 0;
  }

  spawnSlashArc(x, z, yaw, opts = {}) {
    const radius = opts.radius || 2.3;
    const arc = opts.arc || Math.PI * 0.85;
    const color = opts.color ?? 0xf5f0e6;
    const dur = opts.dur || 0.2;

    const brushTex = createBrushSlashTexture();
    const geo = createArcRibbonGeo(radius * 0.32, radius * 1.06, arc, 24);
    const mat = new THREE.MeshBasicMaterial({
      map: brushTex,
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, opts.y || 1.08, z);
    mesh.rotation.y = yaw - Math.PI / 2;
    this.scene.add(mesh);

    // Offset wet-ink shadow brushstroke underneath
    const outerMat = new THREE.MeshBasicMaterial({
      map: brushTex,
      color: 0x0b0c10,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const outer = new THREE.Mesh(geo, outerMat);
    outer.position.y = -0.05;
    outer.scale.setScalar(1.07);
    mesh.add(outer);

    this.slashes.push({
      mesh,
      mat,
      outerMat,
      t: 0,
      dur,
      spin: opts.spin || 0,
    });
  }

  spawnInkBurst(x, z, opts = {}) {
    const count = opts.count || 14;
    const color = opts.color ?? 0x111318;
    const accent = opts.accent ?? 0xd93829;
    const speed = opts.speed || 6.5;

    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.85);
      const isAccent = i % 4 === 0;
      const mat = new THREE.MeshBasicMaterial({
        color: isAccent ? accent : color,
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(this._particleGeo, mat);
      const s = 0.65 + Math.random() * 1.15;
      mesh.scale.setScalar(s);
      mesh.position.set(x, 0.7 + Math.random() * 0.6, z);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        mat,
        vx: Math.cos(a) * spd,
        vy: 2.2 + Math.random() * 4.5,
        vz: Math.sin(a) * spd,
        t: 0,
        dur: 0.35 + Math.random() * 0.32,
      });
    }
  }

  spawnInkDecal(x, z, scale = 1, color = 0x121318) {
    if (this.decals.length > 42) {
      const old = this.decals.shift();
      this.scene.remove(old.mesh);
    }
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this._decalGeo, mat);
    mesh.position.set(x, 0.025 + Math.random() * 0.008, z);
    mesh.rotation.y = Math.random() * Math.PI * 2;
    mesh.scale.set(scale * (0.8 + Math.random() * 0.45), 1, scale * (0.7 + Math.random() * 0.5));
    this.scene.add(mesh);
    this.decals.push({ mesh, mat, t: 0, dur: 14 });
  }

  spawnRing(x, z, radius, color = 0x2dd4bf, dur = 0.32, isTelegraph = false) {
    const geo = new THREE.RingGeometry(isTelegraph ? 0.08 : radius * 0.72, radius, 28);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: isTelegraph ? 0.35 : 0.85,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, 0.06, z);
    this.scene.add(mesh);
    const item = { mesh, mat, t: 0, dur, isTelegraph, maxRadius: radius };
    if (isTelegraph) mesh.scale.setScalar(0.05);
    this.rings.push(item);
    return item;
  }

  spawnAfterimage(x, z, yaw, color = 0x2dd4bf) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 1.65, 8), mat);
    mesh.position.set(x, 0.85, z);
    mesh.rotation.y = yaw;
    this.scene.add(mesh);
    this.afterimages.push({ mesh, mat, t: 0, dur: 0.26 });
  }

  spawnOrb(x, z, xp = 12, souls = 2) {
    const mat = new THREE.MeshBasicMaterial({
      color: souls >= 10 ? 0xf59e0b : 0x2dd4bf,
    });
    const mesh = new THREE.Mesh(this._orbGeo, mat);
    mesh.position.set(x, 0.55, z);
    this.scene.add(mesh);
    const a = Math.random() * Math.PI * 2;
    this.orbs.push({
      mesh,
      x,
      z,
      vx: Math.cos(a) * 2.5,
      vz: Math.sin(a) * 2.5,
      xp,
      souls,
      t: 0,
    });
  }

  spawnProjectile(x, z, vx, vz, opts = {}) {
    const color = opts.color ?? 0x38bdf8;
    const r = opts.radius || 0.34;
    const mat = new THREE.MeshBasicMaterial({
      map: createTalismanTexture(),
      color: opts.color === 0xe63946 ? 0xff9e9e : 0xdff6ff,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.15, r * 2.2), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 1.0, z);
    mesh.rotation.z = -Math.atan2(vx, vz);
    this.scene.add(mesh);
    this.projectiles.push({
      mesh,
      x,
      z,
      vx,
      vz,
      r,
      damage: opts.damage || 12,
      unparryable: !!opts.unparryable,
      t: 0,
      dur: opts.dur || 4.2,
    });
  }

  spawnPopup(x, y, z, text, kind = 'normal') {
    if (!this.overlayEl) return;
    const el = document.createElement('div');
    el.className = `dmg-popup dmg-${kind}`;
    el.textContent = text;
    this.overlayEl.appendChild(el);
    this.popups.push({
      el,
      pos: new THREE.Vector3(x + (Math.random() - 0.5) * 0.5, y, z),
      t: 0,
      dur: kind === 'callout' ? 0.95 : 0.68,
    });
  }

  update(dt, heroPos, magnetRadius, onCollectOrb) {
    // Slashes
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.t += dt;
      const p = s.t / s.dur;
      if (p >= 1) {
        this.scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        s.mat.dispose();
        this.slashes.splice(i, 1);
      } else {
        s.mesh.rotation.y += s.spin * dt;
        const fade = 1 - p * p;
        s.mat.opacity = 0.92 * fade;
        s.outerMat.opacity = 0.85 * fade;
        s.mesh.scale.setScalar(0.9 + p * 0.24);
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.t += dt;
      const k = p.t / p.dur;
      if (k >= 1) {
        this.scene.remove(p.mesh);
        p.mat.dispose();
        this.particles.splice(i, 1);
      } else {
        p.vy -= 14 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y = Math.max(0.08, p.mesh.position.y + p.vy * dt);
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += 7 * dt;
        p.mesh.rotation.y += 5 * dt;
        p.mat.opacity = 1 - k;
      }
    }

    // Rings & Telegraphs
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.t += dt;
      const k = r.t / r.dur;
      if (k >= 1) {
        this.scene.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mat.dispose();
        this.rings.splice(i, 1);
      } else if (r.isTelegraph) {
        r.mesh.scale.setScalar(0.1 + k * 0.9);
        r.mat.opacity = 0.22 + k * 0.45;
      } else {
        r.mesh.scale.setScalar(0.35 + k * 1.15);
        r.mat.opacity = (1 - k) * 0.85;
      }
    }

    // Decals
    for (let i = this.decals.length - 1; i >= 0; i--) {
      const d = this.decals[i];
      d.t += dt;
      if (d.t >= d.dur) {
        this.scene.remove(d.mesh);
        d.mat.dispose();
        this.decals.splice(i, 1);
      } else if (d.t > d.dur - 3) {
        d.mat.opacity = 0.58 * ((d.dur - d.t) / 3);
      }
    }

    // Afterimages
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const a = this.afterimages[i];
      a.t += dt;
      const k = a.t / a.dur;
      if (k >= 1) {
        this.scene.remove(a.mesh);
        a.mesh.geometry.dispose();
        a.mat.dispose();
        this.afterimages.splice(i, 1);
      } else {
        a.mat.opacity = 0.55 * (1 - k);
      }
    }

    // Spirit Orbs
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      o.t += dt;
      o.vx *= Math.max(0, 1 - dt * 5);
      o.vz *= Math.max(0, 1 - dt * 5);
      const dx = heroPos.x - o.x;
      const dz = heroPos.z - o.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      if (dist < magnetRadius) {
        const pull = 12 + (1 - dist / magnetRadius) * 14;
        o.vx += (dx / dist) * pull * dt * 4;
        o.vz += (dz / dist) * pull * dt * 4;
      }
      o.x += o.vx * dt;
      o.z += o.vz * dt;
      o.mesh.position.set(o.x, 0.45 + Math.sin(o.t * 6) * 0.14, o.z);
      o.mesh.rotation.y += 3.5 * dt;

      if (dist < 1.15) {
        this.scene.remove(o.mesh);
        o.mesh.material.dispose();
        this.orbs.splice(i, 1);
        onCollectOrb(o);
      }
    }

    // Floating 3D-projected popups
    const w = this.overlayEl ? this.overlayEl.clientWidth : window.innerWidth;
    const h = this.overlayEl ? this.overlayEl.clientHeight : window.innerHeight;
    const v = new THREE.Vector3();
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.t += dt;
      const k = p.t / p.dur;
      if (k >= 1) {
        p.el.remove();
        this.popups.splice(i, 1);
      } else {
        p.pos.y += dt * 1.45;
        v.copy(p.pos).project(this.camera);
        const sx = (v.x * 0.5 + 0.5) * w;
        const sy = (-v.y * 0.5 + 0.5) * h;
        p.el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%) scale(${1 + (1 - k) * 0.15})`;
        p.el.style.opacity = k > 0.65 ? String((1 - k) / 0.35) : '1';
      }
    }
  }
}
