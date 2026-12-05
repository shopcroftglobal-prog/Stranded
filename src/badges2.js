// More badges for everything added in Versions 34 to 39, badge colours (bronze, silver, gold),
// and the pilot card: your best numbers and up to three badges you pick to show off.
// The badges you show also appear next to your name on the leaderboards.
import { BADGES } from './quests.js';
import { profile, saveProfile } from './profile.js';

const MORE = [
  { id: 'buddy', name: 'Robot pal', note: 'Get Buddy, the helper robot.' },
  { id: 'mini', name: 'Big boss beater', note: 'Beat a big boss at wave 10, 20, 30 or 40.' },
  { id: 'tame', name: 'Rider', note: 'Tame a creature you can ride.' },
  { id: 'raider', name: 'Night watch', note: 'Catch a night raider.' },
  { id: 'dash', name: 'Faster than Dash', note: 'Beat Dash to a cargo pod.' },
  { id: 'hatch', name: 'Dragon keeper', note: 'Hatch a baby dragon.' },
  { id: 'ruin', name: 'Ruin explorer', note: 'Open the treasure room of old ruins.' },
  { id: 'event', name: 'Sky watcher', note: 'Join a sky event.' },
  { id: 'crate', name: 'Lucky', note: 'Open a Lucky crate.' },
  { id: 'season10', name: 'On the road', note: 'Reach prize 10 on the season road.' },
  { id: 'season30', name: 'End of the road', note: 'Reach the last season prize.' },
  { id: 'shipbuild', name: 'Ship designer', note: 'Build a ship of your own design.' },
  { id: 'station', name: 'Up above', note: 'Get your own space station.' },
  { id: 'clan', name: 'Clan pilot', note: 'Start or join a clan.' },
  { id: 'trade', name: 'Trader', note: 'Buy or sell on the market.' },
  { id: 'visit', name: 'Visitor', note: 'Visit a base.' },
  { id: 'raid', name: 'Raid breaker', note: 'Beat a raid.' },
  { id: 'photo', name: 'Photographer', note: 'Take a photo in photo mode (P).' },
  { id: 'streak30', name: 'Every day for a month', note: 'Come back 30 days in a row.' },
  { id: 'galaxy', name: 'Galaxy traveller', note: 'Reach the Andromeda galaxy.' },
  { id: 'claim', name: 'Planet owner', note: 'Conquer a wild planet and make it your own.' },
  { id: 'visitplanet', name: 'Space tourist', note: "Fly to another pilot's planet." },
];
for (const b of MORE) if (!BADGES.some(x => x.id === b.id)) BADGES.push(b);
// how hard each badge is: bronze (easy), silver, gold (hard)
export const TIER = {
  firstdig: 1, fixed: 1, wave10: 2, wave25: 2, dragon: 3, dragons6: 3, worlds: 3, legend: 3, treasure: 2, rigs3: 2, starhome: 3, castle: 2, racewin: 2,
  friend: 1, rich: 1, book30: 2, streak7: 2, pet: 1, quests: 1, buddy: 1, mini: 2, tame: 1, raider: 1, dash: 2, hatch: 3, ruin: 2, event: 1, crate: 1,
  season10: 2, season30: 3, shipbuild: 2, station: 3, clan: 1, trade: 1, visit: 1, raid: 2, photo: 1, streak30: 3, galaxy: 3, claim: 3, visitplanet: 1,
};
const TIER_NAME = { 1: 'Bronze', 2: 'Silver', 3: 'Gold' };
const ON_TRACK = { raider: 'raider', rival: 'dash', hatch: 'hatch', ruin: 'ruin', event: 'event', crate: 'crate', shipbuild: 'shipbuild', trade: 'trade' };
export const ICON = { 1: '★', 2: '✦', 3: '♛' };

export function createBadges(G) {
  const has = (id) => !!(profile.badges && profile.badges[id]);
  const give = (id) => { if (!has(id)) G.badge(id); };
  function track(ev) { if (ON_TRACK[ev]) give(ON_TRACK[ev]); }
  function onKill(e) { if (e.mini || (e.big && e.wave)) give('mini'); }
  let t = 2;
  function update(dt) {
    t -= dt; if (t > 0) return; t = 3;
    if (G.hasRobot()) give('buddy');
    if (profile.mounts && Object.values(profile.mounts).some(Boolean)) give('tame');
    const tier = G.seasonTier(); if (tier >= 10) give('season10'); if (tier >= 30) give('season30');
    if (profile.station) give('station');
    if (profile.clan) give('clan');
    if (profile.visit && profile.visit.n >= 30) give('streak30');
    if (profile.galaxyDone) give('galaxy');
    if (profile.shipDesign && profile.shipDesign.built) give('shipbuild');
  }
  const shown = () => (profile.showBadges || []).filter(has).slice(0, 3);
  function pin(id) {
    const s = shown(), i = s.indexOf(id);
    if (i >= 0) s.splice(i, 1); else { if (s.length >= 3) s.shift(); s.push(id); }
    profile.showBadges = s; saveProfile(); G.renderBook();
  }
  function render(sum, L) {
    const got = BADGES.filter(x => has(x.id)).length, st = G.myStats();
    sum.textContent = `${got} of ${BADGES.length} badges. Each one gives 50 coins. Tap a badge you have to show it off on your pilot card and on the leaderboards (up to 3).`;
    const card = document.createElement('div'); card.className = 'full pilotCard';
    const s = shown();
    card.innerHTML = `<div class="pcTop"><img alt="" id="pcFace"><div><b id="pcName"></b><br><small class="sub" id="pcClan"></small></div><div class="pcBadges">${s.map(id => { const b = BADGES.find(x => x.id === id); return `<span class="pcB t${TIER[id] || 1}" title="${b.name}">${ICON[TIER[id] || 1]} ${b.name}</span>`; }).join('') || '<span class="sub">Pick up to 3 badges below</span>'}</div></div>
      <div class="pcStats"><span><b>${got}</b>badges</span><span><b>${st.waves}</b>waves cleared</span><span><b>${st.dragons}</b>dragons beaten</span><span><b>${Object.keys(profile.visited || {}).length}</b>worlds</span><span><b>${(profile.treasures && Object.keys(profile.treasures).length) || 0}</b>treasures</span><span><b>${profile.photos || 0}</b>photos</span></div>`;
    L.appendChild(card);
    card.querySelector('#pcName').textContent = G.pilotName();
    card.querySelector('#pcClan').textContent = profile.clan ? `Clan ${profile.clan.name}` : 'No clan yet';
    try { card.querySelector('#pcFace').src = G.suitPicture(); } catch (e) { card.querySelector('#pcFace').remove(); }
    for (const tier of [1, 2, 3]) {
      const list = BADGES.filter(x => (TIER[x.id] || 1) === tier);
      const h = document.createElement('h3'); h.className = 'jobHead'; h.textContent = `${TIER_NAME[tier]} badges (${list.filter(x => has(x.id)).length} of ${list.length})`; L.appendChild(h);
      for (const x of list) {
        const on = has(x.id), d = document.createElement('div');
        d.className = `badge t${tier} ${on ? 'got' : ''} ${s.includes(x.id) ? 'shown' : ''}`;
        d.innerHTML = `<i>${on ? ICON[tier] : '?'}</i><div><b></b><br><small class="sub"></small></div>`;
        d.querySelector('b').textContent = x.name + (s.includes(x.id) ? ' · shown' : '');
        d.querySelector('small').textContent = x.note;
        if (on) { d.style.cursor = 'pointer'; d.onclick = () => pin(x.id); }
        L.appendChild(d);
      }
    }
  }
  return { track, onKill, update, render, shown, count: () => BADGES.filter(x => has(x.id)).length };
}
