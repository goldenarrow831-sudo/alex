// Unified keyboard + touch input with edge detection.
const KEYMAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'jump',
  ArrowUp: 'jump',
  KeyW: 'jump',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyX: 'dash',
  KeyK: 'dash',
};

export class Input {
  constructor() {
    this.down = { left: 0, right: 0, jump: 0, dash: 0 };
    this.touch = { left: false, right: false, jump: false, dash: false };
    this.edge = { jump: false, dash: false };
    this.enabled = true;
    this.onPause = null;
    this.onRestart = null;
    this.isTouch = false;

    window.addEventListener('keydown', (e) => this.onKeyDown(e), { passive: false });
    window.addEventListener('keyup', (e) => this.onKeyUp(e));
    window.addEventListener('blur', () => this.releaseAll());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.releaseAll();
    });
  }

  onKeyDown(e) {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (!e.repeat && this.onPause) this.onPause();
      return;
    }
    if (e.code === 'KeyR') {
      if (!e.repeat && this.onRestart) this.onRestart();
      return;
    }
    const action = KEYMAP[e.code];
    if (!action) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return;
    this.down[action] += 1;
    if (this.enabled && (action === 'jump' || action === 'dash')) this.edge[action] = true;
  }

  onKeyUp(e) {
    const action = KEYMAP[e.code];
    if (!action) return;
    this.down[action] = Math.max(0, this.down[action] - 1);
  }

  get left() { return this.enabled && (this.down.left > 0 || this.touch.left); }
  get right() { return this.enabled && (this.down.right > 0 || this.touch.right); }
  get jump() { return this.enabled && (this.down.jump > 0 || this.touch.jump); }
  get dash() { return this.enabled && (this.down.dash > 0 || this.touch.dash); }

  takeEdge(action) {
    if (!this.enabled) return false;
    if (this.edge[action]) {
      this.edge[action] = false;
      return true;
    }
    return false;
  }

  clearEdges() {
    this.edge.jump = false;
    this.edge.dash = false;
  }

  releaseAll() {
    this.down = { left: 0, right: 0, jump: 0, dash: 0 };
    this.touch = { left: false, right: false, jump: false, dash: false };
    this.clearEdges();
    document.querySelectorAll('.tbtn.pressed').forEach((el) => el.classList.remove('pressed'));
  }

  bindTouch(root) {
    const buttons = root.querySelectorAll('[data-key]');
    buttons.forEach((btn) => {
      const key = btn.dataset.key;
      const press = (e) => {
        e.preventDefault();
        this.isTouch = true;
        try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        this.touch[key] = true;
        btn.classList.add('pressed');
        if (key === 'jump' || key === 'dash') this.edge[key] = true;
      };
      const release = (e) => {
        if (e) e.preventDefault();
        this.touch[key] = false;
        btn.classList.remove('pressed');
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('lostpointercapture', release);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    });
  }
}
