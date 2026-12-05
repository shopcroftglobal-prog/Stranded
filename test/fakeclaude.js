// A small stand-in for the claude.ai page capabilities (db + user), shared through localStorage
// so two pages in the same browser see the same "online" store. Used only by tests.
window.claude = (() => {
  const KEY = '__fakedb';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  const save = (d) => localStorage.setItem(KEY, JSON.stringify(d));
  const meId = window.__fakeMe || 'u_me';
  const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' ? merge(a[k], b[k]) : b[k]; return o; };
  const snapDoc = (path, data) => ({ id: path.split('/').pop(), exists: data !== undefined, data: () => (data === undefined ? undefined : JSON.parse(JSON.stringify(data))) });
  function query(coll, filters = [], order = null, lim = 1000) {
    return {
      where: (f, op, v) => query(coll, [...filters, [f, op, v]], order, lim),
      orderBy: (f, dir = 'asc') => query(coll, filters, [f, dir], lim),
      limit: (n) => query(coll, filters, order, n),
      async get() {
        const d = load(), pre = coll + '/';
        let docs = Object.keys(d).filter(k => k.startsWith(pre) && !k.slice(pre.length).includes('/')).map(k => ({ path: k, data: d[k] }));
        for (const [f, op, v] of filters) docs = docs.filter(x => op === '==' ? x.data[f] === v : op === 'in' ? v.includes(x.data[f]) : true);
        if (order) docs.sort((a, b) => ((a.data[order[0]] ?? -1e18) - (b.data[order[0]] ?? -1e18)) * (order[1] === 'desc' ? -1 : 1));
        docs = docs.slice(0, lim);
        return { docs: docs.map(x => snapDoc(x.path, x.data)), size: docs.length, empty: !docs.length };
      },
      doc: (id) => docRef(coll + '/' + (id || Math.random().toString(36).slice(2, 12))),
      async add(data) { const r = docRef(coll + '/' + Math.random().toString(36).slice(2, 12)); await r.set(data); return r; },
    };
  }
  const leases = {};
  function docRef(path) {
    return {
      id: path.split('/').pop(), path,
      async get() { return snapDoc(path, load()[path]); },
      async set(v) { const d = load(); d[path] = JSON.parse(JSON.stringify(v)); save(d); },
      async update(v) { const d = load(); if (!d[path]) throw { code: 'invalid_argument' }; d[path] = merge(d[path], JSON.parse(JSON.stringify(v))); save(d); },
      async delete() { const d = load(); delete d[path]; save(d); },
      async acquire(o) { const now = Date.now(); if (leases[path] && leases[path] > now) return { acquired: false }; leases[path] = now + (o.ttlMs || 5000); return { acquired: true }; },
      onSnapshot() { return () => {}; },
    };
  }
  const db = { collection: (p) => query(p), doc: (p) => docRef(p) };
  const user = { id: async () => meId, profiles: async (ids) => Object.fromEntries(ids.map(i => [i, { name: { u_me: 'Maya', u_two: 'Leo', u_three: 'Sam' }[i] || 'Pilot ' + i }])), isOwner: () => true };
  return { use: async (n) => (n === 'db' ? db : n === 'user' ? user : null) };
})();
