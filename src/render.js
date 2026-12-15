// Procedural art renderer: layered parallax backgrounds, lit world objects and
// fully animated characters drawn with canvas 2D paths (no image assets).

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export const THEMES = {
  grove: {
    back: '#070b1c',
    sky: ['#081027', '#16305c', '#2b656e'],
    starColor: 'rgba(214,236,255,1)',
    stars: 110,
    celestial: { rgb: '196,228,255', x: 0.74, y: 0.24, r: 62, core: '#ffffff', edge: '#b8d8ff', kind: 'moon' },
    rays: true,
    layers: [
      { kind: 'hills', color: '#16294c', base: 0.86, amp: 78, drift: 0.06, seed: 1 },
      { kind: 'hills', color: '#11203c', base: 0.95, amp: 52, drift: 0.12, seed: 4 },
      { kind: 'trees', color: '#0d1930', base: 0.99, drift: 0.22, seed: 2, h: 210, w: 60, spacing: 215, style: 'broad' },
      { kind: 'trees', color: '#070f1e', base: 1.04, drift: 0.34, seed: 7, h: 280, w: 74, spacing: 320, style: 'broad' },
    ],
    ambient: 'fireflies',
    accent: '125,226,195',
    fog: 'rgba(120, 210, 200, 0.05)',
    solid: {
      top: '#2f7f68', edge: '#8af0c8', bodyA: '#22415f', bodyB: '#0b1424',
      pebble: 'rgba(255,255,255,0.045)', trim: 'rgba(140,240,200,0.35)',
    },
    decor: 'mushroom',
    dangerRgb: '120,240,190',
    vignette: 'rgba(2, 7, 20, 0.78)',
  },
  ember: {
    back: '#140809',
    sky: ['#240b12', '#5a1c1f', '#c2562f'],
    starColor: 'rgba(255,220,190,1)',
    stars: 40,
    celestial: { rgb: '255,140,70', x: 0.68, y: 0.52, r: 96, core: '#ffe6a8', edge: '#ff7a3c', kind: 'sun' },
    rays: true,
    layers: [
      { kind: 'peaks', color: '#3b1a1e', base: 0.82, amp: 150, drift: 0.05, seed: 3, step: 210 },
      { kind: 'mesas', color: '#2a1218', base: 0.93, drift: 0.1, seed: 5, h: 130, spacing: 320 },
      { kind: 'mesas', color: '#180b10', base: 1.02, drift: 0.2, seed: 9, h: 200, spacing: 420 },
    ],
    ambient: 'embers',
    accent: '255,150,80',
    fog: 'rgba(255, 130, 70, 0.06)',
    solid: {
      top: '#8a3f33', edge: '#ffb078', bodyA: '#4a2329', bodyB: '#1a0c11',
      pebble: 'rgba(255,180,120,0.06)', trim: 'rgba(255,150,90,0.35)',
    },
    decor: 'crystal',
    dangerRgb: '255,140,80',
    vignette: 'rgba(16, 3, 6, 0.78)',
  },
  crypt: {
    back: '#040d0b',
    sky: ['#04100d', '#0b2a22', '#1c5145'],
    starColor: 'rgba(180,255,220,1)',
    stars: 50,
    celestial: { rgb: '110,240,190', x: 0.5, y: 0.22, r: 70, core: '#eafff6', edge: '#56c9a4', kind: 'moon' },
    layers: [
      { kind: 'spires', color: '#0d2a25', base: 0.95, drift: 0.08, seed: 2, h: 230, spacing: 290 },
      { kind: 'spires', color: '#071a17', base: 1.03, drift: 0.18, seed: 6, h: 300, spacing: 390 },
    ],
    ambient: 'spores',
    accent: '120,240,180',
    fog: 'rgba(100, 230, 180, 0.055)',
    solid: {
      top: '#2e6b58', edge: '#7bf0c2', bodyA: '#274139', bodyB: '#0a1613',
      pebble: 'rgba(160,255,210,0.05)', trim: 'rgba(120,240,180,0.32)',
    },
    decor: 'fern',
    dangerRgb: '120,240,180',
    vignette: 'rgba(1, 9, 7, 0.82)',
  },
  frost: {
    back: '#060c18',
    sky: ['#0a1730', '#1d3b64', '#7fb2d9'],
    starColor: 'rgba(230,245,255,1)',
    stars: 120,
    celestial: { rgb: '190,230,255', x: 0.3, y: 0.2, r: 54, core: '#ffffff', edge: '#c8e6ff', kind: 'moon' },
    aurora: true,
    layers: [
      { kind: 'peaks', color: '#27476b', base: 0.84, amp: 190, drift: 0.05, seed: 4, step: 230, cap: '#dff2ff' },
      { kind: 'peaks', color: '#1a3150', base: 0.95, amp: 155, drift: 0.11, seed: 8, step: 190, cap: '#c9e6fb' },
      { kind: 'peaks', color: '#0d1a2c', base: 1.04, amp: 130, drift: 0.2, seed: 12, step: 260, cap: '#a9d2f0' },
    ],
    ambient: 'snow',
    accent: '150,220,255',
    fog: 'rgba(190, 225, 255, 0.06)',
    solid: {
      top: '#dff3ff', edge: '#ffffff', bodyA: '#3f6790', bodyB: '#101d33',
      pebble: 'rgba(255,255,255,0.06)', trim: 'rgba(190,230,255,0.45)',
    },
    decor: 'ice',
    dangerRgb: '150,220,255',
    vignette: 'rgba(3, 9, 20, 0.76)',
  },
  cosmos: {
    back: '#080314',
    sky: ['#0b0522', '#2a1147', '#5b2a86'],
    starColor: 'rgba(240,220,255,1)',
    stars: 170,
    celestial: { rgb: '190,140,255', x: 0.62, y: 0.26, r: 104, core: '#ffe9ff', edge: '#7a3fd6', kind: 'nebula' },
    nebula: true,
    layers: [
      { kind: 'islands', color: '#241547', base: 0.72, drift: 0.08, seed: 3, h: 70, spacing: 320 },
      { kind: 'islands', color: '#180e33', base: 0.95, drift: 0.18, seed: 6, h: 100, spacing: 430 },
      { kind: 'islands', color: '#0d0721', base: 1.1, drift: 0.28, seed: 10, h: 140, spacing: 520 },
    ],
    ambient: 'motes',
    accent: '190,140,255',
    fog: 'rgba(180, 130, 255, 0.06)',
    solid: {
      top: '#7a4ec2', edge: '#d9b0ff', bodyA: '#3a2563', bodyB: '#0d0620',
      pebble: 'rgba(220,180,255,0.07)', trim: 'rgba(190,140,255,0.4)',
    },
    decor: 'rune',
    dangerRgb: '200,140,255',
    vignette: 'rgba(6, 2, 16, 0.8)',
  },
};

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.vw = 960;
    this.vh = 540;
    this.scale = 1;
    this.ox = 0;
    this.oy = 0;
    this.dpr = 1;
    this.cw = 0;
    this.ch = 0;
    this.quality = 1;
    this.glowEnabled = true;
    this.glows = new Map();
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, window.innerWidth);
    const ch = Math.max(1, window.innerHeight);
    this.dpr = dpr;
    this.cw = cw;
    this.ch = ch;
    this.canvas.width = Math.round(cw * dpr);
    this.canvas.height = Math.round(ch * dpr);
    this.canvas.style.width = cw + 'px';
    this.canvas.style.height = ch + 'px';
    const s = Math.min(cw / this.vw, ch / this.vh);
    this.scale = s;
    this.ox = (cw - this.vw * s) / 2;
    this.oy = (ch - this.vh * s) / 2;
  }

  glowSprite(rgb) {
    let c = this.glows.get(rgb);
    if (!c) {
      c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, `rgba(${rgb},0.95)`);
      grad.addColorStop(0.25, `rgba(${rgb},0.5)`);
      grad.addColorStop(0.55, `rgba(${rgb},0.16)`);
      grad.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
      this.glows.set(rgb, c);
    }
    return c;
  }

  drawGlow(x, y, r, rgb, alpha = 1) {
    if (!this.glowEnabled || alpha <= 0.01 || !rgb || typeof rgb !== 'string') return;
    const ctx = this.ctx;
    const op = ctx.globalCompositeOperation;
    const pa = ctx.globalAlpha;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.drawImage(this.glowSprite(rgb), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = pa;
    ctx.globalCompositeOperation = op;
  }

  begin(theme) {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = theme.back;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.save();
    ctx.translate(this.ox * this.dpr, this.oy * this.dpr);
    ctx.scale(this.scale * this.dpr, this.scale * this.dpr);
    ctx.beginPath();
    ctx.rect(-1, -1, this.vw + 2, this.vh + 2);
    ctx.clip();
  }

  end(theme) {
    const ctx = this.ctx;
    if (theme) {
      const vg = ctx.createRadialGradient(this.vw / 2, this.vh / 2, this.vh * 0.32, this.vw / 2, this.vh / 2, this.vw * 0.78);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, theme.vignette);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, this.vw, this.vh);
    }
    ctx.restore();
  }

  // ------------------------------------------------------------ background
  drawSky(theme, cam, t) {
    const ctx = this.ctx;
    const w = this.vw;
    const h = this.vh;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, theme.sky[0]);
    g.addColorStop(0.55, theme.sky[1]);
    g.addColorStop(1, theme.sky[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const vy = cam.y * 0.08;

    if (theme.nebula) {
      const t1 = t * 0.02;
      this.drawGlow(w * 0.28 + Math.sin(t1) * 30 - cam.x * 0.01, h * 0.3, 300, '120,70,220', 0.35);
      this.drawGlow(w * 0.78 + Math.cos(t1 * 1.3) * 24 - cam.x * 0.015, h * 0.5, 260, '60,130,220', 0.28);
    }

    if (theme.stars > 0) {
      const count = Math.round(theme.stars * (0.55 + this.quality * 0.45));
      ctx.fillStyle = theme.starColor || '#fff';
      for (let i = 0; i < count; i++) {
        const sx = hash(i * 3.17) * w;
        const rawY = hash(i * 7.71 + 2) * h * 0.8 - vy * (0.5 + hash(i + 9));
        const sy = ((rawY % (h * 0.85)) + h * 0.85) % (h * 0.85);
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + hash(i * 1.9) * 1.8) + i));
        const r = 0.5 + hash(i * 5.53) * 1.5;
        ctx.globalAlpha = tw * 0.9;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    if (theme.aurora) {
      const ctx2 = this.ctx;
      ctx2.save();
      ctx2.globalCompositeOperation = 'lighter';
      for (let b = 0; b < 3; b++) {
        const grad = ctx2.createLinearGradient(0, h * 0.1, 0, h * 0.5);
        grad.addColorStop(0, b % 2 ? 'rgba(120,255,210,0)' : 'rgba(150,190,255,0)');
        grad.addColorStop(0.5, b % 2 ? 'rgba(110,240,200,0.12)' : 'rgba(140,170,255,0.13)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx2.fillStyle = grad;
        ctx2.beginPath();
        ctx2.moveTo(0, h * 0.1);
        for (let x = 0; x <= w; x += 30) {
          const yy = h * (0.16 + b * 0.07) + Math.sin(x * 0.006 + t * 0.25 + b * 1.7) * 42 + Math.sin(x * 0.013 - t * 0.18 + b) * 18;
          ctx2.lineTo(x, yy);
        }
        ctx2.lineTo(w, h * 0.55);
        ctx2.lineTo(0, h * 0.55);
        ctx2.closePath();
        ctx2.fill();
      }
      ctx2.restore();
    }

    const cel = theme.celestial;
    if (cel) {
      const cx = cel.x * w - cam.x * 0.018;
      const cy = cel.y * h - vy * 0.7;
      this.drawGlow(cx, cy, cel.r * 3.4, cel.rgb, cel.kind === 'nebula' ? 0.55 : 0.72);
      const cg = ctx.createRadialGradient(cx - cel.r * 0.3, cy - cel.r * 0.32, cel.r * 0.1, cx, cy, cel.r);
      cg.addColorStop(0, cel.core);
      cg.addColorStop(1, cel.edge);
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx, cy, cel.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (cel.kind === 'moon') {
        ctx.fillStyle = 'rgba(20, 32, 60, 0.16)';
        ctx.beginPath();
        ctx.arc(cx - cel.r * 0.28, cy - cel.r * 0.2, cel.r * 0.2, 0, Math.PI * 2);
        ctx.arc(cx + cel.r * 0.3, cy + cel.r * 0.25, cel.r * 0.15, 0, Math.PI * 2);
        ctx.arc(cx + cel.r * 0.05, cy - cel.r * 0.45, cel.r * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (theme.rays) {
      const ctx2 = this.ctx;
      ctx2.save();
      ctx2.globalCompositeOperation = 'lighter';
      const rx = cel ? cel.x * w : w * 0.5;
      for (let i = 0; i < 5; i++) {
        const sway = Math.sin(t * 0.25 + i * 1.3) * 40;
        const topX = rx + (i - 2) * 90 + sway;
        const width = 50 + i * 12;
        const grad = ctx2.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, `rgba(${theme.accent}, 0.1)`);
        grad.addColorStop(1, `rgba(${theme.accent}, 0)`);
        ctx2.fillStyle = grad;
        ctx2.beginPath();
        ctx2.moveTo(topX - width * 0.3, 0);
        ctx2.lineTo(topX + width * 0.3, 0);
        ctx2.lineTo(topX + width * 2.2, h);
        ctx2.lineTo(topX - width * 0.9, h);
        ctx2.closePath();
        ctx2.fill();
      }
      ctx2.restore();
    }
  }

  drawLayers(theme, cam, t) {
    for (let i = 0; i < theme.layers.length; i++) {
      this.drawLayer(theme.layers[i], theme, cam, t);
    }
    // low-lying fog band
    const ctx = this.ctx;
    const fg = ctx.createLinearGradient(0, this.vh * 0.62, 0, this.vh);
    fg.addColorStop(0, 'rgba(0,0,0,0)');
    fg.addColorStop(1, theme.fog);
    ctx.fillStyle = fg;
    ctx.fillRect(0, this.vh * 0.62, this.vw, this.vh * 0.38);
  }

  drawLayer(layer, theme, cam, t) {
    const ctx = this.ctx;
    const w = this.vw;
    const h = this.vh;
    const shift = cam.x * layer.drift;
    const baseY = h * layer.base - cam.y * layer.drift * 0.55;
    ctx.save();
    ctx.fillStyle = layer.color;

    if (layer.kind === 'hills' || layer.kind === 'dunes') {
      ctx.beginPath();
      ctx.moveTo(-10, h + 10);
      for (let x = -10; x <= w + 10; x += 18) {
        const wx = x + shift;
        const yv =
          Math.sin(wx * 0.0031 + layer.seed * 2.3) * 0.6 + Math.sin(wx * 0.0074 + layer.seed * 5.1) * 0.4;
        ctx.lineTo(x, baseY - layer.amp * yv);
      }
      ctx.lineTo(w + 10, h + 10);
      ctx.closePath();
      ctx.fill();
    } else if (layer.kind === 'peaks') {
      const step = layer.step || 190;
      const start = Math.floor(shift / step) - 1;
      const end = Math.ceil((shift + w) / step) + 1;
      for (let i = start; i <= end; i++) {
        const px = i * step - shift + hash(i * 1.7 + layer.seed) * step * 0.4;
        const peakH = layer.amp * (0.55 + hash(i * 3.3 + layer.seed) * 0.85);
        const halfW = step * (0.55 + hash(i * 5.1 + layer.seed) * 0.35);
        ctx.beginPath();
        ctx.moveTo(px - halfW, baseY + 12);
        ctx.lineTo(px - halfW * 0.34, baseY - peakH * 0.52);
        ctx.lineTo(px - halfW * 0.08, baseY - peakH * 0.86);
        ctx.lineTo(px, baseY - peakH);
        ctx.lineTo(px + halfW * 0.3, baseY - peakH * 0.6);
        ctx.lineTo(px + halfW, baseY + 12);
        ctx.closePath();
        ctx.fill();
        if (layer.cap) {
          ctx.save();
          ctx.fillStyle = layer.cap;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.moveTo(px, baseY - peakH);
          ctx.lineTo(px + halfW * 0.3, baseY - peakH * 0.6);
          ctx.lineTo(px + halfW * 0.16, baseY - peakH * 0.68);
          ctx.lineTo(px + halfW * 0.05, baseY - peakH * 0.55);
          ctx.lineTo(px - halfW * 0.1, baseY - peakH * 0.66);
          ctx.lineTo(px - halfW * 0.34, baseY - peakH * 0.52);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    } else if (layer.kind === 'trees') {
      const spacing = layer.spacing || 230;
      const start = Math.floor(shift / spacing) - 1;
      const end = Math.ceil((shift + w) / spacing) + 1;
      for (let i = start; i <= end; i++) {
        const px = i * spacing - shift + hash(i * 3.7 + layer.seed) * spacing * 0.45;
        const th = (layer.h || 200) * (0.65 + hash(i * 9.1 + layer.seed) * 0.6);
        const sway = Math.sin(t * 0.6 + i * 1.4) * 2.5;
        ctx.fillRect(px - 5, baseY - th * 0.5, 10, th * 0.5 + 20);
        if (layer.style === 'conifer') {
          for (let k = 0; k < 4; k++) {
            const ky = baseY - th * (0.28 + k * 0.2);
            const kw = (layer.w || 62) * (1 - k * 0.18);
            ctx.beginPath();
            ctx.moveTo(px + sway * (k + 1) * 0.35, ky - th * 0.36);
            ctx.lineTo(px + kw, ky);
            ctx.lineTo(px - kw, ky);
            ctx.closePath();
            ctx.fill();
          }
        } else {
          const cy = baseY - th * 0.78;
          const cr = (layer.w || 54) * 0.62;
          ctx.beginPath();
          ctx.arc(px + sway * 0.5, cy, cr, 0, Math.PI * 2);
          ctx.arc(px - cr * 0.85, cy + cr * 0.45, cr * 0.78, 0, Math.PI * 2);
          ctx.arc(px + cr * 0.9, cy + cr * 0.4, cr * 0.72, 0, Math.PI * 2);
          ctx.arc(px, cy - cr * 0.6, cr * 0.72, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (layer.kind === 'spires') {
      const spacing = layer.spacing || 300;
      const start = Math.floor(shift / spacing) - 1;
      const end = Math.ceil((shift + w) / spacing) + 1;
      for (let i = start; i <= end; i++) {
        const px = i * spacing - shift + hash(i * 2.9 + layer.seed) * spacing * 0.4;
        const ph = (layer.h || 240) * (0.6 + hash(i * 6.3 + layer.seed) * 0.7);
        const pw = 34 + hash(i * 4.1 + layer.seed) * 26;
        ctx.beginPath();
        ctx.moveTo(px - pw * 0.5, baseY + 20);
        ctx.lineTo(px - pw * 0.42, baseY - ph * 0.86);
        ctx.quadraticCurveTo(px - pw * 0.6, baseY - ph, px - pw * 0.2, baseY - ph);
        ctx.quadraticCurveTo(px + pw * 0.3, baseY - ph * 0.98, px + pw * 0.44, baseY - ph * 0.84);
        ctx.lineTo(px + pw * 0.5, baseY + 20);
        ctx.closePath();
        ctx.fill();
        // hanging roots
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = 3;
        for (let k = 0; k < 3; k++) {
          const rx = px - pw * 0.5 + k * pw * 0.5;
          ctx.beginPath();
          ctx.moveTo(rx, baseY - ph * 0.92);
          ctx.quadraticCurveTo(rx + 8, baseY - ph * 0.78 + Math.sin(t * 0.8 + i + k) * 4, rx - 4, baseY - ph * 0.66);
          ctx.stroke();
        }
      }
    } else if (layer.kind === 'mesas') {
      const spacing = layer.spacing || 360;
      const start = Math.floor(shift / spacing) - 1;
      const end = Math.ceil((shift + w) / spacing) + 1;
      for (let i = start; i <= end; i++) {
        const px = i * spacing - shift + hash(i * 4.3 + layer.seed) * spacing * 0.4;
        const mh = (layer.h || 150) * (0.6 + hash(i * 7.7 + layer.seed) * 0.7);
        const mw = 70 + hash(i * 2.1 + layer.seed) * 80;
        ctx.beginPath();
        ctx.moveTo(px - mw, baseY + 20);
        ctx.lineTo(px - mw * 0.72, baseY - mh * 0.55);
        ctx.lineTo(px - mw * 0.55, baseY - mh);
        ctx.lineTo(px + mw * 0.5, baseY - mh);
        ctx.lineTo(px + mw * 0.7, baseY - mh * 0.52);
        ctx.lineTo(px + mw, baseY + 20);
        ctx.closePath();
        ctx.fill();
      }
    } else if (layer.kind === 'islands') {
      const spacing = layer.spacing || 420;
      const start = Math.floor(shift / spacing) - 1;
      const end = Math.ceil((shift + w) / spacing) + 1;
      for (let i = start; i <= end; i++) {
        const px = i * spacing - shift + hash(i * 3.9 + layer.seed) * spacing * 0.3;
        const iw = 70 + hash(i * 5.3 + layer.seed) * 70;
        const ih = (layer.h || 90) * (0.6 + hash(i * 8.1 + layer.seed) * 0.6);
        const bobY = Math.sin(t * 0.5 + i * 1.7) * 6;
        const py = baseY - hash(i * 2.7 + layer.seed) * h * 0.24 + bobY;
        ctx.beginPath();
        ctx.moveTo(px - iw, py);
        ctx.quadraticCurveTo(px - iw * 0.6, py - 12, px - iw * 0.2, py - 8);
        ctx.quadraticCurveTo(px + iw * 0.35, py - 10, px + iw, py);
        ctx.quadraticCurveTo(px + iw * 0.6, py + ih * 0.55, px + iw * 0.12, py + ih);
        ctx.quadraticCurveTo(px - iw * 0.35, py + ih * 0.6, px - iw, py);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(210,170,255,0.22)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(px - iw * 0.95, py - 3);
        ctx.quadraticCurveTo(px, py - 12, px + iw * 0.95, py - 3);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  drawAmbient(theme, cam, t) {
    const ctx = this.ctx;
    const w = this.vw;
    const h = this.vh;
    const q = 0.35 + this.quality * 0.65;

    if (theme.ambient === 'fireflies') {
      const n = Math.round(26 * q);
      for (let i = 0; i < n; i++) {
        const bx = hash(i * 2.7) * (w + 120) - 60 - cam.x * 0.35;
        const x = ((bx % (w + 120)) + w + 120) % (w + 120) - 60;
        const y = (hash(i * 6.1) * h * 0.78 + Math.sin(t * (0.5 + hash(i) * 0.9) + i) * 26) - cam.y * 0.2;
        const a = 0.35 + 0.65 * Math.abs(Math.sin(t * (1.1 + hash(i * 3.3)) + i * 2.1));
        this.drawGlow(x, y, 12, '170,255,200', a * 0.8);
        ctx.fillStyle = `rgba(230,255,230,${a})`;
        ctx.beginPath();
        ctx.arc(x, y, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme.ambient === 'embers') {
      const n = Math.round(42 * q);
      for (let i = 0; i < n; i++) {
        const speed = 22 + hash(i * 4.7) * 46;
        const bx = hash(i * 2.3) * (w + 80) - 40;
        const x = bx + Math.sin(t * 1.4 + i) * 20;
        const raw = hash(i * 8.9) * h + t * speed;
        const y = h + 20 - (raw % (h + 60));
        const a = 0.4 + 0.5 * Math.sin(t * 3 + i * 1.9) ** 2;
        this.drawGlow(x, y, 10, '255,150,80', a * 0.8);
        ctx.fillStyle = `rgba(255,220,160,${a})`;
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme.ambient === 'spores') {
      const n = Math.round(34 * q);
      for (let i = 0; i < n; i++) {
        const x = ((hash(i * 3.3) * (w + 60) + Math.sin(t * 0.4 + i) * 24 - cam.x * 0.25) % (w + 60) + w + 60) % (w + 60) - 30;
        const raw = hash(i * 5.9) * h + t * (8 + hash(i) * 14);
        const y = (raw % (h + 40) + h + 40) % (h + 40) - 20;
        const a = 0.25 + 0.5 * Math.abs(Math.sin(t * 0.8 + i * 1.3));
        this.drawGlow(x, y, 11, '130,255,190', a * 0.7);
        ctx.fillStyle = `rgba(210,255,225,${a})`;
        ctx.beginPath();
        ctx.arc(x, y, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme.ambient === 'snow') {
      const n = Math.round(80 * q);
      for (let i = 0; i < n; i++) {
        const speed = 26 + hash(i * 4.1) * 58;
        const x = ((hash(i * 2.9) * (w + 40) + Math.sin(t * (0.8 + hash(i)) + i) * 30) % (w + 40) + w + 40) % (w + 40) - 20;
        const raw = hash(i * 7.3) * h + t * speed;
        const y = (raw % (h + 30) + h + 30) % (h + 30) - 15;
        const r = 1 + hash(i * 5.7) * 2.4;
        ctx.fillStyle = `rgba(235,248,255,${0.35 + hash(i * 3.1) * 0.5})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme.ambient === 'motes') {
      const n = Math.round(48 * q);
      for (let i = 0; i < n; i++) {
        const x = ((hash(i * 3.7) * (w + 80) - cam.x * 0.3 + Math.sin(t * 0.3 + i) * 18) % (w + 80) + w + 80) % (w + 80) - 40;
        const y = hash(i * 6.7) * h * 0.85 - cam.y * 0.15 + Math.cos(t * 0.4 + i * 2) * 16;
        const a = 0.3 + 0.6 * Math.abs(Math.sin(t * (0.9 + hash(i * 2.2)) + i));
        this.drawGlow(x, y, 10, '200,150,255', a * 0.7);
        ctx.fillStyle = `rgba(245,230,255,${a})`;
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // ------------------------------------------------------------ world pieces
  drawSolid(s, theme, t) {
    const ctx = this.ctx;
    const st = theme.solid;
    if (s.kind === 'ground') {
      const g = ctx.createLinearGradient(0, s.y, 0, s.y + Math.min(s.h, 300));
      g.addColorStop(0, st.bodyA);
      g.addColorStop(1, st.bodyB);
      ctx.fillStyle = g;
      ctx.fillRect(s.x, s.y, s.w, s.h);

      // soil speckles
      ctx.fillStyle = st.pebble;
      const step = 46;
      for (let x = s.x + 16; x < s.x + s.w - 8; x += step) {
        for (let k = 0; k < 2; k++) {
          const px = x + hash(x * 0.13 + k) * 24;
          const py = s.y + 34 + hash(x * 0.7 + k * 2.1) * 130;
          if (py < s.y + s.h - 10) {
            ctx.beginPath();
            ctx.ellipse(px, py, 3 + hash(x + k) * 4, 2 + hash(x + k * 3) * 2, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // shadow under the cap
      const sg = ctx.createLinearGradient(0, s.y + 10, 0, s.y + 30);
      sg.addColorStop(0, 'rgba(0,0,0,0.35)');
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(s.x, s.y + 10, s.w, 20);

      // grassy / mossy cap
      ctx.fillStyle = st.top;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y + 2);
      ctx.lineTo(s.x + s.w, s.y + 2);
      ctx.lineTo(s.x + s.w, s.y + 11);
      for (let x = s.x + s.w; x >= s.x; x -= 12) {
        ctx.lineTo(x, s.y + 11 + hash(x * 0.31) * 8);
      }
      ctx.lineTo(s.x, s.y + 11);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = st.edge;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y + 1.5);
      ctx.lineTo(s.x + s.w, s.y + 1.5);
      ctx.stroke();

      this.drawTopDecor(s, theme, t);
    } else if (s.kind === 'float') {
      const r = 8;
      ctx.beginPath();
      ctx.moveTo(s.x + r, s.y);
      ctx.lineTo(s.x + s.w - r, s.y);
      ctx.quadraticCurveTo(s.x + s.w, s.y, s.x + s.w, s.y + 4);
      ctx.lineTo(s.x + s.w - 3, s.y + s.h);
      ctx.quadraticCurveTo(s.x + s.w * 0.72, s.y + s.h + 10, s.x + s.w * 0.5, s.y + s.h + 3);
      ctx.quadraticCurveTo(s.x + s.w * 0.26, s.y + s.h + 10, s.x + 3, s.y + s.h);
      ctx.lineTo(s.x, s.y + 4);
      ctx.quadraticCurveTo(s.x, s.y, s.x + r, s.y);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, s.y, 0, s.y + s.h + 6);
      g.addColorStop(0, st.bodyA);
      g.addColorStop(1, st.bodyB);
      ctx.fillStyle = g;
      ctx.fill();

      // top cap
      ctx.strokeStyle = st.top;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(s.x + 6, s.y + 2.5);
      ctx.lineTo(s.x + s.w - 6, s.y + 2.5);
      ctx.stroke();
      ctx.strokeStyle = st.edge;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(s.x + 7, s.y + 0.8);
      ctx.lineTo(s.x + s.w - 7, s.y + 0.8);
      ctx.stroke();

      // glowing rune
      const pulse = 0.55 + 0.45 * Math.sin(t * 2.4 + s.x * 0.01);
      const mx = s.x + s.w / 2;
      const my = s.y + s.h * 0.55;
      this.drawGlow(mx, my, 26, theme.accent, 0.3 * pulse);
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = `rgba(${theme.accent},${0.55 + 0.35 * pulse})`;
      ctx.fillRect(-3.4, -3.4, 6.8, 6.8);
      ctx.restore();

      // hanging vines
      ctx.strokeStyle = st.top;
      ctx.lineWidth = 2;
      for (let k = 0; k < 2; k++) {
        const vx = s.x + s.w * (0.26 + k * 0.46);
        const len = 14 + hash(s.x * 0.17 + k) * 18;
        ctx.beginPath();
        ctx.moveTo(vx, s.y + s.h);
        ctx.quadraticCurveTo(vx + Math.sin(t * 1.4 + k + s.x) * 5, s.y + s.h + len * 0.6, vx - 2, s.y + s.h + len);
        ctx.stroke();
      }
    } else {
      // stone pillar / block
      const g = ctx.createLinearGradient(0, s.y, 0, s.y + Math.min(s.h, 320));
      g.addColorStop(0, st.bodyA);
      g.addColorStop(1, st.bodyB);
      ctx.fillStyle = g;
      ctx.fillRect(s.x, s.y, s.w, s.h);

      // brick seams
      ctx.strokeStyle = 'rgba(0,0,0,0.28)';
      ctx.lineWidth = 1.5;
      for (let y = s.y + 46; y < s.y + s.h; y += 46) {
        ctx.beginPath();
        ctx.moveTo(s.x + 2, y);
        ctx.lineTo(s.x + s.w - 2, y);
        ctx.stroke();
      }
      for (let y = s.y + 23; y < s.y + s.h; y += 46) {
        for (let x = s.x + 30; x < s.x + s.w - 10; x += 60) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + 22);
          ctx.stroke();
        }
      }
      // edge lighting
      const eg = ctx.createLinearGradient(s.x, 0, s.x + s.w, 0);
      eg.addColorStop(0, 'rgba(255,255,255,0.1)');
      eg.addColorStop(0.5, 'rgba(255,255,255,0)');
      eg.addColorStop(1, 'rgba(0,0,0,0.32)');
      ctx.fillStyle = eg;
      ctx.fillRect(s.x, s.y, s.w, s.h);

      // mossy cap
      ctx.fillStyle = st.top;
      ctx.beginPath();
      ctx.moveTo(s.x - 2, s.y + 3);
      ctx.lineTo(s.x + s.w + 2, s.y + 3);
      ctx.lineTo(s.x + s.w + 2, s.y + 10);
      for (let x = s.x + s.w + 2; x >= s.x - 2; x -= 10) {
        ctx.lineTo(x, s.y + 10 + hash(x * 0.27) * 7);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = st.edge;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x - 1, s.y + 1.5);
      ctx.lineTo(s.x + s.w + 1, s.y + 1.5);
      ctx.stroke();
      this.drawTopDecor(s, theme, t);
    }
  }

  drawTopDecor(s, theme, t) {
    const ctx = this.ctx;
    const kind = theme.decor;
    const startX = Math.max(s.x + 30, Math.floor((s.x + 30) / 170) * 170 + 40);
    for (let x = startX; x < s.x + s.w - 24; x += 170) {
      const seed = hash(x * 0.71);
      const px = x + seed * 40;
      const py = s.y + 2;
      if (kind === 'mushroom') {
        const h = 10 + seed * 12;
        const glowA = 0.4 + 0.4 * Math.abs(Math.sin(t * 1.6 + x));
        ctx.strokeStyle = '#cfd8e6';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + 1, py - h);
        ctx.stroke();
        ctx.fillStyle = '#6fe6c0';
        ctx.beginPath();
        ctx.ellipse(px + 1, py - h, 9, 5.5, 0, Math.PI, Math.PI * 2);
        ctx.fill();
        this.drawGlow(px + 1, py - h, 24, '120,240,200', glowA * 0.6);
      } else if (kind === 'crystal') {
        const h = 12 + seed * 14;
        const g = ctx.createLinearGradient(px, py, px, py - h);
        g.addColorStop(0, 'rgba(120,50,40,0.9)');
        g.addColorStop(1, '#ffc08a');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(px - 5, py);
        ctx.lineTo(px - 3, py - h * 0.7);
        ctx.lineTo(px + 1, py - h);
        ctx.lineTo(px + 5, py - h * 0.6);
        ctx.lineTo(px + 6, py);
        ctx.closePath();
        ctx.fill();
        this.drawGlow(px, py - h * 0.5, 22, '255,150,80', 0.4 + 0.3 * Math.abs(Math.sin(t * 2 + x)));
      } else if (kind === 'fern') {
        const sway = Math.sin(t * 1.2 + x * 0.02) * 4;
        ctx.strokeStyle = '#3f8f6f';
        ctx.lineWidth = 2.4;
        for (let k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.quadraticCurveTo(px + k * 8 + sway, py - 14 - Math.abs(k) * -3, px + k * 16 + sway, py - 22 + Math.abs(k) * 5);
          ctx.stroke();
        }
        this.drawGlow(px + sway, py - 16, 18, '130,255,190', 0.34 + 0.2 * Math.sin(t * 1.8 + x));
      } else if (kind === 'ice') {
        const h = 12 + seed * 16;
        ctx.fillStyle = 'rgba(200,235,255,0.85)';
        ctx.beginPath();
        ctx.moveTo(px - 6, py);
        ctx.lineTo(px - 2, py - h * 0.75);
        ctx.lineTo(px + 2, py - h);
        ctx.lineTo(px + 7, py - h * 0.5);
        ctx.lineTo(px + 5, py);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 1;
        ctx.stroke();
        this.drawGlow(px, py - h * 0.4, 20, '190,230,255', 0.45);
      } else if (kind === 'rune') {
        const pulse = 0.5 + 0.5 * Math.sin(t * 2 + x * 0.03);
        ctx.fillStyle = `rgba(${theme.accent},${0.5 + 0.4 * pulse})`;
        ctx.save();
        ctx.translate(px, py - 14);
        ctx.rotate(Math.sin(t + x) * 0.3);
        ctx.fillRect(-4, -10, 8, 20);
        ctx.fillStyle = 'rgba(255,240,255,0.85)';
        ctx.fillRect(-1.5, -7, 3, 14);
        ctx.restore();
        this.drawGlow(px, py - 14, 26, theme.accent, 0.4 * pulse + 0.2);
      }
    }
  }

  drawMover(m, t, theme) {
    const ctx = this.ctx;
    const st = theme.solid;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.4 + m.phase);
    this.drawGlow(m.x + m.w / 2, m.y + m.h / 2, m.w * 0.72, theme.accent, 0.28 + 0.16 * pulse);
    ctx.save();
    ctx.translate(m.x + m.w / 2, m.y + m.h / 2);
    roundRect(ctx, -m.w / 2, -m.h / 2, m.w, m.h, 8);
    const g = ctx.createLinearGradient(0, -m.h / 2, 0, m.h / 2);
    g.addColorStop(0, st.bodyA);
    g.addColorStop(1, st.bodyB);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = `rgba(${theme.accent},${0.55 + 0.3 * pulse})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    // deck cap
    ctx.strokeStyle = st.top;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-m.w / 2 + 8, -m.h / 2 + 2);
    ctx.lineTo(m.w / 2 - 8, -m.h / 2 + 2);
    ctx.stroke();
    // hover thrusters
    for (const sx of [-m.w * 0.3, m.w * 0.3]) {
      const len = m.h * 0.5 + 6 + pulse * 5;
      const tg = ctx.createLinearGradient(0, m.h / 2, 0, m.h / 2 + len);
      tg.addColorStop(0, `rgba(${theme.accent},0.55)`);
      tg.addColorStop(1, `rgba(${theme.accent},0)`);
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(sx - 7, m.h / 2);
      ctx.lineTo(sx + 7, m.h / 2);
      ctx.lineTo(sx + 2, m.h / 2 + len);
      ctx.lineTo(sx - 2, m.h / 2 + len);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawSpikes(sp, theme) {
    const ctx = this.ctx;
    const n = Math.max(2, Math.round(sp.w / 15));
    const step = sp.w / n;
    ctx.fillStyle = '#150f22';
    ctx.fillRect(sp.x, sp.y + sp.h - 5, sp.w, 5);
    for (let i = 0; i < n; i++) {
      const x0 = sp.x + i * step;
      const g = ctx.createLinearGradient(x0, sp.y + sp.h, x0, sp.y);
      g.addColorStop(0, '#231a33');
      g.addColorStop(0.6, '#6e5f8c');
      g.addColorStop(1, '#f0e2ff');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x0 + 1, sp.y + sp.h);
      ctx.quadraticCurveTo(x0 + step * 0.3, sp.y + sp.h * 0.45, x0 + step * 0.5, sp.y);
      ctx.quadraticCurveTo(x0 + step * 0.74, sp.y + sp.h * 0.5, x0 + step - 1, sp.y + sp.h);
      ctx.closePath();
      ctx.fill();
    }
    this.drawGlow(sp.x + sp.w / 2, sp.y + sp.h * 0.5, sp.w * 0.65, theme.dangerRgb, 0.22);
  }

  drawOrb(o, t) {
    const ctx = this.ctx;
    const time = t + o.phase;
    const bob = Math.sin(time * 3.1) * 3;
    const x = o.x;
    const y = o.y + bob;
    const pulse = 0.85 + Math.sin(time * 5.2) * 0.15;
    this.drawGlow(x, y, 22 * pulse, '255,175,85', 0.8);
    const g = ctx.createRadialGradient(x - 1, y - 2.5, 1, x, y, 9.5);
    g.addColorStop(0, '#fffdf0');
    g.addColorStop(0.45, '#ffd071');
    g.addColorStop(1, '#ff8a3c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y - 10 - Math.sin(time * 7) * 1.4);
    ctx.bezierCurveTo(x + 7.5, y - 3, x + 6.5, y + 6.5, x, y + 7.5);
    ctx.bezierCurveTo(x - 6.5, y + 6.5, x - 7.5, y - 3, x, y - 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,242,0.92)';
    ctx.beginPath();
    ctx.arc(x - 1.4, y - 1, 2.2, 0, Math.PI * 2);
    ctx.fill();
    const a = time * 2.5;
    ctx.fillStyle = 'rgba(255,236,190,0.9)';
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 11, y + Math.sin(a) * 5.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  drawHeartPickup(h, t) {
    const ctx = this.ctx;
    const bob = Math.sin(t * 2.6 + h.phase) * 4;
    const x = h.x;
    const y = h.y + bob;
    this.drawGlow(x, y, 32, '255,100,140', 0.7);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 1.8 + h.phase) * 0.2);
    const g = ctx.createLinearGradient(0, -12, 0, 11);
    g.addColorStop(0, '#ffd9e2');
    g.addColorStop(0.45, '#ff7a9a');
    g.addColorStop(1, '#b92650');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.bezierCurveTo(-15, -1, -10, -13, 0, -5.5);
    ctx.bezierCurveTo(10, -13, 15, -1, 0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,238,244,0.8)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.ellipse(-3.6, -4.4, 2.4, 1.6, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawCheckpoint(c, t) {
    const ctx = this.ctx;
    const x = c.x;
    const y = c.y;
    // post
    ctx.fillStyle = '#241c36';
    ctx.fillRect(x - 3, y - 64, 6, 64);
    ctx.fillStyle = '#3a2c52';
    roundRect(ctx, x - 11, y - 7, 22, 7, 3);
    ctx.fill();
    ctx.strokeStyle = '#3a2c52';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y - 62);
    ctx.lineTo(x + 17, y - 68);
    ctx.stroke();
    const lx = x + 17;
    const ly = y - 58 + Math.sin(t * 2 + c.x) * 1.5;
    ctx.strokeStyle = '#8a6a3c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(lx, y - 68);
    ctx.lineTo(lx, ly - 8);
    ctx.stroke();
    if (c.active) {
      const fl = 0.85 + 0.15 * Math.sin(t * 6 + c.x);
      this.drawGlow(lx, ly, 78, '255,190,100', 0.8 * fl);
      // flame
      ctx.fillStyle = '#ffd47a';
      ctx.beginPath();
      ctx.moveTo(lx, ly - 9 - Math.sin(t * 9) * 1.5);
      ctx.bezierCurveTo(lx + 6, ly - 3, lx + 5, ly + 5, lx, ly + 6);
      ctx.bezierCurveTo(lx - 5, ly + 5, lx - 6, ly - 3, lx, ly - 9);
      ctx.fill();
      ctx.fillStyle = '#fffbe8';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 2.6, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      // light beam
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const bg = ctx.createLinearGradient(0, ly - 120, 0, ly);
      bg.addColorStop(0, 'rgba(255,190,110,0)');
      bg.addColorStop(1, 'rgba(255,190,110,0.14)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(lx - 10, ly);
      ctx.lineTo(lx + 10, ly);
      ctx.lineTo(lx + 42, ly - 130);
      ctx.lineTo(lx - 42, ly - 130);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      this.drawGlow(lx, ly, 20, '140,160,200', 0.35);
      ctx.fillStyle = '#55506e';
      roundRect(ctx, lx - 6, ly - 8, 12, 16, 3);
      ctx.fill();
    }
    if (c.active) {
      ctx.fillStyle = '#ffe3a8';
      roundRect(ctx, lx - 6, ly - 8, 12, 16, 3);
      ctx.fill();
      ctx.strokeStyle = '#8a6a3c';
      ctx.lineWidth = 1.8;
      roundRect(ctx, lx - 6, ly - 8, 12, 16, 3);
      ctx.stroke();
      ctx.fillStyle = '#8a6a3c';
      ctx.fillRect(lx - 5, ly - 10, 10, 3);
    } else {
      ctx.strokeStyle = '#8a6a3c';
      ctx.lineWidth = 1.8;
      roundRect(ctx, lx - 6, ly - 8, 12, 16, 3);
      ctx.stroke();
    }
  }

  drawGoal(g, t, theme) {
    const ctx = this.ctx;
    const x = g.x;
    const y = g.y;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
    this.drawGlow(x, y - 70, 150, theme.accent, 0.35 + 0.15 * pulse);
    // floor disc
    ctx.fillStyle = 'rgba(24, 18, 44, 0.9)';
    ctx.beginPath();
    ctx.ellipse(x, y, 48, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(${theme.accent},0.7)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, 48, 12, 0, 0, Math.PI * 2);
    ctx.stroke();

    // light pillar
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pg = ctx.createLinearGradient(0, y - 190, 0, y);
    pg.addColorStop(0, `rgba(${theme.accent},0)`);
    pg.addColorStop(0.6, `rgba(${theme.accent},${0.14 + 0.06 * pulse})`);
    pg.addColorStop(1, `rgba(${theme.accent},0.3)`);
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(x - 30, y);
    ctx.lineTo(x + 30, y);
    ctx.lineTo(x + 16, y - 190);
    ctx.lineTo(x - 16, y - 190);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // portal rings
    ctx.save();
    ctx.translate(x, y - 76);
    for (let i = 0; i < 3; i++) {
      const rad = 30 + i * 8;
      const rot = t * (0.6 + i * 0.4) * (i % 2 ? -1 : 1);
      ctx.save();
      ctx.rotate(rot);
      ctx.strokeStyle = `rgba(${theme.accent},${0.75 - i * 0.18})`;
      ctx.lineWidth = 3 - i * 0.6;
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        const a0 = (k * Math.PI * 2) / 3;
        ctx.moveTo(Math.cos(a0) * rad, Math.sin(a0) * rad * 1.15);
        ctx.arc(0, 0, rad, a0, a0 + 1.5, false);
      }
      ctx.stroke();
      ctx.restore();
    }
    const core = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    core.addColorStop(0, '#fffdf4');
    core.addColorStop(0.45, `rgba(${theme.accent},0.85)`);
    core.addColorStop(1, 'rgba(20,10,40,0.9)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // floating motes
    for (let i = 0; i < 5; i++) {
      const a = t * 1.4 + i * 1.26;
      const rx = Math.cos(a) * 44;
      const ry = y - 76 + Math.sin(a * 1.3) * 40;
      this.drawGlow(x + rx, ry, 12, theme.accent, 0.8);
    }
  }

  drawEnemy(e, t) {
    const ctx = this.ctx;
    if (e.type === 'shade') {
      const elite = !!e.elite;
      const s = elite ? 1.22 : 1;
      const cx = e.x;
      const by = e.y;
      const wob = Math.sin(t * 4 + e.seed * 6) * 2;
      const bob = Math.abs(Math.sin(t * 5 + e.seed * 3)) * 3;
      const dir = e.dir || 1;
      ctx.save();
      ctx.translate(cx, by);
      ctx.scale(s, s);
      // shadow tendrils
      ctx.fillStyle = 'rgba(10, 6, 22, 0.55)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 4; i++) {
        const tx = -13 + i * 9;
        const len = 12 + Math.sin(t * 6 + i + e.seed * 4) * 5;
        ctx.strokeStyle = 'rgba(22, 12, 44, 0.85)';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, -6);
        ctx.quadraticCurveTo(tx + Math.sin(t * 5 + i) * 4, -len * 0.4, tx - dir * 3, len * 0.4);
        ctx.stroke();
      }
      // body
      const bodyG = ctx.createRadialGradient(-4, -26, 2, 0, -18, 24);
      bodyG.addColorStop(0, elite ? '#4b2360' : '#33255c');
      bodyG.addColorStop(1, elite ? '#180a26' : '#100b22');
      ctx.fillStyle = bodyG;
      ctx.beginPath();
      ctx.moveTo(-16, -8);
      ctx.bezierCurveTo(-20, -24, -12, -36 + bob * 0.3, -2 + wob, -38);
      ctx.bezierCurveTo(10 + wob, -38, 19, -26, 16, -8);
      ctx.bezierCurveTo(10, -2, -10, -2, -16, -8);
      ctx.closePath();
      ctx.fill();
      // horns
      ctx.fillStyle = '#0d0a1c';
      ctx.beginPath();
      ctx.moveTo(-11, -32);
      ctx.quadraticCurveTo(-19, -44, -15, -48);
      ctx.quadraticCurveTo(-8, -42, -5, -34);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(11, -32);
      ctx.quadraticCurveTo(19, -44, 15, -48);
      ctx.quadraticCurveTo(8, -42, 5, -34);
      ctx.closePath();
      ctx.fill();
      // mask
      ctx.fillStyle = elite ? '#ffe9f6' : '#ece4d8';
      ctx.beginPath();
      ctx.ellipse(dir * 2, -23, 10.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(dir * 2, -20, 9, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // eyes
      const eyeRgb = elite ? '255,90,140' : '255,110,80';
      const eyePulse = 0.7 + 0.3 * Math.sin(t * 8 + e.seed * 5);
      this.drawGlow(dir * 2 - 4, -25, 16, eyeRgb, 0.75 * eyePulse);
      this.drawGlow(dir * 2 + 5, -25, 16, eyeRgb, 0.75 * eyePulse);
      ctx.fillStyle = `rgb(${eyeRgb})`;
      ctx.beginPath();
      ctx.ellipse(dir * 2 - 4.5, -25, 2.6, 3.2, 0.25, 0, Math.PI * 2);
      ctx.ellipse(dir * 2 + 5.5, -25, 2.6, 3.2, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(dir * 2 - 5.2, -26, 1, 0, Math.PI * 2);
      ctx.arc(dir * 2 + 4.8, -26, 1, 0, Math.PI * 2);
      ctx.fill();
      // aura for elites
      if (elite) this.drawGlow(0, -20, 52, '255,80,140', 0.35 + 0.15 * Math.sin(t * 4));
      ctx.restore();
    } else if (e.type === 'bat') {
      const cx = e.x;
      const cy = e.y;
      const flap = Math.sin(t * 16 + e.seed * 4);
      const dir = e.dir || 1;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(dir, 1);
      // wings
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        const lift = flap * 12;
        const wg = ctx.createLinearGradient(0, 0, 26, 0);
        wg.addColorStop(0, '#4a2a66');
        wg.addColorStop(1, '#1d1036');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.moveTo(4, -2);
        ctx.quadraticCurveTo(16, -10 - lift * 0.5, 30, -4 - lift);
        ctx.quadraticCurveTo(22, -1 - lift * 0.5, 20, 5 - lift * 0.7);
        ctx.quadraticCurveTo(14, 2 - lift * 0.4, 11, 8 - lift * 0.3);
        ctx.quadraticCurveTo(8, 4, 4, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      // body
      const bg = ctx.createRadialGradient(-3, -5, 1, 0, 0, 13);
      bg.addColorStop(0, '#6a4a94');
      bg.addColorStop(1, '#1d1036');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9.5, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // ears
      ctx.fillStyle = '#1d1036';
      ctx.beginPath();
      ctx.moveTo(-6, -6);
      ctx.lineTo(-8, -14);
      ctx.lineTo(-1, -8);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(4, -7);
      ctx.lineTo(7, -14);
      ctx.lineTo(9, -5);
      ctx.closePath();
      ctx.fill();
      // eyes
      this.drawGlow(2, -1, 12, '255,120,90', 0.7);
      ctx.fillStyle = '#ff9a6a';
      ctx.beginPath();
      ctx.arc(-1.5, -1, 1.8, 0, Math.PI * 2);
      ctx.arc(4, -1, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (e.type === 'spitter') {
      const cx = e.x;
      const by = e.y;
      const sway = Math.sin(t * 2.2 + e.seed * 5) * 0.12;
      const charge = e.charge || 0;
      ctx.save();
      ctx.translate(cx, by);
      // leaves
      ctx.fillStyle = '#254a3a';
      for (let k = -1; k <= 1; k += 2) {
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.quadraticCurveTo(k * 14, -8, k * 20, 0);
        ctx.quadraticCurveTo(k * 10, 2, 0, 0);
        ctx.closePath();
        ctx.fill();
      }
      // stem
      ctx.strokeStyle = '#2f6350';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(sway * 26, -18, sway * 34, -34);
      ctx.stroke();
      // bulb head
      ctx.save();
      ctx.translate(sway * 34, -40);
      ctx.rotate(sway * 0.9);
      const hg = ctx.createRadialGradient(-4, -5, 2, 0, 0, 18);
      hg.addColorStop(0, '#7fe8c4');
      hg.addColorStop(0.6, '#2f7f68');
      hg.addColorStop(1, '#102a24');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      // petals
      ctx.fillStyle = '#1d4a3e';
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI * 0.9 + k * 0.45;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 14, -Math.sin(a) * 10 - 3, 7, 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      // maw
      const mawR = 5 + charge * 4;
      const mawGlow = 0.5 + charge * 0.5;
      this.drawGlow(0, 0, 26 + charge * 16, '255,120,90', mawGlow * 0.8);
      ctx.fillStyle = '#140a18';
      ctx.beginPath();
      ctx.ellipse(0, 0, mawR + 2, mawR + 1, 0, 0, Math.PI * 2);
      ctx.fill();
      const mg = ctx.createRadialGradient(0, 0, 0.5, 0, 0, mawR + 1);
      mg.addColorStop(0, '#fff3d0');
      mg.addColorStop(0.5, '#ff9d6a');
      mg.addColorStop(1, '#c2382e');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.ellipse(0, 0, mawR, mawR * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.restore();
    }
  }

  drawProjectile(p, t) {
    const ctx = this.ctx;
    this.drawGlow(p.x, p.y, 24, '255,110,85', 0.85);
    // tail
    const ang = Math.atan2(p.vy, p.vx);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(ang);
    const tg = ctx.createLinearGradient(-22, 0, 6, 0);
    tg.addColorStop(0, 'rgba(255,110,80,0)');
    tg.addColorStop(1, 'rgba(255,170,110,0.7)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(0, -4.5);
    ctx.lineTo(-24, 0);
    ctx.lineTo(0, 4.5);
    ctx.closePath();
    ctx.fill();
    const g = ctx.createRadialGradient(-1, -1.5, 1, 0, 0, 8);
    g.addColorStop(0, '#fff5df');
    g.addColorStop(0.5, '#ff9c62');
    g.addColorStop(1, '#c2382e');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawPlayer(p, t) {
    const ctx = this.ctx;
    const cx = p.x + p.w / 2;
    const by = p.y + p.h;
    const flip = p.facing >= 0 ? 1 : -1;
    const speed = Math.abs(p.vx);
    const moving = speed > 25 && p.onGround;
    const dashing = p.dashTimer > 0;
    const bob = moving ? -Math.abs(Math.sin(p.runPhase)) * 2.2 : Math.sin(t * 2.2) * 1.4;
    const sq = p.squash || 1;
    const trail = clamp(speed * 0.03, 0, 9);
    const wave = Math.sin(t * 9 + p.runPhase) * 3;

    ctx.save();
    ctx.translate(cx, by);
    ctx.scale(flip, 1);

    // dash after-image
    if (dashing) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 1; i <= 3; i++) {
        const off = i * 14 * -1;
        const a = 0.22 - i * 0.05;
        ctx.fillStyle = `rgba(255,200,130,${a})`;
        ctx.beginPath();
        ctx.ellipse(off, -26, 12 - i * 2, 20 - i * 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.scale(1 / sq, sq);
    ctx.translate(0, bob);

    // ---- scarf trail
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sg = ctx.createLinearGradient(0, -36, -52 - trail, -24);
    sg.addColorStop(0, 'rgba(255,200,120,0.8)');
    sg.addColorStop(0.55, 'rgba(255,130,80,0.45)');
    sg.addColorStop(1, 'rgba(255,110,70,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(1, -37);
    ctx.bezierCurveTo(-16, -43 + wave * 0.5, -34 - trail, -35 - wave, -50 - trail, -25 + wave);
    ctx.bezierCurveTo(-34 - trail, -23 + wave, -16, -29, 0, -30);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // ---- legs
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    let f1x;
    let f1y;
    let f2x;
    let f2y;
    if (p.onGround) {
      const ph = p.runPhase;
      const amp = moving ? 9 : 0;
      f1x = Math.sin(ph) * amp;
      f1y = -Math.max(0, Math.cos(ph)) * 6 * (moving ? 1 : 0) - 1;
      f2x = Math.sin(ph + Math.PI) * amp;
      f2y = -Math.max(0, Math.cos(ph + Math.PI)) * 6 * (moving ? 1 : 0) - 1;
    } else {
      f1x = 6;
      f1y = -8;
      f2x = -6;
      f2y = -4;
    }
    const drawLeg = (lx, ly) => {
      ctx.strokeStyle = '#241b3e';
      ctx.beginPath();
      ctx.moveTo(lx * 0.3, -13);
      ctx.quadraticCurveTo(lx * 0.9, -10 + ly * 0.4, lx, ly - 3);
      ctx.stroke();
      ctx.fillStyle = '#3f3266';
      ctx.beginPath();
      ctx.ellipse(lx + 1.5, ly - 2, 4.4, 2.7, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawLeg(f2x, f2y);
    drawLeg(f1x, f1y);

    // ---- cloak
    const hem = -8;
    const cg = ctx.createLinearGradient(0, -44, 0, -2);
    cg.addColorStop(0, '#41346f');
    cg.addColorStop(0.55, '#2b2152');
    cg.addColorStop(1, '#161031');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.bezierCurveTo(11, -40, 15, -28, 14 - trail * 0.35, hem + 2);
    ctx.bezierCurveTo(8 - trail * 0.5, 0, -8 - trail * 0.6, 0, -14 - trail * 0.5, hem + 2);
    ctx.bezierCurveTo(-15, -28, -11, -40, 0, -42);
    ctx.closePath();
    ctx.fill();
    // rim light
    ctx.strokeStyle = 'rgba(255,190,110,0.5)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(5, -41);
    ctx.bezierCurveTo(12, -38, 15, -27, 14 - trail * 0.35, hem + 2);
    ctx.stroke();
    // hem trim
    ctx.strokeStyle = 'rgba(255,205,140,0.42)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-13 - trail * 0.5, hem + 1.5);
    ctx.quadraticCurveTo(0, -2, 13 - trail * 0.35, hem + 1.5);
    ctx.stroke();

    // ---- back arm
    ctx.strokeStyle = '#241b3e';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(-4, -33);
    ctx.lineTo(-9 + Math.sin(p.runPhase) * 2, -23);
    ctx.stroke();

    // ---- chest core
    this.drawGlow(-1, -26, 26 + Math.sin(t * 4) * 2, '255,175,90', 0.7);
    ctx.fillStyle = 'rgba(255,226,160,0.9)';
    ctx.save();
    ctx.translate(0.5, -26);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();

    // ---- hood
    const hg = ctx.createRadialGradient(-3, -50, 2, 0, -42, 17);
    hg.addColorStop(0, '#54448c');
    hg.addColorStop(1, '#241c48');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-2, -56);
    ctx.bezierCurveTo(9, -56, 13, -48, 11, -39);
    ctx.bezierCurveTo(6, -32, -8, -33, -11, -40);
    ctx.bezierCurveTo(-13, -48, -9, -55, -2, -56);
    ctx.closePath();
    ctx.fill();
    // hood tail
    ctx.beginPath();
    ctx.moveTo(-4, -55);
    ctx.quadraticCurveTo(-16 - trail * 0.6, -59 - wave, -23 - trail, -46 + wave * 0.8);
    ctx.quadraticCurveTo(-12, -46, -6, -47);
    ctx.closePath();
    ctx.fill();
    // hood rim
    ctx.strokeStyle = 'rgba(255,190,110,0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(2, -55.5);
    ctx.bezierCurveTo(9.5, -54, 12.5, -47, 10.8, -40);
    ctx.stroke();

    // ---- face
    ctx.fillStyle = '#ffedc9';
    ctx.beginPath();
    ctx.ellipse(5.2, -43.4, 6.3, 5.7, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(200,140,100,0.28)';
    ctx.beginPath();
    ctx.ellipse(3.6, -40.6, 5.2, 2.4, 0.1, 0, Math.PI * 2);
    ctx.fill();
    // eyes
    if ((p.blink || 0) > 0.78) {
      ctx.strokeStyle = '#2c1c2e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(3.6, -45);
      ctx.lineTo(8, -45);
      ctx.stroke();
    } else {
      this.drawGlow(6, -44.6, 13, '255,228,155', 0.8);
      ctx.fillStyle = '#3b2412';
      ctx.beginPath();
      ctx.ellipse(5.4, -44.4, 1.6, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff8de';
      ctx.beginPath();
      ctx.ellipse(5.8, -45, 0.9, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(59,36,18,0.6)';
      ctx.beginPath();
      ctx.ellipse(9.4, -44.2, 1.1, 1.9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // ---- lantern arm
    const swing = Math.sin(t * 5 + (moving ? p.runPhase : 0)) * 2.2 - clamp(p.vx * 0.018, -3, 3);
    const handX = 12;
    const handY = -27 + swing * 0.4;
    ctx.strokeStyle = '#2b2152';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(6, -33);
    ctx.lineTo(handX, handY);
    ctx.stroke();
    ctx.fillStyle = '#ffedc9';
    ctx.beginPath();
    ctx.arc(handX, handY, 2.6, 0, Math.PI * 2);
    ctx.fill();

    const lx = handX + 4.5;
    const ly = handY + 9 + swing;
    ctx.strokeStyle = '#c99a52';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.lineTo(lx, ly - 8);
    ctx.stroke();
    this.drawGlow(lx, ly, 58 + Math.sin(t * 6) * 3, '255,185,95', 0.85);
    const lg = ctx.createLinearGradient(lx - 6, ly - 8, lx + 6, ly + 8);
    lg.addColorStop(0, '#ffe6ab');
    lg.addColorStop(0.5, '#ffb757');
    lg.addColorStop(1, '#e2702f');
    ctx.fillStyle = lg;
    roundRect(ctx, lx - 6, ly - 7, 12, 14, 3);
    ctx.fill();
    ctx.strokeStyle = '#8f5b26';
    ctx.lineWidth = 1.6;
    roundRect(ctx, lx - 6, ly - 7, 12, 14, 3);
    ctx.stroke();
    ctx.fillStyle = '#8f5b26';
    ctx.fillRect(lx - 4.5, ly - 10, 9, 3);
    ctx.fillStyle = '#fffbe8';
    ctx.beginPath();
    ctx.arc(lx, ly, 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawParticle(p) {
    const ctx = this.ctx;
    const k = p.life / p.maxLife;
    if (p.type === 'text') {
      ctx.save();
      ctx.globalAlpha = clamp(k * 1.4, 0, 1);
      ctx.font = `700 ${p.size || 16}px "Trebuchet MS", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = p.color || '#ffe6b0';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 6;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
      return;
    }
    if (p.type === 'ring') {
      const r = p.size + (1 - k) * p.grow;
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = clamp(k, 0, 1);
      ctx.lineWidth = Math.max(1, 4 * k);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }
    if (p.type === 'spark') {
      this.drawGlow(p.x, p.y, p.size * 3.2, p.rgb, clamp(k, 0, 1) * 0.9);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = clamp(k * 1.2, 0, 1);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + k * 0.5), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }
    if (p.type === 'streak') {
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = clamp(k, 0, 1);
      ctx.lineWidth = p.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
      ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }
    ctx.fillStyle = p.color;
    ctx.globalAlpha = clamp(k, 0, 1);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.size * 1.6, p.size, p.rot || 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // ------------------------------------------------------------ foreground
  drawForeground(theme, cam, t) {
    const ctx = this.ctx;
    const w = this.vw;
    const h = this.vh;
    const layer = theme.layers[theme.layers.length - 1];
    const shift = cam.x * 1.22;
    const spacing = (layer.spacing || 300) * 1.2;
    const start = Math.floor(shift / spacing) - 1;
    const end = Math.ceil((shift + w) / spacing) + 1;
    ctx.save();
    ctx.fillStyle = 'rgba(3, 3, 10, 0.8)';
    const baseY = h + 14;
    for (let i = start; i <= end; i++) {
      const px = i * spacing - shift + hash(i * 4.7 + 21) * spacing * 0.5;
      const kind = Math.floor(hash(i * 7.3 + 5) * 3);
      const sway = Math.sin(t * 0.9 + i) * 5;
      if (kind === 0) {
        // grass tuft cluster
        for (let k = -3; k <= 3; k++) {
          ctx.beginPath();
          ctx.moveTo(px + k * 9, baseY);
          ctx.quadraticCurveTo(px + k * 13 + sway, baseY - 44 - Math.abs(k) * -7, px + k * 20 + sway * 1.6, baseY - 62 + Math.abs(k) * 8);
          ctx.quadraticCurveTo(px + k * 13 + sway, baseY - 34, px + k * 9 + 5, baseY);
          ctx.closePath();
          ctx.fill();
        }
      } else if (kind === 1) {
        // fern
        for (let k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.moveTo(px, baseY);
          ctx.quadraticCurveTo(px + k * 22 + sway, baseY - 52, px + k * 44 + sway * 1.5, baseY - 88 + Math.abs(k) * 14);
          ctx.quadraticCurveTo(px + k * 20 + sway, baseY - 44, px + 5, baseY);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        // rounded rock
        ctx.beginPath();
        ctx.ellipse(px, baseY + 6, 46, 28, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawSceneDim(alpha) {
    const ctx = this.ctx;
    ctx.fillStyle = `rgba(5, 4, 14, ${alpha})`;
    ctx.fillRect(0, 0, this.vw, this.vh);
  }

  drawFlash(rgb, alpha) {
    if (alpha <= 0.01) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(${rgb},${clamp(alpha, 0, 1)})`;
    ctx.fillRect(0, 0, this.vw, this.vh);
    ctx.restore();
  }
}
