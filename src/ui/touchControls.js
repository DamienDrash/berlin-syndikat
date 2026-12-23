// Touch-Steuerung für Handy und Tablet: virtueller Stick links, Aktionsknöpfe rechts,
// Wischen dreht die Kamera (Straße) bzw. verschiebt die Karte (Stadt), zwei Finger zoomen.
import { input } from '../engine/inputGlyphs.js';
import { t } from '../i18n/index.js';

export function isTouchDevice() {
  if (typeof window === 'undefined') return false;
  const forced = new URLSearchParams(window.location.search).has('touch');
  return forced || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || navigator.maxTouchPoints > 0 && !window.matchMedia('(pointer: fine)').matches;
}

const BUTTONS = [
  // id, Beschriftung, Aktion oder gehaltene Funktion, wann sichtbar
  { id: 'fire', label: 'Angriff', hold: 'fire', when: 'foot', big: true },
  { id: 'gas', label: 'Gas', hold: 'gas', when: 'car', big: true },
  { id: 'interact', label: 'Aktion', act: 'interact', when: 'street' },
  { id: 'vehicle', label: 'Ein/Aus', act: 'vehicle', when: 'street' },
  { id: 'sprint', label: 'Rennen', labelCar: 'Handbremse', hold: 'sprint', when: 'street' },
  { id: 'brake', label: 'Bremse', hold: 'brake', when: 'car' },
  { id: 'reload', label: 'Nachladen', act: 'reload', when: 'foot', small: true },
  { id: 'weapon', label: 'Waffe', act: 'weaponNext', when: 'foot', small: true },
  { id: 'view', label: 'Ansicht', act: 'view', when: 'car', small: true },
  { id: 'radio', label: 'Radio', act: 'radio', when: 'car', small: true },
  { id: 'cancel', label: 'Abbrechen', act: 'cancel', when: 'street', small: true }
];

export class TouchControls {
  constructor(world) {
    this.world = world;
    this.stick = { x: 0, y: 0 };
    this.held = { fire: false, sprint: false, gas: false, brake: false };
    this.root = document.createElement('div');
    this.root.id = 'touch-controls';
    this.root.innerHTML = `
      <div class="tc-stick" aria-hidden="true"><div class="tc-knob"></div></div>
      <div class="tc-buttons">${BUTTONS.map((b) => `<button type="button" class="tc-btn${b.big ? ' big' : ''}${b.small ? ' small' : ''}" data-id="${b.id}">${t(b.label)}</button>`).join('')}</div>`;
    document.body.appendChild(this.root);
    const hint = document.createElement('div');
    hint.id = 'rotate-hint';
    hint.innerHTML = `<div class="ph"></div><div>${t('Bitte das Gerät ins Querformat drehen.')}</div>`;
    document.body.appendChild(hint);
    document.body.classList.add('touch');
    input.use('touch');
    window.addEventListener('touchstart', () => input.use('touch'), { passive: true, capture: true });
    this._bindStick();
    this._bindButtons();
    this._bindGestures();
    world.touch = this;
    this._state = '';
  }

  _bindStick() {
    const base = this.root.querySelector('.tc-stick');
    const knob = base.querySelector('.tc-knob');
    let id = null;
    let cx = 0;
    let cy = 0;
    const R = 52;
    const move = (e) => {
      for (const tch of e.changedTouches) {
        if (tch.identifier !== id) continue;
        let dx = tch.clientX - cx;
        let dy = tch.clientY - cy;
        const d = Math.hypot(dx, dy);
        if (d > R) { dx *= R / d; dy *= R / d; }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        this.stick.x = dx / R;
        this.stick.y = dy / R;
      }
      e.preventDefault();
    };
    const end = (e) => {
      for (const tch of e.changedTouches) {
        if (tch.identifier !== id) continue;
        id = null;
        this.stick.x = 0;
        this.stick.y = 0;
        knob.style.transform = '';
        base.classList.remove('active');
      }
    };
    base.addEventListener('touchstart', (e) => {
      const tch = e.changedTouches[0];
      id = tch.identifier;
      const r = base.getBoundingClientRect();
      cx = r.left + r.width / 2;
      cy = r.top + r.height / 2;
      base.classList.add('active');
      move(e);
    }, { passive: false });
    base.addEventListener('touchmove', move, { passive: false });
    base.addEventListener('touchend', end);
    base.addEventListener('touchcancel', end);
  }

  _bindButtons() {
    this.root.querySelectorAll('.tc-btn').forEach((el) => {
      const def = BUTTONS.find((b) => b.id === el.dataset.id);
      const down = (e) => {
        e.preventDefault();
        el.classList.add('down');
        if (def.hold) this.held[def.hold] = true;
        if (def.act) this.world.doActions(def.act);
      };
      const up = (e) => {
        e.preventDefault();
        el.classList.remove('down');
        if (def.hold) this.held[def.hold] = false;
      };
      el.addEventListener('touchstart', down, { passive: false });
      el.addEventListener('touchend', up, { passive: false });
      el.addEventListener('touchcancel', up, { passive: false });
    });
  }

  // Auf der Spielfläche: ein Finger wischen = Kamera drehen (Straße) bzw. Karte schieben (Stadt), zwei Finger = Zoom
  _bindGestures() {
    const dom = this.world.renderer.domElement;
    dom.style.touchAction = 'none';
    let last = null;
    let pinch = 0;
    const pts = (e) => Array.from(e.touches).map((x) => ({ x: x.clientX, y: x.clientY }));
    dom.addEventListener('touchstart', (e) => {
      const p = pts(e);
      last = p[0];
      pinch = p.length >= 2 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0;
    }, { passive: true });
    dom.addEventListener('touchmove', (e) => {
      const w = this.world;
      const p = pts(e);
      if (p.length >= 2) {
        const d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        if (pinch) w.zoomBy(d / pinch);
        pinch = d;
        last = p[0];
        e.preventDefault();
        return;
      }
      if (!last || !p.length) return;
      const dx = p[0].x - last.x;
      const dy = p[0].y - last.y;
      last = p[0];
      if (w.mode === 'street') {
        if (!w.player.inVehicle) w.camDesiredYaw -= dx * 0.008;
      } else {
        const panScale = w.viewExtent / (w.container.clientHeight || window.innerHeight);
        const cos = Math.cos(w.camYaw);
        const sin = Math.sin(w.camYaw);
        w.camDesiredTarget.x -= (dx * cos + dy * sin * 1.6) * panScale;
        w.camDesiredTarget.z -= (-dx * sin + dy * cos * 1.6) * panScale;
      }
      e.preventDefault();
    }, { passive: false });
    dom.addEventListener('touchend', (e) => { if (!e.touches.length) { last = null; pinch = 0; } });
  }

  // Jedes Bild: Sichtbarkeit nach Modus, Fahrzeug-Belegung
  update() {
    const w = this.world;
    const street = w.mode === 'street';
    const car = street && Boolean(w.player.inVehicle);
    const state = `${street}-${car}`;
    if (state !== this._state) {
      this._state = state;
      this.root.classList.toggle('street', street);
      this.root.classList.toggle('car', car);
      this.root.querySelectorAll('.tc-btn').forEach((el) => {
        const def = BUTTONS.find((b) => b.id === el.dataset.id);
        const show = def.when === 'street' ? street : def.when === 'car' ? car : street && !car;
        el.hidden = !show;
        if (def.labelCar) el.textContent = t(car ? def.labelCar : def.label);
      });
      this.held.fire = false;
      this.held.gas = false;
      this.held.brake = false;
    }
  }
}
