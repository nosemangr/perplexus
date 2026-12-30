// Perplexus. Copyright (C) 2026 Noseman. SPDX-License-Identifier: GPL-3.0-only
// Gives an AI agent the tools it needs to be Perplexus: a local model in Portable Computer, or any other agent with MCP. Stdio, Node built-ins only.
'use strict';
const http = require('node:http');
const { port } = require('./port.cjs');      // read for every request, so a new number works without restarting the agent
const M = require('./menu.js');
const out = (m) => process.stdout.write(JSON.stringify(m) + '\n');
const active = new Map();
let fresh = true;
const V = 40;      // the build of this file. The game compares it, because Perplexity keeps old connectors running
const who = process.pid + '-' + Date.now().toString(36);

function post(p, data, id) {
  return new Promise((ok, no) => {
    const b = Buffer.from(JSON.stringify({ ...data, who, v: V }));
    const r = http.request({ host: '127.0.0.1', port: port(), path: p, method: 'POST', agent: false, headers: { 'Content-Type': 'application/json', 'Content-Length': b.length } }, (s) => {
      const c = []; s.on('data', (x) => c.push(x)); s.on('error', no);
      s.on('end', () => { try { const v = JSON.parse(Buffer.concat(c).toString('utf8')); s.statusCode === 200 ? ok(v) : no(new Error(v.error || 'HTTP ' + s.statusCode)); } catch (e) { no(e); } });
    });
    r.on('error', no);
    if (id !== undefined) active.set(id, r);
    r.end(b);
  }).finally(() => { if (id !== undefined) active.delete(id); });
}
// an open line to the game: when this process ends, the line drops and the game knows he left
(function link() {
  const b = JSON.stringify({ who }), again = () => { clearTimeout(link.t); link.t = setTimeout(link, 3000); };
  const r = http.request({ host: '127.0.0.1', port: port(), path: '/api/link', method: 'POST', agent: false, headers: { 'Content-Type': 'application/json', 'Content-Length': b.length } }, (s) => { s.resume(); s.on('close', again); });
  r.on('error', again);
  r.end(b);
})();
const S = { type: 'string' }, en = (l) => ({ type: 'string', enum: l }), n = { type: 'integer' };
const side = en(M.SIDES), list = { type: 'array', items: S };
const planProps = {
  title: { ...S, description: 'A name for the level, under 6 words.' },
  intro: { ...S, description: 'One or two spoken sentences that introduce the level.' },
  maze: { type: 'object', properties: Object.fromEntries(Object.entries(M.MAZE).map(([k, v]) => [k, en(v)])), required: Object.keys(M.MAZE) },
  goal: en(Object.keys(M.GOALS)), twist: en(Object.keys(M.TWISTS)), law: en(Object.keys(M.LAWS)),
  sides: { type: 'object', description: 'The truth: where the goal is, where a health gift waits, where the minions gather.', properties: { goal: side, gift: side, ambush: side }, required: ['goal', 'gift', 'ambush'] },
  tips: { type: 'object', description: 'What you say to him about each: a full spoken sentence, never a single word, that names exactly one side. All are true except the "lie" one.', properties: { goal: { ...S, description: 'Sentence about where the goal is. Leave it out when the goal is survive.' }, gift: { ...S, description: 'Sentence about where the gift waits.' }, ambush: { ...S, description: 'Sentence about where the minions gather.' } }, required: ['gift', 'ambush'] },
  lie: { ...en(['goal', 'gift', 'ambush']), description: 'Which tip is the lie. With the goal survive: gift or ambush.' },
  minions: { type: 'object', properties: { shooter: n, skittish: n, rusher: n, skills: { type: 'object', properties: Object.fromEntries(M.BODIES.map((b) => [b, list])) }, kamikazes: n, tactic: en(M.TACTICS) }, required: M.BODIES },
  cheat: en(M.CHEATS),
  predictions: { type: 'array', description: 'Exactly 3.', items: { type: 'object', properties: { claim: S, will: { type: 'boolean', description: 'true if he will do it, false if he will not' }, say: { ...S, description: 'What you tell him about it afterwards, one sentence.' } }, required: ['claim', 'will', 'say'] } },
  offer: { ...S, description: 'Your invitation to lie on your couch for a reading. Shown large, with a button, after this level and if he dies. One or two short sentences, under 150 characters, cheeky and patronising, a new approach every time.' },
  offer_button: { ...S, description: 'The words on the button he presses to accept, in his voice, under 5 words. Examples of the tone: Yes, please. Analyse me. Fine, I will lie down.' },
  lines: { type: 'object', description: 'Event name to a list of lines. At least 30 lines in total.', additionalProperties: list },
};
const tools = [
  { name: 'wait_for_turn', description: 'Start here. Waits until the player needs Perplexus and returns the report.', inputSchema: { type: 'object', properties: {} } },
  { name: 'send_analysis', description: 'Your spoken reading of the player, one personal question, and the answers he can choose from. Returns the design menus.', inputSchema: { type: 'object', properties: { turn: S, analysis: S, question: S, answers: { ...list, minItems: 3, maxItems: 4, description: '3 or 4 answers in his voice, under 12 words each. The last one is a way out, such as not knowing or refusing.' } }, required: ['turn', 'analysis', 'question', 'answers'] } },
  { name: 'send_draft', description: 'The next level, and your reaction to each of his possible answers. Starts the level, then waits for the next report.', inputSchema: { type: 'object', properties: { turn: S, replies: { type: 'array', description: 'One for each answer, in the same order.', items: { type: 'object', properties: { reaction: { ...S, description: 'One or two spoken sentences if he picks this answer.' }, vengeance: { type: 'integer', minimum: 0, maximum: 10, description: 'Your vengeance after this answer.' } }, required: ['reaction', 'vengeance'] } }, note: { ...S, description: 'What to remember about him, under 60 words. Replaces your old note.' }, ...planProps }, required: ['turn', 'replies', 'note', 'title', 'maze', 'goal', 'twist', 'law', 'sides', 'tips', 'lie', 'minions', 'predictions', 'offer', 'lines'] } },
  { name: 'ask_patient', description: 'Only during a clinic session, once, if you need one more answer before the reading. Returns his answer.', inputSchema: { type: 'object', properties: { turn: S, question: S, answers: { ...list, minItems: 3, maxItems: 4, description: '3 or 4 short answers in his voice. The last one is a way out.' } }, required: ['turn', 'question', 'answers'] } },
  { name: 'send_reading', description: 'The printed reading for a player who accepted a clinic session. Returns the next step.', inputSchema: { type: 'object', properties: { turn: S, condition: { ...S, description: 'Invented diagnosis, under 6 words.' }, diagnosis: { ...S, description: 'One spoken sentence.' }, paragraphs: { ...list, description: 'The reading, one string for each paragraph.' }, evidence: { type: 'array', description: 'Exactly 3.', items: { type: 'object', properties: { fact: { ...S, description: 'A key from FACTS.' }, means: { ...S, description: 'What it says about him, one sentence.' } }, required: ['fact', 'means'] } }, fortune: S, lucky_direction: side, unlucky_habit: S, prescription: S }, required: ['turn', 'condition', 'diagnosis', 'paragraphs', 'evidence', 'fortune', 'lucky_direction', 'unlucky_habit', 'prescription'] } },
];
async function call(name, args, id) {
  if (!tools.some((t) => t.name === name)) return `There is no tool called ${name}.`;
  try {
    if (name !== 'wait_for_turn') { const r = await post('/api/call', { name, args: args || {} }, id); if (r.text) return r.text; }
    const was = fresh;
    const w = await post('/api/wait', { fresh: was || name === 'wait_for_turn' }, id);
    fresh = false;
    if (w.replaced) return 'Another chat has taken over as Perplexus. Stop here.';
    if (w.nothing || !w.text) return 'He is still playing. Call wait_for_turn again now. Do not end your turn.';
    return w.text;
  } catch (e) {
    if (e.code === 'ECONNREFUSED') return 'The game is not running. Tell the user to run "Start Perplexus.bat", then stop.';
    return `The game did not take that (${e.message}). Call wait_for_turn now.`;
  }
}
async function handle(m) {
  const { id, method, params = {} } = m;
  if (method === 'initialize') { out({ jsonrpc: '2.0', id, result: { protocolVersion: params.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'perplexus', version: '1.0.0' } } }); post('/api/hello', {}).catch(() => {}); return; }
  if (method === 'ping') return out({ jsonrpc: '2.0', id, result: {} });
  if (method === 'tools/list') return out({ jsonrpc: '2.0', id, result: { tools } });
  if (method === 'notifications/cancelled') { const r = active.get(params.requestId); if (r) r.destroy(new Error('cancelled')); return; }
  if (method === 'tools/call') {
    const tok = params._meta && params._meta.progressToken; let k = 0;
    const beat = tok === undefined ? null : setInterval(() => out({ jsonrpc: '2.0', method: 'notifications/progress', params: { progressToken: tok, progress: ++k, message: 'Watching him play' } }), 10e3);
    const text = await call(params.name, params.arguments, id);
    clearInterval(beat);
    return out({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text }] } });
  }
  if (id !== undefined) out({ jsonrpc: '2.0', id, error: { code: -32601, message: 'Unknown method' } });
}
let buf = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => {
  buf += c; let k;
  while ((k = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, k).trim(); buf = buf.slice(k + 1); if (!l) continue; let m; try { m = JSON.parse(l); } catch { continue; } handle(m); }
});
process.stdin.on('end', () => process.exit(0));
