import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(f, 'utf8');

// Eine Version, viele Stellen: Wer sie erhöht, soll keine davon vergessen
describe('Version', () => {
  const { version } = JSON.parse(read('package.json')), lock = JSON.parse(read('package-lock.json'));

  it('steht überall gleich', () => {
    expect([lock.version, lock.packages[''].version]).toEqual([version, version]);
    ['README.md', 'README.en.md'].forEach((f) => expect(read(f), f).toContain(`badge/version-${version}-`));
    ['CHANGELOG.md', 'CHANGELOG.en.md'].forEach((f) => expect(read(f).match(/^## (\S+)/m)[1], f).toBe(version));
  });
});
