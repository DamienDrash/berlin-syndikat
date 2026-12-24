import { TAPES } from './data/secrets/tapes.js';
import { SPATZ } from './data/secrets/spatz.js';
import { tx } from './data/story/dsl.js';
import { SecretSites } from './engine/secretSites.js';
import { DISTRICTS } from './data/gameCatalog.js';
import { BerlinWorld } from './engine/berlinWorld.js';
import { GameEngine } from './engine/gameState.js';
import { UIController } from './ui/uiController.js';
import { sfx, RADIO, TAPE_STATION } from './engine/sound.js';
import { settings } from './engine/settings.js';
import { WEATHER } from './engine/weather.js';
import { ErrorReporter } from './engine/errorReport.js';
import { MenuNav } from './ui/menuNav.js';
import { Shell } from './ui/shell.js';
import { Tutorial } from './ui/tutorial.js';
import { StoryUi } from './ui/storyUi.js';
import { t } from './i18n/index.js';


// Startet das Spiel – erst aufrufen, wenn die Kartenübersicht geladen ist
export function startGame() {
  const container = document.getElementById('canvas-container');

  let ui = null;
  let world = null;
  let shell = null;
  let engine = null;

  // Fehlerberichte zuerst, damit auch Startfehler erfasst werden
  const reporter = new ErrorReporter({
    getContext: () => {
      if (!engine) return { phase: 'start' };
      const s = engine.state;
      return {
        tag: engine.clockDay, stunde: Math.floor(engine.clockHour), stufe: s.tier, crew: s.crew.length, kieze: engine.ownedKieze().length,
        modus: world ? world.mode : '-', grafik: world && world.quality ? world.quality.id : '-',
        auftrag: engine.activeJob ? engine.activeJob.job.tplId || 'ja' : 'nein', haft: engine.isJailed() ? 'ja' : 'nein'
      };
    },
    // Diese Texte werden aus jedem Bericht entfernt
    getSecrets: () => (engine ? [engine.state.orgName, engine.state.bossName, ...engine.state.crew.map((m) => m.name)] : []),
    onFatal: (r) => { if (shell) shell.showCrash(r); }
  }).install();

  function startupFailure(err) {
    const lbl = document.getElementById('boot-label');
    if (lbl) lbl.textContent = t('Start fehlgeschlagen');
    throw err;
  }

  engine = new GameEngine({
    onSaveError: (msg) => { if (ui) ui.toast(msg || t('Speichern fehlgeschlagen'), 'error'); },
    onBossReleased: () => {
      if (!world) return;
      world.missions.health = Math.round(engine.maxHp() * 0.35);
      world.player.teleport(world.missions.precinct.x + 12, world.missions.precinct.z + 6);
      world.pendingSnap = true;
      if (ui) ui.toast(t('Wieder draußen – ausgezehrt und unter Beobachtung. Halt dich eine Weile zurück.'), 'error');
    },
    onStateChange: () => {
      if (ui) ui.renderTopHud();
    },
    onHourTick: () => {
      if (ui) {
        ui.renderTopHud();
        if (ui.journalOpen && ui.activeTab === 'turf') ui.renderDistrictSidebar();
        ui.renderRightPanel(false);
      }
    },
    onTicker: (msg) => { if (ui) ui.setTicker(msg); },
    onToast: (msg, type) => { if (ui) ui.toast(msg, type); },
    onEvent: (ev) => { if (ui) ui.showEventModal(ev); },
    onVictory: () => { if (ui) ui.showVictory(); },
    onPolicePatrol: (districtId) => { if (world) world.spawnPolicePatrol(districtId); }
  });

  try {
    world = new BerlinWorld(container, DISTRICTS, {
      onSelectDistrict: (districtId) => {
        engine.selectDistrict(districtId);
        if (ui) ui.renderAll();
      },
      onPlaceBusinessAt: (bizId, districtId, wx, wz) => {
        const kid = engine.kiezAt(wx, wz) || engine.state.selectedKiezId;
        const res = engine.buyFront(bizId, kid, wx, wz);
        if (res.ok) world.syncBusinesses(engine.state.fronts);
        if (ui) { ui.toast(res.msg, res.ok ? 'success' : 'error'); ui.renderAll(); }
      },
      onPlayerMove: (loc) => {
        if (ui) ui.updateStreetBanner(loc);
      },
      onPlayerToast: (msg) => {
        sfx.click();
        if (ui) ui.toast(msg, 'info');
      },
      onToggleMode: () => {
        if (ui) ui.setViewMode(world.mode === 'street' ? 'city' : 'street');
      }
    });
  } catch (err) {
    reporter.capture(err, { source: 'start' });
    startupFailure(err);
  }

  // Straße <-> Spiellogik
  const W_FIST = { def: { id: 'faust', name: t('Fäuste'), type: 'melee', dmg: 14, range: 1.6, rate: 0.35 }, ammo: 0 };
  world.missions.cb = {
    storm: () => engine.weather.kind === 'gewitter',
    getWanted: () => engine.state.wanted,
    addWanted: (n) => { engine.addWanted(n); if (ui) ui.renderTopHud(); },
    decayWanted: (n) => engine.decayWanted(n),
    getTier: () => engine.state.tier,
    getPoliceLevel: () => ({ ...engine.policeLevel(), tier: engine.state.tier }),
    kiezAt: (x, z) => engine.kiezAt(x, z),
    getWeapon: () => {
      const def = engine.equippedWeapon();
      return def ? { def, ammo: engine.ammo(def.id) } : W_FIST;
    },
    hasWeapon: (id) => id in engine.state.player.weapons,
    spendAmmo: (id, n) => engine.spendAmmo(id, n),
    getArmor: () => engine.state.player.armor,
    setArmor: (v) => { engine.state.player.armor = Math.max(0, v); },
    getPlayerStats: () => ({
      maxHp: engine.maxHp(), meleeMult: engine.meleeMult(), schiessen: engine.attr('schiessen'),
      ausdauer: engine.attr('ausdauer'), crackMult: engine.crackMult(), alarm: engine.alarmChance()
    }),
    gainXp: (attr, xp) => engine.gainAttrXp(attr, xp),
    onVehicleStolen: (type, police) => engine.vehicleStolen(type, police),
    onComplete: (uid, kiezId, escorts) => {
      escorts.filter((e) => e.down).forEach((e) => engine.injureMember(e.uid, 18));
      const msg = engine.completeMission(uid, kiezId, escorts);
      if (ui) { ui.toast(msg, 'success'); ui.renderAll(); }
    },
    onFail: (uid, reason) => {
      const msg = engine.failMission(uid, reason);
      if (ui) { ui.toast(msg, 'error'); ui.renderAll(); }
    },
    onEscortDown: (uid) => engine.injureMember(uid, 18),
    onWarning: () => {
      const msg = engine.policeWarning();
      if (ui) { ui.toast(msg, 'error'); ui.renderAll(); }
    },
    onArrest: () => {
      const msg = engine.bossArrested();
      if (ui) { ui.toast(msg, 'error'); ui.renderAll(); }
    },
    onKnockout: () => {
      const msg = engine.bossKnockedOut();
      if (ui) { ui.toast(msg, 'error'); ui.renderAll(); }
    },
    onToast: (msg, type) => { if (ui) ui.toast(msg, type || 'info'); },
    onHurt: () => {
      if (settings.values.reduceMotion) return;
      const el = document.getElementById('hurt-flash');
      el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    }
  };

  // Leute auf der Straße & Hehler
  world.streetLife.cb = {
    busy: () => !!world.missions.active || engine.isJailed() || !!engine.activeEvent,
    onTalk: (npc, x, z) => {
      sfx.click();
      const o = engine.streetOffer(npc.id, engine.kiezAt(x, z) || engine.state.homeKiezId);
      if (!o && ui) ui.toast(t('{name}: „Hab grad nichts für dich.“', { name: npc.name }), 'info');
    },
    onSellVehicle: (type) => {
      const res = engine.sellVehicle(type);
      sfx.cash();
      if (ui) { ui.toast(res.msg, res.ok ? 'success' : 'error'); ui.renderAll(); }
    }
  };

  world.cb.getWeaponCount = () => engine.ownedWeapons().length;
  world.cb.onWeaponSlot = (n) => {
    const target = engine.ownedWeapons()[n - 1];
    if (!target) return;
    const res = engine.equip(target.id);
    if (ui && res.ok) ui.toast(res.msg, 'info');
  };

  // Geheimes Berlin: Kameras und Verstecktes auf der Straße
  engine.secrets.where = () => (world.mode === 'street' ? { x: world.player.pos.x, z: world.player.pos.z, district: world.districtAt(world.player.pos.x, world.player.pos.z) } : null);
  world.streetLife.secrets = new SecretSites(world, engine.secrets, {
    onReset: () => { if (world.streetLife.eggs) world.streetLife.eggs.reset(); sfx.tapes = engine.secrets.found('tape').map((x) => x.i); sfx.tapeAt = 0; },
    onFind: ({ site, n, of, complete, respect }) => {
      const tape = site.kind === 'tape';
      sfx.tapes = engine.secrets.found('tape').map((x) => x.i);
      sfx.unlock();
      if (ui) {
        ui.toast(tape ? t('Mixtape „{name}“ gefunden ({n} von {m}). Es läuft jetzt im Autoradio. +{r} Respekt', { name: TAPES[site.i].name, n, m: of, r: respect })
          : `${t('Aufkleber von Spatz, {n} von {m}:', { n, m: of })} ${tx(SPATZ[site.i])}`, 'success');
        if (complete) ui.toast(tape ? t('Alle zwölf Mixtapes. Das Regal im Hinterzimmer ist voll.') : t('Das Bild von Spatz ist komplett. Es hängt im Hinterzimmer.'), 'success');
        ui.renderAll();
      }
    },
    onCamera: ({ cam, clear, broken, of, respect }) => {
      const district = t(engine.state.districts.find((d) => d.id === cam.district).name);
      if (ui) {
        ui.toast(clear ? t('{district} ist blind: Alle Kameras sind aus, die Fahndung steigt hier ab jetzt langsamer. +{r} Respekt', { district, r: respect })
          : t('Kamera zerstört: {district} {n} von {m}. +{r} Respekt', { district, n: broken, m: of, r: respect }), 'success');
        ui.renderAll();
      }
    }
  });

  ui = new UIController(engine, world);
  world.applyQuality();
  shell = new Shell({ engine, world, ui, reporter });
  const tutorial = new Tutorial({ engine, world, story: () => ui.story });
  tutorial.journalOpen = () => ui.journalOpen;
  const story = new StoryUi({ engine, world, ui, bossFace: () => ui.bossFace() });
  ui.shell = shell;
  ui.story = story;
  world.streetLife.storyHint = () => story.hint();
  ui.tutorial = tutorial;
  world.cb.onPause = () => { if (story.open) return; if (ui.journalOpen) ui.closeJournal(); else shell.togglePause(); };
  world.cb.onJournal = () => { if (shell.inGame && !shell.view && !story.open) ui.toggleJournal(); };
  world.cb.onDriveView = (view) => ui.setDriveView(view);
  // Radio: G schaltet weiter; der Sender bleibt gespeichert
  world.cb.onRadio = () => {
    // auf dem Mixtape-Platz erst alle Bänder durchgehen, dann wieder zum ersten Sender
    const cur = settings.values.radio || 1, more = cur === TAPE_STATION && sfx.tapeAt + 1 < sfx.tapes.length;
    let next = more ? cur : (cur % (RADIO.length - 1)) + 1;
    if (next === TAPE_STATION && !sfx.tapes.length) next = 1;
    sfx.tapeAt = more ? sfx.tapeAt + 1 : 0;
    settings.set('radio', next);
    sfx.setStation(next);
    ui.showRadio(next === TAPE_STATION ? `${RADIO[next].name}: ${TAPES[sfx.tapes[sfx.tapeAt]].name}` : RADIO[next].name);
  };
  // Menüs ohne Maus: das oberste offene Fenster bekommt Pfeiltasten und Gamepad
  const el = (id) => document.getElementById(id), shown = (id) => !el(id).classList.contains('hidden');
  world.nav = new MenuNav({
    box: () => (shell.capture || story.open ? null : shell.creatorOpen() ? el('start-modal') : shell.view ? shell.elBox : shown('jail-screen') ? el('jail-screen') : shown('event-modal') ? el('event-modal') : ui.journalOpen ? ui.elJournal : null),
    back: () => {
      if (shell.creatorOpen()) el('btn-creator-back').click();
      else if (shell.view) { if (shell.view !== 'title' && shell.view !== 'age') shell.back(); } else if (ui.journalOpen && !shown('event-modal') && !shown('jail-screen')) ui.closeJournal();
    },
    tab: (d) => {
      const list = [...(shell.creatorOpen() ? document.querySelectorAll('#start-modal .ctab') : shell.view ? shell.elBox.querySelectorAll('.stab, [data-shell="stab"], [data-shell="ltab"]') : ui.journalOpen ? ui.elJournal.querySelectorAll('.tab-btn') : [])];
      const i = list.findIndex((b) => b.classList.contains('active') || b.classList.contains('sel') || b.getAttribute('aria-selected') === 'true');
      if (list.length) list[(Math.max(0, i) + d + list.length) % list.length].click();
    }
  });
  world.inputBlocked = () => shell.blocksGame || story.open || ui.journalOpen || engine.isJailed();
  world.renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    reporter.capture(new Error('WebGL-Kontext verloren (Grafiktreiber zurückgesetzt)'), { source: 'webgl', fatal: true });
  });
  world.setSelectedDistrict(engine.state.selectedDistrictId, false);
  world.updateTimeOfDay(engine.clockHour, engine.weather);
  ui.renderAll();
  ui.updateStreetBanner(world.getPlayerLocationInfo());

  const DEV = import.meta.env.DEV;
  if (DEV && new URLSearchParams(window.location.search).has('debug')) {
    window.__world = world;
    window.__engine = engine;
    window.__ui = ui;
    window.__story = story;
  }

  // Optionale Vorschau-Presets (?shot=street|city|mitte_car|night|innenraum|spaeti|club|werkstatt|syndikat)
  const shotPreset = DEV ? new URLSearchParams(window.location.search).get('shot') : null;
  if (shotPreset) {
    window.__world = world;
    window.__engine = engine;
    window.__ui = ui;
    localStorage.setItem('berlin_syndikat_age_ok', '1');
    engine.startNewGame({ orgName: 'Kiez-Kommando', bossName: 'Tarek', homeKiezId: 'sonnenallee', background: 'ex_soldat' });
    engine.state.tutorial.done = true;
    ui._afterLoad();
    const roomShot = ['innenraum', 'spaeti', 'club', 'werkstatt'].includes(shotPreset);
    if (roomShot) world.hideout.enter(shotPreset);
    if (shotPreset !== 'street' && !roomShot) {
      // Fortgeschrittener Spielstand zum Ansehen
      const s = engine.state;
      s.tier = 3;
      s.respect = 520;
      s.dirtyCash = 48000;
      s.cleanCash = 26000;
      for (let i = 0; i < 6; i++) s.crew.push(engine.makeRecruit(['schlaeger', 'dealer', 'fahrer', 'vollstrecker'][i % 4]));
      ['sonnenallee', 'tempelhofer_damm', 'weissensee'].forEach((id) => {
        const k = engine.kiez(id);
        k.owner = 'player'; k.inf = 100; k.rackets = ['ecke', 'schutzgeld'];
      });
      engine.buyFront('spaeti', 'sonnenallee');
      engine.buyFront('shisha', 'sonnenallee');
      engine._recalcControl(s);
      world.syncBusinesses(s.fronts);
    }
    if (shotPreset === 'city') {
      ui.setViewMode('city', true);
      world.zoom = world.desiredZoom;
      world.camTarget.copy(world.camDesiredTarget);
    } else if (shotPreset === 'mitte_car') {
      world.teleportPlayerToDistrict('mitte');
      world.player.enterVehicle('sports', '#d9480f');
      engine.state.wanted = 2;
    } else if (shotPreset === 'night') {
      engine.setClock(22);
      world.teleportPlayerToDistrict('friedrichshain_kreuzberg');
    }
    // ?wetter=regen hält das Wetter fest, ?stunde=22 stellt die Uhr
    const q = new URLSearchParams(window.location.search);
    if (q.has('stunde')) engine.setClock(Number(q.get('stunde')) || 0);
    if (WEATHER[q.get('wetter')]) engine.weather.force(q.get('wetter'));
    ui.renderAll();
    ui.updateStreetBanner(world.getPlayerLocationInfo());
  }

  let lastFrame = performance.now();
  let ambushT = 30;
  let frameErrors = 0;
  let lastInCar = false;

  // Ton startet erst nach der ersten Eingabe (Browser-Regel)
  const startAudio = () => {
    sfx.startAmbient();
    world.weatherView.onThunder = (dist) => { world.thunderAt = world.missions?.time; sfx.thunder(dist, world.hideout.active || world.cockpitActive); };
    sfx.startMusic();
    window.removeEventListener('pointerdown', startAudio);
    window.removeEventListener('keydown', startAudio);
  };
  window.addEventListener('pointerdown', startAudio);
  window.addEventListener('keydown', startAudio);

  function updateAudio(dt) {
    const p = world.player;
    const street = world.mode === 'street' && !world.hideout.active;
    const running = shell.inGame && !shell.blocksGame;
    const vt = p.vehicleType || '';
    sfx.setEngine(running && street && Boolean(p.inVehicle), Math.min(1, Math.abs(p.speed || 0) / 30),
      p.inVehicle === 'bike' ? 'bike' : (['bus', 'van', 'tram'].includes(vt) ? 'heavy' : 'car'));
    let siren = 0;
    if (running && street) {
      world.traffic.policeCars.forEach((c) => {
        const d = Math.hypot(c.mesh.position.x - p.pos.x, c.mesh.position.z - p.pos.z);
        siren = Math.max(siren, 1 - d / 260);
      });
    }
    sfx.setSiren(engine.state.wanted > 0 ? siren : 0);
    sfx.setMusicIntensity(running ? engine.state.wanted / 5 : 0);
    sfx.updateAmbient(dt, { hour: engine.clockHour, busy: street ? 0.7 : 0.3, street: running && street });
    sfx.setWeather(running ? engine.weather : null, !street || world.cockpitActive);
  }

  let multi = null;               // gemeinsame Stadt (kommt nach)
  let crew = null;                // Gespräche mit der Crew, Rückblick, Erfolge (kommt nach)
  let coups = null;               // Pinnwand und große Coups (kommt nach)
  let street = null;              // Radio, Zeitung, Markt (kommt nach)
  function gameFrame(dt) {
    const startOpen = !document.getElementById('start-modal').classList.contains('hidden');
    if (!startOpen) engine.tick(dt);

    // Spielerwerte an die Figur geben
    world.player.footMult = engine.footMult();
    world.player.driveMult = engine.driveMult();
    // Rivalen lauern in feindlichen Revieren
    ambushT -= dt;
    if (ambushT <= 0) {
      ambushT = 25;
      if (shell.inGame && !shell.blocksGame && world.mode === 'street' && !world.hideout.active && !world.missions.active && !engine.activeEvent && !engine.isJailed()) {
        const p = world.player.pos;
        const kid = engine.kiezAt(p.x, p.z, 900);
        const k = kid ? engine.kiez(kid) : null;
        const r = k && k.owner && k.owner !== 'player' ? engine.rival(k.owner) : null;
        if (r && !r.allied && (r.war || r.relation <= -40) && Math.random() < (r.war ? 0.35 : 0.15)) ui.startAmbush(r.id);
      }
    }

    // Radio an, sobald man im Fahrzeug sitzt; zu Fuß läuft wieder die Spielmusik
    const inCar = !!world.player.inVehicle;
    if (inCar !== lastInCar) {
      lastInCar = inCar;
      let st = inCar ? (settings.values.radio || 1) : 0;
      if (st === TAPE_STATION && !sfx.tapes.length) st = 1;
      sfx.setStation(st);
      if (inCar) { ui.showRadio(RADIO[st].name); story.radio(); }
    }
    world.updateTimeOfDay(engine.clockHour, engine.weather);
    ui.drawCreator(dt);
    world.render(engine.getWantedStars());
    story.update(dt, performance.now() / 1000);
    if (street && !shell.blocksGame) street.update(dt);
    if (coups && !shell.blocksGame) coups.update(dt);
    if (crew && !shell.blocksGame) crew.update(dt);
    if (multi) multi.update(dt, performance.now() / 1000);
    ui.updateCockpit(dt);
    ui.updateFloatingLabels();
    ui.updateFrameHud(dt);
    ui.renderMinimap();
    shell.frame(dt);
    tutorial.update(dt, shell.inGame && !shell.blocksGame && !engine.isJailed());
    updateAudio(dt);
  }

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;
    try {
      gameFrame(dt);
      frameErrors = 0;
    } catch (err) {
      // Ein Fehler pro Bild darf das Spiel nicht einfrieren; wiederholt er sich, Fehlerdialog
      frameErrors += 1;
      reporter.capture(err, { source: 'frame', fatal: frameErrors === 3 });
      if (DEV) console.error(err);
    }
  }

  story.load().catch((err) => reporter.capture(err, { source: 'geschichten' }));
  // Bauwerke ohne Grundriss in der Karte und die Geheimnisse der Stadt kommen nach; das Spiel läuft auch ohne sie
  import('./engine/secretPlaces.js').then(({ SecretPlaces }) => { world.streetLife.places = new SecretPlaces(world); }).catch((err) => reporter.capture(err, { source: 'orte' }));
  import('./engine/eggs/index.js').then(({ Eggs }) => { world.streetLife.eggs = new Eggs({ world, engine, ui, story }); }).catch((err) => reporter.capture(err, { source: 'geheimnisse' }));
  import('./ui/multiUi.js').then(({ MultiUi }) => { multi = new MultiUi({ world, engine, ui, story, shell }); }).catch((err) => reporter.capture(err, { source: 'mehrspieler' }));
  // Ereignisse, Begegnungen, Nachrichten und Markt der lebendigen Straße
  Promise.all([import('./data/street/index.js'), import('./engine/street/scenes.js'), import('./engine/street/fairs.js'), import('./ui/streetUi.js'), import('./engine/iso/rooms/kiez.js'), story.ready]).then(([data, { StreetScenes }, { Fairs }, { StreetUi }, { KIEZ_ROOMS }]) => {
    engine.street.attach(data);
    world.streetLife.scenes = new StreetScenes({ world, engine, ui, story });
    world.streetLife.fairs = new Fairs({ world, engine, ui, story });
    street = new StreetUi({ world, engine, ui, story });
    world.hideout.addRooms(KIEZ_ROOMS.map((r) => { const q = engine.story.place(r.place); return { ...r, x: q.x, z: q.z }; }));
    return Promise.all([import('./data/coups/index.js'), import('./ui/coupUi.js'), import('./engine/iso/rooms/coups.js')]);
  }).then(([data, { CoupUi }, { COUP_ROOMS }]) => {
    coups = new CoupUi({ world, engine, ui, story, data, rooms: COUP_ROOMS });
    return Promise.all([import('./data/crew/index.js'), import('./data/story/index.js'), import('./ui/crewUi.js'), import('./engine/finale/achievements.js'), import('./engine/rivalSigns.js')]);
  }).then(([data, { EPILOG }, { CrewUi }, { Achievements }, { RivalSigns }]) => {
    world.streetLife.signs = new RivalSigns(world, engine);
    const achievements = new Achievements(engine);
    crew = new CrewUi({ world, engine, ui, story, data: { ...data, EPILOG }, achievements });
    ui.achTab = () => CrewUi.tab(achievements, (o) => ui._card(o));
  })
    .catch((err) => reporter.capture(err, { source: 'strasse' }));
  if (shotPreset) { shell.inGame = true; shell._syncPause(); } else shell.boot();
  requestAnimationFrame(animate);
}
