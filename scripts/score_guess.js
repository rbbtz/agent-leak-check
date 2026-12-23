// Compares the automatic guess with the labels set by hand. Usage: node scripts/score_guess.js
const L = require('../src/leaks.js');
global.window = {}; require('../data/tools.js');
const names = { r: 'reads private', u: 'outside text', x: 'sends out', d: 'deletes' };
for (const [server, tools] of Object.entries(window.TOOLS)) {
  const row = {};
  for (const k of 'ruxd') {
    let hit = 0, miss = 0, extra = 0; const bad = [];
    for (const [n, d, can] of tools) { const g = L.guess(n, d).includes(k), t = can.includes(k); if (g && t) hit++; else if (t) { miss++; bad.push('-' + n); } else if (g) { extra++; bad.push('+' + n); } }
    row[names[k]] = `${hit} found, ${miss} missed, ${extra} extra`;
    if (process.argv[2] && bad.length) console.log(server, k, bad.join(' '));
  }
  console.log(server, tools.length, row);
}
