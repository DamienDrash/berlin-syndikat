// ---------------------------------------------------------------------------
// Menüs mit Steuerkreuz, Stick oder Pfeiltasten: der Fokus springt zum nächsten Knopf in dieser Richtung.
// Gamepad: A wählt, B geht zurück, LB und RB blättern durch die Reiter der Akte, rechter Stick rollt.
// ---------------------------------------------------------------------------
const SEL = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), summary, [data-act], label.px-btn, label:has(input[type="radio"], input[type="checkbox"]), [tabindex="0"]';
const seen = (el) => { const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(el).visibility !== 'hidden'; };
const scroller = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e; return null; };

export class MenuNav {
  // box(): das oberste offene Menü oder null; back(): eine Ebene zurück; tab(d): Reiter wechseln
  constructor({ box, back, tab }) {
    Object.assign(this, { box, back, tab, rep: 0, dir: '' });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.defaultPrevented) { const el = document.activeElement, b = this.box(); if (b && el && b.contains(el) && !/^(BUTTON|INPUT|SELECT|SUMMARY|A)$/.test(el.tagName)) { e.preventDefault(); this.press(); } return; }
      const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (!d || e.defaultPrevented || !this.box()) return;
      const el = document.activeElement, type = el && el.tagName === 'INPUT' ? el.type : el && el.tagName === 'SELECT' ? 'select' : '';
      // Schieberegler, Auswahlfelder und Text behalten ihre eigenen Pfeiltasten
      if (['text', 'radio', 'select'].includes(type) || (type === 'range' && d[0])) return;
      if (el && (el.classList.contains('ctab') || el.id === 'creator-preview') && d[0]) return;
      e.preventDefault();
      this.move(...d);
    }, true);
  }

  items() { const b = this.box(); return b ? [...b.querySelectorAll(SEL)].filter((el) => !el.hidden && seen(el)) : []; }

  current(list = this.items()) { return list.includes(document.activeElement) ? document.activeElement : null; }

  focus(el) {
    if (!el) return;
    if (!el.matches('button, input, select, summary, [tabindex]')) el.tabIndex = -1;
    document.body.classList.add('nav');
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  move(dx, dy) {
    const list = this.items(), cur = this.current(list);
    if (!cur) { this.focus(list.find((el) => el.classList.contains('primary')) || list[0]); return; }
    const c = cur.getBoundingClientRect(), cx = (c.left + c.right) / 2, cy = (c.top + c.bottom) / 2;
    let best = null, bd = Infinity;
    list.forEach((el) => {
      if (el === cur || cur.contains(el) || el.contains(cur)) return;
      const r = el.getBoundingClientRect(), ex = (r.left + r.right) / 2, ey = (r.top + r.bottom) / 2;
      const along = dx ? (ex - cx) * dx : (ey - cy) * dy;
      if (along < 3) return;
      // Quer zählt der Abstand der Kanten: Untereinander liegende Zeilen sollen sich nicht überspringen
      const side = dx ? Math.max(0, r.top - c.bottom, c.top - r.bottom) + Math.abs(ey - cy) * 0.3 : Math.max(0, r.left - c.right, c.left - r.right) + Math.abs(ex - cx) * 0.15;
      const d = along + side * 2.5;
      if (d < bd) { bd = d; best = el; }
    });
    if (best) this.focus(best);
    else { const s = scroller(cur); if (s && dy) s.scrollTop += dy * 80; }
  }

  press() {
    const el = this.current();
    if (!el) { this.move(0, 1); return; }
    if (el.tagName === 'SELECT') { el.selectedIndex = (el.selectedIndex + 1) % el.options.length; el.dispatchEvent(new Event('change', { bubbles: true })); return; }
    const key = Object.entries(el.dataset).map(([k, v]) => `[data-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${CSS.escape(v)}"]`).join('');
    const at = this.items().indexOf(el);
    el.click();
    // Menüs bauen sich neu auf: auf dem gleichen Knopf bleiben, wenn es ihn noch gibt
    if (!el.isConnected && key) { const b = this.box(), again = b && b.querySelector(`${el.tagName.toLowerCase()}${key}`); this.focus(again); } else if (!el.isConnected && el.tagName === 'LABEL') this.focus(this.items()[at]);
  }

  // Gamepad, einmal je Bild; true, wenn ein Menü offen ist und die Eingabe verbraucht wurde
  pad(pressed, pad, dt) {
    const b = this.box();
    if (!b) return false;
    const ax = pad.axes, held = (i) => pad.isHeld(i);
    const x = held(14) || ax.lx < -0.5 ? -1 : held(15) || ax.lx > 0.5 ? 1 : 0, y = held(12) || ax.ly < -0.5 ? -1 : held(13) || ax.ly > 0.5 ? 1 : 0;
    const dir = x || y ? `${x},${y}` : '';
    this.rep -= dt;
    if (dir && (dir !== this.dir || this.rep <= 0)) {
      const el = document.activeElement;
      if (el && el.type === 'range' && x && b.contains(el)) { if (x > 0) el.stepUp(); else el.stepDown(); el.dispatchEvent(new Event('input', { bubbles: true })); } else if (y) this.move(0, y); else this.move(x, 0);
      this.rep = dir !== this.dir ? 0.38 : 0.13;
    }
    this.dir = dir;
    if (ax.ry) { const s = scroller(this.current() || b.querySelector('.shell-body, .modal-body, #panel-content') || b); if (s) s.scrollTop += ax.ry * 700 * dt; }
    if (pressed.includes(0)) this.press();
    else if (pressed.includes(1) || pressed.includes(9) || pressed.includes(8)) this.back(pressed);
    else if (pressed.includes(4)) this.tab(-1);
    else if (pressed.includes(5)) this.tab(1);
    return true;
  }
}
