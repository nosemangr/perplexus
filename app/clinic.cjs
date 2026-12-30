// Perplexus. Copyright (C) 2026 Noseman. SPDX-License-Identifier: GPL-3.0-only
// The clinic: what Perplexus is told when the player accepts a reading, and the check on what he writes.
'use strict';
const { str, say, few, arr, obj } = require('./plan.cjs');
const M = require('./menu.js');
const list = (a) => a.map((x) => '- ' + x).join('\n');

function clinicText(t, brief) {
  const i = t.info, facts = obj(i.facts), qa = arr(i.qa), old = arr(i.readings), nr = old.length + 1, here = t.qa;
  const size = 'FOUR paragraphs of 60 to 90 words. This is your final verdict on him, the whole case from first level to last: what you believed, what he taught you, what he will never fix.'
    + (i.won ? ' He beat you. Concede like a doctor who blames the patient.' : i.died ? ' He is dead. Speak over the body, warmly and unfairly.' : ' He gave up the maze and came to you by himself. That is your victory. Enjoy it openly.')
    + (nr === 1 && !(i.levels > 3) ? ' You hardly know him, so be absurdly sure of yourself.' : ' Name one pattern or contradiction across his levels, his answers or your earlier readings.');
  const ask = !here.length && !t.asked2;
  return `HE ACCEPTED A SESSION IN YOUR CLINIC. The run is over: there is no next maze to build now. This is reading number ${nr} for him.
${here.length ? here.map((x) => `You asked: "${x.q}" He answered: "${x.a}"`).join('\n') + '\n' : ''}
${ask ? `First call ask_patient ONCE with turn "${t.id}": one personal question for the couch, and 3 or 4 answers in his voice. ${brief} Then write.\n` : ''}Write his reading and call send_reading with turn "${t.id}". Half therapist, half horoscope: planets, omens and fate, but every omen comes from what he really did. Patronising, funny, oddly accurate. He will print it.
- paragraphs: ${size}
- condition: an invented diagnosis, under 6 words. diagnosis: one spoken sentence.
- evidence: at least 3 facts, mostly the total_ ones, from the list below, by key, and what each one means about him. The game prints the real number, so don't repeat it.
- fortune: one line fit for a fortune cookie. unlucky_habit: a few words. prescription: one absurd instruction he could really follow.
- lucky_direction: north, south, east or west.${i.won ? '' : ' He may come back to the maze one day, so it may help him or lead him into trouble.\n- Hint, without explaining, at one thing you expect him to do if he dares to come back. He may use it to prove you wrong.'}
${t.asked2 || ask ? '' : `If one more answer would make it much better, call ask_patient ONCE before you write. Otherwise write now. ${brief}\n`}
FACTS
${Object.entries(facts).map(([k, v]) => `- ${k}: ${str(v, 160)}`).join('\n')}
${qa.length ? '\nWHAT HE TOLD YOU BEFORE\n' + list(qa.map((x) => `"${str(obj(x).q, 200)}" He said: "${str(obj(x).a, 140)}"`)) + '\n' : ''}${old.length ? '\nYOUR EARLIER READINGS. Never repeat them.\n' + list(old.slice(-4).map((x) => `${str(obj(x).condition, 60)}. Fortune: ${str(obj(x).fortune, 200)}`)) + '\n' : ''}${i.refused ? `\nHe has refused your sessions ${Number(i.refused) || 1} time${Number(i.refused) > 1 ? 's' : ''} before this. Mention it if it hurts.\n` : ''}`;
}

// -> { reading, problems }. reading is null when there is nothing worth printing
function readReading(raw, t) {
  const r = obj(raw), bad = [], facts = obj(t.info.facts), want = 4, keys = Object.keys(facts);
  let p = arr(r.paragraphs).map((x) => say(typeof x === 'string' ? x : obj(x).text, 1800)).filter(Boolean);
  if (p.length === 1 && typeof r.paragraphs === 'string') p = r.paragraphs.split(/\n\s*\n/).map((x) => say(x, 1800)).filter(Boolean);
  p = p.slice(0, want + 1);
  if (p.length < want) bad.push(`paragraphs: write ${want}, got ${p.length}`);
  const out = { paragraphs: p };
  for (const [k, n] of [['condition', 60], ['diagnosis', 400], ['fortune', 320], ['unlucky_habit', 160], ['prescription', 400]]) { out[k] = k === 'condition' ? few(r[k], n) : say(r[k], n); if (!out[k]) bad.push(k + ' is missing'); }
  const side = str(r.lucky_direction, 20).toLowerCase();
  out.lucky_direction = M.SIDES.find((s) => side.includes(s)) || '';
  if (!out.lucky_direction) bad.push('lucky_direction must be north, south, east or west');
  out.evidence = [];
  for (const e of arr(r.evidence)) {
    const q = obj(e), k = str(q.fact, 40).toLowerCase().replace(/[\s-]+/g, '_'), means = say(q.means, 340);
    if (!facts[k] || !means || out.evidence.some((x) => x.key === k)) continue;
    out.evidence.push({ key: k, fact: str(facts[k], 160), means });
  }
  out.evidence = out.evidence.slice(0, 4);
  if (out.evidence.length < 3) bad.push(`evidence needs 3 different facts, each with "means". Keys: ${keys.join(', ')}`);
  return { reading: p.length ? out : null, problems: bad };
}
module.exports = { clinicText, readReading };
