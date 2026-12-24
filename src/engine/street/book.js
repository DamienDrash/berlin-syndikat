import { EVENTS, DISTRICTS, KIEZE } from '../../data/gameCatalog.js';
import { t, eur } from '../../i18n/index.js';
import { tx } from '../../data/story/dsl.js';

// ---------------------------------------------------------------------------
// Das Gedächtnis der Straße: Ereignisse mit Folgen, Taten des Spielers und was die Stadt daraus macht
// (Radio, Zeitung, Passanten), dazu Schwarzmarktpreise. Ohne Grafik, damit es testbar bleibt.
// Die Texte (src/data/street) werden nachgeladen und mit attach() übergeben.
// ---------------------------------------------------------------------------
export const freshStreet = () => ({ day: 0, events: {}, meets: {}, folk: {}, rep: {}, deeds: [], shocks: [], sold: {}, stock: {}, paper: null });

export const EVENT_PAUSE = 10;        // Spieltage, bis dasselbe Ereignis wiederkommt
const HURT = { raub: -4, gewalt: -3, klau: -2, razzia: -3, jagd: -2 };   // was Taten den Ruf im Bezirk kosten
const DEEDS_KEPT = 40;
const SPREAD = 0.06;                  // Händler nimmt so viel auf jeder Seite
const PRESS = 0.015;                  // so stark bewegt jedes gehandelte Stück den Preis
const fill = (pair, v = {}) => tx(pair).replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));
const hash = (...a) => { let h = 2166136261; for (const c of a.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

export class StreetBook {
  constructor(engine) { this.engine = engine; this.data = null; this.aired = 0; }

  attach(data) { this.data = data; }
  get s() { return this.engine.state.street; }
  get today() { return this.engine.clockDay; }

  // --- Ereignisse ---------------------------------------------------------------
  rested(id) { const e = this.s.events[id]; return !e || this.today - e.day >= EVENT_PAUSE; }

  // Nachgeschichte: nur nach der passenden Antwort, einmal je Vorgeschichte
  due(ev) {
    const [id, picks, days] = ev.after, before = this.s.events[id], own = this.s.events[ev.id];
    return Boolean(before) && picks.includes(before.pick) && this.today - before.day >= days && (!own || own.day < before.day);
  }

  usable(ev) {
    const tier = this.engine.state.tier;
    return this.rested(ev.id) && (ev.after ? this.due(ev) : !ev.max || tier <= ev.max) && this.engine.story.test(ev.if);
  }

  // Nächstes Ereignis: fällige Folgen zuerst, sonst das am seltensten gesehene
  nextEvent(rand = Math.random) {
    const mine = this.data ? this.data.STREET_EVENTS.filter((x) => this.usable(x)) : [];
    const late = mine.filter((x) => x.after);
    const pool = late.length ? late : [...mine, ...EVENTS.filter((x) => this.rested(x.id) && (!x.when || x.when(this.engine)))];
    if (!pool.length) return null;
    const count = (x) => this.s.events[x.id]?.n || 0, least = Math.min(...pool.map(count));
    const rare = pool.filter((x) => count(x) === least), ev = rare[Math.floor(rand() * rare.length)];
    return Array.isArray(ev.title) ? this._event(ev) : ev;
  }

  _event(ev) {
    const book = this.engine.story;
    return {
      id: ev.id, title: tx(ev.title), tag: tx(ev.tag), desc: tx(ev.text), who: ev.id,
      choices: ev.choices.map((o) => ({
        label: tx(o.t),
        canUse: () => (!o.cost || book.canPay(o.cost)) && book.test(o.if),
        effect: () => { if (o.cost) this.apply({ dirty: -o.cost }); this.apply(o.fx); return tx(o.out); }
      }))
    };
  }

  opened(id) { const e = this.s.events[id] || (this.s.events[id] = { n: 0 }); e.day = this.today; e.n = (e.n || 0) + 1; e.pick = -1; }
  picked(id, i) { if (this.s.events[id]) this.s.events[id].pick = i; }

  // Wirkungen wie in den Geschichten, dazu recruit (Rolle) und raub (Faktor für den nächsten Raub)
  apply(f) {
    if (!f) return;
    const e = this.engine;
    if (f.recruit) { const m = e.makeRecruit(f.recruit); m.loyal = 85; e.state.crew.push(m); }
    if (f.raub) e.state.nextRaubBonus = Math.max(e.state.nextRaubBonus, f.raub);
    if (f.stock) Object.entries(f.stock).forEach(([g, n]) => { this.s.stock[g] = Math.max(0, Math.min(this.capacity - this.carried + (this.s.stock[g] || 0), (this.s.stock[g] || 0) + n)); });
    e.story.apply(f);
  }

  // --- Begegnungen und Ruf im Bezirk --------------------------------------------------
  meet(id) { return this.s.meets[id] || null; }
  met(id, how = null) { const m = this.s.meets[id] || (this.s.meets[id] = { n: 0 }); m.day = this.today; if (how === null) m.n += 1; else m.how = how; }
  rep(d) { return this.s.rep[d] || 0; }
  addRep(d, n) { this.s.rep[d] = Math.max(-100, Math.min(100, this.rep(d) + n)); }
  // Wie der Bezirk einen sieht: 'gut', 'schlecht' oder ''. Eigene Reviere mit Ruhe helfen, frische Gewalt schadet.
  mood(d) { const r = this.rep(d); return r >= 12 ? 'gut' : r <= -12 ? 'schlecht' : ''; }

  // --- Taten --------------------------------------------------------------------
  // district: Bezirk; sonst der, in dem die Figur gerade ist
  note(k, district = null) {
    const s = this.s, d = district || this.engine.secrets.where?.()?.district || KIEZE.find((x) => x.id === this.engine.state.homeKiezId)?.districtId || 'neukoelln';
    const last = s.deeds[0];
    if (last && last.k === k && last.d === d && this.engine.clock - last.at < 20) return;   // dieselbe Sache zählt einmal
    if (HURT[k]) this.addRep(d, HURT[k]);
    s.deeds.unshift({ k, d, at: Math.round(this.engine.clock), day: this.today });
    s.deeds.length = Math.min(s.deeds.length, DEEDS_KEPT);
  }

  districtName(id) { return DISTRICTS.find((d) => d.id === id)?.name || 'Berlin'; }
  // Letzte Tat in den vergangenen Stunden (für Passanten)
  recent(hours = 24, district = null) { return this.s.deeds.find((x) => this.engine.clock - x.at < hours * 60 && (!district || x.d === district)) || null; }

  // --- Tageswechsel der Uhr: Zeitung drucken, Markt bewegen ----------------------------
  tick() {
    const s = this.s;
    if (s.day === this.today) return;
    if (s.day) {
      this._print(this.today - 1);
      Object.keys(s.rep).forEach((d) => { s.rep[d] = Math.trunc(s.rep[d] * 0.95 * 10) / 10; });   // Gras wächst drüber
      Object.keys(s.sold).forEach((k) => { s.sold[k] *= 0.6; if (Math.abs(s.sold[k]) < 1) delete s.sold[k]; });
    }
    s.day = this.today;
    s.shocks = s.shocks.filter((x) => x.until >= this.today);
    if (this.data && s.shocks.length < 3 && Math.random() < 0.6) this.shock();
  }

  shock(id = null) {
    const free = this.data.SHOCKS.filter((x) => !this.s.shocks.some((y) => y.id === x.id));
    const def = id ? this.data.SHOCKS.find((x) => x.id === id) : free[Math.floor(Math.random() * free.length)];
    if (!def) return null;
    const x = { id: def.id, d: def.local ? DISTRICTS[Math.floor(Math.random() * DISTRICTS.length)].id : null, until: this.today + def.days - 1 };
    this.s.shocks.push(x);
    return x;
  }
  shockDef(x) { return this.data && this.data.SHOCKS.find((d) => d.id === x.id); }
  shockText(x) { return fill(this.shockDef(x).t, { ort: this.districtName(x.d) }); }

  _print(day) {
    const seen = new Set(), items = [];
    this.s.deeds.filter((x) => x.day === day).forEach((x) => { const id = `${x.k}|${x.d}`; if (!seen.has(id) && items.length < 3) { seen.add(id); items.push({ k: x.k, d: x.d }); } });
    this.s.paper = { day, items, read: false };
  }

  // Zeitung von heute als fertige Texte: [{ head, sub }]
  paper() {
    const p = this.s.paper;
    if (!p || !this.data) return null;
    const { NEWS, FILLER } = this.data;
    const out = p.items.filter((x) => NEWS[x.k]).map((x) => { const z = NEWS[x.k].z, y = z[Math.floor(hash(p.day, x.k) * z.length)], v = { ort: this.districtName(x.d) }; return { head: fill(y[0], v), sub: fill(y[1], v), mine: true }; });
    this.s.shocks.slice(0, 1).forEach((x) => out.push({ head: tx(['Aus der Wirtschaft', 'Business']), sub: this.shockText(x) }));
    for (let i = 0; out.length < 4; i++) { const y = FILLER.z[(Math.floor(hash(p.day) * 97) + i) % FILLER.z.length]; out.push({ head: tx(y[0]), sub: tx(y[1]) }); }
    return { day: p.day, items: out, read: p.read };
  }

  // --- Radio ----------------------------------------------------------------------
  // Nächste Durchsage: neue Taten zuerst, sonst Wetter, Verkehr, Markt, Werbung, Kurioses im Wechsel
  // jam: { street, n } oder null
  bulletin(jam = null) {
    if (!this.data) return null;
    const { NEWS, FILLER, WEATHER_NEWS, TRAFFIC, ADS } = this.data, clock = this.engine.clock;
    const n = this.aired++, one = (list) => list[Math.floor(Math.random() * list.length)];
    const deed = this.s.deeds.find((x) => !x.aired && NEWS[x.k] && clock - x.at >= 6 && clock - x.at < 600);
    if (deed) { deed.aired = 1; return { kind: 'news', text: fill(one(NEWS[deed.k].r), { ort: this.districtName(deed.d) }) }; }
    const kind = ['traffic', 'ad', 'market', 'filler', 'weather', 'ad'][n % 6];
    if (kind === 'traffic') return { kind, text: jam ? fill(one(TRAFFIC.stau), { strasse: jam.street, n: jam.n }) : tx(one(TRAFFIC.frei)) };
    if (kind === 'market' && this.s.shocks.length) return { kind, text: this.shockText(one(this.s.shocks)) };
    if (kind === 'weather') return { kind, text: tx(one(WEATHER_NEWS[this.engine.weather.kind] || WEATHER_NEWS.bewoelkt)) };
    return kind === 'ad' ? { kind, text: tx(ADS[Math.floor(n / 3) % ADS.length]) } : { kind: 'filler', text: tx(one(FILLER.r)) };
  }

  // --- Schwarzmarkt ----------------------------------------------------------------
  get goods() { return this.data ? this.data.GOODS : []; }
  get capacity() { return 10 + this.engine.state.tier * 10; }
  get carried() { return Object.values(this.s.stock).reduce((a, n) => a + n, 0); }

  // Marktpreis: fester Geschmack des Bezirks, langsame Welle, Ereignisse und das, was man selbst gehandelt hat
  price(good, district, day = this.today) {
    const g = this.goods.find((x) => x.id === good), seed = this.engine.state.weatherSeed || 1;
    if (!g) return 0;
    const taste = 0.82 + hash(good, district) * 0.36, len = 5 + hash(good, district, 'l') * 5;
    const wave = 1 + 0.14 * Math.sin((day / len + hash(seed, good, district)) * Math.PI * 2);
    const news = this.s.shocks.reduce((m, x) => { const d = this.shockDef(x); return d && d.good === good && (!x.d || x.d === district) ? m * d.mult : m; }, 1);
    const own = Math.max(0.5, Math.min(1.6, 1 - (this.s.sold[`${good}|${district}`] || 0) * PRESS));
    return Math.max(1, Math.round(g.base * taste * wave * news * own));
  }
  buyPrice(good, district) { return Math.ceil(this.price(good, district) * (1 + SPREAD)); }
  sellPrice(good, district) { return Math.floor(this.price(good, district) * (1 - SPREAD)); }

  // Alle Bezirke für eine Ware, teuerster zuerst
  overview(good) { return DISTRICTS.map((d) => ({ id: d.id, name: d.name, price: this.price(good, d.id) })).sort((a, b) => b.price - a.price); }

  trade(good, district, n) {
    const st = this.engine.state, stock = this.s.stock, key = `${good}|${district}`, g = this.goods.find((x) => x.id === good);
    if (!g || !n) return { ok: false, msg: '' };
    let sum = 0;
    for (let i = 0; i < Math.abs(n); i++) {
      if (n > 0) {
        const p = this.buyPrice(good, district);
        if (this.carried >= this.capacity) { if (!i) return { ok: false, msg: t('Mehr kannst du nicht unterbringen.') }; break; }
        if (st.dirtyCash < p) { if (!i) return { ok: false, msg: t('Du brauchst {sum}.', { sum: eur(p) }) }; break; }
        st.dirtyCash -= p; sum -= p; stock[good] = (stock[good] || 0) + 1; this.s.sold[key] = (this.s.sold[key] || 0) - 1;
      } else {
        if (!stock[good]) { if (!i) return { ok: false, msg: t('Davon hast du nichts mehr.') }; break; }
        const p = this.sellPrice(good, district);
        st.dirtyCash += p; sum += p; stock[good] -= 1; this.s.sold[key] = (this.s.sold[key] || 0) + 1;
      }
    }
    if (sum) this.engine.addHeat(Math.abs(sum) / 6000);
    return { ok: true, sum, msg: '' };
  }
  seize() { const n = this.carried; this.s.stock = {}; return n; }
}
