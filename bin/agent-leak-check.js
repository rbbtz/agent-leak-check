#!/usr/bin/env node
// node bin/agent-leak-check.js tools.json --approve approved.json      Record what a person has looked at, closing the smallest group.
// node bin/agent-leak-check.js tools.json --against approved.json      Fail when a connector has changed since then.
const fs = require('node:fs'), { parse, guess, find, fixes } = require('../src/leaks.js'), { approve, verify } = require('../src/rules.js');
const [file, mode, record] = process.argv.slice(2);
if (!file || (mode && (!['--approve', '--against'].includes(mode) || !record))) { console.error('Usage: agent-leak-check tools.json [--approve approved.json | --against approved.json]'); process.exit(2); }
const tools = parse(fs.readFileSync(file, 'utf8')).map((t) => ({ ...t, id: t.name, can: guess(t.name, t.description) })), { paths } = find(tools);
if (!tools.length) { console.error('No tools found in that file.'); process.exit(2); }
if (mode === '--against') {
  const r = verify(tools, JSON.parse(fs.readFileSync(record, 'utf8')));
  for (const f of r.found) console.log(`${f.tool}: ${f.why}`); if (r.opened) console.log(`${r.opened} new ways to leak private data.`); if (r.ok) console.log('Nothing has changed since approval.');
  process.exit(r.ok ? 0 : 1);
}
const best = fixes(tools)[0], gated = new Set(best ? best.change.map((t) => t.id) : []);
console.log(`${tools.length} tools, ${paths.toLocaleString('en-US')} possible ways to leak private data.`); if (best) console.log(`Asking a person before ${best.change.length} of them closes every one: ${best.change.map((t) => t.name).join(', ')}`);
if (mode === '--approve') { fs.writeFileSync(record, `${JSON.stringify(approve(tools, gated), null, 2)}\n`); console.log(`Saved ${record}. Check each label in it before relying on it.`); }
