// Level definitions for Emberwisp.
// Coordinate conventions: solids/movers/spikes are top-left rects;
// enemies/checkpoints/goal use center-x + bottom-y; collectibles use center.

export const WORLD_H = 720;
const H = WORLD_H;
const G = 560;

const solid = (x, y, w, h, kind = 'stone') => ({ x, y, w, h, kind });
const ground = (x0, x1, top = G, kind = 'ground') => ({ x: x0, y: top, w: x1 - x0, h: H - top, kind });
const spike = (x, w, top) => ({ x, y: top - 22, w, h: 22 });
const arc = (cx, cy, rx, ry, count) => {
  const out = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const ang = ((200 + 140 * t) * Math.PI) / 180;
    out.push({ x: Math.round(cx + Math.cos(ang) * rx), y: Math.round(cy + Math.sin(ang) * ry) });
  }
  return out;
};
const row = (x0, y, count, gap = 42) => {
  const out = [];
  for (let i = 0; i < count; i++) out.push({ x: Math.round(x0 + i * gap), y });
  return out;
};

// ---------------------------------------------------------------- Level 1
const L1 = {
  id: 'grove',
  name: 'Twilight Grove',
  tag: 'Where the first lantern woke.',
  difficulty: 1,
  theme: 'grove',
  width: 4300,
  par: 75,
  music: { root: 50, mode: 'dorian', tempo: 86, perc: true },
  card: { top: '#2b3b6b', bottom: '#0f1226', glow: 'rgba(120, 200, 220, 0.4)' },
  spawn: { x: 130, y: 560 },
  solids: [
    ground(0, 880),
    ground(1030, 1720),
    solid(1150, 470, 180, 26, 'float'),
    solid(1440, 400, 150, 24, 'float'),
    ground(1870, 2600),
    ground(2900, 4300),
    solid(3180, 470, 140, 24, 'float'),
    solid(3420, 390, 140, 24, 'float'),
  ],
  movers: [
    { x: 2620, y: 500, w: 140, h: 22, axis: 'x', dist: 80, speed: 0.8, phase: 0 },
  ],
  spikes: [
    spike(2230, 100, 560),
  ],
  enemies: [
    { type: 'shade', x: 1400, y: 560, min: 1120, max: 1680, speed: 62 },
    { type: 'bat', x: 1795, y: 470, ampX: 105, ampY: 42, speed: 1.5 },
    { type: 'bat', x: 2410, y: 400, ampX: 150, ampY: 46, speed: 1.15 },
    { type: 'shade', x: 3300, y: 560, min: 3000, max: 3620, speed: 78 },
    { type: 'spitter', x: 3760, y: 560, cooldown: 2.5, range: 520 },
  ],
  orbs: [
    ...row(360, 490, 4),
    ...arc(955, 560, 105, 82, 5),
    ...row(1076, 520, 3),
    ...row(1190, 430, 4),
    ...row(1470, 360, 4),
    ...arc(1795, 560, 105, 88, 5),
    ...row(1960, 500, 4),
    ...arc(2740, 520, 165, 108, 6),
    ...row(3020, 520, 4),
    ...row(3220, 430, 3),
    ...row(3455, 350, 3),
    ...row(3700, 500, 5),
    ...row(3960, 500, 4),
  ],
  hearts: [
    { x: 1310, y: 430 },
    { x: 3300, y: 330 },
  ],
  checkpoints: [
    { x: 1910, y: 560 },
    { x: 2940, y: 560 },
  ],
  goal: { x: 4140, y: 560 },
};

// ---------------------------------------------------------------- Level 2
const L2 = {
  id: 'ridge',
  name: 'Emberfall Ridge',
  tag: 'Ash wind and molten stone.',
  difficulty: 2,
  theme: 'ember',
  width: 4850,
  par: 90,
  music: { root: 45, mode: 'phrygian', tempo: 94, perc: true },
  card: { top: '#6b2f2b', bottom: '#1c0e13', glow: 'rgba(255, 150, 80, 0.45)' },
  spawn: { x: 120, y: 560 },
  solids: [
    ground(0, 760),
    ground(1060, 1560),
    solid(1560, 480, 200, 240, 'stone'),
    ground(2060, 2700),
    solid(2180, 380, 140, 24, 'float'),
    solid(2420, 300, 140, 24, 'float'),
    ground(2940, 3500),
    solid(3100, 440, 160, 24, 'float'),
    solid(3560, 440, 100, 24, 'float'),
    solid(3740, 380, 100, 24, 'float'),
    ground(3800, 4850),
    solid(4080, 460, 160, 260, 'stone'),
  ],
  movers: [
    { x: 780, y: 520, w: 130, h: 22, axis: 'x', dist: 80, speed: 0.95, phase: 0 },
    { x: 2620, y: 420, w: 130, h: 22, axis: 'y', dist: 85, speed: 1.05, phase: 0 },
  ],
  spikes: [
    spike(3120, 150, 560),
    spike(1180, 80, 560),
  ],
  enemies: [
    { type: 'shade', x: 1300, y: 560, min: 1090, max: 1530, speed: 78 },
    { type: 'bat', x: 910, y: 430, ampX: 80, ampY: 55, speed: 1.7 },
    { type: 'spitter', x: 2220, y: 560, cooldown: 2.2, range: 540 },
    { type: 'bat', x: 2480, y: 240, ampX: 120, ampY: 40, speed: 1.35 },
    { type: 'shade', x: 3280, y: 560, min: 2960, max: 3460, speed: 88 },
    { type: 'bat', x: 3650, y: 350, ampX: 130, ampY: 60, speed: 1.5 },
    { type: 'spitter', x: 3900, y: 560, cooldown: 2.0, range: 560 },
    { type: 'shade', elite: true, x: 4420, y: 560, min: 4260, max: 4800, speed: 128 },
  ],
  orbs: [
    ...row(300, 490, 4),
    ...arc(900, 560, 130, 92, 5),
    ...row(1090, 510, 3),
    ...row(1610, 420, 4),
    ...arc(1900, 520, 155, 100, 6),
    ...row(2215, 340, 3),
    ...row(2455, 260, 3),
    ...arc(2820, 420, 120, 70, 4),
    ...row(2990, 500, 4),
    ...row(3130, 400, 4),
    ...arc(3650, 420, 105, 95, 5),
    ...row(3870, 500, 4),
    ...row(4110, 420, 3),
    ...row(4400, 500, 5),
    ...row(4640, 470, 3),
  ],
  hearts: [
    { x: 2500, y: 240 },
  ],
  checkpoints: [
    { x: 2110, y: 560 },
    { x: 3880, y: 560 },
  ],
  goal: { x: 4650, y: 560 },
};

// ---------------------------------------------------------------- Level 3
const L3 = {
  id: 'depths',
  name: 'Hollowroot Depths',
  tag: 'The roots remember every footstep.',
  difficulty: 3,
  theme: 'crypt',
  width: 5250,
  par: 105,
  music: { root: 43, mode: 'minor', tempo: 90, perc: true },
  card: { top: '#2a4a3b', bottom: '#0b1512', glow: 'rgba(120, 240, 180, 0.35)' },
  spawn: { x: 110, y: 560 },
  solids: [
    ground(0, 620),
    ground(900, 1500),
    solid(1050, 470, 110, 22, 'float'),
    solid(1200, 420, 110, 22, 'float'),
    ground(1810, 2300),
    solid(2000, 420, 140, 300, 'stone'),
    solid(2180, 340, 120, 380, 'stone'),
    ground(2560, 3200, 340),
    solid(2660, 250, 120, 22, 'float'),
    solid(2880, 210, 120, 22, 'float'),
    ground(3480, 4200),
    solid(3540, 450, 110, 22, 'float'),
    solid(3740, 460, 110, 22, 'float'),
    ground(4480, 5250),
    solid(4620, 450, 120, 22, 'float'),
  ],
  movers: [
    { x: 1520, y: 500, w: 120, h: 22, axis: 'x', dist: 105, speed: 1.15, phase: 1 },
    { x: 2320, y: 430, w: 120, h: 22, axis: 'y', dist: 100, speed: 1.2, phase: 0.6 },
    { x: 4230, y: 430, w: 120, h: 22, axis: 'y', dist: 110, speed: 1.15, phase: 0.2 },
  ],
  spikes: [
    spike(1080, 210, 560),
    spike(2760, 190, 340),
    spike(3620, 180, 560),
  ],
  enemies: [
    { type: 'bat', x: 760, y: 420, ampX: 95, ampY: 60, speed: 1.8 },
    { type: 'shade', x: 1400, y: 560, min: 1330, max: 1490, speed: 92 },
    { type: 'spitter', x: 1960, y: 560, cooldown: 2.0, range: 540 },
    { type: 'bat', x: 2150, y: 250, ampX: 110, ampY: 55, speed: 1.6 },
    { type: 'shade', x: 2620, y: 340, min: 2560, max: 2700, speed: 84 },
    { type: 'bat', x: 2410, y: 300, ampX: 90, ampY: 70, speed: 1.9 },
    { type: 'shade', x: 3000, y: 340, min: 2900, max: 3180, speed: 96 },
    { type: 'spitter', x: 3330, y: 560, cooldown: 1.9, range: 560 },
    { type: 'shade', elite: true, x: 3960, y: 560, min: 3820, max: 4180, speed: 138 },
    { type: 'bat', x: 4350, y: 330, ampX: 100, ampY: 65, speed: 1.75 },
    { type: 'spitter', x: 4560, y: 560, cooldown: 1.8, range: 560 },
  ],
  orbs: [
    ...row(280, 490, 4),
    ...arc(760, 560, 140, 96, 6),
    ...row(930, 500, 3),
    ...row(1080, 420, 3),
    ...row(1230, 370, 3),
    ...arc(1655, 500, 155, 96, 6),
    ...row(1850, 500, 4),
    ...row(2030, 370, 3),
    ...row(2200, 290, 3),
    ...arc(2440, 400, 130, 110, 6),
    ...row(2590, 290, 3),
    ...row(2685, 205, 3),
    ...row(2910, 165, 3),
    ...row(3020, 280, 3),
    ...arc(3340, 520, 140, 86, 5),
    ...row(3570, 400, 3),
    ...row(3760, 410, 3),
    ...arc(4340, 480, 110, 100, 5),
    ...row(4650, 400, 3),
    ...row(4860, 480, 5),
  ],
  hearts: [
    { x: 2300, y: 300 },
    { x: 3120, y: 200 },
  ],
  checkpoints: [
    { x: 1860, y: 560 },
    { x: 2580, y: 340 },
    { x: 3520, y: 560 },
  ],
  goal: { x: 5060, y: 560 },
};

// ---------------------------------------------------------------- Level 4
const L4 = {
  id: 'summit',
  name: 'Frostveil Summit',
  tag: 'Climb where the wind forgets warmth.',
  difficulty: 4,
  theme: 'frost',
  width: 5600,
  par: 120,
  music: { root: 48, mode: 'lydian', tempo: 98, perc: true },
  card: { top: '#3a5f8a', bottom: '#0d1424', glow: 'rgba(150, 220, 255, 0.4)' },
  spawn: { x: 110, y: 560 },
  solids: [
    ground(0, 560),
    ground(860, 1180),
    solid(1400, 430, 100, 22, 'float'),
    solid(1560, 350, 100, 22, 'float'),
    solid(1720, 270, 100, 22, 'float'),
    ground(1880, 2400, 300),
    solid(2300, 250, 110, 22, 'float'),
    solid(2760, 340, 100, 22, 'float'),
    ground(2700, 3250, 420),
    solid(2960, 330, 110, 22, 'float'),
    ground(3560, 4000),
    solid(3620, 450, 100, 22, 'float'),
    solid(3800, 450, 100, 22, 'float'),
    ground(4340, 5600, 460),
    solid(4640, 370, 110, 22, 'float'),
    solid(4840, 370, 110, 22, 'float'),
    solid(5120, 360, 120, 22, 'float'),
  ],
  movers: [
    { x: 620, y: 500, w: 120, h: 22, axis: 'y', dist: 110, speed: 1.2, phase: 0 },
    { x: 1240, y: 500, w: 120, h: 22, axis: 'y', dist: 115, speed: 1.25, phase: 0.5 },
    { x: 2420, y: 380, w: 120, h: 22, axis: 'x', dist: 90, speed: 1.05, phase: 0 },
    { x: 4070, y: 430, w: 120, h: 22, axis: 'y', dist: 110, speed: 1.3, phase: 1.4 },
  ],
  spikes: [
    spike(2020, 170, 300),
    spike(2870, 160, 420),
    spike(3680, 180, 560),
    spike(4720, 150, 460),
    spike(5000, 160, 460),
  ],
  enemies: [
    { type: 'bat', x: 700, y: 380, ampX: 100, ampY: 80, speed: 1.9 },
    { type: 'shade', x: 980, y: 560, min: 890, max: 1150, speed: 92 },
    { type: 'bat', x: 1300, y: 320, ampX: 80, ampY: 70, speed: 1.8 },
    { type: 'spitter', x: 2150, y: 300, cooldown: 1.8, range: 620 },
    { type: 'bat', x: 1850, y: 180, ampX: 110, ampY: 60, speed: 1.6 },
    { type: 'shade', x: 3130, y: 420, min: 3040, max: 3230, speed: 108 },
    { type: 'spitter', x: 3900, y: 560, cooldown: 1.7, range: 640 },
    { type: 'bat', x: 3370, y: 360, ampX: 120, ampY: 80, speed: 2.0 },
    { type: 'shade', elite: true, x: 4520, y: 460, min: 4380, max: 4680, speed: 142 },
    { type: 'spitter', x: 5300, y: 460, cooldown: 1.6, range: 620 },
    { type: 'bat', x: 4950, y: 250, ampX: 140, ampY: 70, speed: 1.9 },
  ],
  orbs: [
    ...row(240, 490, 3),
    ...arc(710, 520, 130, 100, 5),
    ...row(890, 500, 3),
    ...row(1260, 380, 4),
    ...row(1420, 390, 3),
    ...row(1580, 310, 3),
    ...row(1740, 230, 3),
    ...row(1920, 250, 4),
    ...arc(2150, 300, 125, 80, 5),
    ...row(2320, 205, 3),
    ...arc(2570, 340, 150, 95, 6),
    ...row(2780, 295, 3),
    ...row(2980, 285, 3),
    ...arc(3400, 420, 150, 85, 6),
    ...row(3640, 400, 3),
    ...row(3820, 400, 3),
    ...arc(4170, 430, 130, 105, 6),
    ...row(4400, 400, 4),
    ...row(4660, 320, 3),
    ...row(4860, 320, 3),
    ...row(5140, 310, 3),
    ...row(5380, 400, 4),
  ],
  hearts: [
    { x: 2450, y: 170 },
    { x: 5210, y: 280 },
  ],
  checkpoints: [
    { x: 1900, y: 300 },
    { x: 2730, y: 420 },
    { x: 3600, y: 560 },
    { x: 4380, y: 460 },
  ],
  goal: { x: 5450, y: 460 },
};

// ---------------------------------------------------------------- Level 5
const L5 = {
  id: 'veilheart',
  name: 'The Veilheart',
  tag: 'Where every spark is tested.',
  difficulty: 5,
  theme: 'cosmos',
  width: 6250,
  par: 135,
  music: { root: 41, mode: 'phrygian', tempo: 104, perc: true },
  card: { top: '#4a2a80', bottom: '#0d0718', glow: 'rgba(190, 140, 255, 0.5)' },
  spawn: { x: 110, y: 560 },
  solids: [
    ground(0, 520),
    solid(620, 480, 90, 22, 'float'),
    ground(840, 1300),
    solid(920, 460, 100, 22, 'float'),
    solid(1100, 420, 100, 22, 'float'),
    ground(1620, 2100),
    solid(1900, 440, 120, 280, 'stone'),
    solid(2040, 380, 120, 340, 'stone'),
    ground(2420, 3000, 420),
    solid(2520, 330, 110, 22, 'float'),
    solid(2740, 330, 110, 22, 'float'),
    ground(3300, 3700),
    solid(3330, 460, 100, 22, 'float'),
    solid(3520, 440, 100, 22, 'float'),
    ground(4000, 4500, 420),
    solid(4080, 330, 110, 22, 'float'),
    solid(4280, 330, 110, 22, 'float'),
    ground(4820, 6250),
    solid(4920, 460, 100, 22, 'float'),
    solid(5110, 440, 100, 22, 'float'),
  ],
  movers: [
    { x: 1320, y: 500, w: 110, h: 22, axis: 'x', dist: 100, speed: 1.2, phase: 0 },
    { x: 2140, y: 420, w: 110, h: 22, axis: 'y', dist: 110, speed: 1.3, phase: 0 },
    { x: 3020, y: 440, w: 110, h: 22, axis: 'x', dist: 110, speed: 1.3, phase: 1 },
    { x: 3740, y: 420, w: 110, h: 22, axis: 'y', dist: 115, speed: 1.35, phase: 0.5 },
    { x: 4530, y: 420, w: 110, h: 22, axis: 'x', dist: 105, speed: 1.4, phase: 2.2 },
  ],
  spikes: [
    spike(980, 170, 560),
    spike(1730, 100, 560),
    spike(2600, 190, 420),
    spike(3400, 170, 560),
    spike(4140, 190, 420),
    spike(4990, 170, 560),
  ],
  enemies: [
    { type: 'bat', x: 580, y: 400, ampX: 105, ampY: 70, speed: 2.0 },
    { type: 'shade', x: 1200, y: 560, min: 1120, max: 1270, speed: 104 },
    { type: 'spitter', x: 1840, y: 560, cooldown: 1.7, range: 600 },
    { type: 'bat', x: 1700, y: 360, ampX: 110, ampY: 70, speed: 1.9 },
    { type: 'shade', x: 2500, y: 420, min: 2430, max: 2560, speed: 112 },
    { type: 'bat', x: 2720, y: 220, ampX: 140, ampY: 70, speed: 2.0 },
    { type: 'spitter', x: 2900, y: 420, cooldown: 1.6, range: 640 },
    { type: 'shade', elite: true, x: 3500, y: 560, min: 3320, max: 3660, speed: 146 },
    { type: 'bat', x: 3140, y: 360, ampX: 120, ampY: 80, speed: 2.1 },
    { type: 'spitter', x: 4040, y: 420, cooldown: 1.6, range: 660 },
    { type: 'bat', x: 4300, y: 260, ampX: 130, ampY: 70, speed: 2.0 },
    { type: 'shade', x: 4420, y: 420, min: 4340, max: 4480, speed: 118 },
    { type: 'bat', x: 4740, y: 330, ampX: 120, ampY: 80, speed: 2.1 },
    { type: 'shade', elite: true, x: 5320, y: 560, min: 5200, max: 5560, speed: 152 },
    { type: 'spitter', x: 5720, y: 560, cooldown: 1.5, range: 680 },
    { type: 'bat', x: 5500, y: 320, ampX: 140, ampY: 70, speed: 2.0 },
  ],
  orbs: [
    ...row(200, 490, 4),
    ...arc(680, 520, 175, 110, 6),
    ...row(870, 500, 3),
    ...row(945, 415, 3),
    ...row(1125, 375, 3),
    ...arc(1465, 500, 150, 100, 6),
    ...row(1660, 500, 3),
    ...row(1930, 390, 3),
    ...row(2070, 330, 3),
    ...arc(2260, 420, 165, 110, 6),
    ...row(2450, 370, 3),
    ...row(2545, 285, 3),
    ...row(2765, 285, 3),
    ...arc(3150, 420, 165, 110, 6),
    ...row(3360, 410, 3),
    ...row(3550, 390, 3),
    ...arc(3860, 420, 155, 110, 6),
    ...row(4050, 380, 3),
    ...row(4105, 285, 3),
    ...row(4305, 285, 3),
    ...arc(4660, 420, 160, 105, 6),
    ...row(4860, 500, 4),
    ...row(4945, 410, 3),
    ...row(5135, 390, 3),
    ...row(5220, 500, 4),
    ...row(5700, 500, 5),
  ],
  hearts: [
    { x: 2360, y: 330 },
    { x: 3180, y: 330 },
    { x: 5940, y: 420 },
  ],
  checkpoints: [
    { x: 1650, y: 560 },
    { x: 2440, y: 420 },
    { x: 3320, y: 560 },
    { x: 4020, y: 420 },
    { x: 4840, y: 560 },
  ],
  goal: { x: 6080, y: 560 },
};

function finalize(level, index) {
  const est = level.orbs.length * 35 + level.enemies.length * 120;
  level.index = index;
  level.star2 = Math.round(est * 0.36);
  level.star3 = Math.round(est * 0.6);
  level.maxOrbs = level.orbs.length;
  level.hearts = level.hearts || [];
  return level;
}

export const LEVELS = [L1, L2, L3, L4, L5].map(finalize);

export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

export const MENU_MOOD = { root: 45, mode: 'dorian', tempo: 76, perc: true };
