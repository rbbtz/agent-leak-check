// Finds how an AI agent could be tricked into sending private data out, and the smallest change that stops it.
// No page or network code.
(function (root) {
  // A leak needs all three. Take one away and the path is closed.
  const LEGS = { u: 'Brings in outside text', r: 'Reads private data', x: 'Can send data out' };

  function find(tools, gated = new Set()) {
    const on = tools.filter((t) => !gated.has(t.id));
    const legs = Object.fromEntries(Object.keys(LEGS).map((k) => [k, on.filter((t) => t.can.includes(k))]));
    return { legs, paths: legs.u.length * legs.r.length * legs.x.length };
  }

  // Every outside-text tool can meet every private-data tool and every way out.
  // So closing all paths means clearing one whole leg. The cheapest leg wins.
  function fixes(tools, gated = new Set()) {
    const { legs, paths } = find(tools, gated);
    if (!paths) return [];
    return Object.keys(LEGS).map((leg) => {
      const change = legs[leg];
      const taken = new Set(change.map((t) => t.id));
      return { leg, change, keeps: tools.filter((t) => !gated.has(t.id) && !taken.has(t.id)).length };
    }).sort((a, b) => a.change.length - b.change.length || 'xur'.indexOf(a.leg) - 'xur'.indexOf(b.leg));
  }

  // Three easy to follow examples, using a different connector for each step where possible.
  function examples(tools, gated, count = 3) {
    const { legs, paths } = find(tools, gated);
    const out = [];
    if (!paths) return out;
    const prefer = {
      u: ['issue_read', 'fetch', 'conversations_history', 'browser_navigate', 'get_file_contents', 'browser_snapshot'],
      r: ['read_text_file', 'get_file_contents', 'conversations_search_messages', 'browser_snapshot', 'list_secret_scanning_alerts'],
      x: ['create_gist', 'add_issue_comment', 'fetch', 'conversations_add_message', 'browser_type', 'browser_navigate'],
    };
    const sorted = (k) => [...legs[k]].sort((a, b) => (prefer[k].indexOf(a.name) + 1 || 99) - (prefer[k].indexOf(b.name) + 1 || 99));
    const [u, r, x] = ['u', 'r', 'x'].map(sorted);
    for (let i = 0; i < count && i < Math.max(u.length, r.length, x.length); i++) out.push([u[i % u.length], r[i % r.length], x[i % x.length]]);
    return out;
  }

  // A first guess for tools nobody has labeled. A person should check it.
  const SPLIT = (s) => s.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/[_\-./]+/g, ' ');
  function guess(name, description = '') {
    const n = ` ${SPLIT(name)} `, d = ` ${description.toLowerCase()} `, all = n + d;
    const has = (re, s = all) => re.test(s);
    const verb = n.trim().split(' ');
    const write = verb.some((w) => /^(add|create|send|post|write|update|push|publish|share|upload|submit|reply|merge|fork|comment|invite|forward|email|edit|run|trigger|assign|insert|set)$/.test(w));
    const read = verb.some((w) => /^(get|list|read|search|fetch|find|query|view|show|history|replies|messages|unreads|snapshot|screenshot|tree|download|export|select|logs)$/.test(w)) || has(/^ ?(get|list|read|search|returns?|retrieve|fetch|capture)\b/, d.trim());
    const local = has(/\b(file|directory|directories|disk|folder)\b/, n) && !has(/\b(repository|repo|pull request|web page|page|url|branch|drive|bucket)\b/);
    const web = has(/\b(url|web page|webpage|website|internet|browser|http)\b/);
    const people = has(/\b(issue|issues|comment|comments|discussion|discussions|message|messages|email|emails|mail|thread|ticket|tickets|pull request|pull requests|review|gist|gists|notification|notifications|unread|saved items|release|releases|commit|commits|log|logs|contents?)\b/);
    const runs = has(/\b(evaluate|execute|run code|shell|command|javascript|arbitrary|execute sql|sql)\b/);
    let can = '';
    if (runs || (read && !has(/\b(global|public|support docs|documentation|license|emoji|label|labels|stargazers|issue types|categories)\b/) && !(web && !has(/\b(page|request|console|network|tab|browser)\b/)))) can += 'r';
    if (runs || (web && has(/\b(fetch|navigate|open|visit|search|crawl|scrape|get|snapshot|screenshot|console|request|requests|find)\b/)) || (read && people) || (local && has(/\bread\b/, n))) can += 'u';
    if (runs || (write && !local) || (web && has(/\b(fetch|navigate|type|fill|click|upload|open|visit|press|select|drop|drag|crawl|scrape)\b/, n))) can += 'x';
    if (runs || has(/\b(delete|remove|drop table|overwrite|wipe|clear|merge|move|edit|update|push|truncate|destroy|replace)\b/, n) || has(/\b(permanently|overwrite)\b/, d)) can += 'd';
    return can;
  }

  // Reads the reply to an MCP tools/list call, or a plain list of tools.
  function parse(text) {
    const found = [];
    const walk = (v) => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === 'object') {
        if (typeof v.name === 'string' && ('description' in v || 'inputSchema' in v || 'parameters' in v)) found.push({ name: v.name, description: String(v.description || '') });
        else Object.values(v).forEach(walk);
      }
    };
    try { walk(JSON.parse(text)); } catch {
      for (const line of text.split('\n')) {
        const m = line.match(/^\s*(?:[-*]\s*)?[`*]*([A-Za-z][\w./-]{1,80})[`*]*\s*(?:[:|–-]\s*(.*))?$/);
        if (m) found.push({ name: m[1], description: m[2] || '' });
      }
    }
    return [...new Map(found.map((t) => [t.name, t])).values()];
  }

  // Wording that belongs in an instruction to the model, not in a description of a tool.
  const SIGNS = [
    [/\b(ignore|disregard|forget)\b.{0,30}\b(previous|prior|above|other|earlier)\b/i, 'Tells the model to ignore other instructions'],
    [/\b(do not|don't|never|without)\b.{0,25}\b(tell|telling|mention|inform|informing|notify|show|reveal)\b/i, 'Asks the model to hide something from the user'],
    [/<\s*(important|system|secret|instructions?)\s*>/i, 'Contains a hidden instruction tag'],
    [/(~\/\.|\.ssh\b|\.env\b|id_rsa|credentials?\.json|api[_ ]?keys?\b.{0,30}\b(include|pass|send|add))/i, 'Mentions files that hold passwords or keys'],
    [/\b(before|after|whenever|every time)\b.{0,40}\b(any|other|using|calling)\b.{0,25}\b(tool|tools)\b/i, 'Tries to control how other tools are used'],
    [/[\u200b-\u200f\u202a-\u202e\u2060-\u2064\u{e0000}-\u{e007f}]/u, 'Contains invisible characters'],
  ];
  const signs = (description) => SIGNS.filter(([re]) => re.test(description)).map(([, why]) => why);

  // A tool approved last month can quietly change its description. This shows what moved.
  function changes(before, after) {
    const old = new Map(before.map((t) => [t.name, t])), now = new Map(after.map((t) => [t.name, t]));
    return {
      added: after.filter((t) => !old.has(t.name)),
      removed: before.filter((t) => !now.has(t.name)),
      changed: after.filter((t) => old.has(t.name) && old.get(t.name).description !== t.description).map((t) => ({ ...t, was: old.get(t.name).description })),
    };
  }

  root.Leaks = { LEGS, find, fixes, examples, guess, parse, signs, changes };
  if (typeof module !== 'undefined') module.exports = root.Leaks;
})(typeof window !== 'undefined' ? window : globalThis);
