// Emberwisp — UI bootstrap: screens, menus, settings, HUD, touch and game loop.
import './style.css';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { Renderer, THEMES } from './render.js';
import { Game } from './game.js';
import { LEVELS, ROMAN, MENU_MOOD } from './levels.js';
import { loadSave, writeSave } from './storage.js';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const canvas = $('#game');
const renderer = new Renderer(canvas);
const input = new Input();
const audio = new AudioEngine();
let save = loadSave();

const screens = {
  menu: $('#screen-menu'),
  levels: $('#screen-levels'),
  settings: $('#screen-settings'),
  controls: $('#screen-controls'),
  pause: $('#screen-pause'),
  over: $('#screen-over'),
  complete: $('#screen-complete'),
};
const hudEl = $('#hud');
const touchEl = $('#touch');
const toastEl = $('#toast');
const bannerEl = $('#hud-banner');
const heartsEl = $('#hud-hearts');
const levelGrid = $('#level-grid');

let currentScreen = 'menu';
let settingsReturn = 'menu';
let inGame = false;
let toastTimer = null;
let bannerTimer = null;
let lastHearts = -1;
let lastScore = -1;
let confirmReset = false;
let resetConfirmTimer = null;
let lastCompletion = null;

// ---------------------------------------------------------------- helpers
const fmtTime = (sec) => {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function toast(msg, ms = 2200) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
}

function banner(text, ms = 1900) {
  if (!text) {
    bannerEl.classList.remove('show');
    return;
  }
  bannerEl.textContent = text;
  bannerEl.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => bannerEl.classList.remove('show'), ms);
}

function uiClick(name = 'ui') {
  audio.unlock();
  audio.sfx(name);
}

function isTouchDevice() {
  return input.isTouch || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
}

function updateTouchVisibility() {
  const show = inGame && isTouchDevice() && currentScreen === 'none';
  touchEl.classList.toggle('visible', show);
  touchEl.classList.toggle('hidden', !show);
  touchEl.setAttribute('aria-hidden', show ? 'false' : 'true');
}

function showScreen(name) {
  currentScreen = name;
  for (const key of Object.keys(screens)) {
    screens[key].classList.toggle('active', key === name);
  }
  if (name === 'menu') refreshMenuProgress();
  if (name === 'levels') renderLevelGrid();
  updateTouchVisibility();
}

function hideScreens() {
  currentScreen = 'none';
  for (const key of Object.keys(screens)) screens[key].classList.remove('active');
  updateTouchVisibility();
}

// ---------------------------------------------------------------- audio
function syncAudio() {
  audio.setVolumes(save.settings.music / 100, save.settings.sfx / 100);
}

function menuMusic() {
  audio.unlock();
  syncAudio();
  audio.startMusic(MENU_MOOD);
}

// ---------------------------------------------------------------- settings
const setEls = {
  music: $('#set-music'),
  sfx: $('#set-sfx'),
  fx: $('#set-fx'),
  shake: $('#set-shake'),
  glow: $('#set-glow'),
};
const outEls = {
  music: $('#set-music-out'),
  sfx: $('#set-sfx-out'),
  fx: $('#set-fx-out'),
};

function syncSettingsUI() {
  const s = save.settings;
  setEls.music.value = s.music;
  setEls.sfx.value = s.sfx;
  setEls.fx.value = s.fx;
  setEls.shake.checked = !!s.shake;
  setEls.glow.checked = !!s.glow;
  outEls.music.textContent = `${s.music}%`;
  outEls.sfx.textContent = `${s.sfx}%`;
  outEls.fx.textContent = `${s.fx}%`;
  syncAudio();
  game.applySettings(save.settings);
}

function persistSettings() {
  writeSave(save);
}

setEls.music.addEventListener('input', () => {
  save.settings.music = Number(setEls.music.value);
  outEls.music.textContent = `${save.settings.music}%`;
  syncAudio();
  persistSettings();
});
setEls.music.addEventListener('change', () => uiClick());

setEls.sfx.addEventListener('input', () => {
  save.settings.sfx = Number(setEls.sfx.value);
  outEls.sfx.textContent = `${save.settings.sfx}%`;
  syncAudio();
  persistSettings();
});
setEls.sfx.addEventListener('change', () => uiClick());

setEls.fx.addEventListener('input', () => {
  save.settings.fx = Number(setEls.fx.value);
  outEls.fx.textContent = `${save.settings.fx}%`;
  game.applySettings(save.settings);
  persistSettings();
});
setEls.fx.addEventListener('change', () => uiClick());

setEls.shake.addEventListener('change', () => {
  save.settings.shake = setEls.shake.checked;
  game.applySettings(save.settings);
  persistSettings();
  uiClick();
});

setEls.glow.addEventListener('change', () => {
  save.settings.glow = setEls.glow.checked;
  game.applySettings(save.settings);
  persistSettings();
  uiClick();
});

// ---------------------------------------------------------------- game setup
const game = new Game(canvas, renderer, input, audio, {
  settings: save.settings,
  onHud: updateHud,
  onGameOver: handleGameOver,
  onComplete: handleComplete,
});

function refreshMenuProgress() {
  const cleared = LEVELS.filter((lv) => save.levels[lv.id] && save.levels[lv.id].stars > 0);
  const totalStars = LEVELS.reduce((sum, lv) => sum + ((save.levels[lv.id] && save.levels[lv.id].stars) || 0), 0);
  let text;
  if (cleared.length === 0) text = 'No realms yet restored';
  else if (cleared.length >= LEVELS.length) text = `All ${LEVELS.length} realms restored · ${totalStars}/${LEVELS.length * 3} stars`;
  else text = `${cleared.length}/${LEVELS.length} realms restored · ${totalStars} stars`;

  const el = $('#menu-progress-text');
  if (el) el.textContent = text;

  const playBtn = document.querySelector('[data-action="play"]');
  if (playBtn) {
    playBtn.textContent = cleared.length > 0 ? 'Continue' : 'Play';
  }
}

function pipsHtml(diff) {
  let html = '';
  for (let i = 1; i <= 5; i++) {
    html += `<span class="lc-pip${i <= diff ? ' on' : ''}"></span>`;
  }
  return `<span class="lc-pips">${html}</span>`;
}

function starsHtml(stars) {
  let html = '';
  for (let i = 1; i <= 3; i++) {
    html += `<span${i <= stars ? '' : ' class="off"'}>★</span>`;
  }
  return html;
}

function lockSvg() {
  return `<span class="lc-lock" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="10.5" width="14" height="9.5" rx="2.2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15.2" r="1.4" fill="currentColor"/></svg></span>`;
}

function renderLevelGrid() {
  levelGrid.innerHTML = '';
  LEVELS.forEach((lv, i) => {
    const rec = save.levels[lv.id] || null;
    const unlocked = i < save.unlocked;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'level-card' + (unlocked ? '' : ' locked') + (rec && rec.stars > 0 ? ' cleared' : '');
    card.dataset.level = String(i);
    const c = lv.card || {};
    if (c.top) card.style.setProperty('--card-top', c.top);
    if (c.bottom) card.style.setProperty('--card-bottom', c.bottom);
    if (c.glow) card.style.setProperty('--card-glow', c.glow);
    card.setAttribute('aria-label', `Realm ${ROMAN[i] || i + 1}: ${lv.name}${unlocked ? '' : ' (locked)'}`);
    card.setAttribute('aria-disabled', unlocked ? 'false' : 'true');
    const best = rec
      ? `Best ${rec.score} &middot; ${fmtTime(rec.time)}`
      : unlocked
        ? 'Not yet lifted'
        : 'Veiled';
    card.innerHTML = `
      <span class="lc-num">Realm ${ROMAN[i] || i + 1}</span>
      <span class="lc-name">${lv.name}</span>
      <span class="lc-diff">Threat ${pipsHtml(lv.difficulty || 1)}</span>
      <span class="lc-stars">${starsHtml(rec ? rec.stars || 0 : 0)}</span>
      <span class="lc-best">${best}</span>
      ${unlocked ? '' : lockSvg()}
    `;
    card.addEventListener('click', () => {
      if (!unlocked) {
        uiClick('uiBack');
        toast('Restore the previous realm to open this path.');
        return;
      }
      uiClick();
      startLevel(i);
    });
    levelGrid.appendChild(card);
  });
}

// ---------------------------------------------------------------- HUD
function renderHearts(hp) {
  const max = 3;
  if (heartsEl.children.length !== max) {
    heartsEl.innerHTML = '';
    for (let i = 0; i < max; i++) {
      const h = document.createElement('span');
      h.className = 'heart';
      h.textContent = '❤';
      heartsEl.appendChild(h);
    }
  }
  for (let i = 0; i < max; i++) {
    const h = heartsEl.children[i];
    const full = i < hp;
    const wasFull = !h.classList.contains('empty');
    h.classList.toggle('empty', !full);
    if (full && !wasFull && lastHearts >= 0 && i === hp - 1) {
      h.classList.remove('pulse');
      void h.offsetWidth;
      h.classList.add('pulse');
    }
  }
}

function updateHud(data) {
  if (!data || !inGame) return;
  const idx = data.index != null ? data.index : game.levelIndex;
  const lv = data.level || LEVELS[idx] || LEVELS[0];
  $('#hud-level-index').textContent = ROMAN[idx] || String(idx + 1);
  $('#hud-level-name').textContent = lv.name;
  renderHearts(data.hp);
  lastHearts = data.hp;
  $('#hud-orbs').textContent = `${data.orbs}/${data.maxOrbs}`;
  $('#hud-score').textContent = String(data.score);
  lastScore = data.score;
  $('#hud-time').textContent = fmtTime(data.time);
  if (data.checkpointText) banner(data.checkpointText);
}

// ---------------------------------------------------------------- flow
function startLevel(index) {
  audio.unlock();
  syncAudio();
  inGame = true;
  hideScreens();
  hudEl.classList.remove('hidden');
  lastHearts = -1;
  lastScore = -1;
  game.startLevel(index);
  updateTouchVisibility();
}

function restartLevel() {
  if (!inGame) return;
  hideScreens();
  hudEl.classList.remove('hidden');
  lastHearts = -1;
  lastScore = -1;
  game.restartLevel();
  updateTouchVisibility();
}

function pauseGame() {
  if (!inGame || currentScreen !== 'none' || game.state !== 'playing') return;
  game.pause();
  uiClick('ui');
  $('#pause-sub').textContent = `Realm ${ROMAN[game.levelIndex] || game.levelIndex + 1} · ${LEVELS[game.levelIndex].name}`;
  showScreen('pause');
}

function resumeGame() {
  uiClick();
  hideScreens();
  updateTouchVisibility();
  game.resume();
}

function quitToMenu() {
  uiClick('uiBack');
  game.stop();
  inGame = false;
  hudEl.classList.add('hidden');
  touchEl.classList.remove('visible');
  banner('');
  menuMusic();
  showScreen('menu');
}

function handleGameOver(summary) {
  inGame = true;
  hudEl.classList.add('hidden');
  touchEl.classList.remove('visible');
  const stats = $('#over-stats');
  stats.innerHTML = `
    <div class="stat"><span>Score</span><span>${summary.score}</span></div>
    <div class="stat"><span>Embers</span><span>${summary.orbs}/${summary.maxOrbs}</span></div>
    <div class="stat"><span>Time</span><span>${fmtTime(summary.time)}</span></div>
  `;
  const sub = $('#over-sub');
  if (sub) {
    sub.textContent = summary.checkpointReached
      ? 'The lantern dimmed, but its checkpoint still glows. Try again.'
      : 'The veil claims another spark. Rise and try again.';
  }
  showScreen('over');
}

function handleComplete(result) {
  inGame = true;
  lastCompletion = result;
  hudEl.classList.add('hidden');
  touchEl.classList.remove('visible');
  banner('');

  const { index, stars } = result;
  const idx = index != null ? index : game.levelIndex;

  // Save progress
  const prev = save.levels[result.levelId] || { stars: 0, bestScore: 0, bestTime: null };
  const bestScore = Math.max(prev.bestScore || 0, result.score || 0);
  const bestTime = prev.bestTime == null ? result.time : Math.min(prev.bestTime, result.time);
  const bestStars = Math.max(prev.stars || 0, stars || 0);
  save.levels[result.levelId] = { stars: bestStars, bestScore, bestTime };
  save.unlocked = Math.max(save.unlocked || 1, Math.min(LEVELS.length, idx + 2));
  writeSave(save);

  // Stars
  const starsEl = $('#complete-stars');
  starsEl.innerHTML = '';
  for (let i = 1; i <= 3; i++) {
    const s = document.createElement('span');
    s.className = 'star' + (i <= stars ? ' on' : '');
    s.textContent = '★';
    starsEl.appendChild(s);
  }

  const lv = LEVELS[idx];
  $('#complete-sub').textContent = `Realm ${ROMAN[idx] || idx + 1} — ${lv.name} · ${result.isNewBest ? 'New best!' : 'Lantern restored.'}`;

  const stats = $('#complete-stats');
  stats.innerHTML = `
    <div class="stat highlight"><span>Score</span><span>${result.score}</span></div>
    <div class="stat"><span>Embers</span><span>${result.orbs}/${result.maxOrbs}</span></div>
    <div class="stat"><span>Time</span><span>${fmtTime(result.time)}</span></div>
    <div class="stat"><span>Best Score</span><span>${bestScore}</span></div>
    <div class="stat"><span>Best Time</span><span>${fmtTime(bestTime)}</span></div>
    <div class="stat"><span>Combo Peak</span><span>x${result.maxCombo || 1}</span></div>
  `;

  const nextBtn = $('#btn-next-level');
  const hasNext = idx + 1 < LEVELS.length;
  nextBtn.style.display = hasNext ? '' : 'none';

  showScreen('complete');
  uiClick('goal');
}

function nextLevel() {
  if (!lastCompletion) return;
  const idx = lastCompletion.index != null ? lastCompletion.index : game.levelIndex;
  if (idx + 1 >= LEVELS.length) return;
  uiClick();
  startLevel(idx + 1);
}

// ---------------------------------------------------------------- actions
function handleAction(action, el) {
  switch (action) {
    case 'play': {
      uiClick();
      // Continue the first uncleared realm (or replay the first realm).
      let target = 0;
      for (let i = 0; i < LEVELS.length; i++) {
        if (i < save.unlocked) {
          const rec = save.levels[LEVELS[i].id];
          if (!rec || !rec.stars) {
            target = i;
            break;
          }
          target = i;
        }
      }
      startLevel(target);
      break;
    }
    case 'levels':
      uiClick();
      renderLevelGrid();
      showScreen('levels');
      break;
    case 'settings':
      uiClick();
      settingsReturn = inGame && game.state === 'paused' ? 'pause' : currentScreen === 'pause' ? 'pause' : 'menu';
      syncSettingsUI();
      showScreen('settings');
      break;
    case 'pause-settings':
      uiClick();
      settingsReturn = 'pause';
      syncSettingsUI();
      showScreen('settings');
      break;
    case 'settings-back':
      uiClick('uiBack');
      persistSettings();
      showScreen(settingsReturn === 'pause' ? 'pause' : 'menu');
      break;
    case 'controls':
      uiClick();
      showScreen('controls');
      break;
    case 'menu':
      quitToMenu();
      break;
    case 'resume':
      resumeGame();
      break;
    case 'restart':
      uiClick();
      restartLevel();
      break;
    case 'quit':
      quitToMenu();
      break;
    case 'next-level':
      nextLevel();
      break;
    case 'reset-progress': {
      if (!confirmReset) {
        confirmReset = true;
        uiClick('uiBack');
        if (el) el.textContent = 'Tap again to confirm';
        clearTimeout(resetConfirmTimer);
        resetConfirmTimer = setTimeout(() => {
          confirmReset = false;
          if (el) el.textContent = 'Reset Progress';
        }, 3200);
        return;
      }
      confirmReset = false;
      clearTimeout(resetConfirmTimer);
      if (el) el.textContent = 'Reset Progress';
      save = loadSave();
      save.unlocked = 1;
      save.levels = {};
      writeSave(save);
      renderLevelGrid();
      refreshMenuProgress();
      uiClick('unlock');
      toast('Progress reset. The veil remembers nothing.');
      break;
    }
    default:
      break;
  }
}

// Delegate clicks for all data-action buttons.
document.addEventListener('click', (e) => {
  const btn = e.target instanceof Element ? e.target.closest('[data-action]') : null;
  if (!btn) return;
  handleAction(btn.dataset.action, btn);
});

// ---------------------------------------------------------------- input hooks
$('#btn-pause').addEventListener('click', (e) => {
  e.preventDefault();
  pauseGame();
});

input.onPause = () => {
  if (currentScreen === 'none' && inGame) {
    if (game.state === 'playing') pauseGame();
  } else if (currentScreen === 'pause') {
    resumeGame();
  } else if (currentScreen === 'settings' && settingsReturn === 'pause') {
    persistSettings();
    showScreen('pause');
  }
};
input.onRestart = () => {
  if (inGame && (currentScreen === 'none' || currentScreen === 'pause')) restartLevel();
};

// Keyboard "Enter/Space" on focused menu is handled natively by <button>.

input.bindTouch(touchEl);

// ------------------------------------------------------------- frame loop
// Single rAF loop: drives gameplay via Game.tick(), which also renders every
// frame (including paused / game-over / complete states). While no level is
// active, an animated parallax backdrop plays behind the menu screens.
const menuTheme = THEMES[LEVELS[0].theme] || Object.values(THEMES)[0];
const menuCam = { x: 0, y: 0 };
function drawMenuBackdrop(t) {
  renderer.begin(menuTheme);
  renderer.drawSky(menuTheme, menuCam, t);
  renderer.drawLayers(menuTheme, menuCam, t);
  renderer.drawAmbient(menuTheme, menuCam, t);
  renderer.drawForeground(menuTheme, menuCam, t);
  renderer.end(menuTheme);
}
let frameLast = 0;
let menuT = 0;
function frame(now) {
  // Schedule the next frame first so a single bad frame can never freeze the loop.
  requestAnimationFrame(frame);
  const dt = frameLast ? Math.min(0.05, Math.max(0, (now - frameLast) / 1000)) : 0;
  frameLast = now;
  if (inGame) {
    game.tick(dt);
  } else {
    menuT += dt;
    drawMenuBackdrop(menuT);
  }
}
requestAnimationFrame(frame);
touchEl.addEventListener('pointerdown', () => {
  audio.unlock();
  updateTouchVisibility();
});

// Unlock audio + menu music on the first user gesture anywhere.
let audioBooted = false;
function bootAudio() {
  if (audioBooted) return;
  audioBooted = true;
  audio.unlock();
  syncAudio();
  audio.startMusic(MENU_MOOD);
}
window.addEventListener('pointerdown', bootAudio, { once: true, capture: true });
window.addEventListener('keydown', bootAudio, { once: true, capture: true });

window.addEventListener('contextmenu', (e) => {
  if (inGame) e.preventDefault();
});

// Drop gameplay focus when the tab is hidden.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && inGame && game.state === 'playing' && currentScreen === 'none') {
    pauseGame();
  }
});

// Resize handling
let resizeRaf = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => {
    renderer.resize();
    game.onResize && game.onResize();
  });
});

// ---------------------------------------------------------------- boot
// Debug handle (used by automated playtests to inspect live game state).
window.__EMBER_DEBUG__ = {
  game,
  renderer,
  input,
  get screen() { return currentScreen; },
  get save() { return save; },
};

syncAudio();
refreshMenuProgress();
renderLevelGrid();
showScreen('menu');
resizeRaf = requestAnimationFrame(() => {
  renderer.resize();
  game.onResize && game.onResize();
});
