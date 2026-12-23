// Gamepad (Standard-Belegung, z. B. Xbox/PlayStation über den Browser).
// Liefert analoge Werte für Laufen, Lenken, Gas und Bremse sowie Tastendrücke als Spielaktionen.
//
// Belegung:
//   Linker Stick   laufen / lenken (Stadtkarte: verschieben)
//   Rechter Stick  Kamera drehen (zu Fuß), Stadtkarte: zoomen
//   RT             Gas (Fahrzeug) / angreifen, Dauerfeuer (zu Fuß)
//   LT             Bremse und Rückwärts (Fahrzeug) / rennen (zu Fuß)
//   A              Aktion (E)          B  Handbremse / rennen
//   X              angreifen           Y  einsteigen / aussteigen
//   LB / RB        Waffe wechseln (zu Fuß), Ansicht / Radio (Fahrzeug)
//   Steuerkreuz    hoch: Stadt/Straße, runter: nachladen, links/rechts: Kamera drehen
//   Back/Select    Akte    Start  Pause

const DEAD = 0.18;
const dz = (v) => (Math.abs(v) < DEAD ? 0 : (v - Math.sign(v) * DEAD) / (1 - DEAD));

export class GamepadInput {
  constructor() {
    this.connected = false;
    this.prev = [];
    this.axes = { lx: 0, ly: 0, rx: 0, ry: 0, lt: 0, rt: 0 };
    this.onConnect = null;
    if (typeof window !== 'undefined') {
      window.addEventListener('gamepadconnected', (e) => {
        this.connected = true;
        if (this.onConnect) this.onConnect(e.gamepad && e.gamepad.id, true);
      });
      window.addEventListener('gamepaddisconnected', (e) => {
        this.connected = Boolean(this._pad());
        if (this.onConnect) this.onConnect(e.gamepad && e.gamepad.id, false);
      });
    }
  }

  _pad() {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    for (const p of pads) if (p && p.connected) return p;
    return null;
  }

  // Einmal pro Bild: gibt die neu gedrückten Knöpfe (Indizes) zurück
  poll() {
    const p = this._pad();
    if (!p) { this.connected = false; this.axes = { lx: 0, ly: 0, rx: 0, ry: 0, lt: 0, rt: 0 }; this.prev = []; return []; }
    this.connected = true;
    this.id = p.id || '';
    const b = (i) => (p.buttons[i] ? p.buttons[i].value || (p.buttons[i].pressed ? 1 : 0) : 0);
    this.axes = {
      lx: dz(p.axes[0] || 0), ly: dz(p.axes[1] || 0),
      rx: dz(p.axes[2] || 0), ry: dz(p.axes[3] || 0),
      lt: b(6), rt: b(7)
    };
    const pressed = [];
    const now = p.buttons.map((x) => Boolean(x && x.pressed));
    now.forEach((v, i) => { if (v && !this.prev[i]) pressed.push(i); });
    this.held = now;
    this.prev = now;
    return pressed;
  }

  isHeld(i) { return Boolean(this.held && this.held[i]); }
}
