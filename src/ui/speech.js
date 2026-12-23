// Kurze Sätze als Sprechblasen über Figuren in der Welt.
const MAX = 5;

export class Speech {
  constructor(world) {
    this.world = world;
    this.root = document.createElement('div');
    this.root.id = 'speech-root';
    this.root.setAttribute('aria-live', 'polite');
    (document.getElementById('game-root') || document.body).appendChild(this.root);
    this.list = [];
  }

  // at: { x, z } (wird jedes Bild neu gelesen, darf sich also bewegen)
  say(at, text, secs = 0) {
    this.list.filter((b) => b.at === at).forEach((b) => { b.left = 0; });
    if (this.list.length >= MAX) this.list[0].left = 0;
    const el = document.createElement('div');
    el.className = 'speech';
    el.textContent = text;
    this.root.appendChild(el);
    this.list.push({ at, el, left: secs || Math.max(1.6, Math.min(7, 1.4 + text.length * 0.055)) });
  }

  clear() { this.list.forEach((b) => b.el.remove()); this.list = []; }

  // lift: Platz lassen für den Tastenhinweis über derselben Figur
  update(dt, visible, lift = 0) {
    if (!this.list.length) return;
    this.list = this.list.filter((b) => {
      b.left -= dt;
      if (b.left <= 0) { b.el.remove(); return false; }
      const p = visible ? this.world.projectPoint(b.at.x, 3.7, b.at.z) : null;
      b.el.classList.toggle('hidden', !p);
      if (p) b.el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y - lift)}px) translate(-50%, -100%)`;
      return true;
    });
  }
}
