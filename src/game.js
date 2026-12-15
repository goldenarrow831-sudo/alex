// Core gameplay engine: physics, collisions, enemies, hazards, pickups,
// checkpoints, scoring, camera, particles and state transitions.
import { LEVELS, WORLD_H } from './levels.js';
import { THEMES } from './render.js';

export const VIEW_W = 960;
export const VIEW_H = 540;

const GRAVITY = 2350;
const MAX_FALL = 1250;
const RUN_SPEED = 345;
const RUN_ACCEL = 2800;
const AIR_ACCEL = 2100;
const FRICTION = 3200;
const AIR_DRAG = 520;
const JUMP_V = 780;
const DOUBLE_JUMP_V = 690;
const DASH_SPEED = 840;
const DASH_TIME = 0.17;
const DASH_CD = 0.5;
const COYOTE = 0.1;
const JUMP_BUFFER = 0.13;
const MAX_HP = 3;
const P_W = 26;
const P_H = 40;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rnd = (a = 1) => Math.random() * a;

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function enemyBox(e) {
  if (e.type === 'bat') return { x: e.x - 15, y: e.y - 13, w: 30, h: 26 };
  if (e.type === 'spitter') return { x: e.x - 17, y: e.y - 54, w: 34, h: 54 };
  const s = e.elite ? 1.22 : 1;
  return { x: e.x - 17 * s, y: e.y - 46 * s, w: 34 * s, h: 46 * s };
}

export class Game {
  constructor(canvas, renderer, input, audio, opts = {}) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.input = input;
    this.audio = audio;
    this.onHud = opts.onHud || (() => {});
    this.onGameOver = opts.onGameOver || (() => {});
    this.onComplete = opts.onComplete || (() => {});
    this.settings = { shake: true, glow: true, fx: 1, ...(opts.settings || {}) };

    this.state = 'idle';
    this.levelIndex = 0;
    this.level = null;
    this.solids = [];
    this.projectiles = [];
    this.particles = [];
    this.time = 0;
    this.elapsed = 0;
    this.score = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.stats = { orbs: 0, enemies: 0, hearts: 0, dashes: 0, doubles: 0 };
    this.shakeT = 0;
    this.shakeMag = 0;
    this.shakeDur = 0.3;
    this.flash = { rgb: '255,200,130', a: 0 };
    this.cam = { x: 0, y: 0 };
    this.spawn = { x: 0, y: 0 };
    this.deadTimer = 0;
    this.winTimer = 0;
    this.result = null;
    this.hudSig = '';
    this.fxScale = 1;
    this.player = this.makePlayer(0, 0);
  }

  // ------------------------------------------------------------------ setup
  makePlayer(x, y) {
    return {
      x, y, w: P_W, h: P_H, vx: 0, vy: 0, facing: 1,
      onGround: false, groundMover: null, coyote: 0, jumpsLeft: 1, jumpBuf: 0, jumpCut: false,
      runPhase: 0, airTime: 0, dashTimer: 0, dashCd: 0, dashDir: 1,
      invuln: 0, hp: MAX_HP, squash: 1, blink: 0, blinkT: 0,
    };
  }

  applySettings(settings) {
    Object.assign(this.settings, settings);
    const fx = this.settings.fx;
    this.fxScale = Number.isFinite(fx) ? clamp(fx / 100, 0, 1.4) : 1;
    if (this.renderer) {
      this.renderer.glowEnabled = this.settings.glow !== false;
      this.renderer.quality = this.fxScale < 0.5 ? 0.5 : 1;
    }
  }

  startLevel(index) {
    const idx = clamp(index | 0, 0, LEVELS.length - 1);
    this.levelIndex = idx;
    const src = LEVELS[idx];
    this.level = {
      ...src,
      movers: src.movers.map((m) => ({ ...m, ox: m.x, oy: m.y, dx: 0, dy: 0 })),
      enemies: src.enemies.map((e, i) => ({
        ...e, seed: i, alive: true, x0: e.x, y0: e.y, phase: i * 1.13, dir: 1,
        charging: 0, charge: 0, face: 1, cd: ((e.cooldown || 2.2) * 0.55) + i * 0.3,
      })),
      orbs: src.orbs.map((o, i) => ({ ...o, phase: i * 0.63, got: false })),
      hearts: src.hearts.map((h, i) => ({ ...h, phase: i * 1.4, got: false })),
      checkpoints: src.checkpoints.map((c) => ({ ...c, active: false })),
      goal: { ...src.goal },
    };
    this.solids = this.level.solids.concat(this.level.movers);
    this.player = this.makePlayer(src.spawn.x - P_W / 2, src.spawn.y - P_H - 1);
    this.spawn = { x: this.player.x, y: this.player.y };
    this.projectiles = [];
    this.particles = [];
    this.elapsed = 0;
    this.score = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.stats = { orbs: 0, enemies: 0, hearts: 0, dashes: 0, doubles: 0 };
    this.result = null;
    this.shakeT = 0;
    this.flash.a = 0;
    this.hudSig = '';
    this.state = 'playing';
    this.input.enabled = true;
    this.input.releaseAll();
    this.applySettings(this.settings);
    this.snapCamera();
    this.audio.startMusic(src.music);
    this.emitHud();
  }

  restartLevel() {
    this.startLevel(this.levelIndex);
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.input.enabled = false;
    this.input.releaseAll();
    this.audio.stopMusic();
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.input.enabled = true;
    this.input.releaseAll();
    if (this.level) this.audio.startMusic(this.level.music);
  }

  stop() {
    this.state = 'idle';
    this.level = null;
    this.input.enabled = false;
    this.input.releaseAll();
    this.audio.stopMusic();
  }

  // --------------------------------------------------------------- main tick
  tick(dtRaw) {
    const dt = Math.min(0.05, Math.max(0, dtRaw || 0));
    switch (this.state) {
      case 'playing':
        this.time += dt;
        this.elapsed += dt;
        this.step(dt);
        break;
      case 'dying':
        this.time += dt;
        this.deadTimer -= dt;
        this.updateParticles(dt);
        this.updateFx(dt);
        if (this.deadTimer <= 0) {
          this.state = 'over';
          this.onGameOver(this.getStats());
        }
        break;
      case 'winning':
        this.time += dt;
        this.winTimer -= dt;
        this.updateParticles(dt);
        this.updateFx(dt);
        this.updateCamera(dt);
        if (this.winTimer <= 0) {
          this.state = 'complete';
          this.onComplete(this.result);
        }
        break;
      case 'over':
      case 'complete':
        this.time += dt;
        this.updateParticles(dt);
        this.updateFx(dt);
        break;
      default:
        break;
    }
    this.render();
  }

  // -------------------------------------------------------------------- step
  step(dt) {
    const lv = this.level;
    const p = this.player;
    const inp = this.input;

    this.updateFx(dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }

    // ---------------- movers (platforms) ----------------
    for (const m of lv.movers) {
      const ang = (m.speed || 0.8) * 1.9 * this.time + (m.phase || 0);
      const off = Math.sin(ang) * (m.dist || 80) * 0.5;
      const nx = m.axis === 'x' ? m.ox + off : m.ox;
      const ny = m.axis === 'y' ? m.oy + off : m.oy;
      m.dx = nx - m.x;
      m.dy = ny - m.y;
      m.x = nx;
      m.y = ny;
    }
    if (p.groundMover && p.onGround) {
      p.x += p.groundMover.dx;
      p.y += p.groundMover.dy;
    }

    // ---------------- timers ----------------
    p.invuln = Math.max(0, p.invuln - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.blinkT += dt;
    if (p.blinkT > 3.35) {
      p.blink = p.blinkT < 3.48 ? 1 : 0;
      if (p.blinkT > 3.48) p.blinkT = 0;
    } else p.blink = 0;

    if (inp.takeEdge('jump')) p.jumpBuf = JUMP_BUFFER;
    p.jumpBuf = Math.max(0, p.jumpBuf - dt);

    // ---------------- dash ----------------
    if (inp.takeEdge('dash') && p.dashCd <= 0 && p.dashTimer <= 0) {
      const moveDir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      p.dashDir = moveDir !== 0 ? moveDir : (Math.abs(p.vx) > 30 ? Math.sign(p.vx) : p.facing);
      p.facing = p.dashDir;
      p.dashTimer = DASH_TIME;
      p.dashCd = DASH_CD;
      p.vy = 0;
      p.airTime = 0;
      this.stats.dashes++;
      this.audio.sfx('dash');
      this.sparks(p.x + p.w / 2, p.y + p.h / 2, '255,205,140', 9, 1.6);
      this.shake(3, 0.12);
    }

    // ---------------- horizontal velocity ----------------
    if (p.dashTimer > 0) {
      p.vx = p.dashDir * DASH_SPEED;
      p.vy = 0;
      p.invuln = Math.max(p.invuln, 0.06);
    } else {
      const moveDir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      if (moveDir !== 0) {
        const accel = p.onGround ? RUN_ACCEL : AIR_ACCEL;
        p.vx += moveDir * accel * dt;
        if (p.vx > RUN_SPEED) p.vx = Math.max(RUN_SPEED, p.vx - accel * dt * 2);
        if (p.vx < -RUN_SPEED) p.vx = Math.min(-RUN_SPEED, p.vx + accel * dt * 2);
        p.facing = moveDir;
      } else {
        const dec = (p.onGround ? FRICTION : AIR_DRAG) * dt;
        if (Math.abs(p.vx) <= dec) p.vx = 0;
        else p.vx -= Math.sign(p.vx) * dec;
      }
      p.vy += GRAVITY * dt;
      if (p.vy > MAX_FALL) p.vy = MAX_FALL;
      if (p.jumpCut && !inp.jump && p.vy < -220) {
        p.vy *= 0.5;
        p.jumpCut = false;
      }
    }

    // ---------------- jumping ----------------
    if (p.jumpBuf > 0 && p.dashTimer <= 0) {
      if (p.onGround || p.coyote > 0) {
        p.vy = -JUMP_V;
        p.onGround = false;
        p.groundMover = null;
        p.coyote = 0;
        p.jumpBuf = 0;
        p.jumpCut = true;
        p.jumpsLeft = 1;
        p.squash = 1.16;
        this.audio.sfx('jump');
        this.dust(p.x + p.w / 2, p.y + p.h, 6);
      } else if (p.jumpsLeft > 0) {
        p.vy = -DOUBLE_JUMP_V;
        p.jumpBuf = 0;
        p.jumpCut = true;
        p.jumpsLeft -= 1;
        p.squash = 1.12;
        this.stats.doubles++;
        this.audio.sfx('doubleJump');
        this.ring(p.x + p.w / 2, p.y + p.h - 2, '255,205,140', 14, 26, 0.34);
        this.sparks(p.x + p.w / 2, p.y + p.h - 2, '255,214,150', 6, 1.2);
      }
    }

    // ---------------- X axis movement + collision ----------------
    const wasGround = p.onGround;
    p.x += p.vx * dt;
    for (const s of this.solids) {
      if (!overlap(p, s)) continue;
      if (p.vx > 0) p.x = s.x - p.w;
      else if (p.vx < 0) p.x = s.x + s.w;
      else {
        const leftPen = p.x + p.w - s.x;
        const rightPen = s.x + s.w - p.x;
        p.x = leftPen < rightPen ? s.x - p.w : s.x + s.w;
      }
      p.vx = 0;
      if (p.dashTimer > 0) p.dashTimer = 0.02;
    }
    if (p.x < 0) { p.x = 0; if (p.vx < 0) p.vx = 0; }
    if (p.x + p.w > lv.width) { p.x = lv.width - p.w; if (p.vx > 0) p.vx = 0; }

    // ---------------- Y axis movement + collision ----------------
    p.onGround = false;
    p.groundMover = null;
    const fallVel = p.vy;
    p.y += p.vy * dt;
    for (const s of this.solids) {
      if (!overlap(p, s)) continue;
      if (p.vy >= 0) {
        p.y = s.y - p.h;
        p.vy = 0;
        p.onGround = true;
        p.groundMover = s.kind === 'mover' || s.ox !== undefined ? s : null;
        p.jumpsLeft = 1;
        p.jumpCut = false;
      } else {
        p.y = s.y + s.h;
        p.vy = 0;
        p.jumpCut = false;
      }
    }
    if (p.onGround) {
      if (!wasGround && p.airTime > 0.1) {
        p.squash = 0.84;
        this.dust(p.x + p.w / 2, p.y + p.h, 5);
        if (fallVel > 360) this.audio.sfx('land');
      }
      p.airTime = 0;
      p.coyote = COYOTE;
    } else {
      p.airTime += dt;
      p.coyote = Math.max(0, p.coyote - dt);
    }
    p.squash += (1 - p.squash) * Math.min(1, dt * 11);

    // ---------------- animation phases ----------------
    if (p.onGround && Math.abs(p.vx) > 25) {
      p.runPhase += dt * (6.5 + Math.abs(p.vx) * 0.05);
    } else if (!p.onGround) {
      p.runPhase += dt * 2.5;
    } else {
      p.runPhase += dt * 1.5;
    }

    // ---------------- hazards ----------------
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;

    if (p.y > WORLD_H + 40) {
      this.pitFall();
      return;
    }

    for (const sp of lv.spikes) {
      if (p.invuln > 0) break;
      const r = { x: sp.x + 4, y: sp.y + 7, w: sp.w - 8, h: sp.h - 7 };
      if (overlap(p, r)) {
        this.hurt(1, pcx < sp.x + sp.w / 2 ? -1 : 1, 'spike');
        break;
      }
    }
    if (this.state !== 'playing') return;

    // ---------------- pickups ----------------
    for (const o of lv.orbs) {
      if (o.got) continue;
      const dx = o.x - pcx;
      const dy = o.y - pcy;
      if (dx * dx + dy * dy < 34 * 34) this.collectOrb(o);
    }
    for (const h of lv.hearts) {
      if (h.got) continue;
      const dx = h.x - pcx;
      const dy = h.y - pcy;
      if (dx * dx + dy * dy < 36 * 36) this.collectHeart(h);
    }
    for (const c of lv.checkpoints) {
      if (c.active) continue;
      const zone = { x: c.x - 26, y: c.y - 98, w: 52, h: 98 };
      if (overlap(p, zone)) this.activateCheckpoint(c);
    }

    // ---------------- enemies ----------------
    for (const e of lv.enemies) {
      if (!e.alive) continue;
      if (e.type === 'shade') {
        e.x += e.dir * (e.speed || 60) * dt;
        if (e.x <= e.min) { e.x = e.min; e.dir = 1; }
        if (e.x >= e.max) { e.x = e.max; e.dir = -1; }
        e.charge = 0;
      } else if (e.type === 'bat') {
        e.phase += dt * (e.speed || 1.2);
        e.x = e.x0 + Math.sin(e.phase) * (e.ampX || 100);
        e.y = e.y0 + Math.sin(e.phase * 1.7) * (e.ampY || 40);
        e.dir = Math.cos(e.phase) >= 0 ? 1 : -1;
        e.charge = 0;
      } else if (e.type === 'spitter') {
        e.cd -= dt;
        e.face = pcx >= e.x ? 1 : -1;
        if (e.cd <= 0 && e.charging <= 0) {
          const dx = pcx - e.x;
          const dy = pcy - (e.y - 36);
          if (Math.abs(dx) < (e.range || 520) && Math.abs(dy) < 320 && Math.hypot(dx, dy) > 70) {
            e.charging = 0.55;
            e.cd = (e.cooldown || 2.2) + 0.35;
          }
        }
        if (e.charging > 0) {
          e.charging -= dt;
          e.charge = clamp(1 - e.charging / 0.55, 0, 1);
          if (e.charging <= 0) {
            e.charging = 0;
            e.charge = 0;
            this.fireBolt(e, pcx - e.x, pcy - (e.y - 36));
          }
        }
      }

      const box = enemyBox(e);
      if (!overlap(p, box)) continue;
      if (p.dashTimer > 0) {
        this.killEnemy(e);
        continue;
      }
      if (p.invuln > 0) continue;
      const feet = p.y + p.h;
      const stomp = p.vy > 90 && feet < box.y + box.h * 0.62;
      if (stomp) {
        this.killEnemy(e);
        p.vy = -JUMP_V * 0.8;
        p.jumpCut = true;
        p.jumpsLeft = 1;
        p.onGround = false;
        p.groundMover = null;
        p.squash = 1.14;
        p.dashTimer = 0;
        continue;
      }
      this.hurt(1, pcx < e.x ? -1 : 1, 'foe');
      if (this.state !== 'playing') return;
    }

    // ---------------- enemy bolts ----------------
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const b = this.projectiles[i];
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.trailT -= dt;
      if (b.trailT <= 0) {
        b.trailT = 0.045;
        const life = 0.26;
        this.addParticle({
          type: 'spark', x: b.x, y: b.y, vx: -b.vx * 0.08 + rnd(30) - 15, vy: -b.vy * 0.08 + rnd(40) - 20,
          life, maxLife: life, size: 3.4, color: 'rgb(255,150,96)', rgb: '255,150,96', grav: 0,
        });
      }
      let dead = b.life <= 0 || b.x < 20 || b.x > lv.width - 20 || b.y < -40 || b.y > WORLD_H + 40;
      if (!dead && p.invuln <= 0 && overlap(p, { x: b.x - 6, y: b.y - 6, w: 12, h: 12 })) {
        this.hurt(1, Math.sign(b.vx) || 1, 'bolt');
        dead = true;
        if (this.state !== 'playing') { this.projectiles.splice(i, 1); return; }
      }
      if (!dead) {
        for (const s of this.solids) {
          if (b.x > s.x && b.x < s.x + s.w && b.y > s.y && b.y < s.y + s.h) { dead = true; break; }
        }
      }
      if (dead) {
        this.sparks(b.x, b.y, '255,150,100', 7, 1.7);
        this.projectiles.splice(i, 1);
      }
    }

    // ---------------- goal ----------------
    const g = lv.goal;
    if (overlap(p, { x: g.x - 44, y: g.y - 150, w: 88, h: 150 })) {
      this.complete();
      return;
    }

    // ---------------- particles, camera, hud ----------------
    this.updateParticles(dt);
    this.updateCamera(dt);
    this.emitHud();
  }

  // ------------------------------------------------------------------- damage
  hurt(n, dirX, source) {
    const p = this.player;
    if (this.state !== 'playing' || p.invuln > 0) return;
    p.hp -= n;
    p.invuln = 1.2;
    p.vx = dirX * 250;
    if (p.onGround) p.vy = -330;
    p.dashTimer = 0;
    p.groundMover = null;
    this.audio.sfx('hurt');
    this.shake(9, 0.3);
    this.flash = { rgb: '255,110,90', a: 0.24 };
    this.sparks(p.x + p.w / 2, p.y + p.h / 2, '255,130,100', 14, 2.6);
    this.floatText(p.x + p.w / 2, p.y - 8, source === 'spike' ? 'THORNS' : source === 'bolt' ? 'SHADE BOLT' : 'OUCH', '#ff9d8a');
    if (p.hp <= 0) {
      p.hp = 0;
      this.die();
    }
    this.hudSig = '';
    this.emitHud();
  }

  pitFall() {
    const p = this.player;
    if (this.state !== 'playing') return;
    p.hp -= 1;
    this.audio.sfx('hurt');
    this.shake(10, 0.35);
    this.flash = { rgb: '24,10,44', a: 0.42 };
    if (p.hp <= 0) {
      p.hp = 0;
      this.die();
      return;
    }
    p.x = this.spawn.x;
    p.y = this.spawn.y;
    p.vx = 0;
    p.vy = 0;
    p.invuln = 1.7;
    p.dashTimer = 0;
    p.dashCd = 0;
    p.jumpsLeft = 1;
    p.groundMover = null;
    this.snapCamera();
    this.ring(p.x + p.w / 2, p.y + p.h / 2, '255,200,130', 16, 64, 0.5);
    this.floatText(p.x + p.w / 2, p.y - 10, 'THE VEIL PULLED YOU BACK', '#ffc9a0');
    this.hudSig = '';
    this.emitHud();
  }

  die() {
    const p = this.player;
    this.state = 'dying';
    this.deadTimer = 1.05;
    this.input.enabled = false;
    this.input.releaseAll();
    this.audio.stopMusic();
    this.audio.sfx('gameover');
    this.shake(14, 0.5);
    this.flash = { rgb: '255,120,90', a: 0.42 };
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    this.sparks(cx, cy, '255,190,120', 44, 3.6);
    this.ring(cx, cy, '255,200,150', 22, 96, 0.6);
    this.ring(cx, cy, '255,140,100', 12, 62, 0.42);
  }

  complete() {
    if (this.state !== 'playing') return;
    const p = this.player;
    const lv = this.level;
    const timeBonus = Math.max(0, Math.round((lv.par - this.elapsed) * 12));
    const fullClear = this.stats.orbs >= lv.maxOrbs ? 250 : 0;
    this.score += timeBonus + fullClear;
    const stars = this.score >= lv.star3 ? 3 : this.score >= lv.star2 ? 2 : 1;
    this.result = {
      index: this.levelIndex,
      name: lv.name,
      score: this.score,
      stars,
      time: this.elapsed,
      par: lv.par,
      orbs: this.stats.orbs,
      maxOrbs: lv.maxOrbs,
      enemies: this.stats.enemies,
      totalEnemies: lv.enemies.length,
      hearts: p.hp,
      maxHearts: MAX_HP,
      timeBonus,
      fullClear,
      hasNext: this.levelIndex < LEVELS.length - 1,
    };
    this.state = 'winning';
    this.winTimer = 1.05;
    this.input.enabled = false;
    this.input.releaseAll();
    this.audio.stopMusic();
    this.audio.sfx('goal');
    const g = lv.goal;
    this.shake(6, 0.3);
    this.flash = { rgb: '255,225,170', a: 0.45 };
    this.ring(g.x, g.y - 64, '255,220,150', 28, 140, 0.85);
    this.ring(g.x, g.y - 64, '255,170,110', 14, 90, 0.6);
    for (let i = 0; i < 3; i++) {
      this.sparks(g.x + (rnd(60) - 30), g.y - 40 - rnd(70), i % 2 ? '255,210,130' : '255,150,100', 16, 3);
    }
    this.sparks(p.x + p.w / 2, p.y + p.h / 2, '255,220,160', 22, 2.6);
  }

  getStats() {
    const lv = this.level;
    return {
      score: this.score,
      time: this.elapsed,
      orbs: this.stats.orbs,
      maxOrbs: lv ? lv.maxOrbs : 0,
      enemies: this.stats.enemies,
      totalEnemies: lv ? lv.enemies.length : 0,
      index: this.levelIndex,
      name: lv ? lv.name : '',
    };
  }

  // ------------------------------------------------------------------ pickups
  collectOrb(o) {
    o.got = true;
    this.stats.orbs++;
    this.comboCount = this.comboTimer > 0 ? this.comboCount + 1 : 0;
    this.comboTimer = 1.6;
    const bonus = Math.min(this.comboCount, 8) * 5;
    const pts = 35 + bonus;
    this.score += pts;
    this.audio.sfx(this.comboCount > 0 ? 'combo' : 'collect');
    this.sparks(o.x, o.y, '255,196,110', 8, 1.9);
    this.ring(o.x, o.y, '255,210,130', 10, 20, 0.3);
    this.floatText(o.x, o.y - 18, `+${pts}`, '#ffe9b0');
    if (this.comboCount >= 2) this.floatText(o.x + 6, o.y - 38, `${this.comboCount + 1}x CHAIN`, '#ffd2f2');
    this.hudSig = '';
    this.emitHud();
  }

  collectHeart(h) {
    const p = this.player;
    h.got = true;
    p.hp = Math.min(MAX_HP, p.hp + 1);
    this.score += 80;
    this.stats.hearts++;
    this.audio.sfx('heart');
    this.sparks(h.x, h.y, '255,130,170', 12, 2.1);
    this.ring(h.x, h.y, '255,150,190', 12, 30, 0.4);
    this.floatText(h.x, h.y - 24, p.hp >= MAX_HP ? '+80' : '+1 LIFE', '#ffb0c8');
    this.hudSig = '';
    this.emitHud();
  }

  activateCheckpoint(c) {
    const p = this.player;
    c.active = true;
    this.spawn = { x: c.x - p.w / 2, y: c.y - p.h - 1 };
    this.score += 50;
    this.audio.sfx('checkpoint');
    this.ring(c.x, c.y - 60, '255,205,130', 14, 70, 0.65);
    this.ring(c.x, c.y - 60, '255,160,110', 8, 44, 0.45);
    this.sparks(c.x, c.y - 58, '255,200,120', 14, 2);
    this.floatText(c.x, c.y - 96, 'LANTERN LIT', '#ffe2a8');
    this.hudSig = '';
    this.emitHud();
  }

  killEnemy(e) {
    if (!e.alive) return;
    e.alive = false;
    const pts = e.elite ? 200 : 120;
    this.stats.enemies++;
    this.score += pts;
    this.audio.sfx('defeat');
    const cy = e.y - (e.type === 'bat' ? 10 : 24);
    const rgb = e.type === 'spitter' ? '214,120,220' : e.type === 'bat' ? '140,170,255' : '170,130,255';
    this.sparks(e.x, cy, rgb, e.elite ? 26 : 16, 2.6);
    this.ring(e.x, cy, '200,160,255', 10, 42, 0.4);
    this.floatText(e.x, cy - 26, `+${pts}`, '#d6c6ff');
    this.shake(e.elite ? 8 : 5, 0.2);
    this.hudSig = '';
    this.emitHud();
  }

  fireBolt(e, dx, dy) {
    const len = Math.hypot(dx, dy) || 1;
    const speed = 330;
    const nx = dx / len;
    const ny = dy / len;
    this.projectiles.push({
      x: e.x + nx * 20, y: e.y - 38 + ny * 16, vx: nx * speed, vy: ny * speed, life: 2.6, trailT: 0,
    });
    this.audio.sfx('fire');
    this.sparks(e.x + nx * 20, e.y - 38, '255,150,100', 6, 1.4);
  }

  // ------------------------------------------------------------------- camera
  snapCamera() {
    this.updateCamera(0, true);
  }

  updateCamera(dt, snap = false) {
    const p = this.player;
    const lv = this.level;
    if (!lv) return;
    const lookX = p.facing * 54 + clamp(p.vx * 0.1, -36, 36);
    const tx = clamp(p.x + p.w / 2 + lookX - VIEW_W / 2, 0, Math.max(0, lv.width - VIEW_W));
    const ty = clamp(p.y + p.h / 2 - VIEW_H / 2 - 34 + clamp(p.vy * 0.04, -26, 46), 0, Math.max(0, WORLD_H - VIEW_H));
    if (snap) {
      this.cam.x = tx;
      this.cam.y = ty;
      return;
    }
    this.cam.x += (tx - this.cam.x) * (1 - Math.exp(-dt * 6.5));
    this.cam.y += (ty - this.cam.y) * (1 - Math.exp(-dt * 5));
  }

  // ------------------------------------------------------------------- effects
  shake(mag, dur) {
    const current = this.shakeT > 0 ? this.shakeMag * (this.shakeT / this.shakeDur) : 0;
    if (mag >= current) {
      this.shakeMag = mag;
      this.shakeDur = dur;
      this.shakeT = dur;
    }
  }

  updateFx(dt) {
    this.shakeT = Math.max(0, this.shakeT - dt);
    if (this.flash.a > 0) this.flash.a = Math.max(0, this.flash.a - dt * 1.5);
  }

  addParticle(p) {
    if (this.particles.length >= 360) return;
    this.particles.push(p);
  }

  sparks(x, y, rgb, count, power = 2.2) {
    const n = Math.max(2, Math.round(count * clamp(this.fxScale, 0.35, 1.3)));
    for (let i = 0; i < n; i++) {
      const a = rnd(Math.PI * 2);
      const v = (0.35 + rnd(1)) * 100 * power;
      const life = 0.28 + rnd(0.32);
      this.addParticle({
        type: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30,
        life, maxLife: life, size: 1.8 + rnd(2.6), color: `rgb(${rgb})`, rgb, grav: 420,
      });
    }
  }

  dust(x, y, n = 5) {
    const count = Math.max(1, Math.round(n * clamp(this.fxScale, 0.3, 1.3)));
    for (let i = 0; i < count; i++) {
      const life = 0.28 + rnd(0.26);
      this.addParticle({
        type: 'dust', x: x + rnd(18) - 9, y: y - rnd(4), vx: (rnd(1) - 0.5) * 110, vy: -20 - rnd(50),
        life, maxLife: life, size: 3 + rnd(4.5), color: 'rgba(206,212,236,0.42)', grav: -30,
      });
    }
  }

  ring(x, y, color, size, grow, life) {
    this.addParticle({ type: 'ring', x, y, vx: 0, vy: 0, life, maxLife: life, size, grow, color: `rgb(${color})` });
  }

  floatText(x, y, text, color) {
    this.addParticle({ type: 'text', x, y, vx: 0, vy: -46, life: 0.95, maxLife: 0.95, size: 15, text, color, grav: -40 });
  }

  updateParticles(dt) {
    const list = this.particles;
    for (let i = list.length - 1; i >= 0; i--) {
      const pt = list[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        list[i] = list[list.length - 1];
        list.pop();
        continue;
      }
      if (pt.grav) pt.vy += pt.grav * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
  }

  // ------------------------------------------------------------------- HUD
  emitHud() {
    if (!this.level) return;
    const p = this.player;
    const sig = `${p.hp}|${this.score}|${this.stats.orbs}|${Math.floor(this.elapsed)}|${this.levelIndex}|${this.comboCount}`;
    if (sig === this.hudSig) return;
    this.hudSig = sig;
    this.onHud({
      hp: p.hp,
      maxHp: MAX_HP,
      score: this.score,
      orbs: this.stats.orbs,
      maxOrbs: this.level.maxOrbs,
      time: this.elapsed,
      index: this.levelIndex,
      level: this.level,
    });
  }

  // -------------------------------------------------------------------- render
  render() {
    const lv = this.level;
    if (!lv) return;
    const r = this.renderer;
    const ctx = r.ctx;
    const theme = THEMES[lv.theme] || THEMES.grove;
    const t = this.time;
    const p = this.player;

    let cx = this.cam.x;
    let cy = this.cam.y;
    if (this.shakeT > 0 && this.settings.shake !== false) {
      const k = this.shakeT / Math.max(0.001, this.shakeDur);
      cx += Math.sin(t * 97 + 1.3) * this.shakeMag * k;
      cy += Math.cos(t * 83) * this.shakeMag * k * 0.8;
    }
    const cam = { x: cx, y: cy };

    r.begin(theme);
    r.drawSky(theme, cam, t);
    r.drawLayers(theme, cam, t);
    r.drawAmbient(theme, cam, t);

    const vx0 = cam.x - 80;
    const vx1 = cam.x + VIEW_W + 80;
    const vy0 = cam.y - 100;
    const vy1 = cam.y + VIEW_H + 100;

    ctx.save();
    ctx.translate(-cam.x, -cam.y);

    for (const s of lv.solids) {
      if (s.x + s.w > vx0 && s.x < vx1 && s.y + s.h > vy0 && s.y < vy1) r.drawSolid(s, theme, t);
    }
    for (const m of lv.movers) {
      if (m.x + m.w > vx0 && m.x < vx1 && m.y + m.h > vy0 && m.y < vy1) r.drawMover(m, t, theme);
    }
    for (const sp of lv.spikes) {
      if (sp.x + sp.w > vx0 && sp.x < vx1) r.drawSpikes(sp, theme);
    }
    for (const c of lv.checkpoints) {
      if (c.x > vx0 && c.x < vx1) r.drawCheckpoint(c, t);
    }
    const g = lv.goal;
    if (g.x > vx0 && g.x < vx1) r.drawGoal(g, t, theme);
    for (const h of lv.hearts) {
      if (!h.got && h.x > vx0 && h.x < vx1) r.drawHeartPickup(h, t);
    }
    for (const o of lv.orbs) {
      if (!o.got && o.x > vx0 && o.x < vx1) r.drawOrb(o, t);
    }
    for (const e of lv.enemies) {
      if (e.alive && e.x > vx0 - 40 && e.x < vx1 + 40) r.drawEnemy(e, t);
    }
    for (const b of this.projectiles) r.drawProjectile(b, t);
    for (const pt of this.particles) r.drawParticle(pt);

    const showPlayer = this.state !== 'dying' || this.deadTimer > 0.55;
    if (showPlayer) r.drawPlayer(p, t);

    ctx.restore();

    r.drawForeground(theme, cam, t);
    if (this.state === 'paused') r.drawSceneDim(0.5);
    else if (this.state === 'over') r.drawSceneDim(0.58);
    else if (this.state === 'complete') r.drawSceneDim(0.42);
    if (this.flash.a > 0.01) r.drawFlash(this.flash.rgb, this.flash.a * 0.85);
    r.end(theme);
  }
}
