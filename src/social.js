// Playing with others: leaderboards, clans, a player market, base visits and team raids.
// Online it uses the game page's own shared store (db) and who is playing (user), the same
// way the Friends' camp does. With no connection (the public test build, or offline)
// everything still works on its own: computer pilots on the boards, a clan of your own,
// travelling traders who buy and sell on the market, and a sample base to visit.
// No new server or service is used.
import { ITEMS } from './blocks.js';
import { profile, saveProfile } from './profile.js';
import { POINTS } from './season.js';
import { weekKey } from './quests.js';
import { cleanText } from './chatfilter.js';

// a fair price for things on the market (players set their own price)
const VALUE0 = { rock: 1, ice: 2, iron: 4, crystal: 6, gold: 18, gem: 60, sheet: 8, fuelcell: 22, glass: 14, salt: 10, scale: 900, shard: 650, pearl: 1300, crate: 110, saddle: 110, lock: 50, treat: 30, potato: 4, rawfish: 6, brick: 2, lamp: 8, soil: 1 };
export const VALUE = Object.fromEntries(Object.entries(VALUE0).filter(([k]) => ITEMS[k]));
export const BOARDS = { waves: 'Waves cleared', dragons: 'Dragons beaten', season: 'Season points', coins: 'Coins' };
const BOTS = ['Dash', 'Nova', 'Pip', 'Juno', 'Rook', 'Skye', 'Bram', 'Tess', 'Ollie', 'Mira', 'Kit', 'Zara'];
const TRADERS = ['Old Fen', 'Rusty Jo', 'Captain Lark'];
const CLAN_COLS = ['#e0703a', '#3aa0e0', '#7ad04a', '#c060e0', '#e0c040', '#e04a6a'];
const MAX_LIST = 6;
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function seeded(n) { let h = (n * 2654435761) >>> 0; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; }; }
const hashStr = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };

export function createSocial(G) {
  let db = null, user = null, me = null, ready = false;
  const names = {};
  const cache = {};                 // key -> { t, data, busy }
  let sub = 'board', board = 'waves';
  let raid = null;
  const P = () => profile.social || (profile.social = { first: Date.now(), listings: [], npcBought: {}, clanWeek: {}, pts: { wk: '', n: 0 }, sent: 0 });

  (async () => {
    const use = async (n) => { try { return window.claude ? await window.claude.use(n) : null; } catch (e) { return null; } };
    [db, user] = await Promise.all([use('db'), use('user')]);
    try { me = user ? await user.id() : null; } catch (e) { me = null; }
    ready = true;
    if (!me) db = null;
  })();
  const online = () => !!(db && me);

  async function nameOf(id) {
    if (id === me) return 'You';
    if (names[id]) return names[id];
    try { const ps = await user.profiles([id]); names[id] = cleanText((ps[id] && ps[id].name) || '', 24).text || 'A pilot'; } catch (e) { names[id] = 'A pilot'; }
    return names[id];
  }
  async function namesOf(ids) {
    const need = ids.filter(i => i && i !== me && !names[i]);
    if (need.length && user) { try { const ps = await user.profiles(need); for (const i of need) names[i] = cleanText((ps[i] && ps[i].name) || '', 24).text || 'A pilot'; } catch (e) { } }
    return ids.map(i => (i === me ? 'You' : names[i] || 'A pilot'));
  }
  // fetch once and keep for a while; draws the page again when the answer comes
  function fetchOnce(key, fn, maxAge = 30000) {
    const c = cache[key] || (cache[key] = { t: 0, data: null, busy: false });
    if (!c.busy && Date.now() - c.t > maxAge) {
      c.busy = true;
      Promise.resolve().then(fn).then(d => { c.data = d; c.err = null; }, e => { c.err = String(e && (e.code || e.message) || e); })
        .finally(() => { c.busy = false; c.t = Date.now(); G.renderBook(); });
    }
    return c;
  }
  const refresh = (key) => { if (cache[key]) cache[key].t = 0; };

  // ---------------------------------------------------------------- my numbers
  function myScores() { const s = G.myStats(); return { waves: s.waves, dragons: s.dragons, season: Math.floor(s.season), coins: s.coins }; }
  async function pushScores() {
    if (!online()) return;
    const s = myScores(), clan = profile.clan && !profile.clan.local ? profile.clan.name : '';
    const show = G.badges ? G.badges.shown() : [], nb = G.badges ? G.badges.count() : 0;
    const key = JSON.stringify([s, clan, show, nb]);
    if (key === P().sentKey) return;
    P().sentKey = key; saveProfile();
    try { await db.collection('scores').doc(me).set({ ...s, clan, show, badges: nb, t: Date.now() }); } catch (e) { P().sentKey = ''; }
  }
  function botScores(cat) {
    const days = Math.max(0, (Date.now() - P().first) / 86400000);
    return BOTS.map((n, i) => {
      const r = seeded(hashStr(n + cat))();
      const base = { waves: 40, dragons: 2, season: 900, coins: 3000 }[cat];
      return { name: n, bot: true, v: Math.round(base * (0.15 + r) * (1 + Math.min(days, 60) * 0.12)) };
    });
  }

  // ---------------------------------------------------------------- leaderboard page
  function renderBoard(L, row) {
    const tabs = document.createElement('div'); tabs.className = 'full subTabs';
    for (const [k, n] of Object.entries(BOARDS)) { const b = document.createElement('button'); b.textContent = n; b.className = k === board ? 'on' : ''; b.onclick = () => { board = k; G.renderBook(); }; tabs.appendChild(b); }
    L.appendChild(tabs);
    let list;
    const mine = myScores()[board];
    if (online()) {
      pushScores();
      const c = fetchOnce('board-' + board, async () => {
        const snap = await db.collection('scores').orderBy(board, 'desc').limit(20).get();
        const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        const ns = await namesOf(docs.map(d => d.id));
        return docs.map((d, i) => ({ name: ns[i], v: d[board] || 0, me: d.id === me, clan: d.clan, show: Array.isArray(d.show) ? d.show.slice(0, 3) : [] }));
      });
      if (c.err) row(`<span class="need">The boards can't be reached right now.</span>`, 'Try again', () => refresh('board-' + board));
      list = c.data ? [...c.data] : null;
      if (list && !list.some(x => x.me)) list.push({ name: 'You', v: mine, me: true, clan: profile.clan && profile.clan.name, show: G.badges ? G.badges.shown() : [] });
      if (!list) { row('<span class="sub">Loading the boards...</span>'); return; }
      if (list.length < 3) list.push(...botScores(board).slice(0, 5));
    } else {
      list = [...botScores(board), { name: 'You', v: mine, me: true, clan: profile.clan && profile.clan.name, show: G.badges ? G.badges.shown() : [] }];
    }
    list.sort((a, b) => b.v - a.v);
    const t = document.createElement('div'); t.className = 'full boardList';
    list.slice(0, 20).forEach((x, i) => {
      const r = document.createElement('div'); r.className = 'brow' + (x.me ? ' me' : '');
      r.innerHTML = `<b>${i + 1}</b><span class="bn"></span><span class="bc"></span><span class="bv">${x.v}</span>`;
      r.querySelector('.bn').textContent = x.name + (x.bot ? ' (computer pilot)' : '');
      r.querySelector('.bc').textContent = x.clan ? `[${x.clan}]` : '';
      const shown = (x.me && G.badges ? G.badges.shown() : x.show || []).filter(id => G.badgeName(id));
      if (shown.length) { const sp = document.createElement('span'); sp.className = 'bshow'; for (const id of shown) { const i = document.createElement('i'); i.className = 't' + G.badgeTier(id); i.textContent = G.badgeIcon(id); i.title = G.badgeName(id); sp.appendChild(i); } r.querySelector('.bn').appendChild(sp); }
      t.appendChild(r);
    });
    L.appendChild(t);
    if (!online()) row('<span class="sub">Playing offline: you are racing computer pilots. In the online game (the Claude link) these boards show real players.</span>');
  }

  // ---------------------------------------------------------------- clans
  const wk = () => weekKey();
  function myWeekPts() { const p = P().pts; if (p.wk !== wk()) { p.wk = wk(); p.n = 0; } return p.n; }
  function track(ev, n = 1) {
    const v = POINTS[ev]; if (!v || !profile.clan) return;
    myWeekPts(); P().pts.n += v * n;
  }
  const goalFor = (members) => 400 + 300 * Math.max(0, Math.min(15, members - 1));
  async function clanDoc(id) { const s = await db.collection('clans').doc(id).get(); return s.exists ? s.data() : null; }
  async function makeClan(name) {
    name = cleanText(name, 20).text.replace(/\*+/g, '').trim();
    if (name.length < 2) { G.toast('Pick a clan name of 2 letters or more.'); return; }
    if (G.coins() < 200) { G.toast('Starting a clan costs 200 coins.'); return; }
    if (!online()) {
      profile.coins -= 200; profile.clan = { id: 'local', name, local: true, color: CLAN_COLS[hashStr(name) % CLAN_COLS.length] };
      saveProfile(); G.sfx.win(); G.banner(`Clan ${name}`, 'Your own clan. Earn points together with Buddy and claim the clan chest each week.'); G.renderBook(); return;
    }
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let code = '';
    for (let k = 0; k < 5; k++) code += A[Math.floor(Math.random() * A.length)];
    try {
      if (await clanDoc(code)) { G.toast('Try again, please.'); return; }
      const color = CLAN_COLS[hashStr(name) % CLAN_COLS.length];
      await db.collection('clans').doc(code).set({ name, color, by: me, made: Date.now(), members: { [me]: { t: Date.now() } }, pts: {} });
      profile.coins -= 200; profile.clan = { id: code, name, color }; saveProfile(); refresh('clan'); refresh('clans');
      G.sfx.win(); G.banner(`Clan ${name}`, `Your clan code is ${code}. Friends can join with it from their Clan page.`);
      G.track('build', 4);
    } catch (e) { G.toast("Couldn't make the clan right now."); }
    G.renderBook();
  }
  async function joinClan(code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
    if (!online()) { G.toast('Joining other clans needs the online game (the Claude link).'); return; }
    try {
      const d = await clanDoc(code);
      if (!d) { G.toast('No clan has that code.'); return; }
      const n = Object.values(d.members || {}).filter(Boolean).length;
      if (n >= 20) { G.toast('That clan is full (20 pilots).'); return; }
      await db.collection('clans').doc(code).update({ members: { [me]: { t: Date.now() } } });
      profile.clan = { id: code, name: d.name, color: d.color }; saveProfile(); refresh('clan');
      G.sfx.win(); G.toast(`You joined ${d.name}!`);
    } catch (e) { G.toast("Couldn't join right now."); }
    G.renderBook();
  }
  async function leaveClan() {
    const c = profile.clan; if (!c) return;
    if (!c.local && online()) { try { await db.collection('clans').doc(c.id).update({ members: { [me]: null } }); } catch (e) { } }
    profile.clan = null; saveProfile(); refresh('clan'); G.renderBook();
  }
  let ptsSent = 0;
  async function sendPts() {
    const c = profile.clan; if (!c || c.local || !online()) return;
    const n = Math.floor(myWeekPts());
    if (n === ptsSent) return;
    ptsSent = n;
    try { await db.collection('clans').doc(c.id).update({ pts: { [wk()]: { [me]: n } } }); } catch (e) { }
  }
  function claimChest(total, goal) {
    const k = (profile.clan.id || '') + wk();
    if (P().clanWeek[k] || total < goal) return;
    P().clanWeek[k] = true;
    profile.coins += 300; G.give('crate', 1, true); G.give('gem', 1, true);
    saveProfile(); G.writeSave(); G.sfx.win(); G.banner('Clan chest!', '+300 coins, a Lucky crate and a Gem. Well done, team.');
    G.renderBook();
  }
  function renderClan(L, row) {
    const c = profile.clan;
    if (!c) {
      row(`<b>Start a clan</b><br><small class="sub">200 coins. Pick a name. Everyone in a clan earns points together each week (waves, finds, races, ruins, jobs...) and opens a clan chest when you reach the goal.</small><br><input id="clanName" maxlength="20" placeholder="Clan name" style="margin-top:6px">`, 'Start', () => makeClan(document.getElementById('clanName').value), G.coins() < 200);
      if (online()) {
        row(`<b>Join with a code</b><br><input id="clanCode" maxlength="5" placeholder="5 letter code" style="margin-top:6px;text-transform:uppercase">`, 'Join', () => joinClan(document.getElementById('clanCode').value));
        const cl = fetchOnce('clans', async () => { const s = await db.collection('clans').orderBy('made', 'desc').limit(15).get(); return s.docs.map(d => ({ id: d.id, ...d.data() })); }, 60000);
        if (cl.data && cl.data.length) {
          const h = document.createElement('h3'); h.className = 'jobHead'; h.textContent = 'Clans looking for pilots'; L.appendChild(h);
          for (const d of cl.data) {
            const n = Object.values(d.members || {}).filter(Boolean).length; if (!n || n >= 20) continue;
            row(`<b class="cname"></b> <small class="sub">${n} pilot${n === 1 ? '' : 's'}</small>`, 'Join', () => joinClan(d.id));
            L.lastChild.querySelector('.cname').textContent = d.name;
          }
        }
      } else row('<span class="sub">Playing offline: your clan is you and Buddy. In the online game (the Claude link) friends join your clan with its code.</span>');
      return;
    }
    let members = [{ name: 'You', pts: Math.floor(myWeekPts()) }], code = '';
    if (c.local) { if (G.hasRobot()) members.push({ name: 'Buddy', pts: Math.floor(myWeekPts() * 0.25) }); }
    else if (online()) {
      sendPts();
      const cd = fetchOnce('clan', async () => {
        const d = await clanDoc(c.id); if (!d) return null;
        const ids = Object.keys(d.members || {}).filter(i => d.members[i]);
        const ns = await namesOf(ids), pts = (d.pts || {})[wk()] || {};
        return { d, list: ids.map((id, i) => ({ name: ns[i], me: id === me, pts: Math.floor(pts[id] || 0) })) };
      });
      if (cd.data === null && cd.t) { profile.clan = null; saveProfile(); row('That clan is gone.'); return; }
      if (cd.data) members = cd.data.list.map(m => (m.me ? { ...m, pts: Math.floor(myWeekPts()) } : m));
      code = c.id;
    }
    const total = members.reduce((a, m) => a + m.pts, 0), goal = c.local ? 400 : goalFor(members.length);
    const got = P().clanWeek[(c.id || '') + wk()];
    const head = document.createElement('div'); head.className = 'full clanHead';
    head.innerHTML = `<span class="clanBadge" style="background:${esc(c.color || '#888')}"></span><div><b class="cn"></b><br><small class="sub">${members.length} pilot${members.length === 1 ? '' : 's'}${code ? ` · code <b>${esc(code)}</b>` : ''}</small></div>`;
    head.querySelector('.cn').textContent = c.name;
    L.appendChild(head);
    const bar = document.createElement('div'); bar.className = 'full seasonBar';
    bar.innerHTML = `<i style="width:${Math.min(100, total / goal * 100)}%"></i><span>This week: ${total} / ${goal} clan points</span>`;
    L.appendChild(bar);
    row(`<b>Clan chest</b><br><small class="sub">300 coins, a Lucky crate and a Gem for everyone, when the clan reaches ${goal} points this week.</small>`, got ? 'Claimed ✓' : 'Claim', () => claimChest(total, goal), got || total < goal);
    members.sort((a, b) => b.pts - a.pts);
    const t = document.createElement('div'); t.className = 'full boardList';
    members.forEach((m, i) => { const r = document.createElement('div'); r.className = 'brow' + (m.name === 'You' ? ' me' : ''); r.innerHTML = `<b>${i + 1}</b><span class="bn"></span><span class="bc"></span><span class="bv">${m.pts}</span>`; r.querySelector('.bn').textContent = m.name; t.appendChild(r); });
    L.appendChild(t);
    row('<small class="sub">Leave the clan. You can join or start another one later.</small>', 'Leave', () => leaveClan());
  }

  // ---------------------------------------------------------------- market
  const hourKey = () => Math.floor(Date.now() / 3600000);
  function npcListings() {
    const h = hourKey(), r = seeded(h + 99), keys = Object.keys(VALUE).filter(k => VALUE[k] >= 4), out = [];
    for (let i = 0; i < 7; i++) {
      const item = keys[Math.floor(r() * keys.length)], v = VALUE[item];
      const n = v > 300 ? 1 : v > 40 ? 1 + Math.floor(r() * 2) : 2 + Math.floor(r() * 8);
      out.push({ id: `npc${h}_${i}`, item, n, price: Math.round(v * n * (1.1 + r() * 0.5)), seller: TRADERS[Math.floor(r() * TRADERS.length)], npc: true });
    }
    return out.filter(l => !P().npcBought[l.id]);
  }
  // offline: traders buy your things if the price is fair
  function npcSells() {
    let sold = false;
    for (const l of P().listings) {
      if (l.sold) continue;
      const fair = (VALUE[l.item] || 1) * l.n, ratio = l.price / fair;
      if (ratio > 1.6) continue;
      const wait = (3 + 25 * Math.max(0, ratio - 0.5)) * 60000 + (hashStr(l.id) % 120000);
      if (Date.now() - l.t > wait) { l.sold = TRADERS[hashStr(l.id) % TRADERS.length]; sold = true; }
    }
    if (sold) saveProfile();
  }
  async function listItem(item, n, price) {
    n = Math.max(1, Math.min(G.has(item), Math.floor(n))); price = Math.max(1, Math.min(99999, Math.floor(price)));
    if (!n || !G.has(item)) return;
    if (online()) {
      try {
        const mine = await db.collection('market').where('by', '==', me).get();
        if (mine.docs.length >= MAX_LIST) { G.toast(`You can have ${MAX_LIST} things on the market at once.`); return; }
        G.take(item, n);
        await db.collection('market').add({ by: me, item, n, price, t: Date.now(), sold: null });
      } catch (e) { G.toast("Couldn't reach the market."); return; }
      refresh('market'); refresh('mylist');
    } else {
      if (P().listings.length >= MAX_LIST) { G.toast(`You can have ${MAX_LIST} things on the market at once.`); return; }
      G.take(item, n);
      P().listings.push({ id: 'my' + Date.now(), item, n, price, t: Date.now() });
    }
    saveProfile(); G.writeSave(); G.sfx.coin(); G.toast(`Put ${n} ${ITEMS[item].name} on the market for ${price} coins.`);
    G.track('trade'); G.renderBook();
  }
  async function buy(l) {
    if (G.coins() < l.price) { G.toast('Not enough coins.'); return; }
    if (l.npc) {
      P().npcBought[l.id] = true;
    } else {
      try {
        const ref = db.collection('market').doc(l.id);
        const lease = await ref.acquire({ ttlMs: 6000 });
        if (!lease.acquired) { G.toast('Someone else is buying that right now.'); return; }
        const s = await ref.get();
        if (!s.exists || s.data().sold) { G.toast('Sorry, that was just sold.'); refresh('market'); G.renderBook(); return; }
        await ref.update({ sold: me, soldT: Date.now() });
      } catch (e) { G.toast("Couldn't reach the market."); return; }
      refresh('market');
    }
    profile.coins -= l.price; G.give(l.item, l.n, true);
    saveProfile(); G.writeSave(); G.sfx.coin(); G.toast(`Bought ${l.n} ${ITEMS[l.item].name} for ${l.price} coins.`);
    G.track('trade'); G.renderBook();
  }
  async function collect(l) {
    if (l.local) {
      const i = P().listings.findIndex(x => x.id === l.id); if (i < 0) return;
      P().listings.splice(i, 1);
      if (l.sold) profile.coins += l.price; else G.give(l.item, l.n, true);
    } else {
      try {
        const ref = db.collection('market').doc(l.id);
        const lease = await ref.acquire({ ttlMs: 6000 });
        if (!lease.acquired) { G.toast('Someone is buying it right now. Try again in a moment.'); return; }
        const s = await ref.get(); if (!s.exists) { refresh('mylist'); G.renderBook(); return; }
        const d = s.data();
        await ref.delete();
        if (d.sold) profile.coins += d.price; else G.give(d.item, d.n, true);
      } catch (e) { G.toast("Couldn't reach the market."); return; }
      refresh('mylist'); refresh('market');
    }
    saveProfile(); G.writeSave(); G.sfx.coin(); G.renderBook();
  }
  let sellItem = null;
  function renderMarket(L, row) {
    if (!online()) npcSells();
    // my things for sale
    let mine;
    if (online()) {
      const m = fetchOnce('mylist', async () => (await db.collection('market').where('by', '==', me).get()).docs.map(d => ({ id: d.id, ...d.data() })), 20000);
      mine = m.data || [];
    } else mine = P().listings.map(l => ({ ...l, local: true }));
    const h1 = document.createElement('h3'); h1.className = 'jobHead'; h1.textContent = `Your things for sale (${mine.length} of ${MAX_LIST})`; L.appendChild(h1);
    if (!mine.length) row('<span class="sub">Nothing for sale yet. Pick something from your bag below.</span>');
    for (const l of mine) {
      const sold = !!l.sold;
      row(`<img class="mi" src="${G.icon(l.item)}" alt=""> <b>${l.n} ${ITEMS[l.item].name}</b> for ${l.price} coins<br><small class="sub">${sold ? `Sold${l.local ? ` to ${esc(l.sold)}` : ''}! Collect your coins.` : `Waiting for a buyer · ${ago(l.t)}`}</small>`, sold ? `Collect ${l.price}` : 'Take back', () => collect(l));
    }
    // sell something
    const bag = G.bagItems().filter(k => VALUE[k]);
    const h2 = document.createElement('h3'); h2.className = 'jobHead'; h2.textContent = 'Sell something'; L.appendChild(h2);
    if (!bag.length) row('<span class="sub">Nothing in your bag that traders want. Ore, crystals, Gems, fuel cells and rare finds sell well.</span>');
    else {
      if (!sellItem || !bag.includes(sellItem)) sellItem = bag[0];
      const fair = VALUE[sellItem];
      const box = document.createElement('div'); box.className = 'full sellBox';
      box.innerHTML = `<div class="sellPick">${bag.map(k => `<button class="tcell ${k === sellItem ? 'on' : ''}" data-k="${k}"><img src="${G.icon(k)}" alt=""><small>${G.has(k)} ${ITEMS[k].name}</small></button>`).join('')}</div>
        <label>How many <input id="sellN" type="number" min="1" max="${G.has(sellItem)}" value="${Math.min(G.has(sellItem), fair > 40 ? 1 : 10)}"></label>
        <label>Price (coins) <input id="sellP" type="number" min="1" value="${Math.round(fair * Math.min(G.has(sellItem), fair > 40 ? 1 : 10) * 1.2)}"></label>
        <small class="sub">Fair price: about ${fair} coins each.</small> <button id="sellGo">Put it up for sale</button>`;
      L.appendChild(box);
      box.querySelectorAll('.sellPick button').forEach(b => b.onclick = () => { sellItem = b.dataset.k; G.renderBook(); });
      box.querySelector('#sellN').oninput = (e) => { box.querySelector('#sellP').value = Math.round(fair * Math.max(1, +e.target.value || 1) * 1.2); };
      box.querySelector('#sellGo').onclick = () => listItem(sellItem, +box.querySelector('#sellN').value, +box.querySelector('#sellP').value);
    }
    // things to buy
    const h3 = document.createElement('h3'); h3.className = 'jobHead'; h3.textContent = 'For sale'; L.appendChild(h3);
    let all = [];
    if (online()) {
      const c = fetchOnce('market', async () => {
        const docs = (await db.collection('market').orderBy('t', 'desc').limit(80).get()).docs.map(d => ({ id: d.id, ...d.data() })).filter(d => !d.sold && d.by !== me && ITEMS[d.item]);
        const ns = await namesOf(docs.map(d => d.by));
        return docs.map((d, i) => ({ ...d, seller: ns[i] }));
      });
      all = c.data || [];
      if (!c.data && !c.err) row('<span class="sub">Loading the market...</span>');
    }
    all = [...all, ...npcListings()];
    for (const l of all) {
      row(`<img class="mi" src="${G.icon(l.item)}" alt=""> <b>${l.n} ${ITEMS[l.item].name}</b> · ${l.price} coins<br><small class="sub seller"></small>`, 'Buy', () => buy(l), G.coins() < l.price);
      L.lastChild.querySelector('.seller').textContent = `from ${l.seller}${l.npc ? ' (travelling trader)' : ''}`;
    }
    if (!online()) row('<span class="sub">Playing offline: travelling traders buy and sell here. Fair prices sell faster. In the online game (the Claude link) you trade with real players.</span>');
  }

  // ---------------------------------------------------------------- base visits
  async function shareBase() {
    const snap = G.baseSnapshot();
    if (!snap) { G.toast('Plant your Home flag first. Your base is everything near the flag.'); return; }
    if (!online()) { G.toast('Sharing your base needs the online game (the Claude link).'); return; }
    try { await db.collection('bases').doc(me).set({ ...snap, t: Date.now() }); P().baseShared = Date.now(); saveProfile(); G.sfx.win(); G.toast('Your base is shared. Other pilots can visit it now.'); G.track('build', 3); }
    catch (e) { G.toast("Couldn't share your base right now."); }
    refresh('bases'); G.renderBook();
  }
  async function like(owner) {
    if (!online() || owner === me) return;
    try { await db.collection('likes').doc(`${owner}_${me}`).set({ owner, by: me, t: Date.now() }); P().liked = P().liked || {}; P().liked[owner] = true; saveProfile(); G.sfx.coin(); refresh('bases'); G.renderBook(); } catch (e) { }
  }
  function renderBases(L, row) {
    const flag = G.state.flag;
    row(`<b>Share your base</b><br><small class="sub">${flag ? 'Everything you built near your Home flag on this world.' : 'Plant your Home flag first: your base is everything near it.'}${P().baseShared ? ` Last shared ${ago(P().baseShared)}.` : ''}</small>`, P().baseShared ? 'Share again' : 'Share', () => shareBase(), !flag || !online());
    const h = document.createElement('h3'); h.className = 'jobHead'; h.textContent = 'Visit a base'; L.appendChild(h);
    row(`<b>Dash's camp</b><br><small class="sub">Mars · the rival pilot's little home. Look around for ideas.</small>`, 'Visit', () => G.visitBase(G.sampleBase()));
    if (!online()) { row('<span class="sub">Playing offline. In the online game (the Claude link) you can visit other players\' bases and leave a like.</span>'); return; }
    const c = fetchOnce('bases', async () => {
      const docs = (await db.collection('bases').orderBy('t', 'desc').limit(25).get()).docs.map(d => ({ id: d.id, ...d.data() }));
      const ns = await namesOf(docs.map(d => d.id));
      let likes = {};
      if (docs.length) { const ls = await db.collection('likes').where('owner', 'in', docs.map(d => d.id).slice(0, 30)).get(); for (const l of ls.docs) { const o = l.data().owner; likes[o] = (likes[o] || 0) + 1; } }
      return docs.map((d, i) => ({ ...d, name: ns[i], likes: likes[d.id] || 0 }));
    }, 60000);
    if (!c.data) { row('<span class="sub">Loading bases...</span>'); return; }
    for (const b of c.data) {
      const mineB = b.id === me, liked = P().liked && P().liked[b.id];
      row(`<b class="bname"></b><br><small class="sub">${esc(G.worldName(b.world))} · ${b.count || 0} blocks · ♥ ${b.likes} · ${ago(b.t)}</small>`, 'Visit', () => G.visitBase(b));
      L.lastChild.querySelector('.bname').textContent = mineB ? 'Your base' : `${b.name}'s base`;
      if (!mineB) { const lb = document.createElement('button'); lb.textContent = liked ? '♥ Liked' : '♥ Like'; lb.disabled = !!liked; lb.className = 'ghost'; lb.onclick = () => like(b.id); L.lastChild.appendChild(lb); }
    }
  }

  // ---------------------------------------------------------------- team raids (co-op)
  function startRaid(size, from) {
    if (raid || G.calmPlace()) return false;
    const n = 5 + 3 * Math.max(1, size);
    const types = ['biter', 'roller', 'spitter', 'bat'];
    const centre = G.state.flag ? { x: G.state.flag.x + 0.5, z: G.state.flag.z + 0.5 } : { x: G.shipCenter.x, z: G.shipCenter.z };
    const list = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, r = 18 + Math.random() * 6, x = centre.x + Math.cos(a) * r, z = centre.z + Math.sin(a) * r;
      const e = G.adv.spawnEnemy(types[k % (k < 4 ? 2 : 4)], { visitor: true, n: 10 + size * 5, big: k === 0, spot: { x, y: G.adv.surface(x, z) + 1, z } });
      e.teamRaid = true; e.aggro = true; list.push(e);
    }
    raid = { left: n, all: n, t: 150, size, from };
    G.sfx.roar(); G.shake(0.2);
    G.banner(size > 1 ? 'Team raid!' : 'Raid!', `${n} creatures are coming for your ${G.state.flag ? 'home' : 'ship'}. Beat them all within 2 and a half minutes${size > 1 ? ' together' : ''}!`);
    return true;
  }
  function raidKill(e) {
    if (!raid || !e.teamRaid) return;
    raid.left--;
    if (raid.left <= 0) {
      const coins = 120 + 60 * raid.size;
      profile.coins += coins; G.give('crate', 1, true); if (raid.size > 1) G.give('gem', 1, true);
      saveProfile(); G.writeSave(); G.sfx.win(); G.banner('Raid beaten!', `+${coins} coins and a Lucky crate${raid.size > 1 ? ' and a Gem' : ''}.`);
      G.track('boss'); G.badge && G.badge('raid'); raid = null;
    }
  }
  function updateRaid(dt) {
    if (!raid) return;
    raid.t -= dt;
    if (raid.t <= 0) { G.toast('Time is up: the raid is over. Try again later.'); for (const e of G.adv.enemies) e.teamRaid = false; raid = null; }
  }
  function renderRaid(L, row) {
    const t = G.team();
    if (t) {
      row(`<b>Team raid</b><br><small class="sub">Your team world is your shared base: everyone builds it together. Start a raid and creatures attack your home (or ship) for everyone in team ${esc(t.code)} at once. Beat them together for coins, a Lucky crate and a Gem.</small>`, raid ? 'Raid on!' : 'Start a team raid', () => { if (!G.state.won) { G.toast('Fix your ship first.'); return; } G.sendTeam('raid', { at: Date.now(), size: t.size }); startRaid(t.size, 'me'); }, !!raid || P().raidT > Date.now() - 300000);
    } else {
      row(`<b>Team raids</b><br><small class="sub">Play in a team world with friends (title screen, Team play) to start raids together: everyone fights at your shared base at once.</small>`);
      row(`<b>Practice raid</b><br><small class="sub">Fight a small raid on your own at your home (or ship). Coins and a Lucky crate if you win.</small>`, raid ? 'Raid on!' : 'Start', () => { if (!G.state.won) { G.toast('Fix your ship first.'); return; } P().raidT = Date.now(); saveProfile(); startRaid(1, 'me'); G.closePanels(); }, !!raid || !G.state.won || (P().raidT || 0) > Date.now() - 300000);
    }
  }
  // a raid started by a team mate
  function onTeamRaid(d) {
    if (!d || !d.at || Date.now() - d.at > 30000 || d.at === P().lastRaidAt) return;
    P().lastRaidAt = d.at;
    startRaid(d.size || 2, 'team');
  }

  // ---------------------------------------------------------------- the page
  const SUBS = { board: 'Leaderboard', clan: 'Clan', market: 'Market', bases: 'Visit bases', raid: 'Raids' };
  function render(sum, L) {
    const row = (html, btn, fn, dis) => {
      const r = document.createElement('div'); r.className = 'quest'; r.innerHTML = `<div>${html}</div><div></div>`;
      if (btn) { const b = document.createElement('button'); b.textContent = btn; b.disabled = !!dis; b.onclick = () => fn(); r.appendChild(b); }
      L.appendChild(r);
    };
    sum.textContent = online() ? 'Play with everyone: top pilots, clans, a market to trade with other players, bases to visit and raids to fight together.'
      : ready ? 'Playing offline: computer pilots, travelling traders and your own clan stand in for other players. Open the online game (the Claude link) to play with real people.' : 'Connecting...';
    const tabs = document.createElement('div'); tabs.className = 'full subTabs main';
    for (const [k, n] of Object.entries(SUBS)) { const b = document.createElement('button'); b.textContent = n; b.className = k === sub ? 'on' : ''; b.onclick = () => { sub = k; G.renderBook(); }; tabs.appendChild(b); }
    L.appendChild(tabs);
    ({ board: renderBoard, clan: renderClan, market: renderMarket, bases: renderBases, raid: renderRaid })[sub](L, row);
  }
  const status = () => (raid ? `${raid.size > 1 ? 'Team raid' : 'Raid'}: ${raid.left} of ${raid.all} left · ${Math.ceil(raid.t)} s` : '');
  const reset = () => { raid = null; };
  return { net: () => (online() ? { db, me } : null), fetchOnce, refresh, render, track, update: updateRaid, onKill: raidKill, onTeamRaid, status, reset, startRaid, setSub: (s) => { sub = s; }, online, get raid() { return raid; }, npcListings, listItem, buy, collect, makeClan, joinClan, leaveClan, myScores, VALUE };
}
