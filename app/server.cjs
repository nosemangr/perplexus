// Perplexus. Copyright (C) 2026 Noseman. SPDX-License-Identifier: GPL-3.0-only
// Perplexus server. Node built-ins only. Serves the game, passes turns to Perplexus, keeps saves and telemetry, tidies up.
'use strict';
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { readPlan, say, str, num, arr, obj } = require('./plan.cjs');
const M = require('./menu.js');
const { clinicText, readReading } = require('./clinic.cjs');
const APP = __dirname, ROOT = path.dirname(APP), PORT = require('./port.cjs').port();
const DATA = path.join(APP, 'data'), SAVES = path.join(DATA, 'saves.json'), TEL = path.join(ROOT, 'telemetry');
const asks = require('./asks.cjs')(path.join(DATA, 'questions.json'), () => readJson(SAVES, []));
const RULES = fs.readFileSync(path.join(APP, 'perplexus.md'), 'utf8');

// ---- tidy up. A fixed list of leftovers that Portable Computer drops in the project folder. Nothing else is ever touched.
const LEFTOVERS = ['current_session_context', 'Microsoft'];
function tidy() {
  const done = [], kept = [];
  for (const n of LEFTOVERS) {
    const p = path.join(ROOT, n);
    if (!fs.existsSync(p)) continue;
    try { fs.rmSync(p, { recursive: true, force: true }); done.push(n); } catch { kept.push(n); }
  }
  try {
    const old = fs.readdirSync(TEL).filter((f) => /^game-.*\.json$/.test(f)).sort();
    for (const f of old.slice(0, Math.max(0, old.length - 5))) { fs.rmSync(path.join(TEL, f), { force: true }); done.push(f); }
  } catch {}
  return { done, kept };
}
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
function writeJson(f, v) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f + '.part', JSON.stringify(v));
  fs.renameSync(f + '.part', f);
}

// ---- the conversation with Perplexus
let waiter = null, bridgeAt = 0, workingSince = 0, rulesSent = false;
// stage: report -> answer (he picks an answer, nothing is built yet) -> design -> done.
// The couch is open (offer 'open') until he answers. Pressing it ends the run, so no maze: report or answer -> intake (a question is open) -> reading -> done
// a session after a game over or a win starts at reading
let turn = null;
const changed = new Set();
const poke = () => { for (const f of [...changed]) f(); };
let clinicOk = false;               // his connector is new enough to have the clinic tools
let owner = '';       // the bridge that speaks for him
const links = new Map();
// here = waiting for the game. thinking = he took a report and still owes an answer. Four silent minutes and he counts as gone
const mood = () => waiter ? 'here' : workingSince > 0 && Date.now() - workingSince < 4 * 60e3 ? 'thinking' : 'gone';
const listening = () => mood() !== 'gone';
const heard = (d) => { bridgeAt = Date.now(); owner = str(d.who, 60); clinicOk = Number(d.v) >= 38; };
function hung(who, res) {
  if (links.get(who) !== res) return;
  links.delete(who);
  if (who !== owner) return;
  workingSince = 0;
  if (turn && turn.stage !== 'done') turn.given = '';     // the next chat gets this turn again
  poke();
}

const menu = (o) => Object.entries(o).map(([k, v]) => `- ${k}: ${v}`).join('\n');
function designText(t) {
  const banned = arr(t.info.lastClaims);
  const pred = Object.fromEntries(Object.entries(M.PREDICTIONS).filter(([k]) => !banned.includes(k)));
  const q = t.qa[0], top = `${q ? `You asked: "${q.q}" He answered: "${q.a}"` : 'He walked out before he answered your question.'}
Write exactly ONE entry in replies: your reaction to that, and your vengeance after it (now ${num(t.info.vengeance, 0, 10, 5)} of 10).`;
  return `${top}
Then design level ${t.info.next}, all in one call: send_draft with turn "${t.id}".
${t.info.finale ? '\nTHIS IS THE LAST MAZE. Certainty is 0. If he clears it, you lose for good. Build it from everything you still believe about him.\n' : ''}
${clinicOk ? '' : 'Your clinic is closed today. Do not mention the clinic, the couch or a reading in any line.\n'}
MENUS
goal${t.info.lastGoal ? ` (not ${t.info.lastGoal} again)` : ''}:
${menu(M.GOALS)}
twist:
${menu(M.TWISTS)}
law${t.info.lastLaw ? ` (not ${t.info.lastLaw} again)` : ''}:
${menu(M.LAWS)}
maze: ${Object.entries(M.MAZE).map(([k, v]) => `${k} = ${v.join('/')}`).join('; ')}
minions: how many of each body, about ${t.info.budget} in total. shooter keeps distance, skittish is fast and evasive, rusher charges. Up to 4 skills per body. kamikazes 0-4. tactic: ${M.TACTICS.join(', ')}.
skills: ${Object.entries(M.SKILLS).map(([k, v]) => `${k} (${v})`).join(', ')}
cheat (once, mid-level): ${M.CHEATS.join(', ')}
prediction claims, he...
${menu(pred)}
line events, write 2 to 4 lines each, one short finished sentence or two, under 130 characters:
${menu(M.EVENTS)}`;
}
function reportText(t) {
  const i = t.info;
  return `${rulesSent ? '' : RULES + '\n\n---\n\n'}TURN ${t.id}
${i.report}

Now call send_analysis with turn "${t.id}". Analysis: 60 to 110 words. Question: one sentence. Answers: 3 or 4 he can choose from, the last one a way out.
${asks.brief(t, true)}`;
}
// what Perplexus should do next, or null when there is nothing for him
function due(fresh) {
  if (!turn || turn.stage === 'done') return null;
  if (fresh) turn.given = '';
  if (turn.stage === 'report' && turn.given !== 'report') { turn.given = 'report'; const s = reportText(turn); rulesSent = true; return s; }
  if ((turn.stage !== 'design' && turn.stage !== 'reading') || turn.given === turn.stage) return null;
  if (turn.stage === 'reading' && (!clinicOk || ++turn.asks > 3)) {      // he cannot, or will not, write it: drop the session and go on
    console.log(clinicOk ? 'The reading never came. Session dropped.' : 'Old connector, no reading. Session dropped.');
    turn.lost = true;
    turn.stage = 'done';
    poke(); return null;
  }
  turn.given = turn.stage;
  const head = rulesSent ? '' : RULES + '\n\n---\n\n';     // a new chat that picks up a turn halfway needs the rules too
  rulesSent = true;
  if (turn.stage === 'design') return head + designText(turn);
  return head + (turn.final ? `TURN ${turn.id}\n${turn.info.report}\n\nThe game is over. Do not call send_analysis.\n` : '') + clinicText(turn, turn.asked2 ? '' : asks.brief(turn));
}
function offer(fresh) {
  if (!waiter) return;
  const text = due(fresh);
  if (text === null) return;
  const w = waiter; waiter = null;
  workingSince = Date.now(); w({ text }); poke();
}
const context = (t) => ({ banned: t.info.lastClaims, lastGoal: t.info.lastGoal, lastLaw: t.info.lastLaw, said: t.info.said, clinic: clinicOk, answers: [t.qa.length ? t.qa[0].a : '(he walked out)'] });
// 3 or 4 short answers, or null to ask him again (once)
function answersOf(v, again) {
  const out = [...new Set(arr(v).map((x) => say(typeof x === 'string' ? x : obj(x).text, 200).replace(/^(\d|[A-Da-d])[.)]\s+/, '')).filter(Boolean))].slice(0, 4);
  if (out.length < 3 && again) return null;
  for (const s of ['I do not know.', 'I do not want to answer.', 'Ask me something better.']) if (out.length < 3 && !out.includes(s)) out.push(s);
  return out;
}
const intake = (t) => { t.stage = 'intake'; t.ask = { n: 1, question: t.analysis.question, answers: t.analysis.answers }; };
// a tool call from Perplexus -> text to hand back at once, or null to wait for the next step
function take(name, a) {
  const id = str(String(a.turn || ''), 40);
  bridgeAt = Date.now();
  if (!turn || turn.stage === 'done') return null;
  if (id && id !== turn.id) { turn.given = ''; return null; }    // an old turn: hand him the current one again
  const fits = { send_analysis: 'report', send_draft: 'design', ask_patient: 'reading', send_reading: 'reading' };
  if (turn.stage !== fits[name]) { turn.given = ''; return null; }      // not what this step needs: hand him the step again
  if (name === 'send_analysis') {
    const text = say(a.analysis, 2400), q = say(a.question, 500);
    if (!text || !q) return 'Both analysis and question are required. Call send_analysis again.';
    const answers = answersOf(a.answers, !turn.asked), again = asks.check(turn, q, a.answers);
    if (!answers) turn.asked = 1;
    if (!answers || again) return `Not yet:\n- ${[answers ? '' : 'answers must be a list of 3 or 4 short answers he can choose from.', again].filter(Boolean).join('\n- ')}\nKeep the same analysis. Call send_analysis again.`;
    turn.analysis = { text, question: q, answers };
    if (!turn.skipped) asks.keep(turn, q, answers);
    if (turn.offer === 'yes') intake(turn); else turn.stage = turn.skipped ? 'design' : 'answer';
  } else if (name === 'ask_patient') {
    const q = say(a.question, 500);
    if (turn.asked2 || !q) return `No more questions. Call send_reading with turn "${turn.id}" now.`;
    const again = asks.check(turn, q, a.answers);
    if (again) return `Not yet:\n- ${again}\nCall ask_patient again.`;
    turn.asked2 = 1; turn.asks = 0; turn.stage = 'intake'; turn.given = '';
    turn.ask = { n: 2, question: q, answers: answersOf(a.answers, false) };
    asks.keep(turn, q, turn.ask.answers);
  } else if (name === 'send_reading') {
    const r = readReading(a.reading && Object.keys(obj(a.reading)).length ? a.reading : a, turn);
    if (r.problems.length && !turn.rtries) { turn.rtries = 1; return `The reading has problems:\n- ${r.problems.join('\n- ')}\nFix them and call send_reading again with the whole reading.`; }
    turn.reading = r.reading; turn.lost = !r.reading; turn.stage = 'done';
  } else if (name === 'send_draft') {
    const r = readPlan(a.plan && Object.keys(obj(a.plan)).length ? a.plan : a, context(turn));
    if (r.problems.length && !turn.tries) {
      turn.tries = 1; turn.partial = r.plan;
      return `The draft has problems:\n- ${r.problems.slice(0, 12).join('\n- ')}\nFix them and call send_draft again with the whole plan.`;
    }
    turn.draft = r.plan; turn.problems = r.problems;
    turn.stage = 'done';
  }
  return null;
}
// ---- http
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.cjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.data': 'application/octet-stream' };
const json = (res, v, code = 200) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(v)); };
function sendFile(res, file) {
  fs.stat(file, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
  });
}
const newest = () => fs.readdirSync(ROOT).filter((f) => /^Perplexus v\d+\.html$/.test(f)).sort((a, b) => parseInt(b.slice(11)) - parseInt(a.slice(11)))[0];
function body(req, max) {
  return new Promise((ok, no) => {
    let n = 0; const parts = [];
    req.on('data', (c) => { n += c.length; if (n > max) { no(new Error('Too big')); req.destroy(); } else parts.push(c); });
    req.on('end', () => { try { ok(obj(JSON.parse(Buffer.concat(parts).toString('utf8') || '{}'))); } catch (e) { no(e); } });
    req.on('error', no);
  });
}
const view = () => turn && {
  id: turn.id, stage: turn.stage, offer: turn.offer, analysis: turn.analysis, ask: turn.stage === 'intake' ? turn.ask : null, reading: turn.reading,
  plan: turn.draft, lost: !!turn.lost, problems: turn.problems || [], taken: !!turn.given,
};

const POST = {
  '/api/hello': () => { bridgeAt = Date.now(); rulesSent = false; return { ok: true }; },
  '/api/call': (d) => { heard(d); workingSince = 0; const text = take(str(d.name, 40), obj(d.args)); if (text) workingSince = Date.now(); poke(); return { text }; },
  // a new level report from the game
  '/api/turn': (d) => {
    const info = obj(d.info), final = !!info.final;
    turn = { id: str(d.id, 40), info, final, stage: final ? 'reading' : 'report', offer: final ? 'yes' : info.offer ? 'open' : 'no', given: '', analysis: null, ask: null, qa: [], reading: null, draft: null, tries: 0, rtries: 0, asks: 0, asked: 0, asked2: 0 };
    offer(false); return { ok: true, listening: listening() };
  },
  // the player's side: an answer, the couch, or leaving
  '/api/clinic': (d) => {
    if (!turn || turn.id !== str(d.id, 40)) return { ok: false };
    const s = turn.stage;
    if (d.skip) {       // he left the couch: the run is over. Or he plays without waiting: the maze is built for later
      if (turn.offer === 'yes') turn.stage = 'done';
      else { turn.offer = 'no'; turn.skipped = true; if (s === 'answer') { turn.stage = 'design'; turn.given = ''; } }
    } else if (d.answer !== undefined) {
      const q = s === 'intake' ? turn.ask : s === 'answer' ? turn.analysis : null;
      if (q) { turn.qa.push({ q: q.question, a: str(d.answer, 260) }); turn.stage = s === 'intake' ? 'reading' : 'design'; turn.given = ''; if (s === 'answer') turn.offer = 'no'; }
    } else if (d.yes && clinicOk && turn.offer === 'open' && (s === 'report' || s === 'answer')) { turn.offer = 'yes'; if (s === 'answer') intake(turn); }
    poke(); offer(false); return { ok: true };
  },
  '/api/end': () => { turn = null; return tidy(); },
  '/api/save': (d) => { writeJson(SAVES, arr(d.games).slice(0, 20)); return { ok: true }; },
  '/api/telemetry': (d) => { writeJson(path.join(TEL, 'game-' + str(d.game, 40).replace(/[^\w-]/g, '') + '.json'), d); return { ok: true }; },
};

// the last page closed and did not come back: tell Perplexus to stop, then close this server and its window
const pages = new Set(), GRACE = Number(process.env.PX_GRACE) || 20e3;
let closing = null;
function shut() {
  if (pages.size) return;
  console.log('The game page was closed. Closing.');
  if (waiter) { const w = waiter; waiter = null; w({ text: 'The player closed the game. You are done: do not call any tool, write one short goodbye and end your turn.' }); }
  setTimeout(() => process.exit(0), 600);
}

const server = http.createServer(async (req, res) => {
  const okHost = ['127.0.0.1:' + PORT, 'localhost:' + PORT];
  const org = req.headers.origin;
  if (!okHost.includes(req.headers.host) || org && !okHost.includes(org.replace(/^http:\/\//, ''))) { res.writeHead(403); res.end(); return; }
  let p;
  try { p = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400); res.end(); return; }
  try {
    if (req.method === 'POST') {
      const d = await body(req, p === '/api/telemetry' || p === '/api/save' ? 12e6 : 4e5);
      if (p === '/api/link') {
        const who = str(d.who, 60);
        links.set(who, res); res.on('close', () => hung(who, res));
        res.writeHead(200); res.write(' ');
        return;
      }
      if (p === '/api/here') {     // an open line from each game page
        pages.add(res); clearTimeout(closing); res.on('close', () => { pages.delete(res); if (!pages.size) { clearTimeout(closing); closing = setTimeout(shut, GRACE); } });
        res.writeHead(200); res.write(' ');
        return;
      }
      if (p === '/api/wait') {
        heard(d);
        if (waiter) { const w = waiter; waiter = null; w({ replaced: true }); }
        if (d.fresh) rulesSent = false;
        let timer;
        const me = (v) => { clearTimeout(timer); if (waiter === me) waiter = null; json(res, v); };
        res.on('close', () => { clearTimeout(timer); if (waiter === me) { waiter = null; poke(); } });
        timer = setTimeout(() => me({ nothing: true }), 25 * 60e3);
        waiter = me; workingSince = 0; poke();
        offer(!!d.fresh);
        return;
      }
      if (p === '/api/poll') {   // the game waits up to 5 s for something to change
        const now = () => JSON.stringify([view(), mood(), workingSince]);
        const send = () => json(res, { turn: view(), listening: listening(), mood: mood(), clinic: clinicOk, since: workingSince });     // since = when he last got something to think about
        if (d.seen !== undefined && d.seen !== now()) { send(); return; }
        const was = now();
        const fin = () => { clearTimeout(t); changed.delete(chk); if (!res.writableEnded) send(); };
        const chk = () => { if (now() !== was) fin(); };
        const t = setTimeout(fin, 5000);
        changed.add(chk); res.on('close', () => { clearTimeout(t); changed.delete(chk); });
        return;
      }
      if (!POST[p]) { res.writeHead(404); res.end(); return; }
      const out = await POST[p](d);
      json(res, out);
      poke();
      return;
    }
    if (p === '/api/state') return json(res, { listening: listening(), clinic: clinicOk, waiting: !!waiter, bridge: Date.now() - bridgeAt < 60e3 || !!waiter, setup: { command: process.execPath, arg: path.join(APP, 'bridge.cjs') } });
    if (p === '/api/saves') return json(res, { games: readJson(SAVES, []) });
    if (p === '/') { const f = newest(); if (f) return sendFile(res, path.join(ROOT, f)); }
    for (const [pre, dir] of [['/library/', path.join(ROOT, 'library')]]) {
      if (!p.startsWith(pre)) continue;
      const f = path.resolve(dir, p.slice(pre.length));
      if (f.startsWith(dir + path.sep)) return sendFile(res, f);
    }
    if (p === '/menu.js') return sendFile(res, path.join(APP, 'menu.js'));
    if (/^\/Perplexus v\d+\.html$/.test(p)) return sendFile(res, path.join(ROOT, p.slice(1)));
    if (p === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    res.writeHead(404); res.end('Not found');
  } catch (e) { if (!res.headersSent) json(res, { error: String(e.message || e) }, 500); else res.destroy(); }
});
server.requestTimeout = 0; server.headersTimeout = 60e3;
server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is already in use. Perplexus may already be running. If another program is using it, put a different number in port.txt.` : e.message); process.exit(1); });
server.listen(PORT, '127.0.0.1', () => {
  const t = tidy();
  console.log(`Perplexus is running: http://127.0.0.1:${PORT}/\nThis window closes by itself after you close the game page.` + (t.done.length ? `\nCleaned up: ${t.done.join(', ')}` : ''));
});
