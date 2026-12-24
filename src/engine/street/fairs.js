import * as THREE from 'three';
import { Crowd } from '../models.js';
import { besideRoad } from '../storySteps.js';
import { settings } from '../settings.js';
import { sfx } from '../sound.js';
import { tx } from '../../data/story/dsl.js';
import { t } from '../../i18n/index.js';
import { SETS, feastOn, inHours, marketsOn } from '../../data/street/calendar.js';
import { KITS } from './kits.js';

// ---------------------------------------------------------------------------
// Wochenmärkte, Feste und die feste Ausstattung der Kieze. Aufgebaut wird erst, was in Sichtweite kommt,
// und immer nur der nächste Ort; alles Übrige sind Einträge in src/data/street/calendar.js.
// ---------------------------------------------------------------------------
const SEE = 130, GONE = 170, PEOPLE = 14;
const hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Fairs {
  constructor({ world, engine, ui, story }) {
    Object.assign(this, { world, engine, ui, story });
    this.root = new THREE.Group();
    world.scene.add(this.root);
    this.crowd = new Crowd(this.root, PEOPLE);
    this.crowd.scaleVar.fill(1);
    this.proxy = new THREE.Object3D();
    this.site = null;
    this.tick = 0; this.tone = 3; this.beat = 0;
    this._hideAll();
  }

  _hideAll() { for (let i = 0; i < PEOPLE; i++) this.crowd.write(i, this.proxy, false); this.crowd.commit(0); }

  // Was heute wo stattfindet, für Karte, Zeitung und Auswahl der Begegnungen
  today() {
    const e = this.engine, day = e.clockDay, h = e.clockHour, feast = feastOn(day), out = [];
    if (feast && inHours(feast.hours, h)) feast.spots.forEach((at) => out.push({ kind: 'fest', at, def: feast, key: `f:${feast.id}:${at}`, name: feast.name }));
    marketsOn(day, h).forEach((m) => { if (!out.some((o) => o.at === m.at)) out.push({ kind: 'markt', at: m.at, def: m, key: `m:${m.at}`, name: m.name }); });
    return out;
  }

  _choose() {
    const p = this.world.player.pos, list = this.today();
    SETS.forEach((s) => s.at.forEach((at) => { if (!list.some((o) => o.at === at)) list.push({ kind: 'kiez', at, def: s, key: `k:${at}` }); }));
    let best = null, bd = SEE;
    list.forEach((o) => {
      const q = this.engine.story.place(o.at);
      if (!q) return;
      const d = Math.hypot(q.x - p.x, q.z - p.z) - (o.kind === 'kiez' ? 0 : 60);   // Fest und Markt gehen vor
      if (d < bd) { bd = d; best = { ...o, q }; }
    });
    return best;
  }

  _clear() {
    if (!this.site) return;
    this.site.meshes.forEach((m) => { this.root.remove(m); m.geometry.dispose(); });
    this.site = null;
    this._hideAll();
  }

  _build(o) {
    const w = this.world;
    if (!w.tiles.isLoadedAt(o.q.x, o.q.z)) return;
    const road = w.tiles.meetingPoint(o.q.x, o.q.z) || o.q, side = besideRoad(w, road.x, road.z, road.w);
    const into = Math.atan2(road.x - side.x, road.z - side.z), ax = Math.cos(into), az = -Math.sin(into);
    const site = { ...o, x: side.x, z: side.z, meshes: [], people: [], spots: [] };
    const free = (x, z, r) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => w._canStandAt(x + a, z + b));
    const kinds = o.kind === 'kiez' ? o.def.kits : o.kind === 'markt' ? Array.from({ length: o.def.stalls }, () => 'stall') : ['tent', 'stall', 'kettle', 'stall', 'lights', 'stall', 'bench', 'stall'];
    // Reihe am Rand entlang, abwechselnd nach beiden Seiten; belegte Stellen werden übersprungen
    let k = 0;
    for (let i = 0; i < 26 && k < kinds.length; i++) {
      const off = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (o.kind === 'kiez' ? 3.4 : 4.6) + (o.kind === 'kiez' ? 2.6 : 0);
      for (const back of [-0.8, -3, 0.6]) {
        const x = side.x + ax * off + Math.sin(into) * back, z = side.z + az * off + Math.cos(into) * back;
        if (!free(x, z, 1.5) || site.spots.some((s) => hyp(s, { x, z }) < 3.1)) continue;
        const kind = kinds[k], kit = KITS[kind](k), m = new THREE.Mesh(kit.geometry(), w.tileMats.flat);
        m.castShadow = true;
        m.position.set(x, 0.16, z); m.rotation.y = into;
        this.root.add(m);
        site.meshes.push(m); site.spots.push({ x, z, kind });
        k += 1;
        break;
      }
    }
    if (!site.meshes.length) return;
    // Leute vor den Ständen
    const n = o.kind === 'kiez' ? 2 : PEOPLE;
    for (let i = 0; i < n; i++) {
      const s = site.spots[i % site.spots.length], a = into + ((i * 1.7) % 1.6) - 0.8, d = 1.9 + (i % 3) * 0.8;
      const x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d;
      if (!w._canStandAt(x, z)) continue;
      this.crowd.randomLook(site.people.length);
      site.people.push({ x, z, h: i % 3 ? Math.atan2(s.x - x, s.z - z) : i * 1.3, dance: o.kind === 'fest' && i % 2 === 0 });
    }
    this.site = site;
    if (o.name && this.told !== `${o.key}:${this.engine.clockDay}`) { this.told = `${o.key}:${this.engine.clockDay}`; this.ui.toast(t('Hier ist heute: {name}', { name: tx(o.name) }), 'info'); }
  }

  get book() { return this.engine.street; }

  // Stand in Reichweite? Etwas kaufen, plaudern, manchmal einen Hinweis hören
  _stall() {
    const s = this.site, pl = this.world.player;
    if (!s || s.kind === 'kiez' || pl.inVehicle || this.world.missions.active) return null;
    return s.spots.find((q) => ['stall', 'kettle'].includes(q.kind) && hyp(q, pl.pos) < 3) || null;
  }
  hint() {
    const q = this._stall();
    return q ? { action: 'interact', text: this.site.kind === 'fest' ? t('Etwas Warmes kaufen (6 €)') : t('Etwas kaufen (4 €)'), anchor: { x: q.x, y: 4, z: q.z } } : null;
  }
  interact() {
    const q = this._stall();
    if (!q) return false;
    const e = this.engine, st = e.state, price = this.site.kind === 'fest' ? 6 : 4, b = this.book;
    if (st.dirtyCash < price) { sfx.error(); this.ui.toast(t('Du brauchst {sum}.', { sum: `${price} €` }), 'error'); return true; }
    st.dirtyCash -= price;
    sfx.cash();
    const d = this.world.districtAt(q.x, q.z), key = `stand:${this.site.key}`;
    if (b.s.folk[key] !== e.clockDay) { b.s.folk[key] = e.clockDay; b.addRep(d, 2); }
    const x = b.data && b.s.shocks[0], lines = this.site.kind === 'fest' ? FEAST_SAY : MARKET_SAY;
    const text = x && Math.random() < 0.4 ? b.shockText(x) : tx(lines[Math.floor(Math.random() * lines.length)]);
    this.story.speech.say({ x: q.x, z: q.z }, text, 6);
    e._emit();
    return true;
  }

  markers() { return this.today().map((o) => ({ q: this.engine.story.place(o.at), o })).filter((x) => x.q).map(({ q, o }) => ({ x: q.x, z: q.z, kind: 'npc', label: tx(o.name) })); }

  update(dt, time) {
    const w = this.world, street = w.mode === 'street' && !w.hideout.active;
    this.root.visible = street;
    if (!street || !dt || !this.engine.story.places) return;
    this.tick -= dt;
    if (this.tick <= 0) {
      this.tick = 0.8;
      const b = this._choose(), now = this.site && b && b.key === this.site.key;
      if (this.site && !now && (b || hyp(this.site, w.player.pos) > GONE || !['kiez'].includes(this.site.kind))) this._clear();
      if (b && !this.site) this._build(b);
      this.book.party = Boolean(feastOn(this.engine.clockDay));
      this.book.market = marketsOn(this.engine.clockDay, this.engine.clockHour).length > 0;
    }
    const s = this.site;
    if (!s) return;
    const calm = settings.values.reduceMotion;
    s.people.forEach((f, i) => {
      this.proxy.position.set(f.x, 0.28, f.z);
      this.proxy.rotation.set(0, f.h + (f.dance && !calm ? Math.sin(time * 2 + i) * 0.4 : 0), 0);
      this.crowd.setAnim(i, i * 1.9, f.dance && !calm ? 0.6 : 0, 0);
      this.crowd.write(i, this.proxy, true);
    });
    this.crowd.commit(time);
    this._sound(dt, s);
  }

  _sound(dt, s) {
    const d = hyp(s, this.world.player.pos), near = Math.max(0, 1 - d / 60);
    if (!near || this.world.player.inVehicle) return;
    if ((this.tone -= dt) <= 0) { this.tone = 2.5 + Math.random() * 5; sfx.kiezTone(s.kind === 'kiez' ? s.def.tone : 'markt', near, this.engine.clockHour); }
    if (s.kind === 'fest' && (this.beat -= dt) <= 0) this.beat = sfx.feastBar(s.def.music, near);
  }
}

const MARKET_SAY = [
  ['Drei Kilo Tomaten für zwei Euro! Fünf für drei! Bitte, nehmen Sie alle!', 'Three kilos of tomatoes for two euros! Five for three! Please, take them all!'],
  ['Der Käse ist nicht alt. Der ist erfahren.', 'The cheese isn\'t old. It\'s experienced.'],
  ['Probieren Sie! Wer probiert, muss. So sind hier die Regeln.', 'Have a taste! If you taste, you buy. House rules.'],
  ['Tüte? Kostet zwanzig Cent. Oder ein nettes Wort.', 'A bag? Twenty cents. Or a kind word.'],
  ['Die Oliven sind von meinem Schwager. Über den Schwager reden wir nicht.', 'The olives are from my brother-in-law. We don\'t discuss my brother-in-law.'],
  ['Kurz vor Schluss wird alles billiger. Außer der Honig. Der Honig weiß, was er wert ist.', 'It all gets cheaper near closing. Except the honey. The honey knows its worth.']
];
const FEAST_SAY = [
  ['Vorsicht, heiß. Und stark. Und nicht versteuert.', 'Careful, hot. And strong. And untaxed.'],
  ['Pfand für den Becher zwei Euro. Letztes Jahr hat jemand vierzig Becher zurückgebracht. Wir hatten nur dreißig.', 'Two euros deposit on the mug. Last year someone returned forty. We only had thirty.'],
  ['Die Band spielt gleich weiter. Das ist eine Warnung.', 'The band will be back on shortly. That\'s a warning.'],
  ['Einmal im Jahr mögen sich hier alle. Morgen ist wieder normal.', 'Once a year everyone here likes each other. Tomorrow we\'re back to normal.'],
  ['Mit Senf oder ohne? Ohne gibt’s nicht.', 'Mustard or without? There is no without.']
];
