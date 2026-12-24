import { tx } from '../data/story/dsl.js';
import { t } from '../i18n/index.js';

// Rückblick nach einem der vier Enden: nennt jede Entscheidung einzeln
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Alle Entscheidungen aus den Geschichten, nach Geschichte sortiert: [{ title, picks: [{ ch, text, day }] }]
export function decisions(engine) {
  const book = engine.story, out = new Map();
  book.s.choices.forEach((c) => {
    const arc = c.arc && book.arc(c.arc), chapter = arc && arc.chapters[c.ch];
    const o = chapter && chapter.steps.find((s) => s.id === c.id)?.options.find((x) => x.id === c.option);
    if (!o) return;
    if (!out.has(arc.id)) out.set(arc.id, { title: tx(arc.title), picks: [] });
    out.get(arc.id).picks.push({ ch: tx(chapter.title), text: tx(o.t), day: c.day });
  });
  return [...out.values()];
}

export function endingSheet(engine, EPILOG) {
  const s = engine.state, id = s.story.flags.finale_ende, E = EPILOG[id];
  if (!E) return null;
  const list = decisions(engine), quests = Object.values(s.crewLife.quests), coups = Object.values(s.coups.run).filter((r) => r.done).length;
  const fate = { bund: t('verbündet'), eingebunden: t('eingebunden'), besiegt: t('besiegt'), verraten: t('Bündnis zerbrochen'), gebrochen: t('von dir verraten'), gescheitert: t('hat dich geschlagen') };
  const rows = [
    [t('Tage in Berlin'), engine.clockDay], [t('Kieze'), engine.ownedKieze().length], [t('Leute'), s.crew.length - 1], [t('Aufträge'), s.stats.missions], [t('Große Coups'), coups], [t('Festnahmen'), s.stats.arrests]
  ].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  const html = `<div class="board-sheet ending" tabindex="0" style="--tint:${E.tint}"><h2>${esc(tx(E.title))}</h2><p class="board-brief">${t('{boss} und {org}', { boss: esc(s.bossName), org: esc(s.orgName) })}</p><dl class="board-plan">${rows}</dl>
    <h3>${t('Was du entschieden hast')}</h3><div class="ending-list">${list.map((a) => `<section><h4>${esc(a.title)}</h4><ul>${a.picks.map((p) => `<li><b>${t('Tag {n}', { n: p.day })}, ${esc(p.ch)}:</b> ${esc(p.text)}</li>`).join('')}</ul></section>`).join('')}
    <section><h4>${t('Rivalen')}</h4><ul>${s.rivals.map((r) => `<li><b>${esc(r.leader)}:</b> ${r.pact ? fate[r.pact] : !r.alive ? t('zerschlagen') : r.allied ? t('verbündet') : r.war ? t('im Krieg') : t('auf Abstand')}</li>`).join('')}</ul></section>
    <section><h4>${t('Deine Leute')}</h4><ul>${quests.map((q) => `<li><b>${esc(q.name)}:</b> ${q.good ? t('Du warst da, als es zählte.') : t('Du hast geholfen, so halb.')}</li>`).join('') || `<li>${t('Du hast nie gefragt, was sie wollen.')}</li>`}${s.story.flags.nachfolge_name ? `<li><b>${esc(s.story.flags.nachfolge_name)}:</b> ${id === 'ausstieg' ? t('führt jetzt deine Leute.') : t('wäre bereit gewesen zu übernehmen.')}</li>` : ''}</ul></section></div></div>`;
  const lines = E.lines.filter((l) => engine.story.test(l.if)).map((l) => ({ who: null, t: l.t }));
  return { html, lines };
}
