// Perplexus. Copyright (C) 2026 Noseman. SPDX-License-Identifier: GPL-3.0-only
// Every question Perplexus ever asked, over all games. It gives him a subject, shows him the old ones, and sends a repeat back to him.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const { str, say, arr, obj } = require('./plan.cjs');
const SUBJECTS = ['childhood', 'a parent or a teacher', 'money', 'pride', 'a lie he told', 'losing', 'winning', 'being watched', 'being alone', 'friendship', 'envy', 'revenge', 'guilt', 'a secret', 'getting old', 'sleep and dreams', 'food and appetite', 'patience', 'laziness', 'work and bosses',
  'being laughed at', 'asking for help', 'saying sorry', 'being wrong', 'obedience and rules', 'cheating', 'trust', 'jealousy', 'the first thing he ever broke', 'something he never finished', 'being forgotten', 'praise', 'small cruelties', 'courage', 'superstition and luck', 'habits', 'his reputation', 'regret', 'love',
  'boredom', 'control', 'promises', 'what he does when nobody looks', 'machines and what he thinks of them', 'his temper', 'what he would save from a fire', 'the last time he was surprised', 'quitting'];
const STOP = new Set(('a about after again all am an and any are as at be because been before being but by came can come could did do does doing done dont even ever every for from get give go going got had has have he her him his how i if in into is it its just like me more most much my never no not now of off on one or our out over own say she so some still such tell than that the their them then there these they thing think this those through to too up us very want was we were what when where which while who whose why will with would you your yourself actually really '
  + 'two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred second minute time').split(' '));
const flat = (s) => str(s, 500).toLowerCase().replace(/[\u2018\u2019']/g, '').replace(/[^a-z0-9\u00c0-\u024f]+/g, ' ').trim();
const stem = (w) => w.replace(/(ing|ed|es|s)$/, '').replace(/(.)\1$/, '$1').replace(/e$/, '');
const words = (s) => new Set(flat(s).split(' ').filter((w) => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w)).map(stem));
function near(a, b) {        // 0 = nothing in common, 1 = the same question
  if (flat(a) === flat(b)) return 1;
  const x = words(a), y = words(b), n = [...x].filter((w) => y.has(w)).length;
  return n < 2 ? 0 : n / Math.min(x.size, y.size) * (n === 2 ? 0.9 : 1);
}
const pair = (q) => /\bor\b/.test(flat(q).replace(/more or less|sooner or later|or so\b/g, ''));     // "is it this, or that?"

module.exports = (file, saves) => {
  let all = null;
  function load() {
    if (all) return all;
    try { all = arr(JSON.parse(fs.readFileSync(file, 'utf8'))).filter((x) => obj(x).q); return all; } catch {}
    all = [];                // the first time: collect them from the saved games, oldest first
    for (const g of arr(saves()).slice().reverse()) {
      const d = obj(obj(g).dir), said = new Map(arr(d.qa).map((x) => [obj(x).q, obj(x).a]));
      for (const q of new Set([...arr(d.asked), ...said.keys()])) if (typeof q === 'string' && q && !all.some((x) => x.q === q)) all.push({ q, answers: said.get(q) ? [said.get(q)] : [], subject: '' });
    }
    return all;
  }
  // one that has not been used for the longest time
  function subject(t) {
    if (t.subject) return t.subject;
    const used = load().map((x) => x.subject), last = (s) => used.lastIndexOf(s), low = Math.min(...SUBJECTS.map(last));
    const pick = SUBJECTS.filter((s) => last(s) === low);
    return t.subject = pick[Math.floor(Math.random() * pick.length)];
  }
  const mayPair = () => !load().slice(-3).some((x) => pair(x.q));
  return {
    pair, near,
    brief(t, full) {
      const l = load();
      return `The question's subject: ${subject(t)}. Ask about him and his life outside the maze, not about his shots, turns, pauses or route. Those belong in ${full ? 'the analysis' : 'the reading'}. ${mayPair() ? 'Any form.' : 'Do not let him choose between two explanations: no "or" in the question.'}`
        + (full && l.length ? `\n\nEVERY QUESTION HERE IS USED UP, in this game or an earlier one. Yours must have another idea and another shape:\n${l.slice(-60).map((x) => '- ' + x.q).join('\n')}\nUsed answers, never offer them again:\n${[...new Set(l.slice(-12).flatMap((x) => arr(x.answers)))].slice(-24).map((x) => '- ' + x).join('\n')}` : '');
    },
    // what is wrong with a new question. One rewrite, and a second one only for a question he has really asked before
    check(t, q, answers) {
      const n = t.back || 0, bad = [], l = load();
      if (n > 1) return '';
      let top = 0, old = '';
      for (const x of l) { const v = near(q, x.q); if (v > top) { top = v; old = x.q; } }
      if (top >= (n ? 0.85 : 0.5)) bad.push(`You already asked him: "${old}" Ask something with another idea.`);
      if (!n) {
        if (!mayPair() && pair(q)) bad.push('No choice between two explanations this time: leave "or" out of the question.');
        const used = new Set(l.slice(-60).flatMap((x) => arr(x.answers)).map(flat)), again = arr(answers).map((x) => say(typeof x === 'string' ? x : obj(x).text, 200)).filter((x) => used.has(flat(x)));
        if (again.length) bad.push(`He has seen these answers before: ${again.map((x) => `"${x}"`).join(', ')}. Write new ones.`);
      }
      if (bad.length) t.back = n + 1;
      return bad.join('\n- ');
    },
    keep(t, q, answers) {
      load().push({ q, answers, subject: t.subject || '', at: new Date().toISOString() });
      all = all.slice(-400); t.subject = ''; t.back = 0;
      try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file + '.part', JSON.stringify(all)); fs.renameSync(file + '.part', file); } catch (e) { console.log('Questions not saved: ' + e.message); }
    },
  };
};
