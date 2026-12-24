// Turns closed valves into settings an agent will obey, and checks a tool list against the one a person approved.
// No page or network code.
(function (root) {
  const Leaks = root.Leaks || require('./leaks.js');
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const group = (tools) => { const m = new Map(); for (const t of tools) { const k = t.server || 'tools'; if (!m.has(k)) m.set(k, []); m.get(k).push(t.name); } return m; };

  const FORMATS = {
    claude: { name: 'Claude Code', file: 'settings.json', make: (ask, id) => ({ permissions: { ask: ask.map((t) => `mcp__${id(t.server)}__${t.name}`) } }) },
    openai: { name: 'OpenAI Responses API', file: 'tools.json', make: (ask, id) => [...group(ask)].map(([server, names]) => ({ type: 'mcp', server_label: id(server), require_approval: { always: { tool_names: names } } })) },
    plain: { name: 'Any other agent', file: 'approval-list.json', make: (ask) => ({ needs_a_person: Object.fromEntries(group(ask)) }) },
  };
  // names: what each connector is called in the person's own setup
  const write = (format, tools, gated, names = {}) => JSON.stringify(FORMATS[format].make(tools.filter((t) => gated.has(t.id)), (s) => names[s] || slug(s)), null, 2);

  const hash = (s) => { let a = 2166136261, b = 5381; for (let i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 16777619); b = (Math.imul(b, 33) + s.charCodeAt(i)) | 0; } return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0'); };
  // The record of what a person signed off on. Descriptions are kept as fingerprints, so any edit shows.
  const approve = (tools, gated = new Set()) => ({ approved: 1, tools: Object.fromEntries(tools.map((t) => [t.name, { description: hash(t.description || ''), can: t.can, ask: gated.has(t.id) }])) });

  // Everything that should stop a release: new or rewritten tools, orders hidden in a description, or a path that is open again.
  function verify(now, record) {
    if (!record || record.approved !== 1) throw new Error('That is not an approval record.');
    const was = record.tools, found = [];
    const list = now.map((t) => { const a = Object.hasOwn(was, t.name) ? was[t.name] : null; return { ...t, id: t.name, can: a ? a.can : Leaks.guess(t.name, t.description), ask: a ? a.ask : false, old: a }; });
    for (const t of list) {
      if (!t.old) found.push({ tool: t.name, why: 'is new and nobody has approved it' });
      else if (t.old.description !== hash(t.description || '')) found.push({ tool: t.name, why: 'has a different description from the one approved' });
      for (const s of Leaks.signs(t.description || '')) found.push({ tool: t.name, why: s[0].toLowerCase() + s.slice(1) });
    }
    const gated = new Set(list.filter((t) => t.ask).map((t) => t.id)), before = Object.entries(was).map(([name, v]) => ({ id: name, name, can: v.can })), gate = new Set(Object.entries(was).filter(([, v]) => v.ask).map(([k]) => k));
    const paths = Leaks.find(list, gated).paths, then = Leaks.find(before, gate).paths;
    return { found, paths, then, opened: Math.max(0, paths - then), ok: !found.length && paths <= then };
  }

  root.Rules = { FORMATS, write, approve, verify, slug };
  if (typeof module !== 'undefined') module.exports = root.Rules;
})(typeof window !== 'undefined' ? window : globalThis);
