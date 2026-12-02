import './style.css';
import { ENEMY_DEFS, META_UPGRADES } from './game/data.js';
import { loadSave, writeSave, resetSave } from './game/storage.js';
import { SoundEngine } from './game/audio.js';
import { InkBladeEngine } from './game/engine.js';

const $ = (id) => document.getElementById(id);

let save = loadSave();
const sound = new SoundEngine();
sound.setConfig(save.settings);

const canvas = $('game-canvas');
const popupLayer = $('popup-layer');
const titleScreen = $('title-screen');
const hud = $('hud');

let bannerTimer = null;
let currentBoons = [];

const engine = new InkBladeEngine(canvas, popupLayer, sound, save, {
  onHud: (data) => updateHud(data),
  onBanner: (sub, title) => showBanner(sub, title),
  onLevelUp: (level, choices) => openLevelUp(level, choices),
  onRunEnd: (summary) => openRunEnd(summary),
  onStateChange: (state) => {
    $('modal-pause').classList.toggle('hidden', state !== 'paused');
  },
});

function refreshMenuMeta() {
  $('menu-souls').textContent = String(save.souls);
  const rankNames = ['초입 무사', '수련 무사', '사당 수호자', '요괴 사냥꾼', '명부 검성'];
  const rankIdx = Math.min(rankNames.length - 1, save.clears > 0 ? 4 : Math.floor(save.bestWave / 4));
  $('menu-rank').textContent = rankNames[rankIdx];
  $('menu-style-name').textContent =
    save.upgrades.style_woldo > 0 && save.activeStyle === 'woldo' ? '월도 사연참 (광역)' : '환도 삼연참 (쾌검)';
}

function showBanner(sub, title) {
  const el = $('wave-banner');
  $('banner-sub').textContent = sub;
  $('banner-title').textContent = title;
  el.classList.remove('hidden');
  // Restart CSS animation
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.add('hidden'), 2200);
}

function updateHud(d) {
  if (d.state === 'menu') return;
  $('hud-hp-text').textContent = `${d.hp} / ${d.maxHp}`;
  $('hud-hp-fill').style.width = `${Math.max(0, Math.min(100, (d.hp / d.maxHp) * 100))}%`;
  $('hud-lvl-text').textContent = `경지 Lv.${d.level}`;
  $('hud-souls-text').textContent = String(d.soulsRun);
  $('hud-xp-fill').style.width = `${Math.max(0, Math.min(100, (d.xp / d.xpNext) * 100))}%`;

  $('hud-chapter').textContent = d.chapterLabel;
  $('hud-wave').textContent = d.waveLabel;
  $('hud-remain').textContent = String(d.remaining);

  const comboBox = $('combo-box');
  if (d.combo >= 2) {
    comboBox.classList.remove('hidden');
    $('combo-num').textContent = String(d.combo);
  } else {
    comboBox.classList.add('hidden');
  }

  $('cd-spin').style.transform = `scaleY(${Math.min(1, d.spinCd / d.spinCdMax)})`;
  $('cd-dash').style.transform = `scaleY(${Math.min(1, d.dashCd / d.dashCdMax)})`;
  $('cd-parry').style.transform = `scaleY(${Math.min(1, d.parryCd / d.parryCdMax)})`;

  const bossHud = $('boss-hud');
  if (d.boss) {
    bossHud.classList.remove('hidden');
    $('boss-hanja').textContent = d.boss.hanja;
    $('boss-name').textContent = d.boss.name;
    $('boss-state').textContent = d.boss.staggered
      ? '체간 붕괴!'
      : d.boss.phase === 2
        ? '명부 개방'
        : '';
    $('boss-hp-fill').style.width = `${(d.boss.hp / d.boss.maxHp) * 100}%`;
    $('boss-posture-fill').style.width = `${(d.boss.posture / d.boss.postureMax) * 100}%`;
  } else {
    bossHud.classList.add('hidden');
  }
}

function openLevelUp(level, choices) {
  currentBoons = choices;
  $('lvlup-kicker').textContent = `경지 상승 · Lv.${level}`;
  const grid = $('boon-grid');
  grid.innerHTML = '';
  choices.forEach((b, idx) => {
    const card = document.createElement('button');
    card.className = 'boon-card';
    card.innerHTML = `
      <div class="boon-top">
        <span class="boon-hanja">${b.hanja}</span>
        <span class="boon-tag">${b.tag}</span>
      </div>
      <div class="boon-name">${b.name}</div>
      <div class="boon-desc">${b.desc}</div>
      <div class="boon-key">[${idx + 1}] 키로 선택</div>
    `;
    card.addEventListener('click', () => selectBoon(b.id));
    grid.appendChild(card);
  });
  $('modal-levelup').classList.remove('hidden');
}

function selectBoon(boonId) {
  $('modal-levelup').classList.add('hidden');
  currentBoons = [];
  engine.applyBoon(boonId);
}

window.addEventListener('keydown', (e) => {
  if (!$('modal-levelup').classList.contains('hidden') && currentBoons.length > 0) {
    if (e.code === 'Digit1' && currentBoons[0]) selectBoon(currentBoons[0].id);
    else if (e.code === 'Digit2' && currentBoons[1]) selectBoon(currentBoons[1].id);
    else if (e.code === 'Digit3' && currentBoons[2]) selectBoon(currentBoons[2].id);
  }
});

function openRunEnd(summary) {
  $('end-kicker').textContent = summary.victory ? '명부 평정 · VICTORY' : '전사 · FALLEN';
  $('end-title').textContent = summary.victory ? '모든 요괴를 베어냈다!' : '달빛 아래 쓰러졌다';
  const mins = Math.floor(summary.time / 60);
  const secs = Math.floor(summary.time % 60).toString().padStart(2, '0');
  $('end-stats').innerHTML = `
    <div class="stat-box"><span>도달 구간</span><strong>${summary.chapter.num} · ${summary.wave}파</strong></div>
    <div class="stat-box"><span>토벌한 요괴</span><strong>${summary.kills}</strong></div>
    <div class="stat-box"><span>획득한 먹혼</span><strong style="color:var(--jade)">+◆ ${summary.souls}</strong></div>
    <div class="stat-box"><span>전투 시간</span><strong>${mins}:${secs}</strong></div>
  `;
  $('modal-end').classList.remove('hidden');
  refreshMenuMeta();
}

function renderUpgrades() {
  $('upg-souls').textContent = String(save.souls);
  const grid = $('upgrade-grid');
  grid.innerHTML = '';

  for (const u of META_UPGRADES) {
    const lvl = save.upgrades[u.id] || 0;
    const maxed = lvl >= u.maxLevel;
    const cost = u.baseCost + lvl * u.costStep;
    const item = document.createElement('div');
    item.className = 'upg-item';

    let actionHtml = '';
    if (u.id === 'style_woldo' && maxed) {
      const equipped = save.activeStyle === 'woldo';
      actionHtml = `<button class="ink-btn ${equipped ? '' : 'primary'}" data-toggle-style="1">${
        equipped ? '환도 삼연참으로 전환' : '월도 사연참 장착'
      }</button>`;
    } else if (maxed) {
      actionHtml = `<button class="ink-btn" disabled>수련 완료 (MAX)</button>`;
    } else {
      actionHtml = `<button class="ink-btn primary" data-buy="${u.id}" ${
        save.souls < cost ? 'disabled' : ''
      }>수련 (◆ ${cost})</button>`;
    }

    item.innerHTML = `
      <div class="upg-head">
        <span class="upg-name">${u.hanja} · ${u.name}</span>
        <span class="upg-lvl">Lv.${lvl}/${u.maxLevel}</span>
      </div>
      <div class="upg-desc">${u.desc}</div>
      <div style="margin-top:8px">${actionHtml}</div>
    `;
    grid.appendChild(item);
  }

  grid.querySelectorAll('[data-buy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-buy');
      const u = META_UPGRADES.find((x) => x.id === id);
      const lvl = save.upgrades[id] || 0;
      const cost = u.baseCost + lvl * u.costStep;
      if (lvl < u.maxLevel && save.souls >= cost) {
        save.souls -= cost;
        save.upgrades[id] = lvl + 1;
        if (id === 'style_woldo') save.activeStyle = 'woldo';
        writeSave(save);
        sound.unlock();
        sound.play('levelup');
        refreshMenuMeta();
        renderUpgrades();
      }
    });
  });

  const toggleBtn = grid.querySelector('[data-toggle-style]');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      save.activeStyle = save.activeStyle === 'woldo' ? 'hwando' : 'woldo';
      writeSave(save);
      sound.unlock();
      sound.play('select');
      refreshMenuMeta();
      renderUpgrades();
    });
  }
}

function renderBestiary() {
  $('book-total-kills').textContent = String(save.totalKills || 0);
  const grid = $('book-grid');
  grid.innerHTML = '';

  for (const def of Object.values(ENEMY_DEFS)) {
    const rec = save.bestiary[def.id];
    const kills = rec ? rec.kills : 0;
    const item = document.createElement('div');
    item.className = 'book-item';
    item.innerHTML = `
      <div class="book-head">
        <span class="book-name">${def.name} <small style="color:var(--vermilion)">${def.hanja}</small></span>
        <span class="upg-lvl">토벌 ${kills}</span>
      </div>
      <div class="book-lore">${def.lore}</div>
      <div class="book-tip">파훼법: ${def.tip}</div>
    `;
    grid.appendChild(item);
  }
}

function startNewRun() {
  titleScreen.classList.add('hidden');
  $('modal-end').classList.add('hidden');
  $('modal-pause').classList.add('hidden');
  hud.classList.remove('hidden');
  engine.startRun(0);
}

function goMenu() {
  hud.classList.add('hidden');
  $('modal-end').classList.add('hidden');
  $('modal-pause').classList.add('hidden');
  titleScreen.classList.remove('hidden');
  engine.returnToMenu();
  refreshMenuMeta();
}

// Button bindings
$('btn-begin').addEventListener('click', () => {
  sound.unlock();
  sound.play('select');
  startNewRun();
});

$('btn-upgrades').addEventListener('click', () => {
  sound.unlock();
  sound.play('select');
  renderUpgrades();
  $('modal-upgrades').classList.remove('hidden');
});

$('btn-book').addEventListener('click', () => {
  sound.unlock();
  sound.play('select');
  renderBestiary();
  $('modal-book').classList.remove('hidden');
});

$('btn-controls').addEventListener('click', () => {
  sound.unlock();
  sound.play('select');
  $('modal-controls').classList.remove('hidden');
});

$('btn-settings').addEventListener('click', () => {
  sound.unlock();
  sound.play('select');
  $('set-sound').checked = !!save.settings.sound;
  $('set-volume').value = String(save.settings.volume ?? 0.75);
  $('set-shake').checked = !!save.settings.shake;
  $('modal-settings').classList.remove('hidden');
});

$('set-sound').addEventListener('change', (e) => {
  save.settings.sound = e.target.checked;
  sound.setConfig(save.settings);
  writeSave(save);
});

$('set-volume').addEventListener('input', (e) => {
  save.settings.volume = parseFloat(e.target.value);
  sound.setConfig(save.settings);
  writeSave(save);
});

$('set-shake').addEventListener('change', (e) => {
  save.settings.shake = e.target.checked;
  writeSave(save);
});

$('btn-reset-save').addEventListener('click', () => {
  save = resetSave();
  engine.save = save;
  sound.setConfig(save.settings);
  refreshMenuMeta();
  $('modal-settings').classList.add('hidden');
});

$('btn-pause').addEventListener('click', () => engine.setPaused(true));
$('btn-resume').addEventListener('click', () => engine.setPaused(false));
$('btn-restart-pause').addEventListener('click', startNewRun);
$('btn-quit-menu').addEventListener('click', goMenu);

$('btn-retry').addEventListener('click', startNewRun);
$('btn-end-menu').addEventListener('click', goMenu);
$('btn-end-upgrades').addEventListener('click', () => {
  goMenu();
  renderUpgrades();
  $('modal-upgrades').classList.remove('hidden');
});

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.play('select');
    $(btn.getAttribute('data-close')).classList.add('hidden');
  });
});

refreshMenuMeta();
