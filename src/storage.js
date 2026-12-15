// Persistent progress + settings stored in localStorage.
const KEY = 'emberwisp.save.v1';

export function defaultSave() {
  return {
    unlocked: 1,
    levels: {},
    settings: { music: 65, sfx: 80, fx: 100, shake: true, glow: true },
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultSave();
    const data = JSON.parse(raw);
    const base = defaultSave();
    return {
      ...base,
      ...data,
      levels: data && typeof data.levels === 'object' && data.levels ? data.levels : {},
      settings: { ...base.settings, ...(data && data.settings ? data.settings : {}) },
      unlocked: Math.max(1, Number(data && data.unlocked) || 1),
    };
  } catch (err) {
    return defaultSave();
  }
}

export function writeSave(save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
    return true;
  } catch (err) {
    return false;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(KEY);
    return true;
  } catch (err) {
    return false;
  }
}
