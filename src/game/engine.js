// Core Three.js Action-Roguelike Engine for 묵검 (INK BLADE: JOSEON)
import * as THREE from 'three';
import { CHAPTERS, ENEMY_DEFS, BOONS } from './data.js';
import { createArena, createWarriorMesh, createEnemyMesh } from './inkArt.js';
import { SumukhwaPostProcessor } from './sumukhwaPass.js';
import { FxManager } from './fx.js';
import { recordEnemySeen, recordEnemyKill, writeSave } from './storage.js';

const ARENA_RADIUS = 23.5;

export class InkBladeEngine {
  constructor(canvas, overlayEl, sound, save, callbacks) {
    this.canvas = canvas;
    this.overlayEl = overlayEl;
    this.sound = sound;
    this.save = save;
    this.cb = callbacks;

    this.state = 'menu'; // 'menu' | 'playing' | 'paused' | 'levelup' | 'gameover' | 'victory'
    this.time = 0;
    this.hitstop = 0;
    this.shake = 0;

    this._initThree();
    this.arena = createArena(this.scene, ARENA_RADIUS);
    this.fx = new FxManager(this.scene, this.camera, overlayEl);

    this.keys = new Set();
    this.mouseNdc = new THREE.Vector2(0, 0);
    this.mouseWorld = new THREE.Vector3(0, 0, 1);
    this.useMouseAim = false;
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    this.hero = null;
    this.enemies = [];
    this.mods = null;

    this.chapterIdx = 0;
    this.waveIdx = 0;
    this.waveClearTimer = 0;
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.runTime = 0;
    this.runKills = 0;
    this.runSouls = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.dashSeq = 0;

    this._spawnMenuHero();
    this._bindEvents();
    this._lastTs = performance.now();
    this._raf = requestAnimationFrame((ts) => this._loop(ts));
  }

  _initThree() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xd8d1c2);
    this.scene.fog = new THREE.FogExp2(0xd8d1c2, 0.0115);

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 180);
    this.camera.position.set(0, 18, 16);
    this.camera.lookAt(0, 0, 0);

    // High-contrast moonlit Sumukhwa lighting
    const hemi = new THREE.HemisphereLight(0xf6f2e8, 0x262932, 1.15);
    this.scene.add(hemi);

    const moonLight = new THREE.DirectionalLight(0xfcf8ee, 1.65);
    moonLight.position.set(12, 26, -14);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(1024, 1024);
    moonLight.shadow.camera.near = 4;
    moonLight.shadow.camera.far = 70;
    const d = 28;
    moonLight.shadow.camera.left = -d;
    moonLight.shadow.camera.right = d;
    moonLight.shadow.camera.top = d;
    moonLight.shadow.camera.bottom = -d;
    this.scene.add(moonLight);

    const rimLight = new THREE.DirectionalLight(0x2dd4bf, 0.42);
    rimLight.position.set(-16, 10, 18);
    this.scene.add(rimLight);

    this.post = new SumukhwaPostProcessor(this.renderer);
  }

  _spawnMenuHero() {
    if (this.hero?.mesh?.root) this.scene.remove(this.hero.mesh.root);
    const style = this.save.activeStyle || 'hwando';
    const mesh = createWarriorMesh(style);
    this.scene.add(mesh.root);
    this.hero = {
      mesh,
      pos: new THREE.Vector3(0, 0, 2),
      vel: new THREE.Vector3(),
      yaw: 0,
      hp: 100,
      maxHp: 100,
      xp: 0,
      xpNext: 50,
      level: 1,
      style,
      atkTimer: 0,
      atkDur: 0,
      atkHitDone: false,
      comboStep: 0,
      comboReset: 0,
      queuedAtk: false,
      spinTimer: 0,
      spinCd: 0,
      dashTimer: 0,
      dashCd: 0,
      dashDir: new THREE.Vector3(0, 0, 1),
      parryTimer: 0,
      parryCd: 0,
      invuln: 0,
      hurtFlash: 0,
    };
    mesh.root.position.copy(this.hero.pos);
  }

  _bindEvents() {
    this._onResize = () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.post.resize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', this._onResize);

    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        if (this.state === 'playing') e.preventDefault();
      }
      this.keys.add(e.code);

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (this.state === 'playing') this.setPaused(true);
        else if (this.state === 'paused') this.setPaused(false);
        return;
      }
      if (this.state !== 'playing') return;

      this.sound.unlock();
      if (e.code === 'KeyJ') this._triggerAttack();
      else if (e.code === 'KeyK') this._triggerSpin();
      else if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') this._triggerDash();
      else if (e.code === 'KeyE' || e.code === 'KeyL') this._triggerParry();
    };
    window.addEventListener('keydown', this._onKeyDown);

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };
    window.addEventListener('keyup', this._onKeyUp);

    this._onMouseMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.useMouseAim = true;
    };
    window.addEventListener('mousemove', this._onMouseMove);

    this._onMouseDown = (e) => {
      if (this.state !== 'playing') return;
      if (e.target !== this.canvas) return;
      this.sound.unlock();
      if (e.button === 0) this._triggerAttack();
      else if (e.button === 2) this._triggerSpin();
    };
    window.addEventListener('mousedown', this._onMouseDown);

    this._onContextMenu = (e) => {
      if (this.state === 'playing') e.preventDefault();
    };
    window.addEventListener('contextmenu', this._onContextMenu);
  }

  startRun(chapterIndex = 0) {
    this.sound.unlock();
    this.fx.clear();
    for (const en of this.enemies) this.scene.remove(en.mesh.root);
    this.enemies.length = 0;

    const u = this.save.upgrades;
    const style = u.style_woldo > 0 && this.save.activeStyle === 'woldo' ? 'woldo' : 'hwando';

    this._spawnMenuHero();
    this.hero.pos.set(0, 0, 5);
    this.hero.maxHp = 110 + (u.vitality || 0) * 20;
    this.hero.hp = this.hero.maxHp;
    this.hero.xp = 0;
    this.hero.xpNext = 48;
    this.hero.level = 1;
    this.hero.style = style;

    const cdMult = Math.pow(0.92, u.agility || 0);
    this.mods = {
      damage: (style === 'woldo' ? 26 : 22) * (1 + (u.strength || 0) * 0.12),
      reach: style === 'woldo' ? 3.25 : 2.55,
      atkSpeed: style === 'woldo' ? 0.92 : 1.08,
      moveSpeed: 7.4,
      crit: 0.1 + (u.crit || 0) * 0.06,
      critMult: 1.9,
      spinRadius: 3.3,
      spinCdMult: cdMult,
      dashCdMult: cdMult,
      dashDamage: 1.1,
      inkBurst: 0,
      bleed: 0,
      parryNova: 0,
      healOnKill: 0,
      magnet: 4.8 * (1 + (u.magnet || 0) * 0.2),
      soulMult: 1 + (u.magnet || 0) * 0.15,
      postureMult: 1.0,
      staggerBonus: 1.6,
    };

    this.chapterIdx = chapterIndex;
    this.waveIdx = 0;
    this.runTime = 0;
    this.runKills = 0;
    this.runSouls = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.save.runs += 1;
    writeSave(this.save);

    this._applyChapterAtmosphere();
    this.state = 'playing';
    this._startWave(0);
    this._emitHud();
  }

  returnToMenu() {
    this.fx.clear();
    for (const en of this.enemies) this.scene.remove(en.mesh.root);
    this.enemies.length = 0;
    this.state = 'menu';
    this._spawnMenuHero();
    this._emitHud();
  }

  setPaused(paused) {
    if (paused && this.state === 'playing') {
      this.state = 'paused';
      this.cb.onStateChange?.('paused');
    } else if (!paused && this.state === 'paused') {
      this.state = 'playing';
      this.cb.onStateChange?.('playing');
    }
  }

  applyBoon(boonId) {
    const boon = BOONS.find((b) => b.id === boonId);
    if (boon && this.mods && this.hero) {
      boon.apply(this.mods, this.hero);
      this.sound.play('select');
      this.fx.spawnRing(this.hero.pos.x, this.hero.pos.z, 3.2, 0xf59e0b, 0.45);
    }
    this.state = 'playing';
    this.cb.onStateChange?.('playing');
    this._emitHud();
  }

  _applyChapterAtmosphere() {
    const ch = CHAPTERS[this.chapterIdx] || CHAPTERS[0];
    this.scene.background.setHex(ch.fogColor);
    this.scene.fog.color.setHex(ch.fogColor);
    this.arena.moonMat.color.setHex(ch.moonColor);
  }

  _startWave(idx) {
    const ch = CHAPTERS[this.chapterIdx];
    const wave = ch.waves[idx];
    this.waveIdx = idx;
    this.spawnQueue = [];
    for (const group of wave.spawns) {
      for (let i = 0; i < group.count; i++) {
        this.spawnQueue.push({ type: group.type, eliteScale: group.eliteScale || 1 });
      }
    }
    // Shuffle non-boss spawns slightly
    this.spawnQueue.sort((a, b) => (a.type === 'saja_boss' ? -1 : b.type === 'saja_boss' ? 1 : Math.random() - 0.5));
    this.spawnTimer = 0.25;

    if (wave.isBoss) {
      this.sound.play('boss');
      this.cb.onBanner?.(`${ch.num} · ${wave.label}`, '저승사자 대장이 강림했다');
    } else {
      this.sound.play('wave');
      this.cb.onBanner?.(`${ch.num} · ${wave.label}`, `${ch.title}`);
    }
  }

  _spawnEnemy(type, eliteScale = 1) {
    const def = ENEMY_DEFS[type];
    if (!def) return;
    recordEnemySeen(this.save, type);

    const ang = Math.random() * Math.PI * 2;
    const dist = type === 'saja_boss' ? 11 : ARENA_RADIUS - 2.2;
    const x = type === 'saja_boss' ? 0 : Math.cos(ang) * dist;
    const z = type === 'saja_boss' ? -10 : Math.sin(ang) * dist;

    const chMult = 1 + this.chapterIdx * 0.28;
    const hp = Math.round(def.hp * chMult * eliteScale);
    const mesh = createEnemyMesh(type, type === 'saja_boss' ? 1.05 : 1);
    mesh.root.position.set(x, 0, z);
    this.scene.add(mesh.root);

    this.fx.spawnRing(x, z, def.radius * 1.9, def.accent, 0.42);

    this.enemies.push({
      id: Math.random().toString(36).slice(2),
      type,
      def,
      mesh,
      pos: mesh.root.position,
      yaw: 0,
      hp,
      maxHp: hp,
      posture: 0,
      postureMax: Math.round(def.postureMax * (1 + this.chapterIdx * 0.2)),
      staggerTimer: 0,
      kx: 0,
      kz: 0,
      state: 'chase', // 'chase' | 'windup' | 'attack' | 'recover' | 'stagger'
      stateT: 0,
      atkCd: 0.9 + Math.random() * 0.9,
      atkKind: 'melee',
      atkTelegraph: null,
      atkTargetX: 0,
      atkTargetZ: 0,
      phase: 1,
      dashMark: -1,
      bleedStacks: 0,
      bleedTimer: 0,
      bleedTick: 0,
      hurtFlash: 0,
      animT: Math.random() * 10,
    });
  }

  _getAimYaw() {
    if (this.useMouseAim) {
      this.raycaster.setFromCamera(this.mouseNdc, this.camera);
      if (this.raycaster.ray.intersectPlane(this.groundPlane, this.mouseWorld)) {
        const dx = this.mouseWorld.x - this.hero.pos.x;
        const dz = this.mouseWorld.z - this.hero.pos.z;
        if (dx * dx + dz * dz > 0.04) {
          return Math.atan2(dx, dz);
        }
      }
    }
    return this.hero.yaw;
  }

  _triggerAttack() {
    const h = this.hero;
    if (h.dashTimer > 0 || h.spinTimer > 0) return;
    if (h.atkTimer > 0) {
      if (h.atkTimer < h.atkDur * 0.6) h.queuedAtk = true;
      return;
    }
    h.yaw = this._getAimYaw();
    const maxCombo = h.style === 'woldo' ? 4 : 3;
    const isFinisher = h.comboStep === maxCombo - 1;
    h.atkDur = (isFinisher ? 0.34 : 0.23) / this.mods.atkSpeed;
    h.atkTimer = h.atkDur;
    h.atkHitDone = false;
    h.comboReset = 0.85;
    h.queuedAtk = false;

    // Step forward slightly
    const lunge = isFinisher ? 6.5 : 3.8;
    h.vel.x += Math.sin(h.yaw) * lunge;
    h.vel.z += Math.cos(h.yaw) * lunge;

    this.sound.play(isFinisher ? 'heavy' : 'swing', { pitch: 0.92 + h.comboStep * 0.1 });
  }

  _triggerSpin() {
    const h = this.hero;
    if (h.spinCd > 0 || h.dashTimer > 0) return;
    h.spinTimer = 0.36;
    h.spinCd = 3.2 * this.mods.spinCdMult;
    h.atkTimer = 0;
    this.sound.play('spin');
    this.arena.triggerShock(h.pos.x, h.pos.z, this.time, 1.2);
    this.fx.spawnSlashArc(h.pos.x, h.pos.z, h.yaw, {
      radius: this.mods.spinRadius,
      arc: Math.PI * 1.92,
      color: 0x2dd4bf,
      dur: 0.34,
      spin: 14,
    });
    this._applySpinHits();
  }

  _triggerDash() {
    const h = this.hero;
    if (h.dashCd > 0) return;
    const move = this._readMoveDir();
    if (move.lengthSq() > 0.01) {
      h.dashDir.copy(move).normalize();
      h.yaw = Math.atan2(h.dashDir.x, h.dashDir.z);
    } else {
      h.yaw = this._getAimYaw();
      h.dashDir.set(Math.sin(h.yaw), 0, Math.cos(h.yaw));
    }
    h.dashTimer = 0.17;
    h.dashCd = 1.25 * this.mods.dashCdMult;
    h.invuln = Math.max(h.invuln, 0.24);
    h.atkTimer = 0;
    this.dashSeq += 1;
    this.sound.play('dash');
    this.arena.triggerShock(h.pos.x, h.pos.z, this.time, 0.8);
    this.fx.spawnInkBurst(h.pos.x, h.pos.z, { count: 8, color: 0x15171e, accent: 0x2dd4bf, speed: 5 });
  }

  _triggerParry() {
    const h = this.hero;
    if (h.parryCd > 0 || h.dashTimer > 0) return;
    h.parryTimer = 0.28;
    h.parryCd = 0.95;
    h.atkTimer = 0;
    h.yaw = this._getAimYaw();
    this.sound.play('swing', { pitch: 1.45, vol: 0.65 });
  }

  _readMoveDir() {
    let x = 0;
    let z = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) z -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) z += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    return new THREE.Vector3(x, 0, z);
  }

  _applyMeleeHits() {
    const h = this.hero;
    const maxCombo = h.style === 'woldo' ? 4 : 3;
    const isFinisher = h.comboStep === maxCombo - 1;
    const fx = Math.sin(h.yaw);
    const fz = Math.cos(h.yaw);
    const reach = this.mods.reach * (isFinisher ? 1.2 : 1.0);
    const arcDot = isFinisher ? 0.12 : 0.28;
    const dmgMult = isFinisher ? 1.75 : h.comboStep === 1 ? 1.12 : 1.0;

    this.fx.spawnSlashArc(h.pos.x + fx * 0.45, h.pos.z + fz * 0.45, h.yaw, {
      radius: reach,
      arc: isFinisher ? Math.PI * 1.15 : Math.PI * 0.82,
      color: isFinisher ? 0xd93829 : 0xf5f0e6,
      dur: isFinisher ? 0.24 : 0.16,
      spin: h.comboStep % 2 === 0 ? 5.5 : -5.5,
    });

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      const dx = en.pos.x - h.pos.x;
      const dz = en.pos.z - h.pos.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      if (dist <= reach + en.def.radius) {
        const dot = (dx * fx + dz * fz) / dist;
        if (dist < 1.15 || dot >= arcDot) {
          this._damageEnemy(en, this.mods.damage * dmgMult, dx / dist, dz / dist, {
            source: 'melee',
            posture: (isFinisher ? 22 : 11) * this.mods.postureMult,
            knockback: isFinisher ? 9.5 : 4.5,
          });
        }
      }
    }

    // Optional 3rd/4th hit Ink Burst boon!
    if (isFinisher && this.mods.inkBurst > 0) {
      const bx = h.pos.x + fx * (reach * 0.72);
      const bz = h.pos.z + fz * (reach * 0.72);
      const bRad = 2.9 + this.mods.inkBurst * 0.45;
      this.sound.play('ink');
      this.arena.triggerShock(bx, bz, this.time, 1.35);
      this.fx.spawnRing(bx, bz, bRad, 0x111318, 0.35);
      this.fx.spawnInkBurst(bx, bz, { count: 20, color: 0x111318, accent: 0xd93829, speed: 8.5 });
      this.fx.spawnInkDecal(bx, bz, 2.2, 0x101116);
      const burstDmg = this.mods.damage * (0.9 + this.mods.inkBurst * 0.35);
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const en = this.enemies[i];
        const dx = en.pos.x - bx;
        const dz = en.pos.z - bz;
        const dist = Math.hypot(dx, dz) || 0.001;
        if (dist <= bRad + en.def.radius) {
          this._damageEnemy(en, burstDmg, dx / dist, dz / dist, {
            source: 'ink',
            posture: 18 * this.mods.postureMult,
            knockback: 7.5,
          });
        }
      }
    }

    h.comboStep = (h.comboStep + 1) % maxCombo;
  }

  _applySpinHits() {
    const h = this.hero;
    const rad = this.mods.spinRadius;
    // Slice nearby enemy projectiles!
    for (let i = this.fx.projectiles.length - 1; i >= 0; i--) {
      const pr = this.fx.projectiles[i];
      if (Math.hypot(pr.x - h.pos.x, pr.z - h.pos.z) <= rad + pr.r) {
        this.fx.spawnInkBurst(pr.x, pr.z, { count: 6, color: 0x38bdf8, accent: 0xf5f0e6, speed: 4 });
        this.scene.remove(pr.mesh);
        this.fx.projectiles.splice(i, 1);
      }
    }
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      const dx = en.pos.x - h.pos.x;
      const dz = en.pos.z - h.pos.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      if (dist <= rad + en.def.radius) {
        this._damageEnemy(en, this.mods.damage * 1.55, dx / dist, dz / dist, {
          source: 'spin',
          posture: 26 * this.mods.postureMult,
          knockback: 8.5,
        });
      }
    }
  }

  _damageEnemy(en, baseDmg, dirX, dirZ, opts = {}) {
    if (en.hp <= 0) return;

    // Frontal shield check for 철갑 강시 (blocked unless staggered, spin, ink burst, or flanked!)
    if (en.def.frontShield && en.state !== 'stagger' && (opts.source === 'melee' || opts.source === 'dash')) {
      const enFx = Math.sin(en.yaw);
      const enFz = Math.cos(en.yaw);
      // dirX/dirZ is hero->enemy; frontal hit means hero->enemy opposes enemy facing
      const frontal = -(dirX * enFx + dirZ * enFz);
      if (frontal > 0.38) {
        this.sound.play('block');
        this.fx.spawnInkBurst(en.pos.x + enFx * 0.6, en.pos.z + enFz * 0.6, { count: 7, color: 0xf59e0b, accent: 0xf5f0e6, speed: 5 });
        this.fx.spawnPopup(en.pos.x, 1.9, en.pos.z, '방어됨!', 'block');
        en.kx += dirX * 2.5;
        en.kz += dirZ * 2.5;
        return;
      }
    }

    const isStaggered = en.state === 'stagger';
    const isCrit = Math.random() < this.mods.crit;
    let dmg = baseDmg * (isCrit ? this.mods.critMult : 1) * (isStaggered ? this.mods.staggerBonus : 1);
    dmg = Math.max(1, Math.round(dmg));
    en.hp -= dmg;
    en.hurtFlash = 0.11;

    // Posture accumulation
    if (!isStaggered && opts.posture) {
      en.posture += opts.posture;
      if (en.posture >= en.postureMax) {
        this._staggerEnemy(en);
      }
    }

    // Bleed DoT
    if (opts.source === 'melee' && this.mods.bleed > 0 && en.hp > 0) {
      en.bleedStacks = Math.min(5, en.bleedStacks + 1);
      en.bleedTimer = 3.5;
    }

    // Knockback (Boss resists heavy knockback)
    const kbMult = en.def.isBoss ? 0.18 : 1.0;
    en.kx += dirX * (opts.knockback || 4) * kbMult;
    en.kz += dirZ * (opts.knockback || 4) * kbMult;

    // Hitstop, shake & FX
    this.comboCount += 1;
    this.comboTimer = 3.2;
    this.fx.spawnInkBurst(en.pos.x, en.pos.z, {
      count: isCrit ? 12 : 7,
      color: 0x111318,
      accent: isCrit || isStaggered ? 0xd93829 : 0xf5f0e6,
      speed: isCrit ? 7.5 : 5,
    });
    this.fx.spawnPopup(
      en.pos.x,
      en.def.isBoss ? 3.2 : 1.95,
      en.pos.z,
      isCrit ? `${dmg}!` : `${dmg}`,
      isCrit ? 'crit' : isStaggered ? 'stagger' : 'normal'
    );

    if (isCrit) {
      this.sound.play('crit');
      this.hitstop = Math.max(this.hitstop, 0.042);
      this._addShake(0.35);
    } else {
      this.sound.play('hit', { pitch: 0.9 + Math.random() * 0.25 });
      this.hitstop = Math.max(this.hitstop, 0.022);
      this._addShake(0.16);
    }

    if (en.hp <= 0) {
      this._killEnemy(en);
    }
  }

  _staggerEnemy(en) {
    en.state = 'stagger';
    en.staggerTimer = en.def.isBoss ? 3.2 : 2.1;
    en.posture = 0;
    this.sound.play('stagger');
    this.hitstop = Math.max(this.hitstop, 0.065);
    this._addShake(0.45);
    this.fx.spawnRing(en.pos.x, en.pos.z, en.def.radius * 2.6, 0xf59e0b, 0.45);
    this.fx.spawnPopup(en.pos.x, en.def.isBoss ? 3.7 : 2.4, en.pos.z, '체간 붕괴!', 'callout');
  }

  _killEnemy(en) {
    const idx = this.enemies.indexOf(en);
    if (idx !== -1) this.enemies.splice(idx, 1);
    this.scene.remove(en.mesh.root);

    this.sound.play(en.def.isBoss ? 'stagger' : 'kill');
    this._addShake(en.def.isBoss ? 0.85 : 0.28);
    this.fx.spawnInkBurst(en.pos.x, en.pos.z, {
      count: en.def.isBoss ? 36 : 16,
      color: 0x0d0f14,
      accent: en.def.accent,
      speed: en.def.isBoss ? 10 : 7,
    });
    this.fx.spawnInkDecal(en.pos.x, en.pos.z, en.def.isBoss ? 2.8 : 1.25);

    this.runKills += 1;
    recordEnemyKill(this.save, en.type);

    // Drop spirit orbs
    const orbCount = en.def.isBoss ? 8 : 1;
    const xpEach = Math.ceil(en.def.xp / orbCount);
    const soulsEach = Math.max(1, Math.round((en.def.souls * this.mods.soulMult) / orbCount));
    for (let i = 0; i < orbCount; i++) {
      this.fx.spawnOrb(en.pos.x, en.pos.z, xpEach, soulsEach);
    }

    if (this.mods.healOnKill > 0) {
      this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + this.mods.healOnKill);
    }
  }

  _hurtHero(amount, srcEnemy = null, opts = {}) {
    const h = this.hero;
    if (h.invuln > 0) return;

    // Check active Parry!
    if (h.parryTimer > 0 && !opts.unparryable) {
      this._onParrySuccess(srcEnemy);
      return;
    }

    h.hp = Math.max(0, h.hp - Math.round(amount));
    h.invuln = 0.65;
    h.hurtFlash = 0.25;
    this.comboCount = 0;
    this.sound.play('hurt');
    this.hitstop = Math.max(this.hitstop, 0.055);
    this._addShake(0.55);
    this.fx.spawnInkBurst(h.pos.x, h.pos.z, { count: 14, color: 0xd93829, accent: 0xf5f0e6, speed: 6 });
    this.fx.spawnPopup(h.pos.x, 2.2, h.pos.z, `-${Math.round(amount)}`, 'crit');

    if (h.hp <= 0) {
      this._endRun(false);
    }
  }

  _onParrySuccess(srcEnemy) {
    const h = this.hero;
    h.invuln = Math.max(h.invuln, 0.35);
    h.parryCd = 0.15; // Chain parries rewarded!
    this.sound.play('parry');
    this.hitstop = Math.max(this.hitstop, 0.075);
    this._addShake(0.45);
    this.arena.triggerShock(h.pos.x, h.pos.z, this.time, 1.4);
    this.fx.spawnRing(h.pos.x, h.pos.z, 3.4, 0x2dd4bf, 0.38);
    this.fx.spawnInkBurst(h.pos.x, h.pos.z, { count: 18, color: 0x2dd4bf, accent: 0xf59e0b, speed: 8.5 });
    this.fx.spawnPopup(h.pos.x, 2.5, h.pos.z, '흘려내기!', 'callout');

    if (srcEnemy && srcEnemy.hp > 0) {
      const postureHit = srcEnemy.def.isBoss ? srcEnemy.postureMax * 0.36 : srcEnemy.postureMax;
      srcEnemy.posture += postureHit;
      if (srcEnemy.posture >= srcEnemy.postureMax) {
        this._staggerEnemy(srcEnemy);
      } else {
        srcEnemy.state = 'recover';
        srcEnemy.stateT = 0.55;
      }
    }

    if (this.mods.parryNova > 0) {
      const rad = 4.6;
      this.fx.spawnRing(h.pos.x, h.pos.z, rad, 0xf59e0b, 0.45);
      h.hp = Math.min(h.maxHp, h.hp + 10 * this.mods.parryNova);
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const en = this.enemies[i];
        const dx = en.pos.x - h.pos.x;
        const dz = en.pos.z - h.pos.z;
        const dist = Math.hypot(dx, dz) || 0.001;
        if (dist <= rad + en.def.radius) {
          this._damageEnemy(en, this.mods.damage * (1.2 + this.mods.parryNova * 0.5), dx / dist, dz / dist, {
            source: 'ink',
            posture: 30,
            knockback: 10,
          });
        }
      }
    }
  }

  _endRun(victory) {
    this.state = victory ? 'victory' : 'gameover';
    this.sound.play(victory ? 'levelup' : 'death');
    this.save.souls += this.runSouls;
    const totalWave = this.chapterIdx * 5 + this.waveIdx + (victory ? 1 : 0);
    if (totalWave > this.save.bestWave) this.save.bestWave = totalWave;
    if (this.chapterIdx + 1 > this.save.bestChapter) this.save.bestChapter = this.chapterIdx + 1;
    if (victory) this.save.clears += 1;
    writeSave(this.save);
    this.cb.onRunEnd?.({
      victory,
      chapter: CHAPTERS[this.chapterIdx],
      wave: this.waveIdx + 1,
      kills: this.runKills,
      souls: this.runSouls,
      time: this.runTime,
      level: this.hero.level,
    });
  }

  _addShake(amount) {
    if (!this.save.settings.shake) return;
    this.shake = Math.min(1.2, this.shake + amount);
  }

  _loop(ts) {
    this._raf = requestAnimationFrame((n) => this._loop(n));
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - this._lastTs) / 1000));
    this._lastTs = ts;
    this.time += rawDt;

    if (this.state === 'menu') {
      this._updateMenuScene(rawDt);
      this.post.render(this.scene, this.camera, this.time);
      return;
    }

    if (this.state === 'playing') {
      if (this.hitstop > 0) {
        this.hitstop -= rawDt;
      } else {
        this.runTime += rawDt;
        this._updateHero(rawDt);
        this._updateEnemies(rawDt);
        this._updateProjectiles(rawDt);
        this._updateWaves(rawDt);
        this.fx.update(rawDt, this.hero.pos, this.mods.magnet, (orb) => {
          this.sound.play('orb');
          this.runSouls += orb.souls;
          this.hero.xp += orb.xp;
          if (this.hero.xp >= this.hero.xpNext) {
            this.hero.xp -= this.hero.xpNext;
            this.hero.level += 1;
            this.hero.xpNext = Math.round(this.hero.xpNext * 1.28 + 18);
            this._triggerLevelUp();
          }
        });
      }
      this.arena.update(this.time, this.hero.pos);
      this._updateCamera(rawDt);
      this._emitHud();
    }

    this.post.render(this.scene, this.camera, this.time);
  }

  _updateMenuScene(dt) {
    const a = this.time * 0.14;
    this.camera.position.set(Math.sin(a) * 4.5 + 1.8, 4.6, 10.2 + Math.cos(a) * 1.4);
    this.camera.lookAt(0, 3.6, -12);
    if (this.hero) {
      this.hero.mesh.bodyPivot.position.y = Math.sin(this.time * 2.2) * 0.06;
      this.hero.mesh.cloak.rotation.x = 0.22 + Math.sin(this.time * 3.1) * 0.08;
      this.arena.update(this.time, this.hero.pos);
    }
  }

  _updateHero(dt) {
    const h = this.hero;
    if (h.invuln > 0) h.invuln -= dt;
    if (h.hurtFlash > 0) h.hurtFlash -= dt;
    if (h.spinCd > 0) h.spinCd = Math.max(0, h.spinCd - dt);
    if (h.dashCd > 0) h.dashCd = Math.max(0, h.dashCd - dt);
    if (h.parryCd > 0) h.parryCd = Math.max(0, h.parryCd - dt);
    if (h.parryTimer > 0) h.parryTimer = Math.max(0, h.parryTimer - dt);
    if (h.comboReset > 0) {
      h.comboReset -= dt;
      if (h.comboReset <= 0) h.comboStep = 0;
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }

    // Parry visual ring
    h.mesh.parryRing.material.opacity = h.parryTimer > 0 ? 0.85 : 0;
    if (h.parryTimer > 0) h.mesh.parryRing.rotation.z += dt * 9;

    // Dash movement & piercing damage
    if (h.dashTimer > 0) {
      h.dashTimer -= dt;
      const spd = 25;
      h.pos.x += h.dashDir.x * spd * dt;
      h.pos.z += h.dashDir.z * spd * dt;
      if (Math.random() < 0.75) this.fx.spawnAfterimage(h.pos.x, h.pos.z, h.yaw, 0x2dd4bf);
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const en = this.enemies[i];
        if (en.dashMark !== this.dashSeq && Math.hypot(en.pos.x - h.pos.x, en.pos.z - h.pos.z) <= en.def.radius + 1.05) {
          en.dashMark = this.dashSeq;
          this._damageEnemy(en, this.mods.damage * this.mods.dashDamage, h.dashDir.x, h.dashDir.z, {
            source: 'dash',
            posture: 14 * this.mods.postureMult,
            knockback: 5,
          });
        }
      }
    } else {
      const move = this._readMoveDir();
      const moving = move.lengthSq() > 0.01;
      const moveMult = h.atkTimer > 0 ? 0.38 : h.parryTimer > 0 ? 0.25 : 1.0;
      if (moving) {
        move.normalize();
        h.pos.x += move.x * this.mods.moveSpeed * moveMult * dt;
        h.pos.z += move.z * this.mods.moveSpeed * moveMult * dt;
        if (h.atkTimer <= 0 && h.parryTimer <= 0) {
          const targetYaw = Math.atan2(move.x, move.z);
          h.yaw = lerpAngle(h.yaw, targetYaw, dt * 15);
        }
        h.mesh.bodyPivot.position.y = Math.abs(Math.sin(this.time * 13)) * 0.14;
        h.mesh.cloak.rotation.x = 0.42 + Math.sin(this.time * 13) * 0.1;
      } else {
        h.mesh.bodyPivot.position.y = Math.sin(this.time * 3) * 0.04;
        h.mesh.cloak.rotation.x = 0.2 + Math.sin(this.time * 3) * 0.05;
      }
    }

    // Apply residual velocity (lunge)
    h.pos.x += h.vel.x * dt;
    h.pos.z += h.vel.z * dt;
    h.vel.multiplyScalar(Math.max(0, 1 - dt * 12));

    // Clamp to arena circle
    const distFromCenter = Math.hypot(h.pos.x, h.pos.z);
    if (distFromCenter > ARENA_RADIUS - 0.8) {
      const s = (ARENA_RADIUS - 0.8) / distFromCenter;
      h.pos.x *= s;
      h.pos.z *= s;
    }

    // Attack swing animation & hit window
    if (h.atkTimer > 0) {
      h.atkTimer -= dt;
      const p = 1 - Math.max(0, h.atkTimer) / h.atkDur;
      const dir = h.comboStep % 2 === 0 ? 1 : -1;
      h.mesh.weaponPivot.rotation.y = dir * (-1.45 + p * 2.9);
      if (!h.atkHitDone && p >= 0.32) {
        h.atkHitDone = true;
        this._applyMeleeHits();
      }
      if (h.atkTimer <= 0 && h.queuedAtk) {
        this._triggerAttack();
      }
    } else if (h.spinTimer > 0) {
      h.spinTimer -= dt;
      h.mesh.weaponPivot.rotation.y += dt * 26;
    } else {
      h.mesh.weaponPivot.rotation.y = lerpAngle(h.mesh.weaponPivot.rotation.y, -0.55, dt * 12);
    }

    h.mesh.root.position.copy(h.pos);
    h.mesh.root.rotation.y = h.yaw;
  }

  _updateEnemies(dt) {
    const h = this.hero;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      en.animT += dt;
      if (en.hurtFlash > 0) en.hurtFlash -= dt;
      if (en.atkCd > 0) en.atkCd -= dt;

      // Bleed DoT tick
      if (en.bleedStacks > 0) {
        en.bleedTimer -= dt;
        en.bleedTick -= dt;
        if (en.bleedTick <= 0) {
          en.bleedTick = 0.55;
          const bDmg = Math.max(2, Math.round(en.bleedStacks * (3 + this.mods.bleed * 2)));
          en.hp -= bDmg;
          this.fx.spawnPopup(en.pos.x, 1.7, en.pos.z, `${bDmg}`, 'crit');
          if (en.hp <= 0) {
            this._killEnemy(en);
            continue;
          }
        }
        if (en.bleedTimer <= 0) en.bleedStacks = 0;
      }

      // Knockback decay
      en.pos.x += en.kx * dt;
      en.pos.z += en.kz * dt;
      en.kx *= Math.max(0, 1 - dt * 9);
      en.kz *= Math.max(0, 1 - dt * 9);

      // Boss Phase 2 transition
      if (en.def.isBoss && en.phase === 1 && en.hp < en.maxHp * 0.55) {
        en.phase = 2;
        this.sound.play('boss');
        this._addShake(0.7);
        this.fx.spawnRing(en.pos.x, en.pos.z, 7.5, 0xe63946, 0.6);
        this.fx.spawnPopup(en.pos.x, 4.0, en.pos.z, '명부 개방!', 'callout');
        this.cb.onBanner?.('명부 개방', '저승사자 대장이 진노했다!');
      }

      // Staggered state
      if (en.state === 'stagger') {
        en.staggerTimer -= dt;
        en.mesh.body.rotation.z = Math.sin(this.time * 28) * 0.14;
        if (en.staggerTimer <= 0) {
          en.state = 'chase';
          en.mesh.body.rotation.z = 0;
        }
        this._clampArena(en.pos, en.def.radius);
        continue;
      }

      const dx = h.pos.x - en.pos.x;
      const dz = h.pos.z - en.pos.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const toHeroYaw = Math.atan2(dx, dz);

      if (en.state === 'recover') {
        en.stateT -= dt;
        if (en.stateT <= 0) en.state = 'chase';
      } else if (en.state === 'windup') {
        en.stateT -= dt;
        en.mesh.body.scale.setScalar(1 + Math.sin(this.time * 24) * 0.05);
        if (en.stateT <= 0) {
          en.mesh.body.scale.setScalar(1);
          this._executeEnemyAttack(en, dx / dist, dz / dist, dist);
        }
      } else {
        // Chase / Reposition
        en.yaw = lerpAngle(en.yaw, toHeroYaw, dt * (en.def.frontShield ? 3.2 : 6.5));
        en.mesh.root.rotation.y = en.yaw;

        if (en.def.ranged) {
          const pref = en.def.preferredDist;
          const moveSign = dist < pref - 2 ? -0.7 : dist > pref + 2 ? 1 : 0;
          const strafe = Math.sin(en.animT * 1.4) * 0.65;
          en.pos.x += ((dx / dist) * moveSign + (-dz / dist) * strafe) * en.def.speed * dt;
          en.pos.z += ((dz / dist) * moveSign + (dx / dist) * strafe) * en.def.speed * dt;
          en.mesh.body.position.y = 0.25 + Math.sin(en.animT * 3.5) * 0.16;

          if (en.atkCd <= 0 && dist < 16) {
            en.state = 'windup';
            en.stateT = 0.55;
            en.atkKind = 'talisman';
          }
        } else {
          // Melee / Boss / Flanker
          let spd = en.def.speed * (en.phase === 2 ? 1.2 : 1);
          let mx = dx / dist;
          let mz = dz / dist;
          if (en.def.flanker && dist > 3.2) {
            const zig = Math.sin(en.animT * 4.5) * 0.7;
            mx += (-dz / dist) * zig;
            mz += (dx / dist) * zig;
          }
          if (dist > en.def.radius + 1.05) {
            en.pos.x += mx * spd * dt;
            en.pos.z += mz * spd * dt;
          }

          // Hopping animation for Gangshi, stomp for others
          if (en.type === 'gangshi') {
            en.mesh.body.position.y = Math.abs(Math.sin(en.animT * 6.5)) * 0.35;
          } else {
            en.mesh.body.position.y = Math.abs(Math.sin(en.animT * 8)) * 0.1;
          }

          // Trigger attack
          const triggerDist = en.def.isBoss ? 5.2 : en.def.heavySlam ? 3.4 : 2.15;
          if (en.atkCd <= 0 && dist <= triggerDist) {
            this._beginEnemyWindup(en);
          } else if (en.def.isBoss && en.atkCd <= 0 && dist > 6.5) {
            // Boss ranged/teleport pressure
            en.state = 'windup';
            en.atkKind = en.phase === 2 ? 'boss_wave' : 'boss_dash';
            en.stateT = 0.65;
            en.atkTargetX = h.pos.x;
            en.atkTargetZ = h.pos.z;
            this.fx.spawnRing(en.pos.x, en.pos.z, 2.8, 0xe63946, 0.65, true);
          }
        }
      }

      // Soft separation between enemies
      for (let j = i - 1; j >= 0; j--) {
        const o = this.enemies[j];
        const sx = en.pos.x - o.pos.x;
        const sz = en.pos.z - o.pos.z;
        const sd = Math.hypot(sx, sz) || 0.001;
        const minD = en.def.radius + o.def.radius;
        if (sd < minD) {
          const push = (minD - sd) * 0.5;
          en.pos.x += (sx / sd) * push;
          en.pos.z += (sz / sd) * push;
          o.pos.x -= (sx / sd) * push;
          o.pos.z -= (sz / sd) * push;
        }
      }

      this._clampArena(en.pos, en.def.radius);
      en.mesh.root.rotation.y = en.yaw;
    }
  }

  _beginEnemyWindup(en) {
    en.state = 'windup';
    if (en.def.isBoss) {
      const r = Math.random();
      if (en.phase === 2 && r < 0.36) {
        en.atkKind = 'boss_nova'; // Unparryable crimson ring!
        en.stateT = 0.95;
        this.fx.spawnRing(en.pos.x, en.pos.z, 6.2, 0xe63946, 0.95, true);
        this.fx.spawnPopup(en.pos.x, 3.8, en.pos.z, '명부 파동!', 'crit');
      } else {
        en.atkKind = 'boss_cleave';
        en.stateT = 0.58;
        this.fx.spawnRing(en.pos.x, en.pos.z, 4.4, 0xf59e0b, 0.58, true);
      }
    } else if (en.def.heavySlam) {
      en.atkKind = 'slam';
      en.stateT = 0.78;
      this.fx.spawnRing(en.pos.x, en.pos.z, 3.6, 0xe63946, 0.78, true);
    } else {
      en.atkKind = 'melee';
      en.stateT = en.def.flanker ? 0.36 : 0.45;
      this.fx.spawnRing(en.pos.x, en.pos.z, en.def.radius * 2.1, 0xf59e0b, en.stateT, true);
    }
  }

  _executeEnemyAttack(en, dirX, dirZ, dist) {
    const h = this.hero;
    if (en.atkKind === 'talisman') {
      this.sound.play('talisman');
      const spd = 10.5;
      this.fx.spawnProjectile(en.pos.x, en.pos.z, dirX * spd, dirZ * spd, {
        color: 0x38bdf8,
        damage: en.def.damage,
      });
      en.atkCd = 2.1;
      en.state = 'recover';
      en.stateT = 0.4;
      return;
    }

    if (en.atkKind === 'slam') {
      this.sound.play('slam');
      this._addShake(0.35);
      this.arena.triggerShock(en.pos.x, en.pos.z, this.time, 1.25);
      this.fx.spawnRing(en.pos.x, en.pos.z, 3.6, 0xe63946, 0.35);
      this.fx.spawnInkBurst(en.pos.x, en.pos.z, { count: 16, color: 0x16181f, accent: 0xe63946, speed: 7 });
      if (dist <= 3.7) this._hurtHero(en.def.damage, en);
      en.atkCd = 2.2;
      en.state = 'recover';
      en.stateT = 0.65;
      return;
    }

    if (en.atkKind === 'boss_nova') {
      this.sound.play('slam');
      this._addShake(0.65);
      this.arena.triggerShock(en.pos.x, en.pos.z, this.time, 1.8);
      this.fx.spawnRing(en.pos.x, en.pos.z, 6.2, 0xe63946, 0.42);
      this.fx.spawnInkBurst(en.pos.x, en.pos.z, { count: 28, color: 0x111318, accent: 0xe63946, speed: 10 });
      if (dist <= 6.2) this._hurtHero(en.def.damage * 1.35, en, { unparryable: true });
      en.atkCd = 2.1;
      en.state = 'recover';
      en.stateT = 0.75;
      return;
    }

    if (en.atkKind === 'boss_wave') {
      this.sound.play('heavy');
      const baseAng = Math.atan2(dirX, dirZ);
      for (const off of [-0.32, 0, 0.32]) {
        const a = baseAng + off;
        this.fx.spawnProjectile(en.pos.x, en.pos.z, Math.sin(a) * 12, Math.cos(a) * 12, {
          color: 0xe63946,
          damage: en.def.damage * 0.8,
          radius: 0.45,
        });
      }
      en.atkCd = 1.9;
      en.state = 'recover';
      en.stateT = 0.5;
      return;
    }

    if (en.atkKind === 'boss_dash') {
      this.sound.play('dash');
      en.pos.x += dirX * Math.min(7.5, dist - 1.5);
      en.pos.z += dirZ * Math.min(7.5, dist - 1.5);
      this.fx.spawnSlashArc(en.pos.x, en.pos.z, en.yaw, { radius: 4.2, arc: Math.PI * 1.15, color: 0xe63946, dur: 0.28 });
      if (Math.hypot(h.pos.x - en.pos.x, h.pos.z - en.pos.z) <= 4.3) {
        this._hurtHero(en.def.damage, en);
      }
      en.atkCd = 1.7;
      en.state = 'recover';
      en.stateT = 0.55;
      return;
    }

    if (en.atkKind === 'boss_cleave') {
      this.sound.play('heavy');
      this.fx.spawnSlashArc(en.pos.x, en.pos.z, en.yaw, { radius: 4.5, arc: Math.PI * 1.35, color: 0xe63946, dur: 0.3 });
      if (dist <= 4.6) this._hurtHero(en.def.damage, en);
      en.atkCd = en.phase === 2 ? 1.3 : 1.75;
      en.state = 'recover';
      en.stateT = 0.55;
      return;
    }

    // Standard melee lunge
    this.sound.play('swing', { pitch: 0.72, vol: 0.55 });
    en.kx += dirX * 4.5;
    en.kz += dirZ * 4.5;
    this.fx.spawnSlashArc(en.pos.x, en.pos.z, en.yaw, { radius: en.def.radius * 2.1, arc: Math.PI * 0.75, color: 0xd9d4c7, dur: 0.16 });
    if (dist <= en.def.radius + 1.85) {
      this._hurtHero(en.def.damage, en);
    }
    en.atkCd = en.def.flanker ? 1.15 : 1.45;
    en.state = 'recover';
    en.stateT = 0.38;
  }

  _updateProjectiles(dt) {
    const h = this.hero;
    for (let i = this.fx.projectiles.length - 1; i >= 0; i--) {
      const pr = this.fx.projectiles[i];
      pr.t += dt;
      pr.x += pr.vx * dt;
      pr.z += pr.vz * dt;
      pr.mesh.position.set(pr.x, 1.0, pr.z);

      const dist = Math.hypot(pr.x - h.pos.x, pr.z - h.pos.z);
      if (dist <= pr.r + 0.65) {
        this._hurtHero(pr.damage, null, { unparryable: pr.unparryable });
        this.scene.remove(pr.mesh);
        this.fx.projectiles.splice(i, 1);
        continue;
      }
      if (pr.t >= pr.dur || Math.hypot(pr.x, pr.z) > ARENA_RADIUS + 4) {
        this.scene.remove(pr.mesh);
        this.fx.projectiles.splice(i, 1);
      }
    }
  }

  _updateWaves(dt) {
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.enemies.length < 18) {
        const next = this.spawnQueue.shift();
        this._spawnEnemy(next.type, next.eliteScale);
        this.spawnTimer = next.type === 'saja_boss' ? 1.1 : 0.42;
      }
      return;
    }

    if (this.enemies.length === 0) {
      this.waveClearTimer += dt;
      if (this.waveClearTimer >= 1.25) {
        this.waveClearTimer = 0;
        const ch = CHAPTERS[this.chapterIdx];
        if (this.waveIdx + 1 < ch.waves.length) {
          // Small heal between waves
          this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + 12);
          this._startWave(this.waveIdx + 1);
        } else if (this.chapterIdx + 1 < CHAPTERS.length) {
          this.chapterIdx += 1;
          this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + Math.round(this.hero.maxHp * 0.4));
          this._applyChapterAtmosphere();
          this._startWave(0);
        } else {
          this._endRun(true);
        }
      }
    }
  }

  _triggerLevelUp() {
    this.sound.play('levelup');
    this.state = 'levelup';
    // Pick 3 unique random boons
    const pool = [...BOONS];
    const choices = [];
    while (choices.length < 3 && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length);
      choices.push(pool.splice(idx, 1)[0]);
    }
    this.cb.onLevelUp?.(this.hero.level, choices);
  }

  _clampArena(pos, r) {
    const d = Math.hypot(pos.x, pos.z);
    if (d > ARENA_RADIUS - r) {
      const s = (ARENA_RADIUS - r) / d;
      pos.x *= s;
      pos.z *= s;
    }
  }

  _updateCamera(dt) {
    const h = this.hero;
    const tx = h.pos.x * 0.78;
    const tz = h.pos.z * 0.78;
    const camX = tx;
    const camY = 17.5;
    const camZ = tz + 15.2;

    this.camera.position.x += (camX - this.camera.position.x) * Math.min(1, dt * 6.5);
    this.camera.position.y += (camY - this.camera.position.y) * Math.min(1, dt * 6.5);
    this.camera.position.z += (camZ - this.camera.position.z) * Math.min(1, dt * 6.5);

    let sx = 0;
    let sy = 0;
    if (this.shake > 0.01) {
      sx = (Math.random() - 0.5) * this.shake * 1.1;
      sy = (Math.random() - 0.5) * this.shake * 1.1;
      this.shake = Math.max(0, this.shake - dt * 3.4);
    }

    this.camera.lookAt(tx + sx, 0.5 + sy, tz - 0.6);
  }

  _emitHud() {
    const ch = CHAPTERS[this.chapterIdx] || CHAPTERS[0];
    const wave = ch.waves[this.waveIdx] || ch.waves[0];
    const boss = this.enemies.find((e) => e.def.isBoss) || null;
    this.cb.onHud?.({
      state: this.state,
      hp: Math.ceil(this.hero.hp),
      maxHp: this.hero.maxHp,
      xp: this.hero.xp,
      xpNext: this.hero.xpNext,
      level: this.hero.level,
      soulsRun: this.runSouls,
      soulsTotal: this.save.souls,
      kills: this.runKills,
      combo: this.comboCount,
      chapterLabel: `${ch.num} · ${ch.title}`,
      waveLabel: `${wave.label} (${this.waveIdx + 1}/${ch.waves.length})`,
      remaining: this.enemies.length + this.spawnQueue.length,
      spinCd: this.hero.spinCd,
      spinCdMax: this.mods ? 3.2 * this.mods.spinCdMult : 3.2,
      dashCd: this.hero.dashCd,
      dashCdMax: this.mods ? 1.25 * this.mods.dashCdMult : 1.25,
      parryCd: this.hero.parryCd,
      parryCdMax: 0.95,
      boss: boss
        ? {
            name: boss.def.name,
            hanja: boss.def.hanja,
            hp: Math.max(0, Math.ceil(boss.hp)),
            maxHp: boss.maxHp,
            posture: Math.min(boss.postureMax, boss.posture),
            postureMax: boss.postureMax,
            staggered: boss.state === 'stagger',
            phase: boss.phase,
          }
        : null,
    });
  }
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * Math.min(1, t);
}
