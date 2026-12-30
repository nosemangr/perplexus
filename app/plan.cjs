// Perplexus. Copyright (C) 2026 Noseman. SPDX-License-Identifier: GPL-3.0-only
// Turns whatever Perplexus sends into something the game can carry out, and tells him what was wrong.
'use strict';
const M = require('./menu.js');
const keys = (o) => Array.isArray(o) ? o : Object.keys(o);
const str = (v, n) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '';
// a spoken text. Never cut in the middle of a sentence: too long means it ends at the last whole sentence that fits
const END = /[.!?]+["'”’)\]]*(?=\s|$)/g;
function say(v, n) {
  const t = str(v, 9999);
  if (t.length <= n) return t;
  let cut = 0;
  for (const m of t.matchAll(END)) { const e = m.index + m[0].length; if (cut && e > n) break; cut = e; if (e >= n) break; }
  return cut ? t.slice(0, cut) : t.slice(0, n).replace(/\s+\S*$/, '').replace(/[,;:\s]+$/, '') + '.';
}
const few = (v, n) => { const t = str(v, 200); return t.length <= n ? t : t.slice(0, n + 1).replace(/\s+\S*$/, ''); };   // a label: whole words only
const num = (v, lo, hi, d) => { const x = typeof v === 'string' && v.trim() ? Number(v) : v; return typeof x === 'number' && isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : d; };
const obj = (v) => {
  if (typeof v === 'string') { try { v = JSON.parse(v); } catch { return {}; } }
  return v && typeof v === 'object' ? v : {};
};
const arr = (v) => { if (typeof v === 'string') { try { v = JSON.parse(v); } catch { return v ? [v] : []; } } return Array.isArray(v) ? v : []; };
function one(v, list, bad, what, d) {
  const L = keys(list), k = str(String(v == null ? '' : v), 60).toLowerCase().replace(/[\s-]+/g, '_');
  const hit = L.find((x) => x.toLowerCase().replace(/[\s-]+/g, '_') === k);
  if (hit) return hit;
  if (k) bad.push(`${what} "${str(String(v), 40)}" does not exist. Use one of: ${L.join(', ')}`);
  return d;
}
const words = (t) => ' ' + t.toLowerCase().replace(/[^a-z]+/g, ' ') + ' ';
const names = (t) => M.SIDES.filter((s) => words(t).includes(' ' + s + ' ') || words(t).includes(' ' + s + 'ern '));

// ctx: { banned: claims used last level, laws/goals used recently }
function readPlan(raw, ctx) {
  const p = obj(raw), bad = [], c = ctx || {};
  const mz = obj(p.maze), out = { maze: {} };
  for (const k in M.MAZE) { const v = one(mz[k], M.MAZE[k], bad, 'maze.' + k, null); if (v) out.maze[k] = v; }
  out.title = str(p.title, 60);
  out.goal = one(p.goal, M.GOALS, bad, 'goal', null);
  out.twist = one(p.twist, M.TWISTS, bad, 'twist', 'none');
  out.law = one(p.law, M.LAWS, bad, 'law', 'none');
  if (!out.goal) bad.push('goal is missing');
  if (out.goal && out.goal === c.lastGoal) bad.push(`goal "${out.goal}" was used in the last level. Pick a different one`);
  if (out.law !== 'none' && out.law === c.lastLaw) bad.push(`law "${out.law}" was used in the last level. Pick a different one`);
  const s = obj(p.sides);
  out.sides = {};
  for (const k of ['goal', 'gift', 'ambush']) { const v = one(s[k], M.SIDES, bad, 'sides.' + k, null); if (v) out.sides[k] = v; }

  // surviving has no place to point at, so only the gift and the ambush get a tip there
  const t = obj(p.tips), tipped = out.goal === 'survive' ? ['gift', 'ambush'] : ['goal', 'gift', 'ambush'];
  out.lie = one(p.lie, tipped, bad, 'lie', null);
  if (!p.lie) bad.push('lie is missing');
  out.tips = {};
  for (const k of tipped) {
    const line = say(t[k], 260);
    if (!line) { bad.push(`tips.${k} is missing`); continue; }
    const said = names(line), real = out.sides[k];
    if (said.length !== 1) { bad.push(`tips.${k} must name exactly one side (north, south, east or west)`); continue; }
    if (!real) continue;
    if (k === out.lie && said[0] === real) { bad.push(`tips.${k} is your lie but it names the true side (${real})`); continue; }
    if (k !== out.lie && said[0] !== real) { bad.push(`tips.${k} says ${said[0]} but sides.${k} is ${real}. Only the "lie" tip may be false`); continue; }
    if (line.split(' ').length < 4) bad.push(`tips.${k} is only "${line}". Write a full sentence to him that names the side`);
    out.tips[k] = { text: line, side: said[0] };
  }

  const e = obj(p.minions);
  out.minions = { skills: {} };
  for (const b of M.BODIES) out.minions[b] = num(e[b], 0, 9, null);
  const sk = obj(e.skills);
  for (const b of M.BODIES) {
    out.minions.skills[b] = arr(sk[b]).slice(0, 4).map((v) => one(v, M.SKILLS, bad, 'skill', null)).filter(Boolean);
  }
  out.minions.kamikazes = num(e.kamikazes, 0, 4, 0);
  out.minions.tactic = one(e.tactic, M.TACTICS, bad, 'minions.tactic', null);
  out.cheat = one(p.cheat, M.CHEATS, bad, 'cheat', 'none');

  out.predictions = [];
  for (const r of arr(p.predictions)) {
    const q = obj(r), id = one(q.claim, M.PREDICTIONS, bad, 'prediction claim', null);
    if (!id || out.predictions.some((x) => x.claim === id)) continue;
    if ((c.banned || []).includes(id)) { bad.push(`prediction "${id}" was used in the last level. Pick a different one`); continue; }
    const will = q.will === true || q.will === 'true' ? true : q.will === false || q.will === 'false' ? false : null;
    if (will === null) { bad.push(`prediction "${id}" needs will: true or false`); continue; }
    if (out.predictions.length < 3) out.predictions.push({ claim: id, will, say: say(q.say, 260) });
  }
  if (out.predictions.length < 3) bad.push(`need 3 different predictions, got ${out.predictions.length} usable`);

  out.replies = [];
  const want = arr(c.answers).length, rp = arr(p.replies);
  for (let i = 0; i < want; i++) {
    const q = typeof rp[i] === 'string' ? { reaction: rp[i] } : obj(rp[i]);
    out.replies.push({ reaction: say(q.reaction, 700), vengeance: num(q.vengeance, 0, 10, null) });
    if (!out.replies[i].reaction) bad.push(`replies needs a reaction to answer ${i + 1}: "${c.answers[i]}"`);
  }

  out.lines = {};
  let n = 0;
  const L = obj(p.lines), seen = new Set((c.said || []).map((x) => words(x)));
  for (const k in L) {
    const ev = one(k, M.EVENTS, bad, 'lines', null);
    if (!ev) continue;
    const list = [];
    for (const v of arr(L[k])) {
      const line = say(v, 320), w = words(line);
      if (!line || seen.has(w)) continue;
      seen.add(w); list.push(line);
    }
    if (list.length) { out.lines[ev] = list.slice(0, 6); n += Math.min(6, list.length); }
  }
  out.lineCount = n;
  if (n < 20) bad.push(`only ${n} usable lines. Write at least 30, two or more for each event`);
  out.intro = say(p.intro, 600);
  out.note = say(p.note, 600);
  out.offer = say(p.offer, 240);
  out.offerButton = str(p.offer_button, 60).replace(/[.\s]+$/, '');
  if (out.offerButton.length > 28) out.offerButton = '';      // too long for a button: the game uses its own words
  if (!out.offer && c.clinic !== false) bad.push('offer is missing: how you will invite him into your clinic after this level');
  return { plan: out, problems: bad };
}
module.exports = { readPlan, say, few, str, num, obj, arr };
