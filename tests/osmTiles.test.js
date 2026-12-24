import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { OSM_OVERVIEW } from '../src/data/berlinMapGeo.js';

// Kacheln nachladen: Ein Aussetzer der Verbindung darf die Stadt nicht dauerhaft löschen
describe('Kacheln: Fehlversuche', () => {
  let sent, tiles, now;
  beforeEach(async () => {
    sent = []; now = 0;
    vi.stubGlobal('document', { baseURI: 'http://localhost/' });
    vi.stubGlobal('Worker', class { postMessage(m) { sent.push(m.key); } });
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    OSM_OVERVIEW.tiles = ['0_0'];
    const { OsmTileManager } = await import('../src/engine/osmTiles.js');
    tiles = new OsmTileManager({ add() {} }, {});
  });
  afterEach(() => { OSM_OVERVIEW.tiles = []; vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('fragt nach einem Aussetzer mit wachsendem Abstand erneut', () => {
    tiles.update(250, 250, 100);
    expect(sent).toEqual(['0_0']);
    tiles._onResult({ ok: false, key: '0_0', error: 'TypeError: Failed to fetch' });
    tiles.update(250, 250, 100);
    expect(sent.length).toBe(1);
    expect(tiles.isSettledAt(250, 250)).toBe(false);
    now = 1100; tiles.update(250, 250, 100);
    expect(sent.length).toBe(2);
    tiles._onResult({ ok: false, key: '0_0', error: 'Error: HTTP 503' });
    now = 2200; tiles.update(250, 250, 100);
    expect(sent.length).toBe(2);
    now = 20000; tiles.update(250, 250, 100);
    expect(sent.length).toBe(3);
  });

  it('fragt nach einer Kachel, die es nicht gibt, kein zweites Mal', () => {
    tiles.update(250, 250, 100);
    tiles._onResult({ ok: false, key: '0_0', error: 'Error: HTTP 404' });
    now = 60000; tiles.update(250, 250, 100);
    expect(sent.length).toBe(1);
  });
});
