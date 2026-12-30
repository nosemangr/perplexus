// Perplexus. Copyright (C) 2026 Noseman. SPDX-License-Identifier: GPL-3.0-only
// The port number, from port.txt next to the launcher. The server and the MCP bridge both read it here, so they always match.
// The launcher also runs this file: "check" looks at the port (exit code 0 free, 2 the game is already running, 1 stop), "open" opens the game.
'use strict';
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), net = require('node:net');
const FILE = path.join(path.dirname(__dirname), 'port.txt'), DEFAULT = 8795;
const BLOCKED = [1719, 1720, 1723, 2049, 3659, 4045, 4190, 5060, 5061, 6000, 6566, 6665, 6666, 6667, 6668, 6669, 6679, 6697, 10080];     // browsers refuse to open these
const valid = (s) => { const t = String(s).replace(/^\uFEFF/, '').trim(), n = Number(t); return /^\d{4,5}$/.test(t) && n >= 1024 && n <= 65535 && !BLOCKED.includes(n) ? n : 0; };
const read = () => { try { return fs.readFileSync(FILE, 'utf8'); } catch { return null; } };
const port = () => Number(process.env.PX_PORT) || valid(read() || '') || DEFAULT;
module.exports = { port };
if (require.main !== module) return;

const url = () => `http://127.0.0.1:${port()}/`;
// is this game answering on that port?
const ours = (p) => new Promise((ok) => {
  const r = http.get({ host: '127.0.0.1', port: p, path: '/', agent: false, timeout: 3000 }, (s) => {
    let t = ''; s.setEncoding('utf8');
    s.on('data', (c) => { t += c; if (t.length > 20000) { ok(/<title>PERPLEXUS/i.test(t)); r.destroy(); } });
    s.on('end', () => ok(/<title>PERPLEXUS/i.test(t))); s.on('error', () => ok(false));
  });
  r.on('timeout', () => r.destroy()); r.on('error', () => ok(false)); r.on('close', () => ok(false));
});
const free = (p) => new Promise((ok) => { const s = net.createServer(); s.on('error', () => ok(false)); s.listen(p, '127.0.0.1', () => s.close(() => ok(true))); });

async function check() {
  const raw = read();
  if (raw !== null && !valid(raw)) console.log(`port.txt does not contain a usable port number (1024 to 65535). Using ${DEFAULT}.`);
  let p = port();
  if (await ours(p)) { console.log('Perplexus is already running.'); return 2; }
  if (await free(p)) return 0;
  console.log(`\nPort ${p} is not available. Another program is probably using it.`);
  let next = p;
  do next = next >= 65535 ? 1024 : next + 1; while (!valid(next) || !(await free(next)));
  const rl = require('node:readline').createInterface({ input: process.stdin, output: process.stdout });
  rl.setPrompt(`Press Enter to use ${next}, or type another number (1024 to 65535): `);
  rl.prompt();
  for await (const line of rl) {
    const t = line.trim(), n = t ? valid(t) : next;
    if (!n) console.log('That number cannot be used.');
    else if (!(await free(n))) console.log(`Port ${n} is not available either.`);
    else {
      try { fs.writeFileSync(FILE, n + '\r\n'); } catch (e) { console.log(`Could not save port.txt: ${e.message}`); return 1; }
      console.log(`Saved ${n} in port.txt.`);
      rl.close();
      return 0;
    }
    rl.prompt();
  }
  return 1;
}
async function open() {
  for (let i = 0; i < 40; i++) {
    if (await ours(port())) {
      console.log(`Opening ${url()}`);
      if (!process.env.PX_NOOPEN) require('node:child_process').spawn('cmd.exe', ['/c', 'start', '', url()], { stdio: 'ignore', detached: true }).unref();
      return 0;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  console.log('The Perplexus server did not start.');
  return 1;
}
(process.argv[2] === 'open' ? open() : check()).then((c) => process.exit(c));
