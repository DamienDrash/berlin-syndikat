import { describe, it, expect } from 'vitest';
import { MISSIONS, CONTACTS, STREET_NPCS, WEAPONS, VEHICLE_CLASSES, TASKS, BACKGROUNDS, MISSION_CATS } from '../src/data/streetCatalog.js';

const weaponIds = new Set(WEAPONS.map((w) => w.id).concat(['none']));
const missionIds = new Set(MISSIONS.map((m) => m.id));
const STEP_TYPES = new Set(['goto', 'hold', 'fight', 'evade', 'drive', 'steal', 'search', 'deliver', 'race']);

describe('Spieldaten', () => {
  it('Auftrags-IDs sind eindeutig', () => {
    expect(missionIds.size).toBe(MISSIONS.length);
  });

  it('jeder Auftrag ist vollständig und verweist nur auf Bekanntes', () => {
    const cats = new Set(Array.isArray(MISSION_CATS) ? MISSION_CATS.map((c) => c.id) : Object.keys(MISSION_CATS));
    MISSIONS.forEach((m) => {
      expect(cats.has(m.cat), `${m.id}: Kategorie ${m.cat}`).toBe(true);
      expect(m.steps.length, m.id).toBeGreaterThan(0);
      expect(m.reward, m.id).toBeTruthy();
      m.steps.forEach((st) => {
        expect(STEP_TYPES.has(st.type), `${m.id}: ${st.type}`).toBe(true);
        expect(st.text, m.id).toBeTruthy();
        if (st.type === 'steal') expect(VEHICLE_CLASSES[st.vclass], `${m.id}: ${st.vclass}`).toBeTruthy();
        if (st.enemies) {
          expect(weaponIds.has(st.enemies.weapon), `${m.id}: ${st.enemies.weapon}`).toBe(true);
          if (st.enemies.bossWeapon) expect(weaponIds.has(st.enemies.bossWeapon), m.id).toBe(true);
        }
      });
      if (m.giveWeapon) expect(weaponIds.has(m.giveWeapon)).toBe(true);
      m.steps.filter((st) => st.giveWeapon).forEach((st) => expect(weaponIds.has(st.giveWeapon)).toBe(true));
    });
  });

  it('Kontakte und Leute auf der Straße vergeben nur existierende Aufträge', () => {
    [...CONTACTS, ...STREET_NPCS].forEach((c) => c.pool.forEach((id) => expect(missionIds.has(id), `${c.id} -> ${id}`).toBe(true)));
  });

  it('Hintergründe starten mit gültiger Waffe', () => {
    BACKGROUNDS.forEach((b) => { if (b.weapon) expect(weaponIds.has(b.weapon), b.id).toBe(true); });
    expect(TASKS.length).toBeGreaterThan(5);
  });
});
