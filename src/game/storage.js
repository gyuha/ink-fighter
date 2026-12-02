// Persistent Meta-Progression, Bestiary & Settings Storage

const STORAGE_KEY = 'ink_blade_joseon_v1';

const DEFAULT_SAVE = {
  souls: 0,
  totalKills: 0,
  runs: 0,
  bestWave: 0,
  bestChapter: 0,
  clears: 0,
  upgrades: {
    vitality: 0,
    strength: 0,
    agility: 0,
    crit: 0,
    magnet: 0,
    style_woldo: 0,
  },
  activeStyle: 'hwando', // 'hwando' (3-hit) | 'woldo' (4-hit wide)
  bestiary: {}, // { [enemyId]: { seen: true, kills: number } }
  settings: {
    sound: true,
    shake: true,
    volume: 0.75,
  },
};

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...parsed,
      upgrades: { ...DEFAULT_SAVE.upgrades, ...(parsed.upgrades || {}) },
      settings: { ...DEFAULT_SAVE.settings, ...(parsed.settings || {}) },
      bestiary: { ...(parsed.bestiary || {}) },
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function writeSave(save) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordEnemySeen(save, enemyId) {
  if (!save.bestiary[enemyId]) {
    save.bestiary[enemyId] = { seen: true, kills: 0 };
  } else {
    save.bestiary[enemyId].seen = true;
  }
}

export function recordEnemyKill(save, enemyId) {
  recordEnemySeen(save, enemyId);
  save.bestiary[enemyId].kills += 1;
  save.totalKills += 1;
}

export function resetSave() {
  const fresh = structuredClone(DEFAULT_SAVE);
  writeSave(fresh);
  return fresh;
}
