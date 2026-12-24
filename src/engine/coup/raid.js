import { STEP_KINDS } from '../storySteps.js';
import { sfx } from '../sound.js';
import { t } from '../../i18n/index.js';
import { Heist, HeistView } from './heist.js';

// Schrittart „raid“: führt den laufenden Auftrag aus der Straße in die Räume eines Coups und wieder zurück.
// cb: { coup(): laufender Coup aus dem CoupBook, talking(): Gespräch offen?, talk(lines), say(text, pos), strength() }
export function installRaid(world, engine, rooms, cb) {
  const sets = {}, view = new HeistView();
  const setOf = (id) => sets[id] || (sets[id] = { id: `coup_${id}`, build: rooms[id], people: [] });
  let run = null;

  const guest = {
    hint: () => (cb.talking() ? null : run && run.heist.hintText()),
    interact: () => { if (run && !cb.talking()) run.heist.interact(); },
    // Mausklick oder Angriffstaste: nur im Handgemenge
    strike: () => { if (run && !cb.talking() && run.heist.target()?.kind === 'hit') run.heist.interact(); },
    update(dt, time, move) {
      if (!run) return;
      const h = run.heist, r = run.r, room = world.hideout;
      if (r.active !== run.a) { close(); return; }          // Auftrag wurde von außen beendet
      h.pos.x = room.pos.x; h.pos.z = room.pos.z;
      if (!cb.talking()) h.update(Math.min(dt, 0.05), move);
      if (run && run.heist === h) view.update(h, time);
    }
  };

  function close() {
    view.detach();
    run = null;
    world.hideout.staged = false;
    if (world.hideout.guest) world.hideout.leave();
  }

  function show(i) {
    const set = setOf(run.ids[i]), h = run.heist;
    world.hideout.enterSet(set, guest, set.plan ? set.plan.heist.start : h.plans[i].heist.start);
    view.attach(set.scene, h);
  }

  function open(r, a, st) {
    const c = cb.coup();
    if (!c) { r._fail(t('Abgebrochen')); return; }
    // Räume einmal bauen, damit Hindernisse und Bild dieselben sind
    const plans = st.rooms.map((id) => { const s = setOf(id); if (!s.scene) world.hideout._build(s); return s.plan; });
    run = { r, a, ids: st.rooms, heist: null };
    const known = engine.coups.run(c.c.id).marks;
    let opened = false;
    run.heist = new Heist({
      plans, way: c.p.way, fx: { ...c.fx }, tier: c.c.tier, partner: c.c.partner, known, text: st.text, twistAt: c.c.twist?.after, twistRoom: c.c.twist?.room,
      strength: engine.meleeMult(),
      health: () => r.health,
      hurt: (n) => r._hurtPlayer(n),
      heal: (n) => { r.health = Math.min(r.maxHp, r.health + n); },
      say: (who, pair) => cb.say(Array.isArray(pair) ? pair : [pair, pair], who),
      twist: c.c.twist ? () => { if (opened) cb.talk(c.c.twist.lines); else setTimeout(() => cb.talk(c.c.twist.lines), 0); } : null,
      onRoom: (next) => { sfx.door(); view.detach(); next(); show(run.heist.idx); },
      onDone: (res) => {
        close();
        if (r.active !== a) return;
        if (res.down) { r._knockout(); return; }
        if (res.caught) { r._arrest(); return; }
        c.part *= res.part;
        c.alarm = c.alarm || res.alarm;
        sfx.door();
        r._nextStep();
      }
    });
    opened = true;
    sfx.door();
    show(0);
  }

  STEP_KINDS.raid = {
    enter(r, a) { a.wait = 0.6; },
    update(r, a, st, dt) {
      if (run && (run.a !== a || !world.hideout.active)) close();   // Raum von außen verlassen: von vorn
      if (r.player.inVehicle || cb.talking()) return;
      a.wait -= dt;
      if (a.wait <= 0 && !run) open(r, a, st);
    },
    hud: (r, a, st) => (run ? run.heist.hud() : { text: r.player.inVehicle ? t('Steig aus und geh zu Fuß hin') : st.text, dist: null })
  };
  return { effect: (k) => run && run.heist.effect(k), get heist() { return run && run.heist; } };
}
